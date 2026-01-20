import os
import uuid
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, UploadFile, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pix2text import Pix2Text
from PIL import Image
import io

app = FastAPI(title="Pix2Text UI", description="Web UI for Pix2Text OCR")

# Setup directories
BASE_DIR = Path(__file__).parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
TEMPLATES_DIR = BASE_DIR / "templates"
STATIC_DIR = BASE_DIR / "static"

templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

# Mount static files
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

# Initialize Pix2Text (lazy loading)
_p2t: Optional[Pix2Text] = None


def get_p2t() -> Pix2Text:
    """Lazy load Pix2Text model."""
    global _p2t
    if _p2t is None:
        _p2t = Pix2Text.from_config()
    return _p2t


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    """Render the main page."""
    return templates.TemplateResponse("index.html", {"request": request})


@app.post("/api/ocr")
async def process_single_image(file: UploadFile = File(...)):
    """Process a single image and return OCR results."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))

        p2t = get_p2t()
        result = p2t.recognize(image)

        return JSONResponse({
            "success": True,
            "filename": file.filename,
            "result": result if isinstance(result, str) else str(result)
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/ocr/batch")
async def process_batch(files: list[UploadFile] = File(...)):
    """Process multiple images and return OCR results."""
    results = []
    p2t = get_p2t()

    for file in files:
        if not file.content_type or not file.content_type.startswith("image/"):
            results.append({
                "filename": file.filename,
                "success": False,
                "error": "File must be an image"
            })
            continue

        try:
            contents = await file.read()
            image = Image.open(io.BytesIO(contents))
            result = p2t.recognize(image)

            results.append({
                "filename": file.filename,
                "success": True,
                "result": result if isinstance(result, str) else str(result)
            })
        except Exception as e:
            results.append({
                "filename": file.filename,
                "success": False,
                "error": str(e)
            })

    return JSONResponse({"results": results})


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
