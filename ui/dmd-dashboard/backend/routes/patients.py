"""
Patient routes — list, detail, tiles, alerts.
"""
from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, Query

from auth import verify_token
from db import execute, execute_one
from models import (
    PatientSummary, PatientDetail,
    TileData, TileLabValue, Alert,
    Appointment, AppointmentCreate,
)

router = APIRouter()

# ── helper ─────────────────────────────────────────────────────────────────

def _months_to_int(months_str: str) -> int:
    mapping = {"1W": 0, "1M": 1, "3M": 3, "6M": 6, "1Y": 12}
    return mapping.get(months_str, 3)


def _calc_age(dob: date | None) -> int | None:
    if dob is None:
        return None
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def _risk_level(latest_ck: float | None, latest_nsaa: float | None, trop: float | None) -> str:
    if (trop and trop > 100) or (latest_ck and latest_ck > 25000) or (latest_nsaa is not None and 0 < latest_nsaa < 5):
        return "High Risk"
    if (latest_ck and latest_ck > 15000) or (latest_nsaa is not None and latest_nsaa < 10):
        return "Moderate"
    return "Stable"


# ── Alert color logic (matches spec) ──────────────────────────────────────

def _alert_color(current: float | None, previous: float | None,
                 normal_high: float | None, normal_low: float | None) -> tuple[str, str]:
    if current is None:
        return "GREEN", "✅ No data"
    pct_change = ((current - previous) / previous * 100) if previous else 0
    if normal_high and normal_low:
        if current > normal_high * 1.5 or current < normal_low * 0.7:
            return "RED", "🚨 Critical"
        if current > normal_high or current < normal_low:
            if pct_change > 10:
                return "RED", "↑ Worsening"
            elif pct_change < -10:
                return "GREEN", "↓ Improving"
            else:
                return "YELLOW", "→ Abnormal, stable"
    if pct_change < -10:
        return "GREEN", "↓ Improving"
    elif pct_change > 10:
        return "YELLOW", "↑ Trending up"
    return "GREEN", "✅ Stable"


# ── Tile configuration ─────────────────────────────────────────────────────

TILE_CONFIGS = [
    {
        "tile_id": "muscle",
        "title": "MUSCLE",
        "icon": "🔴",
        "color": "#ff4d4d",
        "lab_names": ["CK SerPl-cCnc", "AST SerPl-cCnc", "ALT SerPl-cCnc", "GGT SerPl-cCnc", "Lactic Acid Bld-sCnc"],
    },
    {
        "tile_id": "cardiac",
        "title": "CARDIAC",
        "icon": "❤️",
        "color": "#f43f5e",
        "lab_names": ["Troponin I SerPl-mCnc", "Natriuretic peptide B SerPl", "Cholesterol SerPl-mCnc", "LDL SerPl-mCnc", "HDL SerPl-mCnc", "Triglycerides SerPl-mCnc"],
    },
    {
        "tile_id": "bone",
        "title": "BONE",
        "icon": "🦴",
        "color": "#ff9f43",
        "lab_names": ["25-hydroxyvitamin D3 SerPl-mCnc", "Calcium SerPl-mCnc", "Parathyrin SerPl-mCnc", "b-CrossLaps Ser", "Phosphate SerPl-mCnc", "ALP SerPl-cCnc"],
    },
    {
        "tile_id": "steroid",
        "title": "STEROID FX",
        "icon": "💊",
        "color": "#a78bfa",
        "lab_names": ["Hemoglobin A1c/Hemoglobin.total Bld", "Insulin SerPl-mCnc", "Glucose SerPl-mCnc", "Testosterone SerPl-mCnc", "Follitropin SerPl-mCnc"],
    },
    {
        "tile_id": "organ",
        "title": "ORGAN SAFETY",
        "icon": "🧪",
        "color": "#00d4aa",
        "lab_names": ["GGT SerPl-cCnc", "Bilirubin SerPl-mCnc", "Albumin SerPl-mCnc", "Cystatin C SerPl-mCnc", "Creatinine SerPl-mCnc", "Urea nitrogen SerPl-mCnc"],
    },
    {
        "tile_id": "general",
        "title": "GENERAL",
        "icon": "📊",
        "color": "#2ecc71",
        "lab_names": ["Leukocytes # Bld", "Erythrocytes # Bld", "Hemoglobin Bld-mCnc", "Hematocrit Bld", "Platelets # Bld", "Prothrombin time", "INR", "Activated partial thromboplastin time", "Thyrotropin SerPl-mCnc", "Vitamin B12 SerPl-mCnc", "Magnesium SerPl-mCnc"],
    },
]

TILE_COLOR_MAP = {cfg["tile_id"]: cfg["color"] for cfg in TILE_CONFIGS}


def _overall_tile_status(labs: list[TileLabValue]) -> tuple[str, str]:
    """Derive a single RED/YELLOW/GREEN status + alert text for a tile."""
    if any(l.alert_color == "RED" for l in labs):
        worst = next(l for l in labs if l.alert_color == "RED")
        return "RED", f"🚨 {worst.name} requires attention"
    if any(l.alert_color == "YELLOW" for l in labs):
        worst = next(l for l in labs if l.alert_color == "YELLOW")
        return "YELLOW", f"⚠️ {worst.name} borderline"
    return "GREEN", "✅ Stable — no concerns"


# ── LIST ───────────────────────────────────────────────────────────────────

@router.get("", response_model=list[PatientSummary])
def list_patients(ctx: dict = Depends(verify_token)):
    rows = execute(
        """
        SELECT
            p.ID, p.CHART_ID, p.FIRST_NAME, p.LAST_NAME,
            p.DATE_OF_BIRTH, p.COHORT, p.GENE_THERAPY_PRODUCT,
            p.STEROID_REGIMEN, p.AMBULATORY_STATUS, p.PATIENT_STATUS,
            (SELECT TRY_CAST(r.VALUE AS FLOAT)
             FROM LAB_RESULTS r
             JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
             WHERE o.PATIENT = p.ID
               AND r.OBSERVATION_DESCRIPTION ILIKE '%CK SerPl%'
             ORDER BY o.TIMESTAMP DESC LIMIT 1) AS LATEST_CK,
            (SELECT TRY_CAST(m.VALUE AS FLOAT)
             FROM MOTOR_FUNCTION_TESTS m
             WHERE m.PATIENT = p.ID AND m.ATTRIBUTE = 'NSAA'
             ORDER BY m.OBSERVATION_DATE DESC LIMIT 1) AS LATEST_NSAA,
            (SELECT TRY_CAST(m.VALUE AS FLOAT)
             FROM MOTOR_FUNCTION_TESTS m
             WHERE m.PATIENT = p.ID AND m.ATTRIBUTE = '6MWT'
             ORDER BY m.OBSERVATION_DATE DESC LIMIT 1) AS LATEST_6MWT,
            (SELECT a.APPOINTMENT_DATE
             FROM PATIENT_APPOINTMENTS a
             WHERE a.PATIENT = p.ID AND a.DOCTOR = %(doctor_id)s
               AND a.STATUS = 'Scheduled'
               AND a.APPOINTMENT_DATE >= CURRENT_DATE()
             ORDER BY a.APPOINTMENT_DATE ASC LIMIT 1) AS NEXT_APPOINTMENT_DATE,
            (SELECT a.APPOINTMENT_TIME
             FROM PATIENT_APPOINTMENTS a
             WHERE a.PATIENT = p.ID AND a.DOCTOR = %(doctor_id)s
               AND a.STATUS = 'Scheduled'
               AND a.APPOINTMENT_DATE >= CURRENT_DATE()
             ORDER BY a.APPOINTMENT_DATE ASC LIMIT 1) AS NEXT_APPOINTMENT_TIME,
            (SELECT a.APPOINTMENT_TYPE
             FROM PATIENT_APPOINTMENTS a
             WHERE a.PATIENT = p.ID AND a.DOCTOR = %(doctor_id)s
               AND a.STATUS = 'Scheduled'
               AND a.APPOINTMENT_DATE >= CURRENT_DATE()
             ORDER BY a.APPOINTMENT_DATE ASC LIMIT 1) AS NEXT_APPOINTMENT_TYPE
        FROM PATIENT_LIST p
        WHERE p.DOCTOR = %(doctor_id)s
        ORDER BY NEXT_APPOINTMENT_DATE ASC NULLS LAST, p.LAST_NAME, p.FIRST_NAME
        """,
        {"doctor_id": ctx["doctor_id"]},
    )
    result = []
    for row in rows:
        dob = row.get("date_of_birth")
        ck = row.get("latest_ck")
        nsaa = row.get("latest_nsaa")
        trop_row = execute_one(
            """
            SELECT TRY_CAST(r.VALUE AS FLOAT) AS v
            FROM LAB_RESULTS r JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
            WHERE o.PATIENT = %(pid)s AND r.OBSERVATION_DESCRIPTION ILIKE '%Troponin%'
            ORDER BY o.TIMESTAMP DESC LIMIT 1
            """,
            {"pid": row["id"]},
        )
        trop = trop_row["v"] if trop_row else None
        result.append(PatientSummary(
            id=row["id"],
            chart_id=row.get("chart_id"),
            first_name=row.get("first_name", ""),
            last_name=row.get("last_name", ""),
            date_of_birth=dob,
            age=_calc_age(dob),
            cohort=row.get("cohort"),
            gene_therapy_product=row.get("gene_therapy_product"),
            steroid_regimen=row.get("steroid_regimen"),
            ambulatory_status=row.get("ambulatory_status"),
            patient_status=row.get("patient_status"),
            latest_ck=ck,
            latest_nsaa=nsaa,
            latest_6mwt=row.get("latest_6mwt"),
            risk_level=_risk_level(ck, nsaa, trop),
            next_appointment_date=row.get("next_appointment_date"),
            next_appointment_time=row.get("next_appointment_time"),
            next_appointment_type=row.get("next_appointment_type"),
        ))
    return result


# ── DETAIL ─────────────────────────────────────────────────────────────────

@router.get("/{patient_id}", response_model=PatientDetail)
def get_patient(patient_id: int, ctx: dict = Depends(verify_token)):
    row = execute_one(
        "SELECT * FROM PATIENT_LIST WHERE ID = %(pid)s AND DOCTOR = %(did)s",
        {"pid": patient_id, "did": ctx["doctor_id"]},
    )
    if not row:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Patient not found")

    dob = row.get("date_of_birth")
    ck_row = execute_one(
        """
        SELECT TRY_CAST(r.VALUE AS FLOAT) AS v
        FROM LAB_RESULTS r JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
        WHERE o.PATIENT = %(pid)s AND r.OBSERVATION_DESCRIPTION ILIKE '%CK SerPl%'
        ORDER BY o.TIMESTAMP DESC LIMIT 1
        """,
        {"pid": patient_id},
    )
    nsaa_row = execute_one(
        "SELECT TRY_CAST(VALUE AS FLOAT) AS v FROM MOTOR_FUNCTION_TESTS "
        "WHERE PATIENT = %(pid)s AND ATTRIBUTE = 'NSAA' ORDER BY OBSERVATION_DATE DESC LIMIT 1",
        {"pid": patient_id},
    )
    trop_row = execute_one(
        """
        SELECT TRY_CAST(r.VALUE AS FLOAT) AS v
        FROM LAB_RESULTS r JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
        WHERE o.PATIENT = %(pid)s AND r.OBSERVATION_DESCRIPTION ILIKE '%Troponin%'
        ORDER BY o.TIMESTAMP DESC LIMIT 1
        """,
        {"pid": patient_id},
    )

    ck = ck_row["v"] if ck_row else None
    nsaa = nsaa_row["v"] if nsaa_row else None
    trop = trop_row["v"] if trop_row else None

    return PatientDetail(
        id=row["id"],
        chart_id=row.get("chart_id"),
        doctor=row.get("doctor"),
        first_name=row.get("first_name", ""),
        last_name=row.get("last_name", ""),
        middle_name=row.get("middle_name"),
        nick_name=row.get("nick_name"),
        date_of_birth=dob,
        age=_calc_age(dob),
        gender=row.get("gender"),
        race=row.get("race"),
        city=row.get("city"),
        state=row.get("state"),
        cohort=row.get("cohort"),
        gene_therapy_start_date=row.get("gene_therapy_start_date"),
        gene_therapy_product=row.get("gene_therapy_product"),
        gene_therapy_week=row.get("gene_therapy_week"),
        steroid_regimen=row.get("steroid_regimen"),
        ambulatory_status=row.get("ambulatory_status"),
        patient_status=row.get("patient_status"),
        notes=row.get("notes"),
        latest_ck=ck,
        latest_nsaa=nsaa,
        risk_level=_risk_level(ck, nsaa, trop),
    )


# ── TILES ──────────────────────────────────────────────────────────────────

@router.get("/{patient_id}/tiles", response_model=list[TileData])
def get_tiles(
    patient_id: int,
    time_range: str = Query("3M"),
    ctx: dict = Depends(verify_token),
):
    months = _months_to_int(time_range)
    days_clause = "DATEADD('day', -7, CURRENT_DATE())" if time_range == "1W" else f"DATEADD('month', -{months}, CURRENT_DATE())"

    # Fetch latest value per OBSERVATION_DESCRIPTION in time range
    latest_rows = execute(
        f"""
        WITH ranked AS (
            SELECT r.OBSERVATION_DESCRIPTION,
                   r.VALUE,
                   r.UNIT,
                   r.NORMAL_RANGE,
                   r.ABNORMAL_STATUS,
                   r.IS_ABNORMAL,
                   o.TIMESTAMP,
                   TRY_CAST(r.VALUE AS FLOAT) AS NUMERIC_VALUE,
                   ROW_NUMBER() OVER (PARTITION BY r.OBSERVATION_DESCRIPTION ORDER BY o.TIMESTAMP DESC) AS rn
            FROM LAB_RESULTS r
            JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
            WHERE o.PATIENT = %(pid)s
              AND o.TIMESTAMP >= {days_clause}
        )
        SELECT * FROM ranked WHERE rn = 1
        """,
        {"pid": patient_id},
    )

    # Build lookup: description -> row
    lab_map: dict[str, dict] = {row["observation_description"]: row for row in latest_rows}

    # Also fetch second-most-recent for trend direction
    prev_rows = execute(
        f"""
        WITH ranked AS (
            SELECT r.OBSERVATION_DESCRIPTION,
                   TRY_CAST(r.VALUE AS FLOAT) AS NUMERIC_VALUE,
                   ROW_NUMBER() OVER (PARTITION BY r.OBSERVATION_DESCRIPTION ORDER BY o.TIMESTAMP DESC) AS rn
            FROM LAB_RESULTS r
            JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
            WHERE o.PATIENT = %(pid)s
              AND o.TIMESTAMP >= {days_clause}
        )
        SELECT * FROM ranked WHERE rn = 2
        """,
        {"pid": patient_id},
    )
    prev_map: dict[str, float | None] = {
        row["observation_description"]: row.get("numeric_value") for row in prev_rows
    }

    def _parse_range(nr: str | None) -> tuple[float | None, float | None]:
        if not nr or "-" not in nr:
            return None, None
        try:
            parts = nr.split("-")
            return float(parts[0].strip()), float(parts[-1].strip())
        except ValueError:
            return None, None

    tiles: list[TileData] = []
    for cfg in TILE_CONFIGS:
        lab_values: list[TileLabValue] = []
        for lab_name in cfg["lab_names"]:
            row = lab_map.get(lab_name)
            if row is None:
                # Try partial match (ILIKE equivalent via Python)
                for k, v in lab_map.items():
                    if lab_name.lower() in k.lower() or k.lower() in lab_name.lower():
                        row = v
                        lab_name = k
                        break
            if row is None:
                lab_values.append(TileLabValue(
                    name=lab_name.split(" ")[0] if " " in lab_name else lab_name,
                    observation_description=lab_name,
                ))
                continue

            numeric = row.get("numeric_value")
            prev = prev_map.get(lab_name)
            low, high = _parse_range(row.get("normal_range"))
            color, label = _alert_color(numeric, prev, high, low)
            pct = ((numeric - prev) / prev * 100) if numeric and prev else None
            direction = ("up" if pct and pct > 5 else "down" if pct and pct < -5 else "stable") if pct else None

            lab_values.append(TileLabValue(
                name=lab_name.split(" ")[0],
                observation_description=lab_name,
                value=numeric,
                unit=row.get("unit"),
                normal_range=row.get("normal_range"),
                abnormal_status=row.get("abnormal_status"),
                is_abnormal=row.get("is_abnormal", "").lower() == "true",
                timestamp=row.get("timestamp"),
                alert_color=color,
                alert_label=label,
                trend_direction=direction,
                pct_change=pct,
            ))

        overall_status, alert_text = _tile_alert_text(cfg["tile_id"], lab_values)
        tiles.append(TileData(
            tile_id=cfg["tile_id"],
            title=cfg["title"],
            icon=cfg["icon"],
            color=cfg["color"],
            overall_status=overall_status,
            alert_text=alert_text,
            labs=lab_values,
        ))

    return tiles


def _tile_alert_text(tile_id: str, labs: list[TileLabValue]) -> tuple[str, str]:
    """Generate DMD-specific alert text per tile."""
    lab_map = {l.name.upper(): l for l in labs}

    if tile_id == "muscle":
        ck = lab_map.get("CK")
        if ck and ck.value and ck.value > 15000 and ck.trend_direction == "up":
            return "RED", "⚠️ CK rising — muscle degeneration accelerating"
        if ck and ck.value and ck.trend_direction == "down":
            return "GREEN", "✅ CK declining — muscle stabilizing"
        if ck and ck.value and ck.value > 25000:
            return "RED", "🚨 CK critically elevated — urgent evaluation"

    elif tile_id == "cardiac":
        trop = lab_map.get("TROPONIN")
        bnp = lab_map.get("NATRIURETIC")
        if trop and trop.value and trop.value > 100:
            return "RED", "🚨 Troponin elevated — cardiac evaluation needed"
        if bnp and bnp.value and bnp.value > 200:
            return "RED", "🚨 BNP elevated — cardiac failure risk"

    elif tile_id == "bone":
        vitd = lab_map.get("25-HYDROXYVITAMIN")
        ctx = lab_map.get("B-CROSSLAPS")
        if vitd and vitd.value and vitd.value < 20:
            return "RED", "⚠️ Vitamin D critically low — fracture risk HIGH"
        if ctx and ctx.value and ctx.value > 0.5:
            return "RED", "⚠️ CTX elevated — bone resorption accelerating"

    elif tile_id == "steroid":
        hba1c = lab_map.get("HEMOGLOBIN")
        if hba1c and hba1c.value and hba1c.value > 6.5:
            return "RED", "🚨 HbA1c in diabetic range — steroid metabolic effect"
        if hba1c and hba1c.value and hba1c.value > 5.7:
            return "YELLOW", "⚠️ Pre-diabetic range — steroid metabolic effect"

    elif tile_id == "organ":
        ggt = lab_map.get("GGT")
        if ggt and ggt.value and ggt.value > 60:
            return "RED", "🚨 GGT elevated — true liver injury suspected"

    # Default
    status, _ = _overall_tile_status(labs)
    if status == "GREEN":
        return "GREEN", "✅ Stable — no concerns"
    return status, _overall_tile_status(labs)[1]


# ── ALERTS ─────────────────────────────────────────────────────────────────

@router.get("/{patient_id}/alerts", response_model=list[Alert])
def get_alerts(patient_id: int, ctx: dict = Depends(verify_token)):
    tiles = get_tiles(patient_id, "3M", ctx)
    alerts: list[Alert] = []

    for tile in tiles:
        for lab in tile.labs:
            if lab.alert_color == "RED" and lab.value is not None:
                alerts.append(Alert(
                    severity="critical",
                    category=tile.tile_id,
                    message=f"{lab.name}: {lab.value} {lab.unit or ''}".strip(),
                    lab=lab.observation_description,
                    value=lab.value,
                    unit=lab.unit,
                ))
            elif lab.alert_color == "YELLOW" and lab.value is not None:
                alerts.append(Alert(
                    severity="warning",
                    category=tile.tile_id,
                    message=f"{lab.name}: {lab.value} {lab.unit or ''}".strip(),
                    lab=lab.observation_description,
                    value=lab.value,
                    unit=lab.unit,
                ))

    # Motor alerts
    motor_row = execute_one(
        "SELECT TRY_CAST(VALUE AS FLOAT) AS v FROM MOTOR_FUNCTION_TESTS "
        "WHERE PATIENT = %(pid)s AND ATTRIBUTE = '6MWT' ORDER BY OBSERVATION_DATE DESC LIMIT 1",
        {"pid": patient_id},
    )
    if motor_row and motor_row.get("v") and motor_row["v"] < 300:
        alerts.append(Alert(
            severity="critical",
            category="motor",
            message=f"⚠️ 6MWT = {motor_row['v']:.0f}m — HIGH RISK: loss of ambulation within 1 year",
            lab="6MWT",
            value=motor_row["v"],
            unit="m",
        ))

    return alerts


# ── APPOINTMENTS ────────────────────────────────────────────────────────────

@router.get("/{patient_id}/appointments", response_model=list[Appointment])
def get_appointments(patient_id: int, ctx: dict = Depends(verify_token)):
    rows = execute(
        """
        SELECT ID, PATIENT, DOCTOR, APPOINTMENT_DATE, APPOINTMENT_TIME,
               APPOINTMENT_TYPE, STATUS, LOCATION, NOTES
        FROM PATIENT_APPOINTMENTS
        WHERE PATIENT = %(pid)s AND DOCTOR = %(did)s
        ORDER BY APPOINTMENT_DATE DESC
        """,
        {"pid": patient_id, "did": ctx["doctor_id"]},
    )
    return [
        Appointment(
            id=row["id"],
            patient=row["patient"],
            doctor=row["doctor"],
            appointment_date=row["appointment_date"],
            appointment_time=row.get("appointment_time"),
            appointment_type=row.get("appointment_type"),
            status=row.get("status"),
            location=row.get("location"),
            notes=row.get("notes"),
        )
        for row in rows
    ]


@router.post("/{patient_id}/appointments", response_model=Appointment)
def create_appointment(
    patient_id: int,
    body: AppointmentCreate,
    ctx: dict = Depends(verify_token),
):
    from fastapi import HTTPException
    import snowflake.connector
    from db import get_conn

    conn = get_conn()
    cur = conn.cursor(snowflake.connector.DictCursor)
    try:
        cur.execute(
            """
            INSERT INTO PATIENT_APPOINTMENTS
                (PATIENT, DOCTOR, APPOINTMENT_DATE, APPOINTMENT_TIME,
                 APPOINTMENT_TYPE, STATUS, LOCATION, NOTES)
            VALUES (%(pid)s, %(did)s, %(date)s, %(time)s,
                    %(type)s, %(status)s, %(loc)s, %(notes)s)
            """,
            {
                "pid": patient_id,
                "did": ctx["doctor_id"],
                "date": body.appointment_date,
                "time": body.appointment_time,
                "type": body.appointment_type,
                "status": body.status,
                "loc": body.location,
                "notes": body.notes,
            },
        )
        cur.execute("SELECT LAST_INSERT_ID() AS id")
        new_id = cur.fetchone()["id"]
        conn.commit()
    finally:
        cur.close()

    return Appointment(
        id=new_id,
        patient=patient_id,
        doctor=ctx["doctor_id"],
        appointment_date=body.appointment_date,
        appointment_time=body.appointment_time,
        appointment_type=body.appointment_type,
        status=body.status,
        location=body.location,
        notes=body.notes,
    )
