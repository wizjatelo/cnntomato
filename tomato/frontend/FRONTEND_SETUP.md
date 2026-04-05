# FarmAI React Frontend

## Quick setup

```bash
# 1. Scaffold a new Vite + React project (skip if you have one)
npm create vite@latest farmAI-frontend -- --template react
cd farmAI-frontend

# 2. Install dependencies
npm install
npm install lucide-react

# 3. Copy files
cp /path/to/FarmAIApp.jsx   src/FarmAIApp.jsx
cp /path/to/vite.config.js  vite.config.js
cp /path/to/.env.frontend   .env

# 4. Update src/main.jsx
```

**src/main.jsx**
```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import FarmAIApp from './FarmAIApp'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <FarmAIApp />
  </React.StrictMode>
)
```

**src/index.css** — clear it completely (app uses its own styles)

```bash
# 5. Start the backend (in tomato/backend/)
uvicorn main:app --reload --port 8000

# 6. Start the frontend
npm run dev
# → http://localhost:5173
```

## What's wired up

| Frontend action | Backend endpoint |
|---|---|
| Sign in | `POST /auth/login` |
| Dashboard stats | `GET /analytics/dashboard` |
| Sensor gauges | `GET /analytics/summary/{device_id}` |
| Alert feed | `GET /alerts/` |
| Mark alert read | `PATCH /alerts/{id}/read` |
| AI recommendations | `GET /advisory/recommendations/{device_id}` |
| Apply recommendation | `PATCH /advisory/recommendations/{id}/apply` |
| Valve open/close | `POST /irrigation/valve` |
| Valve state | `GET /irrigation/valve/{device_id}` |
| Generate report | `POST /reports/generate/{device_id}` |
| List reports | `GET /reports/{device_id}` |
| Disease detection | `POST /advisory/disease/{device_id}` |
| Trigger analysis | `POST /advisory/analyse/{device_id}` |
| Real-time alerts | `WS /alerts/ws` |

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | FastAPI backend URL |
