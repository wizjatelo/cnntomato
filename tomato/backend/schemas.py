"""
schemas.py – Pydantic v2 request / response models
"""
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ── Enums ────────────────────────────────────────────────────

class AlertSeverity(str, Enum):
    INFO     = "info"
    WARNING  = "warning"
    CRITICAL = "critical"

class ValveStatus(str, Enum):
    OPEN   = "open"
    CLOSED = "closed"

class IrrigationMode(str, Enum):
    ON   = "on"
    OFF  = "off"
    AUTO = "auto"


# ── Device ───────────────────────────────────────────────────

class DeviceRegister(BaseModel):
    device_id : str
    name      : Optional[str] = None
    location  : Optional[str] = None

class DeviceOut(BaseModel):
    id        : int
    device_id : str
    name      : Optional[str]
    location  : Optional[str]
    is_active : bool
    last_seen : Optional[datetime]

    class Config:
        from_attributes = True


# ── Sensor Reading (ESP32 → Backend) ─────────────────────────

class SensorPayload(BaseModel):
    """Payload sent by the ESP32 to /ingest/sensor"""
    device_id     : str
    soil_moisture : float = Field(..., ge=0, le=100,  description="Soil moisture %")
    ph_level      : float = Field(..., ge=0, le=14,   description="pH value")
    temperature   : Optional[float] = Field(None, description="°C")
    humidity      : Optional[float] = Field(None, ge=0, le=100)

class SensorReadingOut(BaseModel):
    id            : int
    device_id     : str
    soil_moisture : float
    ph_level      : float
    temperature   : Optional[float]
    humidity      : Optional[float]
    timestamp     : datetime

    class Config:
        from_attributes = True


# ── Valve / Irrigation Control ────────────────────────────────

class ValveCommand(BaseModel):
    """Sent by backend → ESP32 (or stored for polling)"""
    device_id : str
    valve_id  : str = "valve_1"
    action    : ValveStatus
    opened_by : str = "manual"

class ValveStateOut(BaseModel):
    id        : int
    device_id : str
    valve_id  : str
    status    : str
    opened_by : Optional[str]
    timestamp : datetime

    class Config:
        from_attributes = True

class ScheduleCreate(BaseModel):
    device_id    : str
    valve_id     : str = "valve_1"
    cron_expr    : str = Field(..., example="0 6 * * *")
    duration_mins: int = Field(30, ge=1, le=240)

class ScheduleOut(ScheduleCreate):
    id        : int
    is_active : bool
    created_at: datetime

    class Config:
        from_attributes = True


# ── Alerts ───────────────────────────────────────────────────

class AlertOut(BaseModel):
    id         : int
    device_id  : Optional[str]
    title      : str
    message    : str
    severity   : str
    is_read    : bool
    created_at : datetime

    class Config:
        from_attributes = True


# ── Recommendations ──────────────────────────────────────────

class RecommendationOut(BaseModel):
    id          : int
    device_id   : Optional[str]
    category    : Optional[str]
    title       : str
    detail      : Optional[str]
    confidence  : Optional[float]
    is_applied  : bool
    created_at  : datetime

    class Config:
        from_attributes = True


# ── Analytics / Dashboard ─────────────────────────────────────

class AnalyticsSummary(BaseModel):
    device_id          : str
    avg_moisture       : Optional[float]
    avg_ph             : Optional[float]
    min_moisture       : Optional[float]
    max_moisture       : Optional[float]
    total_readings     : int
    latest_reading     : Optional[SensorReadingOut]
    irrigation_events  : int

class DashboardStats(BaseModel):
    total_devices      : int
    active_devices     : int
    unread_alerts      : int
    open_valves        : int
    latest_readings    : List[SensorReadingOut]


# ── Reports ──────────────────────────────────────────────────

class ReportOut(BaseModel):
    id           : int
    device_id    : Optional[str]
    period_start : Optional[datetime]
    period_end   : Optional[datetime]
    report_type  : Optional[str]
    summary      : Optional[str]
    created_at   : datetime

    class Config:
        from_attributes = True


# ── Users / Auth ──────────────────────────────────────────────

class UserCreate(BaseModel):
    username : str
    email    : str
    password : str

class UserOut(BaseModel):
    id       : int
    username : str
    email    : str
    is_admin : bool

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token : str
    token_type   : str = "bearer"
