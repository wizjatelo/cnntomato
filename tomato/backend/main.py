"""
main.py – FastAPI Backend Server
Irrigation Management System – Full Architecture

Start:
    uvicorn main:app --reload --port 8000

Docs:
    http://localhost:8000/docs   (Swagger UI)
    http://localhost:8000/redoc  (ReDoc)
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine
import models

# Routers
from routers import (
    ingestion,
    irrigation,
    analytics,
    advisory,
    alerts,
    reports,
    auth_router,
)

# ── Logging ───────────────────────────────────────────────────
logging.basicConfig(
    level   = logging.INFO,
    format  = "%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
)
logger = logging.getLogger("main")


# ── Lifespan (startup / shutdown) ─────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Creating database tables…")
    models.Base.metadata.create_all(bind=engine)
    logger.info("✅  Database ready")
    yield
    logger.info("Shutting down…")


# ── App ───────────────────────────────────────────────────────
app = FastAPI(
    title       = "🌱 FarmAI – Irrigation Management Backend",
    description = (
        "Full backend for the ESP32-based smart irrigation system.\n\n"
        "## Modules\n"
        "- **Data Ingestion API** – receives sensor data from ESP32\n"
        "- **Irrigation Control** – valve commands, schedules\n"
        "- **Monitoring & Analytics** – aggregations, time-series, dashboard\n"
        "- **AI Advisory Engine** – rule-based + CNN disease detection\n"
        "- **Alerts & Notifications** – REST + WebSocket real-time alerts\n"
        "- **Reports** – daily / weekly / monthly reports\n"
        "- **Auth** – JWT-based user authentication\n"
    ),
    version     = "1.0.0",
    lifespan    = lifespan,
)

# ── CORS ──────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins     = ["*"],   # Restrict in production
    allow_credentials = True,
    allow_methods     = ["*"],
    allow_headers     = ["*"],
)

# ── Register routers ──────────────────────────────────────────
app.include_router(auth_router.router)
app.include_router(ingestion.router)
app.include_router(irrigation.router)
app.include_router(analytics.router)
app.include_router(advisory.router)
app.include_router(alerts.router)
app.include_router(reports.router)


# ── Health check ──────────────────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "status"  : "running",
        "service" : "FarmAI Backend",
        "version" : "1.0.0",
        "docs"    : "/docs",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}
