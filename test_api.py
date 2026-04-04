import requests
import time

API_URL = "http://127.0.0.1:5000/detect"

# Real images for testing different disaster types
test_cases = [
    {
        "name": "Fire Detection (YOLOv8)",
        "payload": {
            "task_type": "fire",
            "image_url": "https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=1000"
        }
    },
    {
        "name": "Flood Segmentation (Prithvi-100M)",
        "payload": {
            "task_type": "flood",
            "image_url": "https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=1000"
        }
    },
    {
        "name": "Damage Assessment (xView2/Satlas)",
        "payload": {
            "task_type": "buildings",
            "image_url": "https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=1000"
        }
    },
    {
        "name": "Deforestation Tracker",
        "payload": {
            "task_type": "deforestation",
            "image_url": "https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=1000"
        }
    },
    {
        "name": "SeasFire Forecasting (Datacube)",
        "payload": {
            "task_type": "forecasting",
            "image_url": "https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=1000"
        }
    }
]

print("🚀 Starting Smart Disaster AI API Tests\n" + "-"*40)

for test in test_cases:
    print(f"⏳ Testing {test['name']}...")
    try:
        response = requests.post(API_URL, json=test["payload"], timeout=15)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Success! Label: {data['prediction']['type']} | Confidence: {data['prediction']['confidence']:.2f}\n")
        else:
            print(f"❌ Failed (Status {response.status_code}): {response.text}\n")
    except requests.exceptions.ConnectionError:
        print("❌ Connection Error: Is the Flask server running on http://127.0.0.1:5000?\n")
    except Exception as e:
        print(f"❌ Error: {e}\n")
        
    time.sleep(1) # Pause slightly between requests

print("🎉 All API Endpoint tests completed.")
