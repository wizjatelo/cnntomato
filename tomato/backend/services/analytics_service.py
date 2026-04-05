"""
services/analytics_service.py
Irrigation Monitoring & Analytics – aggregations, stats, trend data.
"""
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta
from typing import Optional
import json

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import models


def get_latest_reading(db: Session, device_id: str) -> Optional[models.SensorReading]:
    return (
        db.query(models.SensorReading)
        .filter(models.SensorReading.device_id == device_id)
        .order_by(desc(models.SensorReading.timestamp))
        .first()
    )


def get_analytics_summary(db: Session, device_id: str, hours: int = 24) -> dict:
    cutoff = datetime.utcnow() - timedelta(hours=hours)
    rows = (
        db.query(models.SensorReading)
        .filter(
            models.SensorReading.device_id == device_id,
            models.SensorReading.timestamp >= cutoff,
        )
        .all()
    )

    if not rows:
        return {"device_id": device_id, "total_readings": 0,
                "message": "No readings in selected window"}

    moistures = [r.soil_moisture for r in rows]
    phs       = [r.ph_level      for r in rows]

    # Count irrigation ON events in window
    irr_events = (
        db.query(models.ValveState)
        .filter(
            models.ValveState.device_id == device_id,
            models.ValveState.status    == models.ValveStatus.OPEN,
            models.ValveState.timestamp >= cutoff,
        )
        .count()
    )

    return {
        "device_id"        : device_id,
        "window_hours"     : hours,
        "total_readings"   : len(rows),
        "avg_moisture"     : round(sum(moistures) / len(moistures), 2),
        "min_moisture"     : round(min(moistures), 2),
        "max_moisture"     : round(max(moistures), 2),
        "avg_ph"           : round(sum(phs) / len(phs), 2),
        "min_ph"           : round(min(phs), 2),
        "max_ph"           : round(max(phs), 2),
        "irrigation_events": irr_events,
        "latest_reading"   : {
            "soil_moisture" : rows[-1].soil_moisture,
            "ph_level"      : rows[-1].ph_level,
            "timestamp"     : rows[-1].timestamp.isoformat(),
        },
    }


def get_time_series(db: Session, device_id: str, hours: int = 24) -> list:
    """Returns list of {timestamp, moisture, ph} dicts for charting."""
    cutoff = datetime.utcnow() - timedelta(hours=hours)
    rows = (
        db.query(models.SensorReading)
        .filter(
            models.SensorReading.device_id == device_id,
            models.SensorReading.timestamp >= cutoff,
        )
        .order_by(models.SensorReading.timestamp.asc())
        .all()
    )
    return [
        {
            "timestamp"     : r.timestamp.isoformat(),
            "soil_moisture" : r.soil_moisture,
            "ph_level"      : r.ph_level,
            "temperature"   : r.temperature,
            "humidity"      : r.humidity,
        }
        for r in rows
    ]


def get_dashboard_stats(db: Session) -> dict:
    """Aggregate stats for the farmer dashboard landing page."""
    total_devices  = db.query(models.Device).count()
    active_devices = db.query(models.Device).filter(models.Device.is_active == True).count()
    unread_alerts  = db.query(models.Alert).filter(models.Alert.is_read == False).count()
    open_valves    = (
        db.query(models.ValveState)
        .filter(models.ValveState.status == models.ValveStatus.OPEN)
        .count()
    )

    # Latest reading per device
    latest = []
    devices = db.query(models.Device).filter(models.Device.is_active == True).all()
    for dev in devices:
        r = get_latest_reading(db, dev.device_id)
        if r:
            latest.append({
                "device_id"     : dev.device_id,
                "device_name"   : dev.name,
                "soil_moisture" : r.soil_moisture,
                "ph_level"      : r.ph_level,
                "timestamp"     : r.timestamp.isoformat(),
            })

    return {
        "total_devices"  : total_devices,
        "active_devices" : active_devices,
        "unread_alerts"  : unread_alerts,
        "open_valves"    : open_valves,
        "latest_readings": latest,
    }


def generate_report(db: Session, device_id: str, report_type: str = "daily") -> models.Report:
    """Create and persist a summary report for a device."""
    hours_map = {"daily": 24, "weekly": 168, "monthly": 720}
    hours     = hours_map.get(report_type, 24)
    now       = datetime.utcnow()
    cutoff    = now - timedelta(hours=hours)

    summary_data = get_analytics_summary(db, device_id, hours)

    report = models.Report(
        device_id    = device_id,
        period_start = cutoff,
        period_end   = now,
        report_type  = report_type,
        summary      = (
            f"{report_type.capitalize()} report for {device_id}. "
            f"Avg moisture: {summary_data.get('avg_moisture', 'N/A')}%, "
            f"Avg pH: {summary_data.get('avg_ph', 'N/A')}, "
            f"Irrigation events: {summary_data.get('irrigation_events', 0)}."
        ),
        data_json    = json.dumps(summary_data),
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report
