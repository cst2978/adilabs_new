"""
DMD Clinical Intelligence Dashboard — FastAPI Application
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from auth import authenticate_doctor, create_token, verify_token
from models import LoginRequest, LoginResponse
from routes import patients, labs, motor, preferences

load_dotenv()

app = FastAPI(
    title="DMD Clinical Intelligence API",
    description="Backend API for the DMD Clinical Intelligence Dashboard",
    version="1.0.0",
)

# ── CORS ──────────────────────────────────────────────
_raw_origins = os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")
origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────
app.include_router(patients.router, prefix="/patients", tags=["patients"])
app.include_router(labs.router, tags=["labs"])
app.include_router(motor.router, tags=["motor"])
app.include_router(preferences.router, prefix="/preferences", tags=["preferences"])


# ── Auth endpoint ─────────────────────────────────────
@app.post("/auth/login", response_model=LoginResponse)
def login(req: LoginRequest):
    doctor = authenticate_doctor(req.email, req.password)
    token = create_token(doctor)
    return LoginResponse(
        token=token,
        doctor_id=doctor["id"],
        name=f"{doctor['first_name']} {doctor['last_name']}",
        job_title=doctor.get("job_title") or "",
    )


# ── Health check ──────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok"}
