"""
services/auto_capture_service.py
Background service for automatic ESP32 camera capture and disease detection.
"""
import asyncio
import httpx
import tempfile
import os
import logging
from typing import Dict, Optional
from datetime import datetime

logger = logging.getLogger("auto_capture")

class AutoCaptureService:
    def __init__(self):
        self.active_captures: Dict[str, asyncio.Task] = {}
        self.latest_results: Dict[str, dict] = {}
        
    def is_active(self, device_id: str) -> bool:
        """Check if auto-capture is active for a device."""
        return device_id in self.active_captures and not self.active_captures[device_id].done()
    
    def get_latest_result(self, device_id: str) -> Optional[dict]:
        """Get the latest capture result for a device."""
        return self.latest_results.get(device_id)
    
    async def start_auto_capture(self, device_id: str, camera_url: str, db_session_factory, interval: int = 10):
        """Start automatic capture for a device."""
        if self.is_active(device_id):
            logger.warning(f"Auto-capture already active for device {device_id}")
            return
        
        task = asyncio.create_task(
            self._capture_loop(device_id, camera_url, db_session_factory, interval)
        )
        self.active_captures[device_id] = task
        logger.info(f"Started auto-capture for device {device_id} every {interval}s")
    
    def stop_auto_capture(self, device_id: str):
        """Stop automatic capture for a device."""
        if device_id in self.active_captures:
            self.active_captures[device_id].cancel()
            del self.active_captures[device_id]
            logger.info(f"Stopped auto-capture for device {device_id}")
    
    async def _capture_loop(self, device_id: str, camera_url: str, db_session_factory, interval: int):
        """Background loop that captures and analyzes images."""
        from services import advisory_service
        
        while True:
            try:
                # Fetch image from camera
                async with httpx.AsyncClient(timeout=10.0) as client:
                    response = await client.get(camera_url)
                    response.raise_for_status()
                    image_data = response.content
                
                if not image_data:
                    logger.error(f"No image data from camera for device {device_id}")
                    await asyncio.sleep(interval)
                    continue
                
                # Save to temp file
                with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as tmp:
                    tmp.write(image_data)
                    tmp_path = tmp.name
                
                try:
                    # Run prediction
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
                        predictor = PlantDiseasePredictor()
                        prediction = predictor.predict(tmp_path)
                    finally:
                        # Restore original working directory
                        os.chdir(original_cwd)
                    
                    # Create database session and save analysis
                    db = db_session_factory()
                    try:
                        advisory_service.analyse_disease_prediction(db, device_id, prediction)
                        db.commit()
                    finally:
                        db.close()
                    
                    # Store latest result
                    self.latest_results[device_id] = {
                        "device_id": device_id,
                        "camera_url": camera_url,
                        "prediction": prediction,
                        "timestamp": datetime.utcnow().isoformat(),
                        "message": "Auto-capture analysis complete"
                    }
                    
                    logger.info(f"Auto-capture successful for {device_id}: {prediction.get('predicted_class')}")
                    
                except Exception as e:
                    logger.error(f"Prediction error for device {device_id}: {e}")
                    self.latest_results[device_id] = {
                        "device_id": device_id,
                        "error": str(e),
                        "timestamp": datetime.utcnow().isoformat()
                    }
                finally:
                    os.unlink(tmp_path)
                
            except httpx.HTTPError as e:
                logger.error(f"Camera fetch error for device {device_id}: {e}")
                self.latest_results[device_id] = {
                    "device_id": device_id,
                    "error": f"Camera error: {str(e)}",
                    "timestamp": datetime.utcnow().isoformat()
                }
            except asyncio.CancelledError:
                logger.info(f"Auto-capture cancelled for device {device_id}")
                break
            except Exception as e:
                logger.error(f"Unexpected error in auto-capture for device {device_id}: {e}")
            
            await asyncio.sleep(interval)

# Global singleton
auto_capture_service = AutoCaptureService()
