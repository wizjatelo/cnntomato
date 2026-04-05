# 🌱 FarmAI – Backend Server

Smart irrigation management backend built with **FastAPI**, matching the architecture diagram exactly.

---

## Project Structure

```
backend/
├── main.py                          # FastAPI app entry point
├── database.py                      # SQLAlchemy engine + session
├── models.py                        # All ORM database models
├── schemas.py                       # Pydantic request/response schemas
├── auth.py                          # JWT authentication helpers
├── requirements.txt
├── .env.example                     # Copy to .env and fill in secrets
│
├── routers/
│   ├── ingestion.py                 # POST /ingest/sensor  ← ESP32 posts here
│   ├── irrigation.py                # /irrigation/valve, /schedule
│   ├── analytics.py                 # /analytics/dashboard, /timeseries
│   ├── advisory.py                  # /advisory/analyse, /disease (CNN hook)
│   ├── alerts.py                    # /alerts/ + WebSocket /alerts/ws
│   ├── reports.py                   # /reports/generate
│   └── auth_router.py              # /auth/register, /auth/login
│
└── services/
    ├── advisory_service.py          # AI Advisory Engine (rules + CNN hook)
    ├── analytics_service.py         # Aggregations, time-series, dashboard
    └── notification_service.py      # Email (SMTP) + SMS (Twilio)
```

---

## Quick Start

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Set up environment
cp .env.example .env
# Edit .env with your SECRET_KEY, SMTP credentials, etc.

# 3. Place your trained model in the project root
#    (same folder as main.py)
cp /path/to/best_potato_model.keras .
cp /path/to/predict.py .
python save_class_indices.py   # generates class_indices.json

# 4. Start the server
uvicorn main:app --reload --port 8000
```

Open **http://localhost:8000/docs** for the full interactive Swagger UI.

---

## API Endpoints

### 📡 Data Ingestion (ESP32 → Backend)
| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/ingest/sensor` | Receive sensor data from ESP32 |
| `POST` | `/ingest/device/register` | Register a new device |
| `GET`  | `/ingest/device/{id}/command` | ESP32 polls for valve commands |

### 💧 Irrigation Control
| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/irrigation/valve` | Open or close a valve |
| `GET`  | `/irrigation/valve/{device_id}` | Current valve state |
| `POST` | `/irrigation/schedule` | Create a schedule |
| `GET`  | `/irrigation/schedule/{device_id}` | List schedules |

### 📊 Monitoring & Analytics
| Method | URL | Description |
|--------|-----|-------------|
| `GET`  | `/analytics/dashboard` | Farmer dashboard stats |
| `GET`  | `/analytics/summary/{device_id}` | 24h / 7d / 30d summary |
| `GET`  | `/analytics/timeseries/{device_id}` | Chart-ready time-series |

### 🤖 AI Advisory Engine
| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/advisory/analyse/{device_id}` | Trigger rule-based analysis |
| `POST` | `/advisory/disease/{device_id}` | Upload leaf image → CNN diagnosis |
| `GET`  | `/advisory/recommendations/{device_id}` | Get AI recommendations |

### 🔔 Alerts
| Method | URL | Description |
|--------|-----|-------------|
| `GET`  | `/alerts/` | List all alerts |
| `PATCH`| `/alerts/{id}/read` | Mark as read |
| `WS`   | `ws://host/alerts/ws` | Real-time WebSocket stream |

### 📋 Reports
| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/reports/generate/{device_id}` | Generate daily/weekly/monthly report |
| `GET`  | `/reports/{device_id}` | List reports for a device |

### 🔑 Authentication
| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/auth/register` | Create a user account |
| `POST` | `/auth/login` | Get JWT token |
| `GET`  | `/auth/me` | Current user profile |

---

## ESP32 Integration

Configure your ESP32 to POST sensor data every 30–60 seconds:

```cpp
// Arduino sketch snippet
const char* serverUrl = "http://<your-server-ip>:8000/ingest/sensor";

String payload = "{";
payload += "\"device_id\":\"esp32_field_01\",";
payload += "\"soil_moisture\":" + String(moistureValue) + ",";
payload += "\"ph_level\":"      + String(phValue);
payload += "}";

// POST payload to serverUrl
```

Then poll `/ingest/device/esp32_field_01/command` every 10 seconds for valve commands.

---

## Auto-Irrigation Logic

The AI Advisory Engine automatically decides irrigation based on sensor thresholds:

| Moisture | Action |
|----------|--------|
| ≤ 20% | Open valve for 60 min (CRITICAL) |
| ≤ 35% | Open valve for 30 min (WARNING) |
| 40–70% | No action (OPTIMAL) |
| ≥ 80% | Close valve (WARNING) |
| ≥ 90% | Close valve (CRITICAL) |

pH alerts and crop disease detection layer on top of this.
