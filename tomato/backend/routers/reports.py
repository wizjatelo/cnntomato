"""
routers/reports.py
Reports & Recommendations – generation and retrieval.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
import json

from database import get_db
from auth import get_current_user
import models, schemas
from services import analytics_service

router = APIRouter(prefix="/reports", tags=["Reports & Recommendations"])


@router.post("/generate/{device_id}", summary="Generate a report for a device")
def generate_report(
    device_id   : str,
    report_type : str = Query("daily", enum=["daily", "weekly", "monthly"]),
    db          : Session = Depends(get_db),
    _user                 = Depends(get_current_user),
):
    device = db.query(models.Device).filter(
        models.Device.device_id == device_id
    ).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    report = analytics_service.generate_report(db, device_id, report_type)
    return {
        "report_id"   : report.id,
        "device_id"   : report.device_id,
        "report_type" : report.report_type,
        "summary"     : report.summary,
        "period_start": report.period_start.isoformat() if report.period_start else None,
        "period_end"  : report.period_end.isoformat()   if report.period_end   else None,
        "data"        : json.loads(report.data_json) if report.data_json else {},
    }


@router.get("/", response_model=List[schemas.ReportOut], summary="List all reports")
def list_reports(limit: int = 20, db: Session = Depends(get_db)):
    return (
        db.query(models.Report)
        .order_by(models.Report.created_at.desc())
        .limit(limit)
        .all()
    )


@router.get("/{device_id}", response_model=List[schemas.ReportOut],
            summary="List reports for a specific device")
def device_reports(device_id: str, limit: int = 20, db: Session = Depends(get_db)):
    return (
        db.query(models.Report)
        .filter(models.Report.device_id == device_id)
        .order_by(models.Report.created_at.desc())
        .limit(limit)
        .all()
    )


@router.get("/detail/{report_id}", summary="Get full report with data payload")
def get_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return {
        "report_id"   : report.id,
        "device_id"   : report.device_id,
        "report_type" : report.report_type,
        "summary"     : report.summary,
        "period_start": report.period_start.isoformat() if report.period_start else None,
        "period_end"  : report.period_end.isoformat()   if report.period_end   else None,
        "data"        : json.loads(report.data_json) if report.data_json else {},
        "created_at"  : report.created_at.isoformat(),
    }
