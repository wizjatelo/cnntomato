# -*- coding: utf-8 -*-
"""
predict.py
purity kerubo / boaz argut

Prediction module for the trained plant disease CNN classifier.
Supports: single image, batch folder, and live camera prediction.

Usage:
    python predict.py --image path/to/image.jpg
    python predict.py --folder path/to/folder/
    python predict.py --camera
"""

import numpy as np
import argparse
import os
import sys
import json
from pathlib import Path

import tensorflow as tf
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image as keras_image

# ─────────────────────────────────────────────
# 1.  CONFIGURATION
# ─────────────────────────────────────────────
MODEL_PATH   = "best_potato_model.keras"   # Change to 'final_potato_model.keras' if preferred
IMG_SIZE     = (128, 128)
CONFIDENCE_THRESHOLD = 0.60                # Flag predictions below this as "uncertain"

# ── Class names ──────────────────────────────────────────────────────────────
# These are auto-loaded from class_indices.json if it exists (recommended).
# Otherwise the fallback list below is used.
# To generate class_indices.json once from your training set, run:
#     python save_class_indices.py
FALLBACK_CLASS_NAMES = [
    "Pepper__bell___Bacterial_spot",
    "Pepper__bell___healthy",
    "Potato___Early_blight",
    "Potato___Late_blight",
    "Potato___healthy",
    "Tomato_Bacterial_spot",
    "Tomato_Early_blight",
    "Tomato_Late_blight",
    "Tomato_Leaf_Mold",
    "Tomato_healthy",
]

# ─────────────────────────────────────────────
# 2.  HELPERS
# ─────────────────────────────────────────────

def load_class_names(json_path="class_indices.json"):
    """Load class names from a saved JSON file (index → class name)."""
    if os.path.exists(json_path):
        with open(json_path) as f:
            idx2class = {int(k): v for k, v in json.load(f).items()}
        names = [idx2class[i] for i in sorted(idx2class)]
        print(f"[INFO] Loaded {len(names)} class names from {json_path}")
        return names
    print(f"[WARN] {json_path} not found – using fallback class names.")
    return FALLBACK_CLASS_NAMES


def load_trained_model(model_path=MODEL_PATH):
    """Load the saved Keras model with basic error handling."""
    if not os.path.exists(model_path):
        sys.exit(f"[ERROR] Model file not found: {model_path}\n"
                 "  ▸ Make sure 'best_potato_model.keras' is in the same folder.")
    print(f"[INFO] Loading model from: {model_path}")
    model = load_model(model_path)
    print("[INFO] Model loaded successfully.")
    return model


def preprocess_image(img_path):
    """
    Load an image from disk and prepare it for the model.
    Returns a (1, 128, 128, 3) float32 array.
    """
    img = keras_image.load_img(img_path, target_size=IMG_SIZE)
    arr = keras_image.img_to_array(img)          # shape: (128, 128, 3)
    arr = arr / 255.0                            # rescale to [0, 1]
    arr = np.expand_dims(arr, axis=0)            # shape: (1, 128, 128, 3)
    return arr


def predict_single(model, img_path, class_names):
    """
    Run inference on one image.
    Returns a dict with keys: file, predicted_class, confidence, all_scores, uncertain.
    """
    arr          = preprocess_image(img_path)
    probs        = model.predict(arr, verbose=0)[0]        # shape: (10,)
    class_idx    = int(np.argmax(probs))
    confidence   = float(probs[class_idx])
    class_label  = class_names[class_idx]

    all_scores = {class_names[i]: round(float(probs[i]) * 100, 2)
                  for i in range(len(class_names))}

    return {
        "file"           : os.path.basename(img_path),
        "predicted_class": class_label,
        "confidence"     : round(confidence * 100, 2),
        "all_scores"     : all_scores,
        "uncertain"      : confidence < CONFIDENCE_THRESHOLD,
    }


def print_result(result):
    """Pretty-print a single prediction result."""
    width = 55
    print("\n" + "─" * width)
    print(f"  File       : {result['file']}")
    print(f"  Prediction : {result['predicted_class']}")
    print(f"  Confidence : {result['confidence']}%")
    if result["uncertain"]:
        print(f"  ⚠  Low confidence – result may be unreliable")
    print("─" * width)
    print("  Top-3 probabilities:")
    top3 = sorted(result["all_scores"].items(), key=lambda x: x[1], reverse=True)[:3]
    for rank, (cls, pct) in enumerate(top3, 1):
        bar = "█" * int(pct / 5)
        print(f"    {rank}. {cls:<40} {pct:5.1f}%  {bar}")
    print("─" * width + "\n")


# ─────────────────────────────────────────────
# 3.  PREDICTION MODES
# ─────────────────────────────────────────────

SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

def predict_image(model, img_path, class_names):
    """Single-image mode."""
    if not os.path.isfile(img_path):
        print(f"[ERROR] Image not found: {img_path}")
        return None
    result = predict_single(model, img_path, class_names)
    print_result(result)
    return result


def predict_folder(model, folder_path, class_names, save_csv=True):
    """Batch mode – predict all images in a folder."""
    folder = Path(folder_path)
    images = [p for p in folder.iterdir() if p.suffix.lower() in SUPPORTED_EXTS]
    if not images:
        print(f"[WARN] No supported images found in: {folder_path}")
        return []

    print(f"[INFO] Found {len(images)} image(s) in '{folder_path}'. Running predictions...\n")
    results = []
    for img_path in sorted(images):
        result = predict_single(model, str(img_path), class_names)
        print_result(result)
        results.append(result)

    if save_csv:
        import csv
        csv_path = folder / "predictions.csv"
        with open(csv_path, "w", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=["file", "predicted_class", "confidence", "uncertain"])
            writer.writeheader()
            for r in results:
                writer.writerow({k: r[k] for k in ["file", "predicted_class", "confidence", "uncertain"]})
        print(f"[INFO] Results saved to: {csv_path}")

    return results


def predict_camera(model, class_names):
    """
    Live camera mode – captures a frame from the default webcam,
    runs prediction, and displays the annotated result.
    Press 'q' to quit, SPACE to predict the current frame.
    """
    try:
        import cv2
    except ImportError:
        sys.exit("[ERROR] OpenCV not installed. Run: pip install opencv-python")

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        sys.exit("[ERROR] Could not open webcam.")

    print("[INFO] Camera open. Press SPACE to predict, 'q' to quit.")
    font = cv2.FONT_HERSHEY_SIMPLEX

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        display = frame.copy()
        cv2.putText(display, "SPACE=predict  q=quit", (10, 30),
                    font, 0.7, (255, 255, 0), 2)
        cv2.imshow("Plant Disease Detector", display)

        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):
            break
        elif key == ord(' '):
            # Save temp frame and predict
            tmp = "/tmp/_cam_frame.jpg"
            cv2.imwrite(tmp, frame)
            result = predict_single(model, tmp, class_names)
            print_result(result)

            label = f"{result['predicted_class']}  ({result['confidence']}%)"
            color = (0, 200, 0) if not result["uncertain"] else (0, 140, 255)
            cv2.putText(display, label, (10, frame.shape[0] - 15),
                        font, 0.65, color, 2)
            cv2.imshow("Plant Disease Detector", display)
            cv2.waitKey(2000)   # Show result for 2 seconds

    cap.release()
    cv2.destroyAllWindows()
    print("[INFO] Camera closed.")


# ─────────────────────────────────────────────
# 4.  PROGRAMMATIC API  (import this module)
# ─────────────────────────────────────────────

class PlantDiseasePredictor:
    """
    High-level wrapper – use this when importing predict.py into another script.

    Example:
        from predict import PlantDiseasePredictor
        predictor = PlantDiseasePredictor()
        result = predictor.predict("leaf.jpg")
        print(result["predicted_class"], result["confidence"])
    """

    def __init__(self, model_path=MODEL_PATH, class_json="class_indices.json"):
        self.class_names = load_class_names(class_json)
        self.model       = load_trained_model(model_path)

    def predict(self, img_path):
        """Returns a result dict for a single image path."""
        return predict_single(self.model, img_path, self.class_names)

    def predict_batch(self, folder_path):
        """Returns a list of result dicts for all images in a folder."""
        return predict_folder(self.model, folder_path, self.class_names, save_csv=False)


# ─────────────────────────────────────────────
# 5.  CLI ENTRY POINT
# ─────────────────────────────────────────────

def parse_args():
    parser = argparse.ArgumentParser(
        description="Plant Disease CNN – Prediction Script",
        formatter_class=argparse.RawTextHelpFormatter)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--image",  type=str, help="Path to a single image file")
    group.add_argument("--folder", type=str, help="Path to a folder of images (batch mode)")
    group.add_argument("--camera", action="store_true", help="Use webcam for live prediction")
    parser.add_argument("--model", type=str, default=MODEL_PATH,
                        help=f"Path to .keras model file (default: {MODEL_PATH})")
    parser.add_argument("--threshold", type=float, default=CONFIDENCE_THRESHOLD,
                        help=f"Confidence threshold below which prediction is flagged uncertain (default: {CONFIDENCE_THRESHOLD})")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()

    CONFIDENCE_THRESHOLD = args.threshold          # override global

    class_names = load_class_names()
    model       = load_trained_model(args.model)

    if args.image:
        predict_image(model, args.image, class_names)
    elif args.folder:
        predict_folder(model, args.folder, class_names)
    elif args.camera:
        predict_camera(model, class_names)
