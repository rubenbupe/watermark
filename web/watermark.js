// Requires watermark-core.js (exposes window.WatermarkCore)
function createCanvas(width, height) {
	let canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return canvas;
}

async function processImage(imageSrc, watermarkText, callback) {
	let image = new Image();
	image.src = imageSrc;
	image.onload = async () => {
			await Promise.all([document.fonts.load('18px "Courier New"'), document.fonts.load('24px "Instrument Serif"')]);
			let canvas = WatermarkCore.renderWatermark(image, watermarkText, {
					createCanvas,
					textFont: '"Courier New"',
					labelFont: '24px "Instrument Serif"'
			});

			canvas.toBlob(blob => callback(URL.createObjectURL(blob)), "image/png");
	};
}
