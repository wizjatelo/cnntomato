"""
models.py – All ORM models matching the architecture diagram
"""
from sqlalchemy import (
    Column, Integer, Float, String, Boolean,
    DateTime, Text, ForeignKey, Enum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from database import Base


# ─────────────────────────────────────────────────────────────
# ENUMS
# ─────────────────────────────────────────────────────────────

class AlertSeverity(str, enum.Enum):
    INFO    = "info"
    WARNING = "warning"
    CRITICAL = "critical"

class IrrigationStatus(str, enum.Enum):
    ON  = "on"
    OFF = "off"
    AUTO = "auto"

class ValveStatus(str, enum.Enum):
    OPEN   = "open"
    CLOSED = "closed"


# ─────────────────────────────────────────────────────────────
# DEVICES  (ESP32 edge nodes)
# ─────────────────────────────────────────────────────────────

class Device(Base):
    __tablename__ = "devices"

    id          = Column(Integer, primary_key=True, index=True)
    device_id   = Column(String(64), unique=True, index=True, nullable=False)
    name        = Column(String(128))
    location    = Column(String(256))
    is_active   = Column(Boolean, default=True)
    last_seen   = Column(DateTime(timezone=True))
    created_at  = Column(DateTime(timezone=True), server_default=func.now())

    readings    = relationship("SensorReading", back_populates="device")
    valves      = relationship("ValveState",    back_populates="device")


# ─────────────────────────────────────────────────────────────
# SENSOR READINGS  (soil moisture + pH from ESP32)
# ─────────────────────────────────────────────────────────────

class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id             = Column(Integer, primary_key=True, index=True)
    device_id      = Column(String(64), ForeignKey("devices.device_id"), nullable=False)
    soil_moisture  = Column(Float, nullable=False)   # % (0–100)
    ph_level       = Column(Float, nullable=False)   # 0–14
    temperature    = Column(Float)                   # °C (optional)
    humidity       = Column(Float)                   # % (optional)
    timestamp      = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    device         = relationship("Device", back_populates="readings")


# ─────────────────────────────────────────────────────────────
# VALVE STATE  (irrigation control)
# ─────────────────────────────────────────────────────────────

class ValveState(Base):
    __tablename__ = "valve_states"

    id             = Column(Integer, primary_key=True, index=True)
    device_id      = Column(String(64), ForeignKey("devices.device_id"), nullable=False)
    valve_id       = Column(String(64), default="valve_1")
    status         = Column(Enum(ValveStatus), default=ValveStatus.CLOSED)
    opened_by      = Column(String(64))              # "auto" | "manual" | user name
    timestamp      = Column(DateTime(timezone=True), server_default=func.now())

    device         = relationship("Device", back_populates="valves")


# ─────────────────────────────────────────────────────────────
# IRRIGATION SCHEDULE
# ─────────────────────────────────────────────────────────────

class IrrigationSchedule(Base):
    __tablename__ = "irrigation_schedules"

    id             = Column(Integer, primary_key=True, index=True)
    device_id      = Column(String(64), ForeignKey("devices.device_id"), nullable=False)
    valve_id       = Column(String(64), default="valve_1")
    cron_expr      = Column(String(128))             # cron-style schedule
    duration_mins  = Column(Integer, default=30)
    is_active      = Column(Boolean, default=True)
    created_at     = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────────────────────
# ALERTS & NOTIFICATIONS
# ─────────────────────────────────────────────────────────────

class Alert(Base):
    __tablename__ = "alerts"

    id          = Column(Integer, primary_key=True, index=True)
    device_id   = Column(String(64), ForeignKey("devices.device_id"), nullable=True)
    title       = Column(String(256), nullable=False)
    message     = Column(Text, nullable=False)
    severity    = Column(Enum(AlertSeverity), default=AlertSeverity.INFO)
    is_read     = Column(Boolean, default=False)
    created_at  = Column(DateTime(timezone=True), server_default=func.now(), index=True)


# ─────────────────────────────────────────────────────────────
# AI ADVISORY ENGINE – recommendations stored in DB
# ─────────────────────────────────────────────────────────────

class Recommendation(Base):
    __tablename__ = "recommendations"

    id            = Column(Integer, primary_key=True, index=True)
    device_id     = Column(String(64), ForeignKey("devices.device_id"), nullable=True)
    category      = Column(String(64))       # irrigation | ph | disease | general
    title         = Column(String(256), nullable=False)
    detail        = Column(Text)
    confidence    = Column(Float)            # 0–1
    is_applied    = Column(Boolean, default=False)
    created_at    = Column(DateTime(timezone=True), server_default=func.now(), index=True)


# ─────────────────────────────────────────────────────────────
# REPORTS
# ─────────────────────────────────────────────────────────────

class Report(Base):
    __tablename__ = "reports"

    id           = Column(Integer, primary_key=True, index=True)
    device_id    = Column(String(64), ForeignKey("devices.device_id"), nullable=True)
    period_start = Column(DateTime(timezone=True))
    period_end   = Column(DateTime(timezone=True))
    report_type  = Column(String(64))        # daily | weekly | monthly
    summary      = Column(Text)
    data_json    = Column(Text)              # JSON payload of aggregated metrics
    created_at   = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────────────────────
# USERS  (for the farmer dashboard / notifications)
# ─────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, index=True)
    username      = Column(String(64), unique=True, index=True)
    email         = Column(String(128), unique=True, index=True)
    hashed_pw     = Column(String(256))
    is_admin      = Column(Boolean, default=False)
    notify_email  = Column(Boolean, default=True)
    notify_sms    = Column(Boolean, default=False)
    phone_number  = Column(String(32))
    created_at    = Column(DateTime(timezone=True), server_default=func.now())
