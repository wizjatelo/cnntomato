"""
routers/advisory.py
AI Advisory Engine – on-demand analysis and disease detection integration.
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import httpx

from database import get_db, SessionLocal
from auth import get_current_user
import models, schemas
from services import advisory_service
from services.auto_capture_service import auto_capture_service

router = APIRouter(prefix="/advisory", tags=["AI Advisory Engine"])


@router.post("/analyse/{device_id}", summary="Manually trigger AI analysis for a device")
def trigger_analysis(device_id: str, db: Session = Depends(get_db)):
    """
    Re-runs the full advisory analysis using the latest sensor reading.
    Useful for testing or manual intervention.
    """
    reading = (
        db.query(models.SensorReading)
        .filter(models.SensorReading.device_id == device_id)
        .order_by(models.SensorReading.timestamp.desc())
        .first()
    )
    if not reading:
        raise HTTPException(status_code=404, detail="No readings found for this device")

    result = advisory_service.run_full_analysis(
        db, device_id, reading.soil_moisture, reading.ph_level
    )
    return {"device_id": device_id, "analysis": result}


@router.post("/disease/{device_id}", summary="Submit a leaf image for disease detection")
async def detect_disease(
    device_id : str,
    file      : UploadFile = File(...),
    db        : Session    = Depends(get_db),
    _user                  = Depends(get_current_user),
):
    """
    Accepts an image upload, runs it through the CNN classifier (predict.py),
    then triggers the disease analysis advisory.

    Requires the trained model file to be present at best_potato_model.keras.
    """
    import io, tempfile, os

    # Save upload to temp file
    contents = await file.read()
    suffix   = os.path.splitext(file.filename or "img.jpg")[1] or ".jpg"

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(contents)
        tmp_path = tmp.name

    try:
        # Import predictor (from predict.py in tomato/ folder)
        try:
            import sys
            # Add parent directory (tomato/) to path to find predict.py
            backend_dir = os.path.dirname(os.path.dirname(__file__))
            tomato_dir = os.path.dirname(backend_dir)
            if tomato_dir not in sys.path:
                sys.path.insert(0, tomato_dir)
            
            # Change working directory to tomato/ so model file can be found
            original_cwd = os.getcwd()
            os.chdir(tomato_dir)
            
            try:
                from predict import PlantDiseasePredictor
                predictor  = PlantDiseasePredictor()
                prediction = predictor.predict(tmp_path)
            finally:
                # Restore original working directory
                os.chdir(original_cwd)
        except Exception as e:
            # If model not available, return a placeholder
            prediction = {
                "predicted_class" : "model_unavailable",
                "confidence"      : 0,
                "uncertain"       : True,
                "error"           : str(e),
            }

        # Run advisory analysis
        advisory_service.analyse_disease_prediction(db, device_id, prediction)

        return {
            "device_id" : device_id,
            "filename"  : file.filename,
            "prediction": prediction,
            "message"   : "Disease analysis complete. Recommendations generated.",
        }
    finally:
        os.unlink(tmp_path)


@router.post("/disease/camera/{device_id}", summary="Fetch image from ESP32 camera and detect disease")
async def detect_disease_from_camera(
    device_id  : str,
    camera_url : str,
    db         : Session = Depends(get_db),
    _user               = Depends(get_current_user),
):
    """
    Fetches an image from the ESP32 camera URL, runs it through the CNN classifier,
    then triggers the disease analysis advisory.
    
    Example: camera_url = "http://192.168.100.172/capture"
    """
    import tempfile, os
    
    try:
        # Fetch image from ESP32 camera
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(camera_url)
            response.raise_for_status()
            image_data = response.content
            
        if not image_data:
            raise HTTPException(status_code=400, detail="No image data received from camera")
            
        # Save to temp file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as tmp:
            tmp.write(image_data)
            tmp_path = tmp.name
            
        try:
            # Import predictor
            try:
                import sys
                # Add parent directory (tomato/) to path to find predict.py
                backend_dir = os.path.dirname(os.path.dirname(__file__))
                tomato_dir = os.path.dirname(backend_dir)
                if tomato_dir not in sys.path:
                    sys.path.insert(0, tomato_dir)
                
                # Change working directory to tomato/ so model file can be found
                original_cwd = os.getcwd()
                os.chdir(tomato_dir)
                
                try:
                    from predict import PlantDiseasePredictor
                    predictor  = PlantDiseasePredictor()
                    prediction = predictor.predict(tmp_path)
                finally:
                    # Restore original working directory
                    os.chdir(original_cwd)
            except Exception as e:
                prediction = {
                    "predicted_class" : "model_unavailable",
                    "confidence"      : 0,
                    "uncertain"       : True,
                    "error"           : str(e),
                }
                
            # Run advisory analysis
            advisory_service.analyse_disease_prediction(db, device_id, prediction)
            
            return {
                "device_id"  : device_id,
                "camera_url" : camera_url,
                "prediction" : prediction,
                "message"    : "Disease analysis complete. Recommendations generated.",
            }
        finally:
            os.unlink(tmp_path)
            
    except httpx.HTTPError as e:
        raise HTTPException(
            status_code=503,
            detail=f"Failed to fetch image from camera: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error processing camera image: {str(e)}"
        )


@router.get("/recommendations/{device_id}",
            response_model=List[schemas.RecommendationOut],
            summary="Get all recommendations for a device")
def get_recommendations(
    device_id : str,
    limit     : int = 20,
    db        : Session = Depends(get_db),
):
    return (
        db.query(models.Recommendation)
        .filter(models.Recommendation.device_id == device_id)
        .order_by(models.Recommendation.created_at.desc())
        .limit(limit)
        .all()
    )


@router.patch("/recommendations/{rec_id}/apply",
              summary="Mark a recommendation as applied")
def apply_recommendation(
    rec_id : int,
    db     : Session = Depends(get_db),
    _user           = Depends(get_current_user),
):
    rec = db.query(models.Recommendation).filter(models.Recommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    rec.is_applied = True
    db.commit()
    return {"detail": "Recommendation marked as applied"}


@router.post("/auto-capture/start/{device_id}", summary="Start automatic camera capture")
async def start_auto_capture(
    device_id  : str,
    camera_url : str,
    interval   : int = 10,
    _user               = Depends(get_current_user),
):
    """
    Start automatic capture from ESP32 camera every `interval` seconds.
    The backend will fetch, analyze, and store results automatically.
    """
    if auto_capture_service.is_active(device_id):
        raise HTTPException(status_code=400, detail="Auto-capture already active for this device")
    
    await auto_capture_service.start_auto_capture(device_id, camera_url, SessionLocal, interval)
    
    return {
        "device_id": device_id,
        "camera_url": camera_url,
        "interval": interval,
        "status": "started",
        "message": f"Auto-capture started. Images will be analyzed every {interval} seconds."
    }


@router.post("/auto-capture/stop/{device_id}", summary="Stop automatic camera capture")
def stop_auto_capture(
    device_id : str,
    _user              = Depends(get_current_user),
):
    """Stop automatic capture for a device."""
    if not auto_capture_service.is_active(device_id):
        raise HTTPException(status_code=400, detail="Auto-capture not active for this device")
    
    auto_capture_service.stop_auto_capture(device_id)
    
    return {
        "device_id": device_id,
        "status": "stopped",
        "message": "Auto-capture stopped"
    }


@router.get("/auto-capture/status/{device_id}", summary="Get auto-capture status")
def get_auto_capture_status(
    device_id : str,
    _user              = Depends(get_current_user),
):
    """Get the current status and latest result of auto-capture."""
    is_active = auto_capture_service.is_active(device_id)
    latest_result = auto_capture_service.get_latest_result(device_id)
    
    return {
        "device_id": device_id,
        "is_active": is_active,
        "latest_result": latest_result
    }
