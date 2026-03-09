"""
Snowflake connection manager — thread-local connection pool.
Each request thread gets one persistent connection that is reused.
"""
import os
from threading import local
from typing import Any
import snowflake.connector
from dotenv import load_dotenv

load_dotenv()

_local = local()


def _get_snowflake_config() -> dict:
    return {
        "account":   os.environ["SNOWFLAKE_ACCOUNT"],
        "user":      os.environ["SNOWFLAKE_USER"],
        "password":  os.environ["SNOWFLAKE_PASSWORD"],
        "warehouse": os.environ.get("SNOWFLAKE_WAREHOUSE", "COMPUTE_WH"),
        "database":  os.environ.get("SNOWFLAKE_DATABASE", "ENTERPRISE"),
        "schema":    os.environ.get("SNOWFLAKE_SCHEMA", "DMD"),
        "role":      os.environ.get("SNOWFLAKE_ROLE", "ACCOUNTADMIN"),
    }


def get_conn() -> snowflake.connector.SnowflakeConnection:
    """Return the thread-local Snowflake connection, creating if needed."""
    conn = getattr(_local, "conn", None)
    if conn is None or conn.is_closed():
        conn = snowflake.connector.connect(**_get_snowflake_config())
        _local.conn = conn
    return conn


def execute(sql: str, params: dict | None = None) -> list[dict]:
    """Execute a query and return rows as list of dicts."""
    conn = get_conn()
    cur = conn.cursor(snowflake.connector.DictCursor)
    try:
        cur.execute(sql, params or {})
        rows = cur.fetchall()
        # Snowflake DictCursor returns uppercase keys — normalize to lowercase
        return [{k.lower(): v for k, v in row.items()} for row in rows]
    except Exception:
        # On error, close connection so it is recreated on next call
        try:
            conn.close()
        except Exception:
            pass
        _local.conn = None
        raise
    finally:
        cur.close()


def execute_one(sql: str, params: dict | None = None) -> dict | None:
    rows = execute(sql, params)
    return rows[0] if rows else None
