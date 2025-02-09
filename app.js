const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
		console.error('API_KEY is required');
		process.exit(1);
}

const multer  = require('multer');
const { processImage } = require('./lib/watermark');
const upload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 10 * 1024 * 1024, // 10 MB
	}
}).single('image')

app.get('/status', (req, res) => {
		res.send('OK');
});

const mimes = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'];

// Endpoint that receives an image and processes it
app.post('/watermark', upload, (req, res) => {
		// Get image

		if (req.headers['x-api-key'] !== API_KEY) {
				return res.status(403).send('Unauthorized');
		}
		
		const image = req.file;
		if (!image) {
				return res.status(400).send('No image uploaded');
		}

		if (!mimes.includes(image.mimetype)) {
				return res.status(400).send('Invalid image type');
		}

		const watermarkText = req.body.text;

		if (!watermarkText || typeof watermarkText !== 'string' || watermarkText.length === 0) {
				return res.status(400).send('No watermark text provided');
		}

		if (watermarkText.length > 128) {
				return res.status(400).send('Watermark text is too long');
		}

		// Process image
		processImage(image.buffer, watermarkText).then((buffer) => {
				res.set('Content-Type', 'image/png');
				res.send(buffer);
		})
});

app.listen(port, () => {
		console.log(`Listening at http://localhost:${port}`);
});



