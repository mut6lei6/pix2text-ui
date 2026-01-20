# Pix2Text UI

A web-based user interface for [Pix2Text](https://github.com/breezedeus/Pix2Text), an open-source tool for recognizing text and mathematical formulas (LaTeX) from images.

## Features

- **Image Upload**: Drag & drop or browse to upload images
- **Batch Processing**: Process multiple images at once
- **LaTeX Output**: Get LaTeX representation of mathematical formulas
- **Copy to Clipboard**: Easily copy results

## Installation

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

## Usage

Start the server:
```bash
python app.py
```

Or with uvicorn:
```bash
uvicorn app:app --reload
```

Then open http://localhost:8000 in your browser.

## API Endpoints

- `GET /` - Web UI
- `POST /api/ocr` - Process a single image
- `POST /api/ocr/batch` - Process multiple images
- `GET /api/health` - Health check

## License

MIT
