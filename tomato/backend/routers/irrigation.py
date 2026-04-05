"""
routers/irrigation.py
Irrigation control – valve commands, schedules, history.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/irrigation", tags=["Irrigation Control"])


# ── Valve control ─────────────────────────────────────────────

@router.post("/valve", response_model=schemas.ValveStateOut,
             summary="Open or close a valve")
def set_valve(
    cmd: schemas.ValveCommand,
    db: Session  = Depends(get_db),
    _user        = Depends(get_current_user),
):
    """
    Creates a new ValveState record. The ESP32 polls /ingest/device/{id}/command
    and picks up the latest state to physically open/close the valve.
    """
    device = db.query(models.Device).filter(
        models.Device.device_id == cmd.device_id
    ).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    state = models.ValveState(
        device_id = cmd.device_id,
        valve_id  = cmd.valve_id,
        status    = models.ValveStatus(cmd.action.value),
        opened_by = cmd.opened_by or _user.username,
    )
    db.add(state)
    db.commit()
    db.refresh(state)
    return state


@router.get("/valve/{device_id}", response_model=schemas.ValveStateOut,
            summary="Get current valve state for a device")
def get_valve_state(device_id: str, db: Session = Depends(get_db)):
    state = (
        db.query(models.ValveState)
        .filter(models.ValveState.device_id == device_id)
        .order_by(models.ValveState.timestamp.desc())
        .first()
    )
    if not state:
        raise HTTPException(status_code=404, detail="No valve state found")
    return state


@router.get("/valve/{device_id}/history", response_model=List[schemas.ValveStateOut],
            summary="Get valve history for a device")
def get_valve_history(device_id: str, limit: int = 50, db: Session = Depends(get_db)):
    return (
        db.query(models.ValveState)
        .filter(models.ValveState.device_id == device_id)
        .order_by(models.ValveState.timestamp.desc())
        .limit(limit)
        .all()
    )


# ── Schedules ─────────────────────────────────────────────────

@router.post("/schedule", response_model=schemas.ScheduleOut,
             summary="Create an irrigation schedule")
def create_schedule(
    data: schemas.ScheduleCreate,
    db: Session = Depends(get_db),
    _user       = Depends(get_current_user),
):
    schedule = models.IrrigationSchedule(**data.model_dump())
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    return schedule


@router.get("/schedule/{device_id}", response_model=List[schemas.ScheduleOut],
            summary="List schedules for a device")
def list_schedules(device_id: str, db: Session = Depends(get_db)):
    return (
        db.query(models.IrrigationSchedule)
        .filter(models.IrrigationSchedule.device_id == device_id)
        .all()
    )


@router.delete("/schedule/{schedule_id}", summary="Delete a schedule")
def delete_schedule(
    schedule_id: int,
    db: Session = Depends(get_db),
    _user       = Depends(get_current_user),
):
    sch = db.query(models.IrrigationSchedule).filter(
        models.IrrigationSchedule.id == schedule_id
    ).first()
    if not sch:
        raise HTTPException(status_code=404, detail="Schedule not found")
    db.delete(sch)
    db.commit()
    return {"detail": "Schedule deleted"}
