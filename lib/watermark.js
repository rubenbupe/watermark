const { createCanvas, loadImage, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');


registerFont(path.join(__dirname, '..', 'fonts', 'InstrumentSerif.ttf'), { family: 'Instrument Serif' });
registerFont(path.join(__dirname, '..', 'fonts', 'CourierNew.ttf'), { family: 'Courier New' });
registerFont(path.join(__dirname, '..', 'fonts', 'CalSans.ttf'), { family: 'CalSans' });
registerFont(path.join(__dirname, '..', 'fonts', 'segoe-ui-emoji.ttf'), { family: 'Segoe UI' });


// Función que modifica la opacidad de los píxeles no transparentes de un canvas
function modifyImageOpacity(baseCanvas, imageCanvas) {
    const width = imageCanvas.width; 
    const height = imageCanvas.height; 
    const ctx = imageCanvas.getContext("2d");

    if (!ctx) return;

    const imageData = ctx.getImageData(0, 0, width, height);
    const baseImageData = baseCanvas.getContext("2d").getImageData(0, 0, width, height);
    const pixelData = imageData.data;

    // Modificar la opacidad de los píxeles no transparentes
    for (let i = 0; i < pixelData.length; i += 4) {
        if (pixelData[i] > 0 || pixelData[i + 1] > 0 || pixelData[i + 2] > 0) {
            pixelData[i + 3] *= 0.5; // Reducimos la opacidad
        }
    }

    ctx.putImageData(imageData, 0, 0);
    baseCanvas.getContext("2d").drawImage(imageCanvas, 0, 0);
}

// Función para dibujar el texto en el canvas
let drawTextInCanvas = (canvas, width, height, text) => {
    const context = canvas.getContext("2d");

    if (context) {
        context.clearRect(0, 0, width, height);
        drawText(context, width, height, text);
    }
};

// Función que maneja el proceso de dibujo del texto
let drawText = (context, width, height, text) => {
    const angle = -Math.atan2(height, width);
    const distance = Math.sqrt(width * width + height * height);
    const offset = (distance - width) / 2;
    const fontSize = Math.floor(0.018 * distance);
    const lineHeight = 0.8 * fontSize;
    const maxWidth = 1.8 * distance;
    const trimmedText = text.trim().replace(/(?:[.,!?;:]|\s+)$/, "");
    const finalText = (trimmedText + " ⁘ ").toUpperCase();

    const tempCanvas = createCanvas(0, 0);
    const tempContext = tempCanvas.getContext("2d");

    if (!tempContext) return;

    tempContext.font = `${fontSize}px "Courier New", "Segoe UI"`;

    const textWidth = measureTextWidth(tempContext, finalText);
    const repeatCount = Math.ceil(maxWidth / textWidth) + 2;
    const repeatedText = finalText.repeat(repeatCount);
    const finalTextWidth = textWidth * repeatCount;

    const repeatCanvas = createCanvas(Math.ceil(finalTextWidth), Math.ceil(1.2 * fontSize));
    const repeatContext = repeatCanvas.getContext("2d");

    if (!repeatContext) return;

    repeatContext.font = `${fontSize}px "Courier New", "Segoe UI"`;
    repeatContext.textBaseline = "middle";
    repeatContext.clearRect(0, 0, repeatCanvas.width, repeatCanvas.height);

    drawRotatingText(repeatContext, repeatedText, 0, repeatCanvas.height / 2, 5, 270, 3);

    const finalCanvas = createCanvas(repeatCanvas.width, Math.ceil((Math.ceil(maxWidth / lineHeight) + 4) * lineHeight));
    const finalContext = finalCanvas.getContext("2d");

    if (!finalContext) return;

    for (let i = 0; i < Math.ceil(maxWidth / lineHeight) + 4; i++) {
        const textIndex = (i * Math.max(2, Math.floor(0.15 * finalText.length))) % finalText.length;
        const shiftedText = repeatedText.slice(-textIndex) + repeatedText.slice(0, -textIndex);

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

// Función para medir el ancho de un texto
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


// Función para dibujar el texto con rotación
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

// Función para calcular la variación aleatoria de posición
function calculateRandomVariation(positionY, baseOffset, maxWidth, randomFactor, baseSize, randomVariation, randomAngle) {
    let t = (positionY - baseOffset) / (maxWidth - baseOffset);
    return randomFactor * (0.7 * Math.sin(t * Math.PI * 2 * (maxWidth / baseSize) + randomAngle) +
            0.3 * Math.sin(t * Math.PI * 2 * (maxWidth / randomVariation) + 1.5 * randomAngle));
}

// Función para agregar la marca de agua
function addTextWatermark(ctx, canvasHeight, watermarkText) {
    ctx.font = '24px "CalSans"';
    ctx.fillStyle = "black";
    ctx.textAlign = "left";
    ctx.fillText(watermarkText, 20, canvasHeight - 20);
    ctx.textAlign = "right";
    ctx.fillStyle = "#DDDDDD";
    ctx.fillText("v1.0", ctx.canvas.width - 20, canvasHeight - 20);
}

function calculateCanvasSize(image) {
	let scaleFactor = Math.max(600 / image.width, 600 / image.height);
	return {
			width: image.width * scaleFactor + 40,
			height: image.height * scaleFactor + 20 + 110,
			scaleFactor
	};
}


// Función principal para procesar la imagen y agregar la marca de agua
async function processImage(imageSrc, watermarkText) {
    const image = await loadImage(imageSrc);
    const { width, height, scaleFactor } = calculateCanvasSize(image);
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "white";
    drawRoundedRectangle(ctx, 0, 0, width, height, 10, true);
    ctx.save();
    drawImageWithWatermark(ctx, image, scaleFactor);
    ctx.restore();
    addTextWatermark(ctx, height, watermarkText);

    const otherCanvas = createCanvas(width, height);
    drawTextInCanvas(otherCanvas, width, height, watermarkText);
    modifyImageOpacity(canvas, otherCanvas);

		return canvas.toBuffer();
}

module.exports = { processImage };


// processImage('./test.png', 'Marca de agua de ejemplo').then((buffer) => {
// 		const out = fs.createWriteStream('output-image.png');
// 		out.write(buffer);
// 		out.end();
// 		console.log('La imagen con la marca de agua ha sido guardada como "output-image.png"');
// })


