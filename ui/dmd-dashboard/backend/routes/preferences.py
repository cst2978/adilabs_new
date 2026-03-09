"""
Doctor biomarker preference storage (in-memory; replace with DB in production).
"""
from fastapi import APIRouter, Depends
from auth import verify_token
from models import BiomarkerPreference, SavePreferenceRequest

router = APIRouter()

# In-memory store: doctor_id → list of selected observation_descriptions
_prefs: dict[int, list[str]] = {}

DEFAULT_SELECTED = [
    "CK SerPl-cCnc",
    "AST SerPl-cCnc",
    "ALT SerPl-cCnc",
    "Troponin I SerPl-mCnc",
    "25-hydroxyvitamin D3 SerPl-mCnc",
    "Hemoglobin A1c/Hemoglobin.total Bld",
    "GGT SerPl-cCnc",
    "Bilirubin SerPl-mCnc",
    "Hemoglobin Bld-mCnc",
    "Platelets # Bld",
]


@router.get("/biomarkers", response_model=BiomarkerPreference)
def get_biomarker_prefs(ctx: dict = Depends(verify_token)):
    selected = _prefs.get(ctx["doctor_id"], DEFAULT_SELECTED)
    return BiomarkerPreference(selected=selected)


@router.post("/biomarkers", response_model=BiomarkerPreference)
def save_biomarker_prefs(req: SavePreferenceRequest, ctx: dict = Depends(verify_token)):
    _prefs[ctx["doctor_id"]] = req.selected
    return BiomarkerPreference(selected=req.selected)
