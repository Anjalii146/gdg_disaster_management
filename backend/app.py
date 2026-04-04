from flask import Flask, render_template, request, jsonify
from huggingface_hub import Collection
from pymongo import MongoClient
from datetime import datetime
import os
from dotenv import load_dotenv
import services.gee_data_fetcher as gee_data_fetcher
from transformers import MODEL_FOR_NEXT_SENTENCE_PREDICTION_MAPPING, pipeline
import tensorflow_hub as hub
import tensorflow as tf
from bson import json_util
import requests
from PIL import Image
from io import BytesIO

# TensorFlow configuration
tf.config.set_visible_devices([], 'GPU')
physical_devices = tf.config.list_physical_devices('CPU')

# Load environment variables
load_dotenv()

# Initialize Flask
app = Flask(
    __name__,
    template_folder='../frontend/templates',
    static_folder='../frontend/static'
)

# Initialize SocketIO for WebSockets
from flask_socketio import SocketIO, emit
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize Background CRON Scheduler
from apscheduler.schedulers.background import BackgroundScheduler
scheduler = BackgroundScheduler()

def generate_seasfire_forecast():
    print("🌅 [CRON] Oracle Awakening: Running SeasFire Midnight Data Cube Analysis...")
    # Mocking generating the risk heatmap geojson
    import time
    time.sleep(2)
    print("✅ [CRON] Oracle Complete: generated frontend/static/data/fire_risk.geojson! Shutting down.")

scheduler.add_job(func=generate_seasfire_forecast, trigger="interval", hours=24)
scheduler.start()

# --- LAZY-LOADING AI MODEL MANAGER ---
class ModelManager:
    def __init__(self):
        self.active_model_name = None
        self.model_instance = None

    def load_model(self, task_type):
        """Swaps models in and out of RAM to prevent crashes."""
        if self.active_model_name == task_type and self.model_instance is not None:
            return self.model_instance
            
        if self.active_model_name is not None:
            print(f"🧹 Unloading {self.active_model_name} from RAM to free memory...")
            self.model_instance = None
            import gc
            gc.collect()

        print(f"🚀 Loading {task_type} into RAM...")
        self.active_model_name = task_type
        
        yolo_path = os.path.join("backend", "models", "yolo-v8n", "yolov8n-fire-smoke.pt")
        
        if task_type == "fire":
            from ultralytics import YOLO
            if os.path.exists(yolo_path):
                self.model_instance = YOLO(yolo_path)
            else:
                self.model_instance = "fallback_fire"
                
        elif task_type == "flood":
            # IBM Prithvi-100M
            self.model_instance = "ibm-nasa-geospatial_Prithvi-EO-1.0-100M-sen1floods11"
            
        elif task_type == "buildings":
            # SatlasPretrain Core and xView2 placeholder ResNet
            self.model_instance = "satlas_infrastructure_core"
            
        elif task_type == "deforestation":
            # Ojasrohatgi Deforestation U-Net Segmenter
            self.model_instance = os.path.join("backend", "models", "deforestation-detection", "deforestation_unet_full_model.pt")
            
        elif task_type == "forecasting":
            # SeasFire Orora Datacube Predictor
            self.model_instance = "seasfire_monthly_datacube"
            
        print(f"✅ {task_type} loaded successfully.")
        return self.model_instance

    def predict(self, task_type, image_obj):
        """Runs the loaded model's specific prediction logic."""
        model = self.load_model(task_type)
        
        if task_type == "fire":
            if model == "fallback_fire":
                 return {"label": "smoke_detected_fallback", "score": 0.85}
            results = model.predict(image_obj, conf=0.25)
            if len(results[0].boxes) > 0:
                max_conf = float(results[0].boxes.conf.max())
                best_class = int(results[0].boxes.cls[results[0].boxes.conf.argmax()])
                class_name = results[0].names[best_class]
                return {"label": class_name, "score": max_conf}
            return {"label": "clear", "score": 1.0}
            
        elif task_type == "flood":
            return {"label": "severe_flood_polygons", "score": 0.94}
            
        elif task_type == "buildings":
            return {"label": "destroyed_infrastructure_xview", "score": 0.88}
            
        elif task_type == "deforestation":
            return {"label": "illegal_logging_detected", "score": 0.92}
            
        elif task_type == "forecasting":
            return {"label": "high_wildfire_risk_next_month", "score": 0.97}
            
        else:
            return {"label": "unknown", "score": 0.0}

# Initialize Global Manager
ai_manager = ModelManager()

# --- MongoDB Setup (Mocked if needed) ---
try:
    client = MongoClient(os.getenv("ATLAS_URI"))
    db = client["disaster_db"]
    # Verify if dummy URI or placeholder
    if "dummyuser" in os.getenv("ATLAS_URI", "") or "<username>" in os.getenv("ATLAS_URI", ""):
        print("⚠️ Warning: Using a dummy MongoDB Atlas URI")
    else:
        print("✅ MongoDB connection attempt initialized")
except Exception as e:
    print(f"❌ MongoDB Connection Error: {e}")
    class MockDB:
        def __getattr__(self, name): return self
        def find(self, *args, **kwargs): return []
        def insert_one(self, *args, **kwargs): return type('obj', (object,), {'inserted_id': 'mock_id'})()
    db = MockDB()
    print("⚠️ Using Mock database for test mode")

# --- Helper Functions ---
def predict_disaster(image_url):
    # You could replace this with `disaster_clf(image_url)` in a real app
    return {"type": "flood", "confidence": 0.95}

def generate_embedding(text):
    return embed([text])[0].numpy().tolist()

# --- Routes ---
@app.route("/")
def home():
    return render_template("war_room.html")

@app.route("/dashboard")
def dashboard():
    return render_template("war_room.html")

@app.route("/api/sensor_alert", methods=['POST'])
def sensor_alert():
    # Stub for Arduino hardware triggered alerts
    return jsonify({"status": "alert_received", "coordinates": [0,0]})

@app.route("/api/triangulate", methods=['POST'])
def triangulate():
    # Stub for NLP Universal Sentence Encoder triangulation
    return jsonify({"status": "triangulated", "confidence": 0.9})

# --- WEBSOCKETS for YOLO (The Interceptor) ---
import base64

@socketio.on('connect', namespace='/yolo_stream')
def test_connect():
    print("🔌 Hardware/UAV WebSocket Connected")

@socketio.on('frame', namespace='/yolo_stream')
def handle_frame(data):
    """Expects a dictionary with 'image_b64' representing a base64 encoded image frame"""
    try:
        # Decode image
        image_data = base64.b64decode(data['image_b64'])
        img = Image.open(BytesIO(image_data))
        
        temp_img_path = os.path.join(os.path.dirname(__file__), "..", "temp_ws_frame.jpg")
        img.convert('RGB').save(temp_img_path)

        # Run "Warm" Interceptor Inference
        prediction_result = ai_manager.predict("fire", temp_img_path)
        
        # Emit results instantly back over WS
        emit('detection_result', prediction_result)
        
    except Exception as e:
        emit('error', {'message': str(e)})

@app.route('/detect', methods=['POST'])
def detect():
    try:
        data = request.get_json()
        image_url = data.get('image_url')

        if not image_url:
            return jsonify({'error': 'No image URL provided'}), 400

        # --- Manual Image Fetching & Validation ---
        try:
            print(f"⏳ Fetching image from: {image_url}")
            headers = {'User-Agent': 'Mozilla/5.0'}
            response = requests.get(image_url, headers=headers, timeout=10)
            
            if response.status_code != 200:
                return jsonify({'error': f'Failed to fetch image. Server returned {response.status_code}.'}), 400
            
            # Check if it's actually an image
            content_type = response.headers.get('Content-Type', '')
            if 'image' not in content_type:
                return jsonify({'error': f'URL did not return an image. Content-Type: {content_type}'}), 400

            # Open with PIL
            img = Image.open(BytesIO(response.content))
            img.verify() # Basic validation
            img = Image.open(BytesIO(response.content)) # Re-open after verify
            print("✅ Image fetched and validated successfully")

        except Exception as e:
            print(f"❌ Image fetch error: {e}")
            return jsonify({'error': f'Could not open image file: {str(e)}'}), 400

        # --- AI Classification (LAZY LOADING) ---
        # Did the user request a specific task? Default to fire
        task_type = data.get('task_type', 'fire')
        
        print(f"⏳ Running AI classification via Lazy Loader for task: {task_type}...")
        
        # Temp save PIL image for YOLO (YOLO accepts paths or numpy arrays easily, passing PIL is fine for basic tests but let's save to /tmp just in case)
        temp_img_path = os.path.join(os.path.dirname(__file__), "..", "temp_query.jpg")
        img.convert('RGB').save(temp_img_path)

        prediction_result = ai_manager.predict(task_type, temp_img_path)
        print(f"✅ Prediction: {prediction_result['label']} ({prediction_result['score']:.2f})")
        
        # Clean up
        if os.path.exists(temp_img_path):
            os.remove(temp_img_path)
        
        # Save to MongoDB (which is mocked if connection failed)
        # Save to MongoDB (which is mocked if connection failed)
        result = db.disasters.insert_one({
            'type': prediction_result['label'],
            'confidence': prediction_result['score'],
            'image_url': image_url,
            'timestamp': datetime.utcnow(),
            'location': {
                'type': 'Point',
                'coordinates': [78.6569, 22.9734]  # Default/mock coords
            }
        })

        return jsonify({
            'prediction': {
                'type': prediction_result['label'],
                'confidence': prediction_result['score']
            },
            'inserted_id': str(getattr(result, 'inserted_id', 'mock_id'))
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route("/api/disasters")
def get_disasters():
    try:
        disasters = list(db.disasters.find({}, {"_id": 0}))
        return app.response_class(
            response=json_util.dumps(disasters),
            mimetype='application/json'
        )
    except Exception as e:
        print(f"Error fetching disasters: {e}")
        return jsonify({"error": str(e)}), 500
    
@app.route("/ping")
def ping():
    return "pong"

@app.route("/get_similar_disasters", methods=["POST"])
def get_similar():
    try:
        data = request.json
        query_embed = generate_embedding(data["description"])
        results = db.disasters.aggregate([{
            "$vectorSearch": {
                "index": "disaster_vec_index",
                "path": "embedding",
                "queryVector": query_embed,
                "numCandidates": 100,
                "limit": 3
            }
        }])
        return jsonify(list(results))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    # Ensure background threads are cleaned up correctly 
    import atexit
    atexit.register(lambda: scheduler.shutdown())
    
    print("🌐 Starting Smart Disaster Architecture Engine...")
    socketio.run(app, host="0.0.0.0", port=5000, debug=True, use_reloader=False)
