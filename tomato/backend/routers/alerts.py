"""
routers/alerts.py
Alerts & Notifications – REST CRUD + WebSocket broadcast.
"""
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from typing import List
import asyncio, json

from database import get_db
from auth import get_current_user
import models, schemas
from services.notification_service import dispatch_alert

router = APIRouter(prefix="/alerts", tags=["Alerts & Notifications"])


# ─────────────────────────────────────────────────────────────
# CONNECTION MANAGER  (WebSocket broadcast to dashboard)
# ─────────────────────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        self.active: List[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket):
        self.active.remove(ws)

    async def broadcast(self, data: dict):
        dead = []
        for ws in self.active:
            try:
                await ws.send_text(json.dumps(data))
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.active.remove(ws)


manager = ConnectionManager()


@router.websocket("/ws")
async def alerts_websocket(websocket: WebSocket):
    """
    Connect to ws://<host>/alerts/ws to receive real-time alert pushes.
    The dashboard connects here to get live notifications.
    """
    await manager.connect(websocket)
    try:
        while True:
            await asyncio.sleep(30)            # keep-alive ping
            await websocket.send_text('{"type":"ping"}')
    except WebSocketDisconnect:
        manager.disconnect(websocket)


# ─────────────────────────────────────────────────────────────
# REST ENDPOINTS
# ─────────────────────────────────────────────────────────────

@router.get("/", response_model=List[schemas.AlertOut], summary="List all alerts")
def list_alerts(
    unread_only : bool    = False,
    limit       : int     = 50,
    db          : Session = Depends(get_db),
):
    q = db.query(models.Alert)
    if unread_only:
        q = q.filter(models.Alert.is_read == False)
    return q.order_by(models.Alert.created_at.desc()).limit(limit).all()


@router.get("/{device_id}", response_model=List[schemas.AlertOut],
            summary="List alerts for a specific device")
def device_alerts(device_id: str, limit: int = 50, db: Session = Depends(get_db)):
    return (
        db.query(models.Alert)
        .filter(models.Alert.device_id == device_id)
        .order_by(models.Alert.created_at.desc())
        .limit(limit)
        .all()
    )


@router.patch("/{alert_id}/read", summary="Mark an alert as read")
def mark_read(
    alert_id : int,
    db       : Session = Depends(get_db),
    _user              = Depends(get_current_user),
):
    alert = db.query(models.Alert).filter(models.Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.is_read = True
    db.commit()
    return {"detail": "Alert marked as read"}


@router.patch("/read-all", summary="Mark all alerts as read")
def mark_all_read(
    db   : Session = Depends(get_db),
    _user          = Depends(get_current_user),
):
    db.query(models.Alert).filter(models.Alert.is_read == False).update({"is_read": True})
    db.commit()
    return {"detail": "All alerts marked as read"}


@router.delete("/{alert_id}", summary="Delete an alert")
def delete_alert(
    alert_id : int,
    db       : Session = Depends(get_db),
    _user              = Depends(get_current_user),
):
    alert = db.query(models.Alert).filter(models.Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    db.delete(alert)
    db.commit()
    return {"detail": "Alert deleted"}


# ─────────────────────────────────────────────────────────────
# INTERNAL HELPER  (called by advisory_service)
# ─────────────────────────────────────────────────────────────

async def broadcast_new_alert(alert: models.Alert):
    """Called after a new alert is persisted to push it to connected dashboards."""
    await manager.broadcast({
        "type"      : "new_alert",
        "id"        : alert.id,
        "title"     : alert.title,
        "message"   : alert.message,
        "severity"  : alert.severity.value if hasattr(alert.severity, "value") else alert.severity,
        "device_id" : alert.device_id,
        "created_at": alert.created_at.isoformat() if alert.created_at else None,
    })
