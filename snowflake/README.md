# Snowflake CSV Loader

Loads all CSV files in this folder into Snowflake, one table per file.

## Files loaded
- `doctor_list.csv` -> `DOCTOR_LIST`
- `lab_orders_list.csv` -> `LAB_ORDERS_LIST`
- `lab_results.csv` -> `LAB_RESULTS`
- `motor_function_tests.csv` -> `MOTOR_FUNCTION_TESTS`
- `patient_list.csv` -> `PATIENT_LIST`

## 1) Install dependency

```bash
python3 -m pip install -r snowflake/requirements.txt
```

## 2) Set Snowflake connection env vars

```bash
export SNOWFLAKE_ACCOUNT="<your_account_identifier>"
export SNOWFLAKE_USER="<your_username>"
export SNOWFLAKE_PASSWORD="<your_password>"
export SNOWFLAKE_WAREHOUSE="<your_warehouse>"
export SNOWFLAKE_DATABASE="<your_database>"
export SNOWFLAKE_SCHEMA="<your_schema>"      # optional, defaults to PUBLIC
export SNOWFLAKE_ROLE="<your_role>"          # optional
```

## 3) Run upload

```bash
python3 snowflake/load_csvs_to_snowflake.py
```

Default mode is replace-table load (`CREATE OR REPLACE TABLE` each run).

To append instead:

```bash
python3 snowflake/load_csvs_to_snowflake.py --append
```

## Notes
- Columns are created as `VARCHAR`.
- CSV headers are normalized to Snowflake-safe uppercase column names.
- Empty CSV fields are loaded as `NULL`.
- Data is staged to an internal stage named `CSV_INGEST_STAGE` by default.
