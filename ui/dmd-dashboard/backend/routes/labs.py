"""
Lab results and trend routes + biomarker catalog.
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query

from auth import verify_token
from db import execute
from models import LabResult, TrendPoint, BiomarkerGroup, BiomarkerEntry

router = APIRouter()

# ── Static biomarker catalog ───────────────────────────────────────────────

BIOMARKER_CATALOG: list[BiomarkerGroup] = [
    BiomarkerGroup(category="MUSCLE", biomarkers=[
        BiomarkerEntry(observation_description="CK SerPl-cCnc", category="MUSCLE", default_selected=True),
        BiomarkerEntry(observation_description="AST SerPl-cCnc", category="MUSCLE", default_selected=True),
        BiomarkerEntry(observation_description="ALT SerPl-cCnc", category="MUSCLE", default_selected=True),
        BiomarkerEntry(observation_description="GGT SerPl-cCnc", category="MUSCLE", default_selected=False),
        BiomarkerEntry(observation_description="Lactic Acid Bld-sCnc", category="MUSCLE", default_selected=False),
    ]),
    BiomarkerGroup(category="CARDIAC", biomarkers=[
        BiomarkerEntry(observation_description="Troponin I SerPl-mCnc", category="CARDIAC", default_selected=True),
        BiomarkerEntry(observation_description="Natriuretic peptide B SerPl", category="CARDIAC", default_selected=True),
        BiomarkerEntry(observation_description="Cholesterol SerPl-mCnc", category="CARDIAC", default_selected=False),
        BiomarkerEntry(observation_description="LDL SerPl-mCnc", category="CARDIAC", default_selected=False),
        BiomarkerEntry(observation_description="HDL SerPl-mCnc", category="CARDIAC", default_selected=False),
        BiomarkerEntry(observation_description="Triglycerides SerPl-mCnc", category="CARDIAC", default_selected=False),
    ]),
    BiomarkerGroup(category="BONE", biomarkers=[
        BiomarkerEntry(observation_description="25-hydroxyvitamin D3 SerPl-mCnc", category="BONE", default_selected=True),
        BiomarkerEntry(observation_description="Calcium SerPl-mCnc", category="BONE", default_selected=False),
        BiomarkerEntry(observation_description="Parathyrin SerPl-mCnc", category="BONE", default_selected=False),
        BiomarkerEntry(observation_description="b-CrossLaps Ser", category="BONE", default_selected=False),
        BiomarkerEntry(observation_description="Phosphate SerPl-mCnc", category="BONE", default_selected=False),
        BiomarkerEntry(observation_description="ALP SerPl-cCnc", category="BONE", default_selected=False),
    ]),
    BiomarkerGroup(category="STEROID FX", biomarkers=[
        BiomarkerEntry(observation_description="Hemoglobin A1c/Hemoglobin.total Bld", category="STEROID FX", default_selected=True),
        BiomarkerEntry(observation_description="Insulin SerPl-mCnc", category="STEROID FX", default_selected=False),
        BiomarkerEntry(observation_description="Glucose SerPl-mCnc", category="STEROID FX", default_selected=False),
        BiomarkerEntry(observation_description="Testosterone SerPl-mCnc", category="STEROID FX", default_selected=False),
        BiomarkerEntry(observation_description="Follitropin SerPl-mCnc", category="STEROID FX", default_selected=False),
    ]),
    BiomarkerGroup(category="ORGAN SAFETY", biomarkers=[
        BiomarkerEntry(observation_description="GGT SerPl-cCnc", category="ORGAN SAFETY", default_selected=True),
        BiomarkerEntry(observation_description="Bilirubin SerPl-mCnc", category="ORGAN SAFETY", default_selected=True),
        BiomarkerEntry(observation_description="Albumin SerPl-mCnc", category="ORGAN SAFETY", default_selected=False),
        BiomarkerEntry(observation_description="Cystatin C SerPl-mCnc", category="ORGAN SAFETY", default_selected=False),
        BiomarkerEntry(observation_description="Creatinine SerPl-mCnc", category="ORGAN SAFETY", default_selected=False),
        BiomarkerEntry(observation_description="Urea nitrogen SerPl-mCnc", category="ORGAN SAFETY", default_selected=False),
    ]),
    BiomarkerGroup(category="GENERAL", biomarkers=[
        BiomarkerEntry(observation_description="Leukocytes # Bld", category="GENERAL", default_selected=True),
        BiomarkerEntry(observation_description="Hemoglobin Bld-mCnc", category="GENERAL", default_selected=True),
        BiomarkerEntry(observation_description="Platelets # Bld", category="GENERAL", default_selected=True),
        BiomarkerEntry(observation_description="Thyrotropin SerPl-mCnc", category="GENERAL", default_selected=False),
        BiomarkerEntry(observation_description="Vitamin B12 SerPl-mCnc", category="GENERAL", default_selected=False),
        BiomarkerEntry(observation_description="Magnesium SerPl-mCnc", category="GENERAL", default_selected=False),
    ]),
    BiomarkerGroup(category="GT-SPECIFIC", biomarkers=[
        BiomarkerEntry(observation_description="AAV Vector DNA", category="GT-SPECIFIC", is_gt_specific=True, default_selected=True),
        BiomarkerEntry(observation_description="T-cell Response", category="GT-SPECIFIC", is_gt_specific=True, default_selected=True),
        BiomarkerEntry(observation_description="AAV Antibody Titer", category="GT-SPECIFIC", is_gt_specific=True, default_selected=False),
        BiomarkerEntry(observation_description="Dystrophin Expression", category="GT-SPECIFIC", is_gt_specific=True, default_selected=True),
    ]),
]


# ── Routes ─────────────────────────────────────────────────────────────────

@router.get("/patients/{patient_id}/labs", response_model=list[LabResult])
def get_labs(
    patient_id: int,
    time_range: str = Query("3M"),
    codes: Optional[str] = Query(None, description="Comma-separated OBSERVATION_CODE values"),
    ctx: dict = Depends(verify_token),
):
    months_map = {"1W": 0, "1M": 1, "3M": 3, "6M": 6, "1Y": 12}
    months = months_map.get(time_range, 3)
    days_clause = "DATEADD('day', -7, CURRENT_DATE())" if time_range == "1W" else f"DATEADD('month', -{months}, CURRENT_DATE())"

    code_filter = ""
    params: dict = {"pid": patient_id}
    if codes:
        code_list = [c.strip() for c in codes.split(",")]
        placeholders = ", ".join(f"%(code_{i})s" for i in range(len(code_list)))
        for i, c in enumerate(code_list):
            params[f"code_{i}"] = c
        code_filter = f"AND r.OBSERVATION_CODE IN ({placeholders})"

    rows = execute(
        f"""
        SELECT r.ID, r.LAB_ORDER, r.OBSERVATION_CODE, r.OBSERVATION_DESCRIPTION,
               r.VALUE, TRY_CAST(r.VALUE AS FLOAT) AS NUMERIC_VALUE,
               r.UNIT, r.NORMAL_RANGE, r.ABNORMAL_STATUS, r.IS_ABNORMAL,
               o.TIMESTAMP
        FROM LAB_RESULTS r
        JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
        WHERE o.PATIENT = %(pid)s
          AND o.TIMESTAMP >= {days_clause}
          {code_filter}
        ORDER BY o.TIMESTAMP DESC
        LIMIT 500
        """,
        params,
    )
    return [LabResult(**row) for row in rows]


@router.get("/patients/{patient_id}/trends", response_model=list[TrendPoint])
def get_trends(
    patient_id: int,
    time_range: str = Query("3M"),
    descriptions: Optional[str] = Query(None, description="Comma-separated OBSERVATION_DESCRIPTION values"),
    ctx: dict = Depends(verify_token),
):
    months_map = {"1W": 0, "1M": 1, "3M": 3, "6M": 6, "1Y": 12}
    months = months_map.get(time_range, 3)
    days_clause = "DATEADD('day', -7, CURRENT_DATE())" if time_range == "1W" else f"DATEADD('month', -{months}, CURRENT_DATE())"

    desc_filter = ""
    params: dict = {"pid": patient_id}
    if descriptions:
        desc_list = [d.strip() for d in descriptions.split(",")]
        placeholders = ", ".join(f"%(desc_{i})s" for i in range(len(desc_list)))
        for i, d in enumerate(desc_list):
            params[f"desc_{i}"] = d
        desc_filter = f"AND r.OBSERVATION_DESCRIPTION IN ({placeholders})"

    rows = execute(
        f"""
        SELECT o.TIMESTAMP::DATE AS test_date,
               r.OBSERVATION_DESCRIPTION AS test_name,
               TRY_CAST(r.VALUE AS FLOAT) AS numeric_value,
               r.UNIT, r.NORMAL_RANGE, r.ABNORMAL_STATUS
        FROM LAB_RESULTS r
        JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
        WHERE o.PATIENT = %(pid)s
          AND o.TIMESTAMP >= {days_clause}
          {desc_filter}
        ORDER BY o.TIMESTAMP
        """,
        params,
    )
    return [TrendPoint(**row) for row in rows]


@router.get("/biomarkers/catalog", response_model=list[BiomarkerGroup])
def get_biomarker_catalog(_ctx: dict = Depends(verify_token)):
    return BIOMARKER_CATALOG
