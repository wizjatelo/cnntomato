# Repository Guidelines

## Project Overview
FarmAI is an ESP32-based smart irrigation management system featuring a FastAPI backend, a React frontend, and an AI-driven disease detection model using TensorFlow. It handles sensor data ingestion, irrigation control, monitoring, and disease diagnosis for tomato/potato crops.

## Project Structure & Module Organization
- **tomato/backend/**: FastAPI application.
  - `main.py`: Entry point and router registration.
  - `models.py`: SQLAlchemy ORM models (Devices, SensorReadings, Alerts, etc.).
  - `routers/`: API endpoints grouped by module (ingestion, irrigation, analytics, advisory, alerts, reports).
  - `services/`: Business logic for advisory, analytics, and notifications.
- **tomato/frontend/**: React/Vite/TS frontend.
  - `farmAI-frontend/`: Vite-scaffolded project directory.
  - `FarmAIApp.jsx`: Main monolithic React component (to be moved to `src/`).
- **tomato/train/** & **tomato/val/**: Datasets for crop disease detection.
- **tomato/*.keras**: Pre-trained TensorFlow models (`best_potato_model.keras`, `final_potato_model.keras`).

## Build, Test, and Development Commands

### Backend (from `tomato/backend/`)
- **Install dependencies**: `pip install -r requirements.txt`
- **Environment setup**: `cp .env.example .env`
- **Start server**: `uvicorn main:app --reload --port 8000`
- **Interactive docs**: `http://localhost:8000/docs` (Swagger UI)
- **Run tests**: `pytest`

### Frontend (from `tomato/frontend/farmAI-frontend/`)
- **Install dependencies**: `npm install`
- **Start dev server**: `npm run dev`
- **Build project**: `npm run build`

## Coding Style & Naming Conventions
- **Backend**: Python (FastAPI), SQLAlchemy (Snake case for models/columns).
- **Frontend**: React (Vite/TS), standard JSX/TSX patterns.
- **Icons**: Lucide React.
- **API**: RESTful with Pydantic schemas for validation.

## Testing Guidelines
- **Backend**: Uses `pytest` with `httpx` for asynchronous integration tests.
- **Frontend**: No explicit testing framework configured; manual verification via Vite dev server.

## Integration Details
- **ESP32**: Communicates via `POST /ingest/sensor` and polls `/ingest/device/{id}/command`.
- **AI Advisory**: Uses rule-based thresholds for irrigation and CNN for disease detection from uploaded images.
