from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import torchxrayvision as xrv
import torch
import numpy as np
from PIL import Image
from pytorch_grad_cam import GradCAM
from pytorch_grad_cam.utils.model_targets import ClassifierOutputTarget
from pytorch_grad_cam.utils.image import show_cam_on_image
import io
import cv2
import os
from datetime import datetime

app = FastAPI(title="Alphagrid AI Service")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model at startup
print("Loading TorchXRayVision model...")
model = xrv.models.DenseNet(weights="densenet121-res224-all")
model.eval()
print("✅ Model loaded successfully")

# Create uploads directory if it doesn't exist
UPLOAD_DIR = "../backend/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.get("/health")
def health_check():
    return {"status": "ok", "model": "densenet121-res224-all"}

@app.post("/analyze")
async def analyze_xray(file: UploadFile = File(...)):
    try:
        # Read and preprocess image
        contents = await file.read()
        img = Image.open(io.BytesIO(contents)).convert("L").resize((224, 224))
        arr = np.array(img) / 255.0
        
        # Prepare tensor
        tensor = torch.from_numpy(arr).unsqueeze(0).unsqueeze(0).float()
        
        # Run inference
        with torch.no_grad():
            preds = model(tensor)[0]
        
        # Get predictions
        labels = model.pathologies
        predictions = {label: float(pred) for label, pred in zip(labels, preds.tolist())}
        
        # Get top prediction
        top_idx = preds.argmax().item()
        top_prediction = {
            "condition": labels[top_idx],
            "confidence": float(preds[top_idx])
        }
        
        # Generate Grad-CAM heatmap
        target_layers = [model.features.denseblock4.denselayer16.conv2]
        cam = GradCAM(model=model, target_layers=target_layers, use_cuda=False)
        
        targets = [ClassifierOutputTarget(top_idx)]
        grayscale_cam = cam(input_tensor=tensor, targets=targets)[0]
        
        # Create overlay
        rgb_img = np.stack([arr]*3, axis=-1)
        overlay = show_cam_on_image(rgb_img, grayscale_cam, use_rgb=True)
        
        # Save heatmap
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        heatmap_filename = f"heatmap_{timestamp}.png"
        heatmap_path = os.path.join(UPLOAD_DIR, heatmap_filename)
        
        cv2.imwrite(heatmap_path, cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))
        
        return {
            "predictions": predictions,
            "top_prediction": top_prediction,
            "heatmap_filename": heatmap_filename,
            "pathologies": labels
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)


