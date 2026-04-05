"""
routers/ingestion.py
Data Ingestion API – ESP32 posts sensor readings here.
Route: POST /ingest/sensor
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime

from database import get_db
import models, schemas
from services import advisory_service

router = APIRouter(prefix="/ingest", tags=["Data Ingestion"])


def _update_device_last_seen(db: Session, device_id: str):
    device = db.query(models.Device).filter(models.Device.device_id == device_id).first()
    if device:
        device.last_seen = datetime.utcnow()
        db.commit()


@router.post("/sensor", response_model=dict, summary="Receive sensor data from ESP32")
def ingest_sensor(
    payload: schemas.SensorPayload,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """
    The ESP32 edge device POSTs to this endpoint every N seconds.
    Stores the reading, then triggers AI analysis in the background.
    """
    # Auto-register device on first contact
    device = db.query(models.Device).filter(
        models.Device.device_id == payload.device_id
    ).first()

    if not device:
        device = models.Device(
            device_id = payload.device_id,
            name      = f"ESP32 – {payload.device_id}",
            last_seen = datetime.utcnow(),
        )
        db.add(device)
        db.commit()

    # Persist reading
    reading = models.SensorReading(
        device_id     = payload.device_id,
        soil_moisture = payload.soil_moisture,
        ph_level      = payload.ph_level,
        temperature   = payload.temperature,
        humidity      = payload.humidity,
    )
    db.add(reading)
    _update_device_last_seen(db, payload.device_id)
    db.commit()
    db.refresh(reading)

    # Run AI advisory engine in background (non-blocking)
    background_tasks.add_task(
        advisory_service.run_full_analysis,
        db, payload.device_id, payload.soil_moisture, payload.ph_level,
    )

    # Handle auto-irrigation
    decision = advisory_service.should_auto_irrigate(payload.soil_moisture, payload.ph_level)

    return {
        "status"          : "ok",
        "reading_id"      : reading.id,
        "device_id"       : payload.device_id,
        "auto_irrigation" : decision,
        "message"         : "Reading stored. Advisory analysis running.",
    }


@router.post("/device/register", response_model=schemas.DeviceOut,
             summary="Manually register an ESP32 device")
def register_device(payload: schemas.DeviceRegister, db: Session = Depends(get_db)):
    existing = db.query(models.Device).filter(
        models.Device.device_id == payload.device_id
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Device already registered")

    device = models.Device(**payload.model_dump())
    db.add(device)
    db.commit()
    db.refresh(device)
    return device


@router.get("/device/{device_id}/command", response_model=dict,
            summary="ESP32 polls this for pending valve commands")
def get_pending_command(device_id: str, db: Session = Depends(get_db)):
    """
    The ESP32 polls this endpoint to receive valve open/close commands.
    Returns the most recent valve state for this device.
    """
    latest_state = (
        db.query(models.ValveState)
        .filter(models.ValveState.device_id == device_id)
        .order_by(models.ValveState.timestamp.desc())
        .first()
    )
    if not latest_state:
        return {"device_id": device_id, "valve_id": "valve_1",
                "action": "closed", "source": "default"}

    return {
        "device_id": device_id,
        "valve_id" : latest_state.valve_id,
        "action"   : latest_state.status.value,
        "source"   : latest_state.opened_by or "unknown",
    }
