"""
Pydantic v2 request/response models for the DMD API.
Column names mirror ENTERPRISE.DMD schema (lowercase after normalization).
"""
from __future__ import annotations
from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


# ──────────────────────────────────────────────────────
#  Auth
# ──────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    token: str
    doctor_id: int
    name: str
    job_title: str


# ──────────────────────────────────────────────────────
#  Patient
# ──────────────────────────────────────────────────────

class PatientSummary(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: int
    chart_id: Optional[str] = None
    first_name: str
    last_name: str
    date_of_birth: Optional[date] = None
    age: Optional[int] = None
    cohort: Optional[str] = None
    gene_therapy_product: Optional[str] = None
    steroid_regimen: Optional[str] = None
    ambulatory_status: Optional[str] = None
    patient_status: Optional[str] = None
    # Derived KPIs
    latest_ck: Optional[float] = None
    latest_nsaa: Optional[float] = None
    latest_6mwt: Optional[float] = None
    risk_level: Optional[str] = None  # "High Risk" | "Moderate" | "Stable"
    # Next upcoming appointment
    next_appointment_date: Optional[date] = None
    next_appointment_time: Optional[str] = None
    next_appointment_type: Optional[str] = None


class PatientDetail(PatientSummary):
    doctor: Optional[int] = None
    gender: Optional[str] = None
    race: Optional[str] = None
    middle_name: Optional[str] = None
    nick_name: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    gene_therapy_start_date: Optional[date] = None
    gene_therapy_week: Optional[int] = None
    notes: Optional[str] = None


# ──────────────────────────────────────────────────────
#  Lab Results
# ──────────────────────────────────────────────────────

class LabResult(BaseModel):
    id: int
    lab_order: int
    observation_code: Optional[str] = None
    observation_description: Optional[str] = None
    value: Optional[str] = None
    numeric_value: Optional[float] = None
    unit: Optional[str] = None
    normal_range: Optional[str] = None
    abnormal_status: Optional[str] = None
    is_abnormal: Optional[str] = None
    timestamp: Optional[datetime] = None


class TrendPoint(BaseModel):
    test_date: date
    test_name: str
    numeric_value: Optional[float] = None
    unit: Optional[str] = None
    normal_range: Optional[str] = None
    abnormal_status: Optional[str] = None


# ──────────────────────────────────────────────────────
#  Clinical Tiles
# ──────────────────────────────────────────────────────

class TileLabValue(BaseModel):
    name: str
    observation_description: str
    value: Optional[float] = None
    unit: Optional[str] = None
    normal_range: Optional[str] = None
    abnormal_status: Optional[str] = None
    is_abnormal: bool = False
    timestamp: Optional[datetime] = None
    # Computed by backend
    alert_color: str = "GREEN"   # "GREEN" | "YELLOW" | "RED"
    alert_label: str = ""
    trend_direction: Optional[str] = None  # "up" | "down" | "stable"
    pct_change: Optional[float] = None


class TileData(BaseModel):
    tile_id: str  # muscle | cardiac | bone | steroid | organ | general
    title: str
    icon: str
    color: str
    overall_status: str  # "GREEN" | "YELLOW" | "RED"
    alert_text: str
    labs: list[TileLabValue]


# ──────────────────────────────────────────────────────
#  Motor Function Tests
# ──────────────────────────────────────────────────────

class MotorTest(BaseModel):
    observation_date: date
    attribute: str
    value: Optional[str] = None
    value1_data: Optional[str] = None
    value1_unit: Optional[str] = None
    value2_data: Optional[str] = None
    value2_unit: Optional[str] = None
    numeric_value: Optional[float] = None


class MotorSummary(BaseModel):
    latest_nsaa: Optional[float] = None
    latest_6mwt: Optional[float] = None
    latest_gowers: Optional[float] = None
    nsaa_change: Optional[float] = None   # vs 6 months ago
    sixmwt_change: Optional[float] = None
    history: list[MotorTest] = []


# ──────────────────────────────────────────────────────
#  Alerts
# ──────────────────────────────────────────────────────

class Alert(BaseModel):
    severity: str   # "critical" | "warning" | "info"
    category: str   # "muscle" | "cardiac" | "bone" etc.
    message: str
    lab: Optional[str] = None
    value: Optional[float] = None
    unit: Optional[str] = None


# ──────────────────────────────────────────────────────
#  Biomarker Catalog
# ──────────────────────────────────────────────────────

# ──────────────────────────────────────────────────────
#  Appointments
# ──────────────────────────────────────────────────────

class Appointment(BaseModel):
    id: int
    patient: int
    doctor: int
    appointment_date: date
    appointment_time: Optional[str] = None   # "HH:MM" string
    appointment_type: Optional[str] = None
    status: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None


class AppointmentCreate(BaseModel):
    appointment_date: date
    appointment_time: Optional[str] = None
    appointment_type: Optional[str] = None
    status: str = "Scheduled"
    location: Optional[str] = None
    notes: Optional[str] = None


class BiomarkerEntry(BaseModel):
    observation_description: str
    observation_code: Optional[str] = None
    category: str
    is_gt_specific: bool = False
    default_selected: bool = True


class BiomarkerGroup(BaseModel):
    category: str
    biomarkers: list[BiomarkerEntry]


# ──────────────────────────────────────────────────────
#  Preferences
# ──────────────────────────────────────────────────────

class BiomarkerPreference(BaseModel):
    selected: list[str]  # list of observation_description strings


class SavePreferenceRequest(BaseModel):
    selected: list[str]
