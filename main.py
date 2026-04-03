"""
Smart Disaster AI — FastAPI Backend
Clean extraction of the HuggingFace image classification pipeline.
All MongoDB, GEE, TensorFlow Hub, and Flask code has been discarded.
"""

import os
os.environ["TRANSFORMERS_NO_TF"] = "1"  # Force PyTorch, ignore TensorFlow

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from transformers import pipeline
from PIL import Image
import io
import uvicorn

# ── FastAPI App ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="Smart Disaster AI",
    description="AI-powered disaster detection using satellite/aerial images",
    version="1.0.0",
)

# ── CORS (allow all origins for local dev) ───────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── HuggingFace Model ───────────────────────────────────────────────────────
# Extracted from the original Flask app.py:
#   disaster_clf = pipeline("image-classification", model="microsoft/resnet-50")
#
# This loads Microsoft's pretrained ResNet-50 image classifier.
# On first run it will download ~100 MB of model weights.
print("⏳ Loading HuggingFace ResNet-50 model...")
disaster_clf = pipeline("image-classification", model="microsoft/resnet-50")
print("✅ Model loaded successfully!")


# ── Endpoints ────────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"status": "ok", "message": "Smart Disaster AI API is running"}


@app.post("/analyze")
async def analyze_image(file: UploadFile = File(...)):
    """
    Accept an uploaded image and classify it using ResNet-50.
    Returns the top-5 predicted labels with confidence scores.
    """
    # Validate file type
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail=f"File must be an image. Got: {file.content_type}",
        )

    try:
        # Read and open the image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")

        # Run the HuggingFace classification pipeline
        results = disaster_clf(image)

        # Format response — pipeline returns list of {label, score}
        predictions = [
            {"label": r["label"], "confidence": round(r["score"], 4)}
            for r in results
        ]

        return {
            "filename": file.filename,
            "predictions": predictions,
            "top_prediction": predictions[0] if predictions else None,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


# ── Run ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
