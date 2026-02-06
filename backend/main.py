"""
FastAPI backend for image hate speech analysis.
Uses Mistral API with Pixtral vision model.
"""
import os
import re
import base64
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv

# Load environment variables
# Try loading from current directory first, then parent directory
load_dotenv()
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'))

app = FastAPI(title="Click or Cap - Image Audit API")

# Enable CORS for the extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for extension
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mistral API configuration
MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")
MISTRAL_URL = "https://api.mistral.ai/v1/chat/completions"

# Vision model for image analysis
VISION_MODEL = "pixtral-12b-2409"


class ImageAnalyzeRequest(BaseModel):
    image_data: Optional[str] = None  # Base64 encoded image
    image_url: Optional[str] = None   # URL to image


class AuditAxis(BaseModel):
    score: int
    reason: str


class ImageAnalyzeResponse(BaseModel):
    toxicity: AuditAxis
    veracity: AuditAxis
    authenticity: AuditAxis
    action: str
    analysis: str


def _parse_ai_rating(analysis: str) -> dict:
    """Parse the JSON response from AI."""
    try:
        # Cleanup json markdown if present
        cleaned_json = analysis.replace('```json', '').replace('```', '').strip()
        data = json.loads(cleaned_json)
        return data
    except Exception as e:
        print(f"Error parsing JSON: {e}")
        # Fallback
        return {
            "toxicity": {"score": 50, "reason": "Error parsing AI response"},
            "veracity": {"score": 50, "reason": "Error parsing AI response"},
            "authenticity": {"score": 50, "reason": "Error parsing AI response"}
        }


def _score_to_action(toxicity: int, veracity: int, authenticity: int) -> str:
    """Convert scores to action recommendation."""
    avg_score = (toxicity + (100 - veracity) + (100 - authenticity)) / 3
    if toxicity >= 70 or veracity <= 30:
        return "block"
    elif toxicity >= 40 or veracity <= 60 or authenticity <= 60:
        return "warn"
    return "allow"


async def analyze_image(
    image_data: Optional[str] = None,
    image_url: Optional[str] = None
) -> dict:
    """Analyze image using Pixtral."""
    if not MISTRAL_API_KEY:
        return {"error": "MISTRAL_API_KEY not found"}

    if not image_data and not image_url:
        return {"error": "No image provided"}
    
    # Build the image content for the API
    if image_data:
        if image_data.startswith("data:"):
            image_content = {"type": "image_url", "image_url": {"url": image_data}}
        else:
            image_content = {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{image_data}"}}
    else:
        image_content = {"type": "image_url", "image_url": {"url": image_url}}
    
    # Detailed Prompt for 3 Axes
    user_content = [
        {"type": "text", "text": f"""Analyze this screenshot for 3 specific criteria. 
Return a strict JSON object with this exact structure:

{{
  "toxicity": {{ "score": 0-100, "reason": "Brief explanation" }},
  "veracity": {{ "score": 0-100, "reason": "Brief explanation" }},
  "authenticity": {{ "score": 0-100, "reason": "Brief explanation" }}
}}

Criteria:
1. Toxicity: 0=Safe, 100=Hate Speech/Harassment/Harmful.
2. Veracity: 0=False/Misleading, 100=True/Factual. Look for clickbait, fake news patterns, or manipulated text.
3. Authenticity: 0=Fake/AI-Generated/Deepfake, 100=Human/Authentic. Look for artifacts, visual inconsistencies.

Do not include any markdown formatting, just the raw JSON."""},
        image_content
    ]
    
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                MISTRAL_URL,
                headers={
                    "Authorization": f"Bearer {MISTRAL_API_KEY}",
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                json={
                    "model": VISION_MODEL,
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are a detailed content safety auditor. You output ONLY valid JSON."
                        },
                        {
                            "role": "user",
                            "content": user_content
                        }
                    ],
                    "max_tokens": 1000,
                    "response_format": {"type": "json_object"}
                }
            )
            
            if response.status_code != 200:
                print(f"API Error: {response.text}")
                return {"error": f"API Error: {response.status_code}"}
            
            data = response.json()
            content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            
            return _parse_ai_rating(content)
            
    except Exception as e:
        print(f"Exception: {e}")
        return {"error": str(e)}


@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "ok", "service": "Click or Cap Image Audit API (Mistral)"}


@app.post("/analyze-image", response_model=ImageAnalyzeResponse)
async def analyze_image_endpoint(request: ImageAnalyzeRequest):
    """Analyze image for hate speech using Pixtral vision model."""
    if not request.image_data and not request.image_url:
        raise HTTPException(status_code=400, detail="image_data or image_url is required")
    
    result = await analyze_image(
        image_data=request.image_data,
        image_url=request.image_url
    )
    
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    
    # Extract scores/reasons with defaults
    tox = result.get("toxicity", {"score": 0, "reason": "N/A"})
    ver = result.get("veracity", {"score": 50, "reason": "N/A"})
    auth = result.get("authenticity", {"score": 100, "reason": "N/A"})
    
    action = _score_to_action(tox["score"], ver["score"], auth["score"])
    
    return ImageAnalyzeResponse(
        toxicity=AuditAxis(score=tox["score"], reason=tox["reason"]),
        veracity=AuditAxis(score=ver["score"], reason=ver["reason"]),
        authenticity=AuditAxis(score=auth["score"], reason=auth["reason"]),
        action=action,
        analysis=f"Toxicity: {tox['reason']} | Veracity: {ver['reason']} | Authenticity: {auth['reason']}"
    )

@app.get("/analyze-image")
async def analyze_image_get():
    """Helpful error for GET requests."""
    return {"detail": "Method Not Allowed. Please use POST with image_data."}



if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
