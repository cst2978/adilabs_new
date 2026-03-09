#!/usr/bin/env python3
"""
DMD Snowflake Connector
=======================
Connects to Snowflake ENTERPRISE.DMD, creates tables, uploads CSVs, and loads data.

Prerequisites:
    pip install snowflake-connector-python

Usage:
    1. Update SNOWFLAKE_CONFIG below with your credentials
    2. Place all 5 CSV files in the same folder as this script
       (doctor_list.csv, patient_list.csv, lab_orders_list.csv,
        lab_results.csv, motor_function_tests.csv)
    3. Run:  python snowflake_dmd_setup.py
"""

import snowflake.connector
import os
import sys

# ══════════════════════════════════════════════════════════════
#  UPDATE THESE WITH YOUR SNOWFLAKE CREDENTIALS
# ══════════════════════════════════════════════════════════════
SNOWFLAKE_CONFIG = {
    "account":   "XXXXXXX-XXXXXXX",   # e.g. "abc12345.us-east-1" or org-account format
    "user":      "YOUR_USERNAME",
    "password":  "YOUR_PASSWORD",
    "warehouse": "COMPUTE_WH",
    "database":  "ENTERPRISE",
    "schema":    "DMD",
    "role":      "ACCOUNTADMIN",       # or whichever role has CREATE privileges
}

# Folder containing the 5 CSV files
CSV_DIR = os.path.dirname(os.path.abspath(__file__))


# ══════════════════════════════════════════════════════════════
#  TABLE DDL
# ══════════════════════════════════════════════════════════════

TABLE_DDL = {

    "DOCTOR_LIST": """
    CREATE OR REPLACE TABLE DOCTOR_LIST (
        ID                  INTEGER         NOT NULL,
        FIRST_NAME          VARCHAR(100)    NOT NULL,
        LAST_NAME           VARCHAR(100)    NOT NULL,
        SUFFIX              VARCHAR(10),
        JOB_TITLE           VARCHAR(200),
        NPI_NUMBER          VARCHAR(10),
        GROUP_NPI_NUMBER    VARCHAR(10),
        EMAIL               VARCHAR(200),
        OFFICE_PHONE        VARCHAR(20),
        HOME_PHONE          VARCHAR(20),
        CELL_PHONE          VARCHAR(20),
        WEBSITE             VARCHAR(500),
        COUNTRY             VARCHAR(10),
        TIMEZONE            VARCHAR(50),
        PROFILE_PICTURE     VARCHAR(500),
        IS_ACTIVE           VARCHAR(10),
        CONSTRAINT PK_DOCTOR PRIMARY KEY (ID)
    )
    """,

    "PATIENT_LIST": """
    CREATE OR REPLACE TABLE PATIENT_LIST (
        ID                              INTEGER         NOT NULL,
        DOCTOR                          INTEGER         NOT NULL,
        CHART_ID                        VARCHAR(20),
        FIRST_NAME                      VARCHAR(100),
        MIDDLE_NAME                     VARCHAR(100),
        LAST_NAME                       VARCHAR(100),
        NICK_NAME                       VARCHAR(100),
        DATE_OF_BIRTH                   DATE,
        GENDER                          VARCHAR(20),
        RACE                            VARCHAR(100),
        SOCIAL_SECURITY_NUMBER          VARCHAR(20),
        ADDRESS                         VARCHAR(300),
        CITY                            VARCHAR(100),
        STATE                           VARCHAR(10),
        ZIP_CODE                        VARCHAR(20),
        EMAIL                           VARCHAR(200),
        HOME_PHONE                      VARCHAR(20),
        CELL_PHONE                      VARCHAR(20),
        OFFICE_PHONE                    VARCHAR(20),
        PREFERRED_LANGUAGE              VARCHAR(50),
        EMERGENCY_CONTACT_NAME          VARCHAR(200),
        EMERGENCY_CONTACT_PHONE         VARCHAR(20),
        PRIMARY_CARE_PHYSICIAN          VARCHAR(200),
        PATIENT_STATUS                  VARCHAR(20),
        PATIENT_PHOTO                   VARCHAR(500),
        PATIENT_PHOTO_DATE              VARCHAR(20),
        PATIENT_PAYMENT_PROFILE         VARCHAR(50),
        PAYER_ID                        VARCHAR(20),
        COPAY                           DECIMAL(10,2),
        CUSTOM_DEMOGRAPHICS             VARCHAR(500),
        DISABLE_SMS_MESSAGES            VARCHAR(10),
        ADDITIONAL_RESPONSIBLE_PARTY    VARCHAR(200),
        DEFAULT_PHARMACY                VARCHAR(200),
        SHIP_TO                         VARCHAR(300),
        TIMEZONE                        VARCHAR(50),
        NOTES                           TEXT,
        COHORT                          VARCHAR(30),
        GENE_THERAPY_START_DATE         DATE,
        GENE_THERAPY_PRODUCT            VARCHAR(200),
        GENE_THERAPY_WEEK               INTEGER,
        STEROID_REGIMEN                 VARCHAR(100),
        AMBULATORY_STATUS               VARCHAR(30),
        CONSTRAINT PK_PATIENT PRIMARY KEY (ID),
        CONSTRAINT FK_PATIENT_DOCTOR FOREIGN KEY (DOCTOR) REFERENCES DOCTOR_LIST(ID)
    )
    """,

    "LAB_ORDERS_LIST": """
    CREATE OR REPLACE TABLE LAB_ORDERS_LIST (
        ID                  INTEGER         NOT NULL,
        SUBLAB              INTEGER,
        DOCTOR              INTEGER         NOT NULL,
        PATIENT             INTEGER         NOT NULL,
        DOCUMENTS           VARCHAR(200),
        TIMESTAMP           TIMESTAMP_NTZ,
        STATUS              VARCHAR(1),
        ICD10_CODES         VARCHAR(500),
        ACCESSION_NUMBER    VARCHAR(50),
        PRIORITY            VARCHAR(1),
        CONSTRAINT PK_LAB_ORDER PRIMARY KEY (ID),
        CONSTRAINT FK_ORDER_DOCTOR FOREIGN KEY (DOCTOR) REFERENCES DOCTOR_LIST(ID),
        CONSTRAINT FK_ORDER_PATIENT FOREIGN KEY (PATIENT) REFERENCES PATIENT_LIST(ID)
    )
    """,

    "LAB_RESULTS": """
    CREATE OR REPLACE TABLE LAB_RESULTS (
        ID                          INTEGER         NOT NULL,
        DOCUMENT                    INTEGER,
        LAB_ORDER                   INTEGER         NOT NULL,
        GROUP_CODE                  VARCHAR(20),
        OBSERVATION_CODE            VARCHAR(20),
        OBSERVATION_DESCRIPTION     VARCHAR(200),
        LAB_TEST                    INTEGER,
        SPECIMEN_RECEIVED           TIMESTAMP_NTZ,
        TEST_PERFORMED              TIMESTAMP_NTZ,
        STATUS                      VARCHAR(1),
        VALUE                       VARCHAR(50),
        VALUE_IS_NUMERIC            VARCHAR(10),
        UNIT                        VARCHAR(30),
        NORMAL_RANGE                VARCHAR(50),
        ABNORMAL_STATUS             VARCHAR(1),
        IS_ABNORMAL                 VARCHAR(10),
        COMMENTS                    TEXT,
        CONSTRAINT PK_LAB_RESULT PRIMARY KEY (ID),
        CONSTRAINT FK_RESULT_ORDER FOREIGN KEY (LAB_ORDER) REFERENCES LAB_ORDERS_LIST(ID)
    )
    """,

    "MOTOR_FUNCTION_TESTS": """
    CREATE OR REPLACE TABLE MOTOR_FUNCTION_TESTS (
        PATIENT             INTEGER         NOT NULL,
        OBSERVATION_DATE    DATE            NOT NULL,
        ATTRIBUTE           VARCHAR(200)    NOT NULL,
        VALUE               VARCHAR(50),
        VALUE1_DATA         VARCHAR(50),
        VALUE1_UNIT         VARCHAR(30),
        VALUE2_DATA         VARCHAR(50),
        VALUE2_UNIT         VARCHAR(30),
        CONSTRAINT PK_MOTOR PRIMARY KEY (PATIENT, OBSERVATION_DATE, ATTRIBUTE),
        CONSTRAINT FK_MOTOR_PATIENT FOREIGN KEY (PATIENT) REFERENCES PATIENT_LIST(ID)
    )
    """,

    "PATIENT_APPOINTMENTS": """
    CREATE OR REPLACE TABLE PATIENT_APPOINTMENTS (
        ID                  INTEGER         NOT NULL,
        PATIENT             INTEGER         NOT NULL,
        DOCTOR              INTEGER         NOT NULL,
        APPOINTMENT_DATE    DATE            NOT NULL,
        APPOINTMENT_TIME    VARCHAR(8),
        APPOINTMENT_TYPE    VARCHAR(100),
        STATUS              VARCHAR(20),
        LOCATION            VARCHAR(200),
        NOTES               TEXT,
        CONSTRAINT PK_APPOINTMENT PRIMARY KEY (ID),
        CONSTRAINT FK_APPT_PATIENT FOREIGN KEY (PATIENT) REFERENCES PATIENT_LIST(ID),
        CONSTRAINT FK_APPT_DOCTOR  FOREIGN KEY (DOCTOR)  REFERENCES DOCTOR_LIST(ID)
    )
    """,
}

# Load order matters — parent tables first for FK integrity
LOAD_ORDER = [
    "DOCTOR_LIST",
    "PATIENT_LIST",
    "LAB_ORDERS_LIST",
    "LAB_RESULTS",
    "MOTOR_FUNCTION_TESTS",
    "PATIENT_APPOINTMENTS",
]

# CSV filename mapping
CSV_FILES = {
    "DOCTOR_LIST":           "doctor_list.csv",
    "PATIENT_LIST":          "patient_list.csv",
    "LAB_ORDERS_LIST":       "lab_orders_list.csv",
    "LAB_RESULTS":           "lab_results.csv",
    "MOTOR_FUNCTION_TESTS":  "motor_function_tests.csv",
    "PATIENT_APPOINTMENTS":  "patient_appointments.csv",
}


# ══════════════════════════════════════════════════════════════
#  MAIN EXECUTION
# ══════════════════════════════════════════════════════════════

def main():
    print("=" * 60)
    print("🧬 DMD Snowflake Setup — ENTERPRISE.DMD")
    print("=" * 60)

    # ── Step 1: Connect ──
    print("\n[1/6] Connecting to Snowflake...")
    try:
        conn = snowflake.connector.connect(
            account=SNOWFLAKE_CONFIG["account"],
            user=SNOWFLAKE_CONFIG["user"],
            password=SNOWFLAKE_CONFIG["password"],
            warehouse=SNOWFLAKE_CONFIG["warehouse"],
            database=SNOWFLAKE_CONFIG["database"],
            schema=SNOWFLAKE_CONFIG["schema"],
            role=SNOWFLAKE_CONFIG["role"],
        )
        cur = conn.cursor()
        print("  ✅ Connected successfully!")

        # Print connection info
        cur.execute("SELECT CURRENT_ACCOUNT(), CURRENT_USER(), CURRENT_ROLE(), CURRENT_WAREHOUSE()")
        row = cur.fetchone()
        print(f"  Account:   {row[0]}")
        print(f"  User:      {row[1]}")
        print(f"  Role:      {row[2]}")
        print(f"  Warehouse: {row[3]}")

    except Exception as e:
        print(f"  ❌ Connection failed: {e}")
        sys.exit(1)

    # ── Step 2: Schema ──
    print("\n[2/6] Setting up database & schema...")
    try:
        cur.execute("CREATE DATABASE IF NOT EXISTS ENTERPRISE")
        cur.execute("USE DATABASE ENTERPRISE")
        cur.execute("CREATE SCHEMA IF NOT EXISTS DMD")
        cur.execute("USE SCHEMA DMD")
        print("  ✅ ENTERPRISE.DMD ready")
    except Exception as e:
        print(f"  ❌ Schema setup failed: {e}")
        sys.exit(1)

    # ── Step 3: File Format & Stage ──
    print("\n[3/6] Creating file format & stage...")
    try:
        cur.execute("""
            CREATE OR REPLACE FILE FORMAT DMD_CSV_FORMAT
                TYPE = 'CSV'
                FIELD_OPTIONALLY_ENCLOSED_BY = '"'
                SKIP_HEADER = 1
                NULL_IF = ('', 'NULL', 'null')
                TRIM_SPACE = TRUE
                ERROR_ON_COLUMN_COUNT_MISMATCH = FALSE
                FIELD_DELIMITER = ','
        """)
        cur.execute("""
            CREATE OR REPLACE STAGE DMD_STAGE
                FILE_FORMAT = DMD_CSV_FORMAT
        """)
        print("  ✅ File format DMD_CSV_FORMAT created")
        print("  ✅ Stage DMD_STAGE created")
    except Exception as e:
        print(f"  ❌ Stage setup failed: {e}")
        sys.exit(1)

    # ── Step 4: Create Tables ──
    print("\n[4/6] Creating tables...")
    for table_name in LOAD_ORDER:
        try:
            cur.execute(TABLE_DDL[table_name])
            print(f"  ✅ {table_name} created")
        except Exception as e:
            print(f"  ❌ {table_name} failed: {e}")
            sys.exit(1)

    # ── Step 5: Upload & Load CSVs ──
    print("\n[5/6] Uploading CSVs & loading data...")
    for table_name in LOAD_ORDER:
        csv_file = CSV_FILES[table_name]
        csv_path = os.path.join(CSV_DIR, csv_file)

        if not os.path.exists(csv_path):
            print(f"  ⚠️  {csv_file} not found at {csv_path} — skipping")
            continue

        file_size = os.path.getsize(csv_path)
        size_str = f"{file_size/1024:.1f} KB" if file_size < 1024*1024 else f"{file_size/1024/1024:.1f} MB"
        print(f"\n  📄 {csv_file} ({size_str})")

        # PUT file to stage
        try:
            put_sql = f"PUT file://{csv_path} @DMD_STAGE AUTO_COMPRESS=TRUE OVERWRITE=TRUE"
            cur.execute(put_sql)
            print(f"     ↑ Uploaded to @DMD_STAGE")
        except Exception as e:
            print(f"     ❌ Upload failed: {e}")
            continue

        # COPY INTO table
        try:
            copy_sql = f"""
                COPY INTO {table_name}
                FROM @DMD_STAGE/{csv_file}
                FILE_FORMAT = DMD_CSV_FORMAT
                ON_ERROR = 'CONTINUE'
            """
            cur.execute(copy_sql)
            result = cur.fetchone()
            rows_loaded = result[3] if result else "?"
            errors = result[5] if result else 0
            print(f"     ↓ Loaded {rows_loaded} rows (errors: {errors})")
        except Exception as e:
            print(f"     ❌ Load failed: {e}")
            continue

    # ── Step 6: Verify ──
    print("\n[6/6] Verifying row counts...")
    print(f"\n  {'TABLE':<30} {'ROWS':>10} {'STATUS':>10}")
    print("  " + "-" * 52)

    expected = {
        "DOCTOR_LIST": 2,
        "PATIENT_LIST": 100,
        "LAB_ORDERS_LIST": 1658,
        "LAB_RESULTS": 63379,
        "MOTOR_FUNCTION_TESTS": 10395,
        "PATIENT_APPOINTMENTS": None,  # varies by setup
    }

    total = 0
    all_good = True
    for table_name in LOAD_ORDER:
        try:
            cur.execute(f"SELECT COUNT(*) FROM {table_name}")
            count = cur.fetchone()[0]
            total += count
            exp = expected.get(table_name, "?")
            status = "✅" if (exp is None or count == exp) else "⚠️"
            if exp is not None and count != exp:
                all_good = False
            print(f"  {table_name:<30} {count:>10,} {status:>10}")
        except Exception as e:
            print(f"  {table_name:<30} {'ERROR':>10} ❌")
            all_good = False

    print("  " + "-" * 52)
    print(f"  {'TOTAL':<30} {total:>10,}")

    # FK integrity check
    print("\n  Foreign Key Integrity:")
    fk_checks = [
        ("Patient→Doctor",  "SELECT COUNT(*) FROM PATIENT_LIST p LEFT JOIN DOCTOR_LIST d ON p.DOCTOR=d.ID WHERE d.ID IS NULL"),
        ("Order→Patient",   "SELECT COUNT(*) FROM LAB_ORDERS_LIST o LEFT JOIN PATIENT_LIST p ON o.PATIENT=p.ID WHERE p.ID IS NULL"),
        ("Order→Doctor",    "SELECT COUNT(*) FROM LAB_ORDERS_LIST o LEFT JOIN DOCTOR_LIST d ON o.DOCTOR=d.ID WHERE d.ID IS NULL"),
        ("Result→Order",    "SELECT COUNT(*) FROM LAB_RESULTS r LEFT JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER=o.ID WHERE o.ID IS NULL"),
        ("Motor→Patient",   "SELECT COUNT(*) FROM MOTOR_FUNCTION_TESTS m LEFT JOIN PATIENT_LIST p ON m.PATIENT=p.ID WHERE p.ID IS NULL"),
    ]
    for name, sql in fk_checks:
        try:
            cur.execute(sql)
            violations = cur.fetchone()[0]
            status = "✅ 0" if violations == 0 else f"❌ {violations}"
            print(f"    {name:<20} violations: {status}")
        except Exception as e:
            print(f"    {name:<20} check failed: {e}")

    # ── Done ──
    print("\n" + "=" * 60)
    if all_good:
        print("🎉 SETUP COMPLETE — ENTERPRISE.DMD is fully loaded!")
    else:
        print("⚠️  Setup completed with warnings — check above for details")
    print("=" * 60)

    # Sample query
    print("\n📋 Try these queries in Snowsight:")
    print("""
    -- Patient overview
    SELECT COHORT, AMBULATORY_STATUS, COUNT(*) 
    FROM ENTERPRISE.DMD.PATIENT_LIST 
    GROUP BY 1, 2 ORDER BY 1, 2;

    -- CK trends: GT vs Non-GT
    SELECT p.COHORT, 
           AVG(TRY_CAST(r.VALUE AS FLOAT)) AS AVG_CK
    FROM ENTERPRISE.DMD.LAB_RESULTS r
    JOIN ENTERPRISE.DMD.LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
    JOIN ENTERPRISE.DMD.PATIENT_LIST p ON o.PATIENT = p.ID
    WHERE r.OBSERVATION_DESCRIPTION = 'CK SerPl-cCnc'
    GROUP BY 1;

    -- NSAA scores by cohort
    SELECT p.COHORT,
           AVG(TRY_CAST(m.VALUE AS INT)) AS AVG_NSAA
    FROM ENTERPRISE.DMD.MOTOR_FUNCTION_TESTS m
    JOIN ENTERPRISE.DMD.PATIENT_LIST p ON m.PATIENT = p.ID
    WHERE m.ATTRIBUTE = 'NSAA'
    GROUP BY 1;
    """)

    cur.close()
    conn.close()


if __name__ == "__main__":
    main()
