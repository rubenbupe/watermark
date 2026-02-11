# Watermark Generator

Node.js application that adds watermarks with gradient effects to images to protect them from being easily copied by hand or by AI. You may use it as a standalone API or through the provided web interface. The main use case is to protect ID documents, passports, and similar sensitive images.

## Installation

```bash
npm install
cp env.example .env
# Edit .env and set your API_KEY
npm start
```

## API Usage

**POST** `/watermark`

Headers: `x-api-key: your-api-key`

Body (multipart/form-data):
- `image`: Image file (max 10MB, JPEG/PNG/WebP/HEIC)
- `text`: Watermark text (max 128 chars)

```bash
curl -X POST http://localhost:3000/watermark \
  -H "x-api-key: your-api-key" \
  -F "image=@image.jpg" \
  -F "text=Valid for hotel registration" \
  --output result.png
```

## Web Interface

Open `web/index.html` in your browser to use the visual interface.

## Docker

```bash
docker build -t watermark-app .
docker run -p 3000:3000 -e API_KEY=your-api-key watermark-app
```