"""
services/advisory_service.py
AI Advisory Engine – rule-based logic + ML model integration hook.

Rules cover:
  • Soil moisture thresholds → irrigation advice
  • pH level ranges → soil amendment advice
  • Sustained anomaly patterns → escalating alerts
  • Integration hook for the plant-disease CNN from predict.py
"""
from typing import Optional, List
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import json

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import models


# ─────────────────────────────────────────────────────────────
# THRESHOLDS  (tune per crop)
# ─────────────────────────────────────────────────────────────

MOISTURE_CRITICAL_LOW  = 20.0   # % – irrigate immediately
MOISTURE_LOW           = 35.0   # % – schedule irrigation
MOISTURE_OPTIMAL_LOW   = 40.0
MOISTURE_OPTIMAL_HIGH  = 70.0
MOISTURE_HIGH          = 80.0   # % – risk of overwatering
MOISTURE_CRITICAL_HIGH = 90.0

PH_CRITICAL_LOW  = 4.5
PH_LOW           = 5.5
PH_OPTIMAL_LOW   = 6.0
PH_OPTIMAL_HIGH  = 7.0
PH_HIGH          = 7.5
PH_CRITICAL_HIGH = 8.5


# ─────────────────────────────────────────────────────────────
# INTERNAL HELPERS
# ─────────────────────────────────────────────────────────────

def _save_recommendation(db: Session, device_id: str, category: str,
                          title: str, detail: str, confidence: float) -> models.Recommendation:
    rec = models.Recommendation(
        device_id  = device_id,
        category   = category,
        title      = title,
        detail     = detail,
        confidence = confidence,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


def _save_alert(db: Session, device_id: str, title: str, message: str,
                severity: models.AlertSeverity) -> models.Alert:
    alert = models.Alert(
        device_id = device_id,
        title     = title,
        message   = message,
        severity  = severity,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


# ─────────────────────────────────────────────────────────────
# MOISTURE ANALYSIS
# ─────────────────────────────────────────────────────────────

def analyse_moisture(db: Session, device_id: str, moisture: float):
    recs   = []
    alerts = []

    if moisture <= MOISTURE_CRITICAL_LOW:
        alerts.append(_save_alert(
            db, device_id,
            title    = "🚨 Critical: Soil Too Dry",
            message  = f"Soil moisture is {moisture:.1f}% — far below optimal. "
                       "Open irrigation valve immediately to prevent crop damage.",
            severity = models.AlertSeverity.CRITICAL,
        ))
        recs.append(_save_recommendation(
            db, device_id,
            category   = "irrigation",
            title      = "Immediate Irrigation Required",
            detail     = f"Current moisture {moisture:.1f}% is critically low (threshold {MOISTURE_CRITICAL_LOW}%). "
                         "Run irrigation for at least 45 minutes and recheck.",
            confidence = 0.97,
        ))

    elif moisture <= MOISTURE_LOW:
        alerts.append(_save_alert(
            db, device_id,
            title    = "⚠️ Warning: Low Soil Moisture",
            message  = f"Soil moisture at {moisture:.1f}%. Consider scheduling irrigation soon.",
            severity = models.AlertSeverity.WARNING,
        ))
        recs.append(_save_recommendation(
            db, device_id,
            category   = "irrigation",
            title      = "Schedule Irrigation Soon",
            detail     = f"Moisture {moisture:.1f}% is below the low threshold ({MOISTURE_LOW}%). "
                         "Irrigate within the next 6 hours.",
            confidence = 0.88,
        ))

    elif moisture >= MOISTURE_CRITICAL_HIGH:
        alerts.append(_save_alert(
            db, device_id,
            title    = "🚨 Critical: Soil Waterlogged",
            message  = f"Soil moisture is {moisture:.1f}%. Risk of root rot — stop irrigation immediately.",
            severity = models.AlertSeverity.CRITICAL,
        ))
        recs.append(_save_recommendation(
            db, device_id,
            category   = "irrigation",
            title      = "Stop Irrigation – Waterlogging Risk",
            detail     = f"Moisture {moisture:.1f}% exceeds critical high ({MOISTURE_CRITICAL_HIGH}%). "
                         "Close valve immediately and inspect drainage.",
            confidence = 0.95,
        ))

    elif moisture >= MOISTURE_HIGH:
        alerts.append(_save_alert(
            db, device_id,
            title    = "⚠️ Warning: High Soil Moisture",
            message  = f"Soil moisture at {moisture:.1f}%. Consider pausing irrigation.",
            severity = models.AlertSeverity.WARNING,
        ))

    return recs, alerts


# ─────────────────────────────────────────────────────────────
# pH ANALYSIS
# ─────────────────────────────────────────────────────────────

def analyse_ph(db: Session, device_id: str, ph: float):
    recs   = []
    alerts = []

    if ph < PH_CRITICAL_LOW:
        alerts.append(_save_alert(
            db, device_id,
            title    = "🚨 Critical: Extremely Acidic Soil",
            message  = f"pH is {ph:.2f} — extremely acidic. Apply lime immediately.",
            severity = models.AlertSeverity.CRITICAL,
        ))
        recs.append(_save_recommendation(
            db, device_id,
            category   = "ph",
            title      = "Apply Agricultural Lime Urgently",
            detail     = f"pH {ph:.2f} is critically acidic. Apply 200–300 kg/ha of dolomitic lime. "
                         "Retest after 2 weeks.",
            confidence = 0.93,
        ))

    elif ph < PH_LOW:
        recs.append(_save_recommendation(
            db, device_id,
            category   = "ph",
            title      = "Increase Soil pH",
            detail     = f"pH {ph:.2f} is below optimal range ({PH_OPTIMAL_LOW}–{PH_OPTIMAL_HIGH}). "
                         "Apply 100–150 kg/ha lime. Recheck in 10 days.",
            confidence = 0.85,
        ))

    elif ph > PH_CRITICAL_HIGH:
        alerts.append(_save_alert(
            db, device_id,
            title    = "🚨 Critical: Extremely Alkaline Soil",
            message  = f"pH is {ph:.2f} — extremely alkaline. Apply sulphur or acidifying fertiliser.",
            severity = models.AlertSeverity.CRITICAL,
        ))
        recs.append(_save_recommendation(
            db, device_id,
            category   = "ph",
            title      = "Lower Soil pH Urgently",
            detail     = f"pH {ph:.2f} is critically alkaline. Apply elemental sulphur at 50–100 kg/ha. "
                         "Retest in 2 weeks.",
            confidence = 0.91,
        ))

    elif ph > PH_HIGH:
        recs.append(_save_recommendation(
            db, device_id,
            category   = "ph",
            title      = "Reduce Soil pH",
            detail     = f"pH {ph:.2f} is above optimal ({PH_OPTIMAL_HIGH}). "
                         "Apply ammonium sulphate fertiliser to gradually lower pH.",
            confidence = 0.80,
        ))

    return recs, alerts


# ─────────────────────────────────────────────────────────────
# TREND ANALYSIS  (last N readings)
# ─────────────────────────────────────────────────────────────

def analyse_trend(db: Session, device_id: str, window_hours: int = 6):
    """Look at the last `window_hours` of readings for persistent anomalies."""
    cutoff = datetime.utcnow() - timedelta(hours=window_hours)
    readings = (
        db.query(models.SensorReading)
        .filter(
            models.SensorReading.device_id == device_id,
            models.SensorReading.timestamp >= cutoff,
        )
        .order_by(models.SensorReading.timestamp.asc())
        .all()
    )

    if len(readings) < 3:
        return

    moistures = [r.soil_moisture for r in readings]
    avg_m     = sum(moistures) / len(moistures)

    # Detect steadily dropping moisture
    is_dropping = all(moistures[i] >= moistures[i+1] for i in range(len(moistures)-1))
    drop_total  = moistures[0] - moistures[-1]

    if is_dropping and drop_total > 15 and avg_m < MOISTURE_LOW:
        _save_alert(
            db, device_id,
            title    = "📉 Trend: Moisture Dropping Steadily",
            message  = f"Moisture has fallen {drop_total:.1f}% over {window_hours}h "
                       f"(current: {moistures[-1]:.1f}%). Irrigation recommended.",
            severity = models.AlertSeverity.WARNING,
        )

    # Detect offline / no new readings
    last_ts   = readings[-1].timestamp
    idle_mins = (datetime.utcnow() - last_ts.replace(tzinfo=None)).total_seconds() / 60
    if idle_mins > 60:
        _save_alert(
            db, device_id,
            title    = "📡 Device Offline?",
            message  = f"No reading received from {device_id} for {idle_mins:.0f} minutes.",
            severity = models.AlertSeverity.WARNING,
        )


# ─────────────────────────────────────────────────────────────
# AUTO-IRRIGATION DECISION
# ─────────────────────────────────────────────────────────────

def should_auto_irrigate(moisture: float, ph: float) -> dict:
    """
    Returns an irrigation decision for the auto mode.
    Result: { "irrigate": bool, "duration_mins": int, "reason": str }
    """
    if moisture <= MOISTURE_CRITICAL_LOW:
        return {"irrigate": True,  "duration_mins": 60,
                "reason": f"Critical low moisture ({moisture:.1f}%)"}
    if moisture <= MOISTURE_LOW:
        return {"irrigate": True,  "duration_mins": 30,
                "reason": f"Low moisture ({moisture:.1f}%)"}
    if moisture >= MOISTURE_HIGH:
        return {"irrigate": False, "duration_mins": 0,
                "reason": f"High moisture ({moisture:.1f}%) — no irrigation needed"}
    return {"irrigate": False, "duration_mins": 0,
            "reason": f"Moisture optimal ({moisture:.1f}%)"}


# ─────────────────────────────────────────────────────────────
# PLANT DISEASE HOOK  (from predict.py CNN)
# ─────────────────────────────────────────────────────────────

def analyse_disease_prediction(db: Session, device_id: str, prediction: dict):
    """
    Call this from the /advisory/disease endpoint after running the CNN predictor.
    prediction = { "predicted_class": str, "confidence": float, "uncertain": bool }
    """
    cls        = prediction.get("predicted_class", "unknown")
    confidence = prediction.get("confidence", 0) / 100
    uncertain  = prediction.get("uncertain", False)

    is_healthy = "healthy" in cls.lower()

    if not is_healthy:
        severity = (models.AlertSeverity.CRITICAL if confidence > 0.80
                    else models.AlertSeverity.WARNING)
        _save_alert(
            db, device_id,
            title    = f"🌿 Disease Detected: {cls}",
            message  = f"CNN classifier detected '{cls}' with {confidence*100:.1f}% confidence. "
                       + ("Result is uncertain — manual inspection advised."
                          if uncertain else "Immediate action recommended."),
            severity = severity,
        )
        _save_recommendation(
            db, device_id,
            category   = "disease",
            title      = f"Treat for {cls}",
            detail     = _disease_treatment(cls),
            confidence = confidence,
        )
    else:
        _save_recommendation(
            db, device_id,
            category   = "disease",
            title      = "Crop Appears Healthy",
            detail     = f"CNN classifier detected healthy crop ({confidence*100:.1f}% confidence). "
                         "Continue current management practices.",
            confidence = confidence,
        )


def _disease_treatment(disease_class: str) -> str:
    """Return basic treatment guidance by disease class name."""
    TREATMENTS = {
        "Early_blight"          : "Apply copper-based fungicide every 7–10 days. "
                                   "Remove infected lower leaves. Avoid overhead irrigation.",
        "Late_blight"           : "Apply chlorothalonil or mancozeb fungicide immediately. "
                                   "Destroy heavily infected plants. Improve air circulation.",
        "Bacterial_spot"        : "Apply copper hydroxide bactericide. Avoid working in the field "
                                   "when plants are wet. Remove infected plant material.",
        "Leaf_Mold"             : "Improve ventilation. Apply fungicide (e.g. chlorothalonil). "
                                   "Reduce humidity by adjusting irrigation timing.",
    }
    for key, advice in TREATMENTS.items():
        if key.lower() in disease_class.lower():
            return advice
    return "Consult an agronomist for treatment specific to this disease."


# ─────────────────────────────────────────────────────────────
# MASTER ANALYSIS – called after each new sensor reading
# ─────────────────────────────────────────────────────────────

def run_full_analysis(db: Session, device_id: str, moisture: float, ph: float):
    """Runs all rule engines and returns aggregated results."""
    m_recs, m_alerts = analyse_moisture(db, device_id, moisture)
    p_recs, p_alerts = analyse_ph(db, device_id, ph)
    analyse_trend(db, device_id)

    irr_decision = should_auto_irrigate(moisture, ph)

    return {
        "moisture_recommendations" : [r.id for r in m_recs],
        "ph_recommendations"       : [r.id for r in p_recs],
        "alerts_raised"            : [a.id for a in m_alerts + p_alerts],
        "auto_irrigation_decision" : irr_decision,
    }
