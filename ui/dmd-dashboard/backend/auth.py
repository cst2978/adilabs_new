"""
JWT authentication against ENTERPRISE.DMD.DOCTOR_LIST.

DOCTOR_LIST has no PASSWORD column, so the API uses a simple demo scheme:
  - Any doctor in the table can log in with password "demo"
  - For production, add a HASHED_PASSWORD column and store bcrypt hashes
"""
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from dotenv import load_dotenv

from db import execute_one

load_dotenv()

JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "change-this-in-production")
JWT_ALGORITHM = os.environ.get("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_MINUTES = int(os.environ.get("JWT_EXPIRE_MINUTES", "480"))

DEMO_PASSWORD = "demo"

_bearer = HTTPBearer(auto_error=True)


def authenticate_doctor(email: str, password: str) -> dict[str, Any]:
    """
    Look up doctor by email and validate password.
    Returns doctor dict on success, raises HTTPException on failure.
    """
    if password != DEMO_PASSWORD:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    doctor = execute_one(
        "SELECT ID, FIRST_NAME, LAST_NAME, JOB_TITLE, EMAIL "
        "FROM DOCTOR_LIST WHERE LOWER(EMAIL) = LOWER(%(email)s) AND IS_ACTIVE = 'true'",
        {"email": email},
    )
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Doctor not found or inactive",
        )
    return doctor


def create_token(doctor: dict[str, Any]) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRE_MINUTES)
    payload = {
        "sub": str(doctor["id"]),
        "name": f"{doctor['first_name']} {doctor['last_name']}",
        "role": doctor.get("job_title", ""),
        "email": doctor.get("email", ""),
        "exp": expire,
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def verify_token(credentials: HTTPAuthorizationCredentials = Depends(_bearer)) -> dict[str, Any]:
    """FastAPI dependency: validates Bearer JWT and returns payload."""
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        doctor_id = payload.get("sub")
        if doctor_id is None:
            raise ValueError("Missing sub")
        return {
            "doctor_id": int(doctor_id),
            "name": payload.get("name", ""),
            "role": payload.get("role", ""),
        }
    except (JWTError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
