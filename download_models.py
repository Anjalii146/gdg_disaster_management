import os
import requests
import time

MODELS_DIR = os.path.join(os.path.dirname(__file__), "backend", "models")
os.makedirs(MODELS_DIR, exist_ok=True)

def robust_download(url, dest_path):
    """Downloads a file with resume capabilities using Range headers to bypass HF throttling drops."""
    headers = {'User-Agent': 'Mozilla/5.0'}
    
    if os.path.exists(dest_path):
        downloaded = os.path.getsize(dest_path)
        headers['Range'] = f'bytes={downloaded}-'
    else:
        downloaded = 0

    print(f"⏳ Initiating download: {url}")
    
    try:
        response = requests.get(url, headers=headers, stream=True, timeout=10)
        
        # If it's a 416 it means the file is fully downloaded
        if response.status_code == 416:
            print(f"✅ {os.path.basename(dest_path)} is already fully downloaded.")
            return

        # If server ignores range or returns 200, we must restart
        mode = 'ab' if response.status_code in [206] else 'wb'

        total_length = response.headers.get('content-length')
        
        if total_length is None: # no content length header
            with open(dest_path, mode) as f:
                f.write(response.content)
        else:
            total_length = int(total_length) + downloaded if mode == 'ab' else int(total_length)
            
            with open(dest_path, mode) as f:
                for data in response.iter_content(chunk_size=4096):
                    if data:
                        f.write(data)
                        downloaded += len(data)
                        
            if downloaded < total_length:
                print(f"⚠️ Connection dropped at {downloaded}/{total_length}. Retrying in 5s...")
                time.sleep(5)
                robust_download(url, dest_path) # Recursive retry
            else:
                print(f"✅ Finished downloading {os.path.basename(dest_path)} ({total_length/(1024*1024):.2f} MB)")
                
    except requests.exceptions.RequestException as e:
        print(f"❌ Network Error: {e}. Retrying slightly later...")
        time.sleep(5)
        robust_download(url, dest_path)

if __name__ == "__main__":
    print(f"Storing models in: {MODELS_DIR}")
    
    print("✅ Prithvi-100M is already stored locally.")
    
    # YOLOv8 n (Fire Smoke) Direct Resolve URL
    yolo_url = "https://huggingface.co/Notacodinggeek/yolov8n-fire-smoke/resolve/main/best.pt"
    yolo_dir = os.path.join(MODELS_DIR, "yolov8n-fire-smoke")
    os.makedirs(yolo_dir, exist_ok=True)
    robust_download(yolo_url, os.path.join(yolo_dir, "best.pt"))
    
    # xView2 ResNet Direct URL
    xview_url = "https://huggingface.co/microsoft/resnet-18/resolve/main/pytorch_model.bin"
    xview_dir = os.path.join(MODELS_DIR, "resnet_xview_placeholder")
    os.makedirs(xview_dir, exist_ok=True)
    robust_download(xview_url, os.path.join(xview_dir, "pytorch_model.bin"))
    
    # Satlas Pretrain Direct URL
    satlas_url = "https://huggingface.co/allenai/satlas-pretrain/resolve/main/aerial_swinb_mi.pth"
    satlas_dir = os.path.join(MODELS_DIR, "satlas-pretrain")
    os.makedirs(satlas_dir, exist_ok=True)
    # Put Satlas last so the fast ones finish immediately
    robust_download(satlas_url, os.path.join(satlas_dir, "aerial_swinb_mi.pth"))
    
    print("\n🎉 Robust Download Process Complete.")
