"""
routers/analytics.py
Irrigation Monitoring & Analytics endpoints.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List

from database import get_db
import schemas
from services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Monitoring & Analytics"])


@router.get("/dashboard", summary="Farmer dashboard stats")
def dashboard(db: Session = Depends(get_db)):
    return analytics_service.get_dashboard_stats(db)


@router.get("/summary/{device_id}", summary="Analytics summary for a device")
def device_summary(
    device_id : str,
    hours     : int = Query(24, ge=1, le=720),
    db        : Session = Depends(get_db),
):
    return analytics_service.get_analytics_summary(db, device_id, hours)


@router.get("/timeseries/{device_id}", summary="Time-series sensor data for charting")
def time_series(
    device_id : str,
    hours     : int = Query(24, ge=1, le=720),
    db        : Session = Depends(get_db),
):
    return analytics_service.get_time_series(db, device_id, hours)


@router.get("/readings/{device_id}", response_model=List[schemas.SensorReadingOut],
            summary="Raw sensor readings for a device")
def get_readings(
    device_id : str,
    limit     : int = Query(100, ge=1, le=1000),
    db        : Session = Depends(get_db),
):
    from models import SensorReading
    return (
        db.query(SensorReading)
        .filter(SensorReading.device_id == device_id)
        .order_by(SensorReading.timestamp.desc())
        .limit(limit)
        .all()
    )
