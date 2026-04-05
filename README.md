# FarmAI - Smart Irrigation Management System

ESP32-based smart irrigation system with AI-powered disease detection for tomato, potato, and pepper crops.

## Features

- **Real-time Monitoring**: Track soil moisture, pH, temperature, and humidity
- **AI Disease Detection**: CNN-based plant disease classification (10 classes)
- **Auto-Capture**: Automatic ESP32 camera capture every 10 seconds
- **Smart Irrigation**: Automated valve control based on sensor data
- **Alerts & Notifications**: Real-time WebSocket alerts
- **Reports**: Daily, weekly, and monthly analytics
- **Responsive Dashboard**: React-based frontend with live updates

## Tech Stack

### Backend
- FastAPI (Python)
- SQLAlchemy ORM
- TensorFlow/Keras for CNN
- JWT Authentication
- WebSocket support

### Frontend
- React + Vite
- Lucide React icons
- Real-time updates

### Hardware
- ESP32 with camera module
- Soil moisture sensor
- pH sensor
- Temperature/humidity sensor
- Solenoid valve

## Project Structure

```
├── tomato/
│   ├── backend/          # FastAPI application
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── routers/
│   │   └── services/
│   ├── frontend/         # React application
│   │   └── farmAI-frontend/
│   ├── predict.py        # CNN prediction module
│   └── *.keras          # Trained models (not in git)
```

## Setup

### Backend

```bash
cd tomato/backend
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd tomato/frontend/farmAI-frontend
npm install
npm run dev
```

## Deployment

### Render (Backend)

1. Create new Web Service
2. Connect GitHub repository
3. Set build command: `cd tomato/backend && pip install -r requirements.txt`
4. Set start command: `cd tomato/backend && uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables:
   - `SECRET_KEY`: Your JWT secret
   - `DATABASE_URL`: PostgreSQL connection string (optional)

### Render (Frontend)

1. Create new Static Site
2. Set build command: `cd tomato/frontend/farmAI-frontend && npm install && npm run build`
3. Set publish directory: `tomato/frontend/farmAI-frontend/dist`
4. Add environment variable:
   - `VITE_API_URL`: Your backend URL

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Disease Detection

Supports 10 plant disease classes:
- Potato: Early blight, Late blight, Healthy
- Tomato: Bacterial spot, Early blight, Late blight, Leaf Mold, Healthy
- Pepper: Bacterial spot, Healthy

## License

MIT

## Authors

Purity Kerubo & Boaz Argut
