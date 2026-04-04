import socketio
import base64
import time
import requests

# We must ensure the client library is installed (`pip install "python-socketio[client]"`)

sio = socketio.Client()
API_WS_URL = "ws://127.0.0.1:5000"

# Fetch a sample image to encode
print("Fetching sample edge camera frame...")
response = requests.get("https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=100")
image_b64 = base64.b64encode(response.content).decode('utf-8')

@sio.event(namespace='/yolo_stream')
def connect():
    print("✅ Connected to YOLO Interceptor Edge Feed")
    print("🚀 Streaming 5 consecutive frames to test latency...")
    for i in range(5):
        start_time = time.time()
        print(f"📡 Sending frame {i+1}...")
        sio.emit('frame', {'image_b64': image_b64, 'frame_id': i}, namespace='/yolo_stream')
        sio.sleep(0.5)

@sio.on('detection_result', namespace='/yolo_stream')
def on_detection(data):
    print(f"🔥 YOLO Detection Received: {data}")

@sio.event(namespace='/yolo_stream')
def disconnect():
    print("🔌 Disconnected from server")

if __name__ == '__main__':
    try:
        sio.connect(API_WS_URL, namespaces=['/yolo_stream'])
        sio.wait()
    except Exception as e:
        print(f"❌ Connection failed: {e}")
