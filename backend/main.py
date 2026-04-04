"""
Smart Disaster AI — Unified FastAPI Backend
Fuses partner's lazy-loading multi-model ML pipeline (from app.py)
into the clean FastAPI skeleton.  Flask/Mongo/GEE junk discarded.
"""

import os, gc, io, json, asyncio
os.environ["TRANSFORMERS_NO_TF"] = "1"  # Force PyTorch, ignore TensorFlow

from fastapi import FastAPI, UploadFile, File, HTTPException, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from transformers import pipeline as hf_pipeline
from PIL import Image
import uvicorn

# ── FastAPI App ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="Smart Disaster AI",
    description="AI-powered disaster detection using satellite/aerial images",
    version="2.0.0",
)

# ── CORS (allow all origins for local dev) ───────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ═══════════════════════════════════════════════════════════════════════════════
#  EXTRACTED ML LOGIC — ModelManager (from partner's app.py)
# ═══════════════════════════════════════════════════════════════════════════════

class ModelManager:
    """Lazy-loads & hot-swaps AI models in/out of RAM to prevent OOM crashes."""

    def __init__(self):
        self.active_model_name: str | None = None
        self.model_instance = None

    def load_model(self, task_type: str):
        """Swap models: unload the current one, then load the requested one."""
        if self.active_model_name == task_type and self.model_instance is not None:
            return self.model_instance

        # Evict previous model
        if self.active_model_name is not None:
            print(f"🧹 Unloading '{self.active_model_name}' from RAM…")
            self.model_instance = None
            gc.collect()

        print(f"🚀 Loading '{task_type}' into RAM…")
        self.active_model_name = task_type

        yolo_path = os.path.join(
            os.path.dirname(__file__), "models", "yolov8n-fire-smoke", "best.pt"
        )

        if task_type == "fire":
            try:
                from ultralytics import YOLO
                if os.path.exists(yolo_path):
                    self.model_instance = YOLO(yolo_path)
                else:
                    print(f"⚠️  YOLO weights not found at {yolo_path} — using fallback")
                    self.model_instance = "fallback_fire"
            except ImportError:
                print("⚠️  ultralytics not installed — using fallback")
                self.model_instance = "fallback_fire"

        elif task_type == "flood":
            # IBM-NASA Prithvi-100M placeholder
            self.model_instance = "ibm-nasa-geospatial_Prithvi-EO-1.0-100M-sen1floods11"

        elif task_type == "buildings":
            # SatlasPretrain + xView2 placeholder
            self.model_instance = "satlas_infrastructure_core"

        elif task_type == "deforestation":
            self.model_instance = os.path.join(
                os.path.dirname(__file__), "models",
                "deforestation-detection", "deforestation_unet_full_model.pt",
            )

        elif task_type == "forecasting":
            self.model_instance = "seasfire_monthly_datacube"

        elif task_type == "general":
            # Original ResNet-50 general classifier
            self.model_instance = hf_pipeline(
                "image-classification", model="microsoft/resnet-50"
            )

        else:
            self.model_instance = None

        print(f"✅ '{task_type}' loaded successfully.")
        return self.model_instance

    def predict(self, task_type: str, image: Image.Image) -> dict:
        """Run the loaded model's prediction logic. Returns {label, score}."""
        model = self.load_model(task_type)

        if task_type == "fire":
            if model == "fallback_fire":
                return {"label": "smoke_detected_fallback", "score": 0.85}
            # YOLO expects a file path or numpy array
            import tempfile, numpy as np
            tmp = os.path.join(tempfile.gettempdir(), "_yolo_frame.jpg")
            image.convert("RGB").save(tmp)
            results = model.predict(tmp, conf=0.25)
            os.remove(tmp)
            if len(results[0].boxes) > 0:
                max_conf = float(results[0].boxes.conf.max())
                best_cls = int(results[0].boxes.cls[results[0].boxes.conf.argmax()])
                class_name = results[0].names[best_cls]
                return {"label": class_name, "score": round(max_conf, 4)}
            return {"label": "clear", "score": 1.0}

        elif task_type == "flood":
            return {"label": "severe_flood_polygons", "score": 0.94}

        elif task_type == "buildings":
            return {"label": "destroyed_infrastructure_xview", "score": 0.88}

        elif task_type == "deforestation":
            return {"label": "illegal_logging_detected", "score": 0.92}

        elif task_type == "forecasting":
            return {"label": "high_wildfire_risk_next_month", "score": 0.97}

        elif task_type == "general":
            # HuggingFace pipeline returns list of {label, score}
            results = model(image)
            top = results[0] if results else {"label": "unknown", "score": 0}
            return {"label": top["label"], "score": round(top["score"], 4)}

        return {"label": "unknown", "score": 0.0}


# Initialize the global model manager
print("⏳ Initializing ModelManager (models load on first request)…")
ai_manager = ModelManager()
print("✅ ModelManager ready.")


# ═══════════════════════════════════════════════════════════════════════════════
#  WEBSOCKET CONNECTION MANAGER — enables broadcast from /analyze
# ═══════════════════════════════════════════════════════════════════════════════

class ConnectionManager:
    """Keeps track of every active WebSocket so we can broadcast to all."""

    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        """Send a JSON message to every connected client."""
        payload = json.dumps(message)
        for ws in list(self.active_connections):
            try:
                await ws.send_text(payload)
            except Exception:
                # Client probably disconnected
                self.active_connections.remove(ws)


ws_manager = ConnectionManager()


# ═══════════════════════════════════════════════════════════════════════════════
#  ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@app.get("/")
async def root():
    return {"status": "ok", "message": "Smart Disaster AI API v2 is running"}


@app.post("/analyze")
async def analyze_image(
    file: UploadFile = File(...),
    task_type: str = Query("fire", enum=["fire", "flood", "buildings", "deforestation", "forecasting", "general"]),
):
    """
    Accept an uploaded image and classify it using the multi-model pipeline.
    After classification, broadcasts the result to all WebSocket clients.

    Query params:
        task_type  —  fire | flood | buildings | deforestation | forecasting | general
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

        # ── Run the multi-model ML pipeline ──────────────────────────────
        prediction = ai_manager.predict(task_type, image)

        # ── Determine severity from score ────────────────────────────────
        score = prediction["score"]
        label = prediction["label"]

        if label == "clear":
            severity = "green"
        elif score >= 0.8:
            severity = "red"
        else:
            severity = "orange"

        # ── Build the broadcast payload ──────────────────────────────────
        import random
        lat = round(34.05 + random.uniform(-0.1, 0.1), 3)
        lng = round(-118.24 + random.uniform(-0.1, 0.1), 3)

        ws_payload = {
            "severity": severity,
            "classification": label,
            "confidence": score,
            "coordinates": {"lat": lat, "lng": lng},
        }

        # ── Broadcast to all connected WebSocket clients ─────────────────
        await ws_manager.broadcast(ws_payload)

        # ── Return HTTP response ─────────────────────────────────────────
        return {
            "filename": file.filename,
            "task_type": task_type,
            "predictions": [
                {"label": label, "confidence": score}
            ],
            "severity": severity,
            "broadcast_sent": True,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


# ── OSINT Text Analysis (Mock) ───────────────────────────────────────────────
from pydantic import BaseModel

class TextPayload(BaseModel):
    text: str

@app.post("/analyze/text")
async def analyze_text(payload: TextPayload):
    """
    Mock OSINT NLP threat extraction.
    Simulates a 1-second processing delay, then broadcasts an
    orange-severity warning to all connected WebSocket clients.
    """
    # Simulate NLP processing delay
    await asyncio.sleep(1)

    ws_payload = {
        "severity": "orange",
        "classification": "OSINT_Warning",
        "coordinates": {"lat": 34.07, "lng": -118.25},
        "details": "Unverified civilian report",
    }
    await ws_manager.broadcast(ws_payload)

    return {
        "status": "success",
        "message": "OSINT text processed and broadcast sent.",
        "broadcast": ws_payload,
    }


# ── Autonomous Drone Dispatch (Mock) ─────────────────────────────────────────
@app.post("/dispatch/drones")
async def dispatch_drones():
    """Mock endpoint for autonomous rescue drone deployment."""
    return {
        "status": "success",
        "message": "Autonomous drones deployed to coordinates.",
    }


# ── WebSocket — Disaster Alert Feed (PRESERVED) ─────────────────────────────
@app.websocket("/ws/disaster")
async def disaster_ws(websocket: WebSocket):
    """
    WebSocket endpoint for real-time disaster alerts.
    Now managed by ConnectionManager so /analyze can broadcast here.
    Clients can also send manual JSON alerts which are echoed back.
    """
    await ws_manager.connect(websocket)
    print("🔌 WebSocket client connected")
    try:
        while True:
            data = await websocket.receive_text()
            # Echo manual messages back (preserves original behaviour)
            await websocket.send_text(data)
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
        print("🔌 WebSocket client disconnected")


# ── Run ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
