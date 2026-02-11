// Function that modifies the opacity of non-transparent pixels in a canvas
function modifyImageOpacity(baseCanvas, imageCanvas) {
	let width = imageCanvas.width;
	let height = imageCanvas.height;
	let ctx = imageCanvas.getContext("2d");

	if (!ctx) return;

	let imageData = ctx.getImageData(0, 0, width, height);
	let baseImageData = baseCanvas.getContext("2d").getImageData(0, 0, width, height);
	
	let pixelData = imageData.data;
	
	for (let i = 0; i < pixelData.length; i += 4) {
			if (pixelData[i] > 0 || pixelData[i + 1] > 0 || pixelData[i + 2] > 0) {
					pixelData[i + 3] *= 0.5;
			}
	}

	ctx.putImageData(imageData, 0, 0);
	baseCanvas.getContext("2d").drawImage(imageCanvas, 0, 0);
}

// Main function to draw text on the canvas
let drawTextInCanvas = (canvas, width, height, text) => {
	let context = canvas.getContext("2d");

	if (context) {
			context.clearRect(0, 0, width, height);
			drawText(context, width, height, text);
	}
};

// Function that handles the text drawing process
let drawText = (context, width, height, text) => {
	let angle = -Math.atan2(height, width);
	let distance = Math.sqrt(width * width + height * height);
	let offset = (distance - width) / 2;
	let fontSize = Math.floor(0.018 * distance);
	let lineHeight = 0.8 * fontSize;
	let maxWidth = 1.8 * distance;
	let trimmedText = text.trim().replace(/(?:[.,!?;:]|\s+)$/, "");
	let finalText = (trimmedText + " ⁘ ").toUpperCase();

	let tempCanvas = document.createElement("canvas");
	let tempContext = tempCanvas.getContext("2d");
	if (!tempContext) return;

	tempContext.font = `${fontSize}px "Courier New"`;

	let textWidth = measureTextWidth(tempContext, finalText);
	let repeatCount = Math.ceil(maxWidth / textWidth) + 2;
	let repeatedText = finalText.repeat(repeatCount);
	let finalTextWidth = textWidth * repeatCount;

	let repeatCanvas = document.createElement("canvas");
	repeatCanvas.width = Math.ceil(finalTextWidth);
	repeatCanvas.height = Math.ceil(1.2 * fontSize);

	let repeatContext = repeatCanvas.getContext("2d");
	if (!repeatContext) return;

	repeatContext.font = `${fontSize}px "Courier New"`;
	repeatContext.textBaseline = "middle";
	repeatContext.clearRect(0, 0, repeatCanvas.width, repeatCanvas.height);

	drawRotatingText(repeatContext, repeatedText, 0, repeatCanvas.height / 2, 5, 270, 3);

	let finalCanvas = document.createElement("canvas");
	finalCanvas.width = repeatCanvas.width;
	finalCanvas.height = Math.ceil((Math.ceil(maxWidth / lineHeight) + 4) * lineHeight);

	let finalContext = finalCanvas.getContext("2d");
	if (!finalContext) return;

	for (let i = 0; i < Math.ceil(maxWidth / lineHeight) + 4; i++) {
			let textIndex = (i * Math.max(2, Math.floor(0.15 * finalText.length))) % finalText.length;
			let shiftedText = repeatedText.slice(-textIndex) + repeatedText.slice(0, -textIndex);

			repeatContext.clearRect(0, 0, repeatCanvas.width, repeatCanvas.height);
			drawRotatingText(repeatContext, shiftedText, 0, repeatCanvas.height / 2, 5, 270, 3);

			finalContext.drawImage(repeatCanvas, 0, i * lineHeight - (repeatCanvas.height - lineHeight) / 2);
	}

	context.translate(width / 2, height / 2);
	context.rotate(angle);
	context.translate(-distance / 2 + offset - 0.25 * distance, 0);

	let baseOffset = -maxWidth / 2;
	let randomFactor = 10 * lineHeight;
	let baseSize = maxWidth / 2.5;
	let randomVariation = maxWidth / 6;
	let randomAngle = Math.random() * Math.PI * 2;

	for (let i = 0; i < Math.ceil((maxWidth - baseOffset) / 1); i++) {
			let positionY = baseOffset + i;
			let randomVariationFactor = calculateRandomVariation(positionY, baseOffset, maxWidth, randomFactor, baseSize, randomVariation, randomAngle);

			context.drawImage(finalCanvas, i, 0, 1, finalCanvas.height, positionY, randomVariationFactor - finalCanvas.height / 2, 1, finalCanvas.height);
	}

	context.setTransform(1, 0, 0, 1, 0, 0);
};

// Function to measure the width of a text
function measureTextWidth(context, text) {
	let width = 0;
	for (let char of text) {
			if (char === " ") {
					width += 5;
			} else {
					width += context.measureText(char).width;
			}
	}
	return width;
}

// Function to draw text with rotation
function drawRotatingText(context, text, x, y, lineHeight, angle, spacing) {
	let positionX = x;
	text.split("").forEach((char, index) => {
			if (char === " ") {
					positionX += lineHeight;
			} else {
					context.fillStyle = `hsl(${(angle + index * spacing) % 360}, 70%, 60%)`;
					let charWidth = context.measureText(char).width;
					context.fillText(char, positionX, y);
					positionX += charWidth;
			}
	});
}

// Function to calculate random position variation
function calculateRandomVariation(positionY, baseOffset, maxWidth, randomFactor, baseSize, randomVariation, randomAngle) {
	let t = (positionY - baseOffset) / (maxWidth - baseOffset);
	return randomFactor * (0.7 * Math.sin(t * Math.PI * 2 * (maxWidth / baseSize) + randomAngle) +
			0.3 * Math.sin(t * Math.PI * 2 * (maxWidth / randomVariation) + 1.5 * randomAngle));
}

function drawRoundedRectangle(ctx, x, y, width, height, radius, fill = true) {
	radius = Math.min(radius, width / 2, height / 2);
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.lineTo(x + width - radius, y);
	ctx.arcTo(x + width, y, x + width, y + radius, radius);
	ctx.lineTo(x + width, y + height - radius);
	ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
	ctx.lineTo(x + radius, y + height);
	ctx.arcTo(x, y + height, x, y + height - radius, radius);
	ctx.lineTo(x, y + radius);
	ctx.arcTo(x, y, x + radius, y, radius);
	ctx.closePath();
	if (fill) ctx.fill();
}

function calculateCanvasSize(image) {
	let scaleFactor = Math.max(600 / image.width, 600 / image.height);
	return {
			width: image.width * scaleFactor + 40,
			height: image.height * scaleFactor + 20 + 110,
			scaleFactor
	};
}

function applyGrayscale(ctx, x, y, width, height) {
	let imageData = ctx.getImageData(x, y, width, height);
	let data = imageData.data;
	for (let i = 0; i < data.length; i += 4) {
			let gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
			data[i] = data[i + 1] = data[i + 2] = gray;
	}
	ctx.putImageData(imageData, x, y);
}

function drawImageWithWatermark(ctx, image, scaleFactor) {
	drawRoundedRectangle(ctx, 20, 20, image.width * scaleFactor, image.height * scaleFactor, 10, false);
	ctx.clip();
	ctx.drawImage(image, 0, 0, image.width, image.height, 20, 20, image.width * scaleFactor, image.height * scaleFactor);
	applyGrayscale(ctx, 20, 20, image.width * scaleFactor, image.height * scaleFactor);
}

function addTextWatermark(ctx, canvasHeight, watermarkText) {
	ctx.font = '24px "Instrument Serif"';
	ctx.fillStyle = "black";
	ctx.textAlign = "left";
	ctx.fillText(watermarkText, 20, canvasHeight - 20);
	ctx.textAlign = "right";
	ctx.fillStyle = "#DDDDDD";
	ctx.fillText("v1.0", ctx.canvas.width - 20, canvasHeight - 20);
}

async function processImage(imageSrc, watermarkText, callback) {
	let image = new Image();
	image.src = imageSrc;
	image.onload = async () => {
			let { width, height, scaleFactor } = calculateCanvasSize(image);
			let canvas = document.createElement("canvas");
			canvas.width = width;
			canvas.height = height;
			let ctx = canvas.getContext("2d");
			
			ctx.fillStyle = "white";
			drawRoundedRectangle(ctx, 0, 0, width, height, 10, true);
			ctx.save();
			drawImageWithWatermark(ctx, image, scaleFactor);
			ctx.restore();
			addTextWatermark(ctx, height, watermarkText);

			const otherCanvas = document.createElement("canvas");
			otherCanvas.width = width;
			otherCanvas.height = height;

			drawTextInCanvas(otherCanvas, width, height, watermarkText);
			modifyImageOpacity(canvas, otherCanvas);
			
			canvas.toBlob(blob => callback(URL.createObjectURL(blob)), "image/png");
	};
}
