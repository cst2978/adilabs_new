#!/usr/bin/env python3
"""
Bulk-load all CSV files from a directory into Snowflake.

Workflow per file:
1) Read CSV header.
2) Create table (all columns as VARCHAR).
3) PUT file to internal stage.
4) COPY INTO table using MATCH_BY_COLUMN_NAME.
"""

from __future__ import annotations

import argparse
import csv
import os
import re
import sys
from pathlib import Path
from typing import Iterable, List

try:
    import snowflake.connector
except ModuleNotFoundError as exc:
    raise SystemExit(
        "Missing dependency: snowflake-connector-python\n"
        "Install with: pip install -r snowflake/requirements.txt"
    ) from exc


def quote_ident(identifier: str) -> str:
    return '"' + identifier.replace('"', '""') + '"'


def normalize_name(name: str) -> str:
    value = re.sub(r"[^A-Za-z0-9_]", "_", name.strip())
    if not value:
        value = "COL"
    if value[0].isdigit():
        value = "C_" + value
    return value.upper()


def unique_columns(columns: Iterable[str]) -> List[str]:
    seen = {}
    out: List[str] = []
    for col in columns:
        base = normalize_name(col)
        if base not in seen:
            seen[base] = 1
            out.append(base)
            continue
        idx = seen[base]
        seen[base] += 1
        out.append(f"{base}_{idx}")
    return out


def read_csv_headers(csv_path: Path) -> List[str]:
    with csv_path.open("r", newline="", encoding="utf-8-sig") as f:
        reader = csv.reader(f)
        row = next(reader, None)
    if not row:
        raise ValueError(f"No header row found in {csv_path}")
    return row


def sf_qualified(db: str, schema: str, obj: str) -> str:
    return ".".join([quote_ident(db), quote_ident(schema), quote_ident(obj)])


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Load all CSV files from a folder into Snowflake."
    )
    parser.add_argument(
        "--csv-dir",
        default=str(Path(__file__).resolve().parent),
        help="Directory containing CSV files (default: snowflake/)",
    )
    parser.add_argument(
        "--database",
        default=os.getenv("SNOWFLAKE_DATABASE"),
        help="Snowflake database (or env SNOWFLAKE_DATABASE)",
    )
    parser.add_argument(
        "--schema",
        default=os.getenv("SNOWFLAKE_SCHEMA", "PUBLIC"),
        help="Snowflake schema (default: env SNOWFLAKE_SCHEMA or PUBLIC)",
    )
    parser.add_argument(
        "--warehouse",
        default=os.getenv("SNOWFLAKE_WAREHOUSE"),
        help="Snowflake warehouse (or env SNOWFLAKE_WAREHOUSE)",
    )
    parser.add_argument(
        "--role",
        default=os.getenv("SNOWFLAKE_ROLE"),
        help="Snowflake role (or env SNOWFLAKE_ROLE)",
    )
    parser.add_argument(
        "--stage",
        default="CSV_INGEST_STAGE",
        help="Internal stage name to use/create (default: CSV_INGEST_STAGE)",
    )
    parser.add_argument(
        "--append",
        action="store_true",
        help="Append into existing tables (default behavior is replace table).",
    )
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    required = {
        "SNOWFLAKE_ACCOUNT": os.getenv("SNOWFLAKE_ACCOUNT"),
        "SNOWFLAKE_USER": os.getenv("SNOWFLAKE_USER"),
        "SNOWFLAKE_PASSWORD": os.getenv("SNOWFLAKE_PASSWORD"),
        "database": args.database,
        "warehouse": args.warehouse,
    }
    missing = [k for k, v in required.items() if not v]
    if missing:
        parser.error(
            "Missing required config: "
            + ", ".join(missing)
            + ". Set env vars and/or flags."
        )

    csv_dir = Path(args.csv_dir).resolve()
    files = sorted(csv_dir.glob("*.csv"))
    if not files:
        print(f"No CSV files found in {csv_dir}")
        return 0

    conn_kwargs = {
        "account": os.getenv("SNOWFLAKE_ACCOUNT"),
        "user": os.getenv("SNOWFLAKE_USER"),
        "password": os.getenv("SNOWFLAKE_PASSWORD"),
        "warehouse": args.warehouse,
        "database": args.database,
        "schema": args.schema,
    }
    if args.role:
        conn_kwargs["role"] = args.role
    if os.getenv("SNOWFLAKE_AUTHENTICATOR"):
        conn_kwargs["authenticator"] = os.getenv("SNOWFLAKE_AUTHENTICATOR")

    stage_fqn = sf_qualified(args.database, args.schema, args.stage)

    print(f"Loading {len(files)} CSV file(s) from: {csv_dir}")
    print(f"Target: {args.database}.{args.schema}")
    print(f"Stage: {args.stage}")

    with snowflake.connector.connect(**conn_kwargs) as conn:
        with conn.cursor() as cur:
            cur.execute(f"CREATE SCHEMA IF NOT EXISTS {quote_ident(args.schema)}")
            cur.execute(f"USE DATABASE {quote_ident(args.database)}")
            cur.execute(f"USE SCHEMA {quote_ident(args.schema)}")
            cur.execute(f"USE WAREHOUSE {quote_ident(args.warehouse)}")
            cur.execute(f"CREATE STAGE IF NOT EXISTS {stage_fqn}")

            for csv_path in files:
                table_name = normalize_name(csv_path.stem)
                table_fqn = sf_qualified(args.database, args.schema, table_name)
                stage_path = f"{stage_fqn}/{table_name}/"

                headers = read_csv_headers(csv_path)
                columns = unique_columns(headers)
                col_defs = ", ".join(f"{quote_ident(c)} VARCHAR" for c in columns)

                if args.append:
                    cur.execute(f"CREATE TABLE IF NOT EXISTS {table_fqn} ({col_defs})")
                else:
                    cur.execute(f"CREATE OR REPLACE TABLE {table_fqn} ({col_defs})")

                cur.execute(f"REMOVE @{stage_path}")
                local_uri = str(csv_path).replace("'", "''")
                cur.execute(
                    f"PUT 'file://{local_uri}' @{stage_path} AUTO_COMPRESS=TRUE OVERWRITE=TRUE"
                )
                copy_sql = f"""
                    COPY INTO {table_fqn}
                    FROM @{stage_path}
                    FILE_FORMAT=(
                      TYPE=CSV
                      PARSE_HEADER=TRUE
                      FIELD_OPTIONALLY_ENCLOSED_BY='"'
                      EMPTY_FIELD_AS_NULL=TRUE
                    )
                    MATCH_BY_COLUMN_NAME=CASE_INSENSITIVE
                    ON_ERROR='ABORT_STATEMENT'
                """
                cur.execute(copy_sql)
                copy_results = cur.fetchall()
                loaded_rows = sum(
                    int(r[3] or 0) for r in copy_results if len(r) > 3
                )
                print(
                    f"Loaded {csv_path.name} -> {table_name} ({loaded_rows} row(s) loaded)"
                )

    print("All files loaded successfully.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
