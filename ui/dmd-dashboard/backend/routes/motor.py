"""
Motor function test routes.
"""
from fastapi import APIRouter, Depends
from auth import verify_token
from db import execute, execute_one
from models import MotorTest, MotorSummary

router = APIRouter()


@router.get("/patients/{patient_id}/motor", response_model=MotorSummary)
def get_motor(patient_id: int, ctx: dict = Depends(verify_token)):
    rows = execute(
        """
        SELECT OBSERVATION_DATE, ATTRIBUTE, VALUE,
               VALUE1_DATA, VALUE1_UNIT, VALUE2_DATA, VALUE2_UNIT,
               TRY_CAST(VALUE AS FLOAT) AS NUMERIC_VALUE
        FROM MOTOR_FUNCTION_TESTS
        WHERE PATIENT = %(pid)s
        ORDER BY OBSERVATION_DATE DESC
        LIMIT 200
        """,
        {"pid": patient_id},
    )

    tests = [MotorTest(**row) for row in rows]

    def _latest(attr: str) -> float | None:
        for t in tests:
            if t.attribute == attr and t.numeric_value is not None:
                return t.numeric_value
        return None

    def _prev(attr: str) -> float | None:
        found = False
        for t in tests:
            if t.attribute == attr and t.numeric_value is not None:
                if found:
                    return t.numeric_value
                found = True
        return None

    nsaa = _latest("NSAA")
    sixmwt = _latest("6MWT")
    gowers = _latest("Gowers")
    nsaa_prev = _prev("NSAA")
    sixmwt_prev = _prev("6MWT")

    return MotorSummary(
        latest_nsaa=nsaa,
        latest_6mwt=sixmwt,
        latest_gowers=gowers,
        nsaa_change=(nsaa - nsaa_prev) if nsaa is not None and nsaa_prev is not None else None,
        sixmwt_change=(sixmwt - sixmwt_prev) if sixmwt is not None and sixmwt_prev is not None else None,
        history=tests[:50],
    )
