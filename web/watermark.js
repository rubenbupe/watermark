// Función que modifica la opacidad de los píxeles no transparentes de un canvas
function modifyImageOpacity(baseCanvas, imageCanvas) {
	let width = imageCanvas.width; // Ancho del canvas de la imagen
	let height = imageCanvas.height; // Alto del canvas de la imagen
	let ctx = imageCanvas.getContext("2d"); // Contexto 2D del canvas de la imagen

	if (!ctx) return; // Si no se puede obtener el contexto, terminamos la función

	// Obtener los datos de los píxeles de la imagen y del canvas base
	let imageData = ctx.getImageData(0, 0, width, height); // Datos de píxeles del canvas de la imagen
	let baseImageData = baseCanvas.getContext("2d").getImageData(0, 0, width, height); // Datos de píxeles del canvas base
	
	let pixelData = imageData.data; // Accedemos a los datos de píxeles de la imagen
	
	// Modificar la opacidad de los píxeles no transparentes
	for (let i = 0; i < pixelData.length; i += 4) {
			// Si el píxel tiene valores de color (no es completamente transparente)
			if (pixelData[i] > 0 || pixelData[i + 1] > 0 || pixelData[i + 2] > 0) {
					// Reducimos la opacidad del píxel (se reduce al 50% de su valor original)
					pixelData[i + 3] *= 0.5;
			}
	}

	// Colocar los datos de los píxeles modificados en el contexto de la imagen
	ctx.putImageData(imageData, 0, 0);
	
	// Dibujar la imagen modificada en el canvas base
	baseCanvas.getContext("2d").drawImage(imageCanvas, 0, 0);
}


// ------

// Función principal para dibujar el texto en el canvas
let drawTextInCanvas = (canvas, width, height, text) => {
	let context = canvas.getContext("2d");

	if (context) {
			// Limpiar el canvas antes de dibujar
			context.clearRect(0, 0, width, height);
			drawText(context, width, height, text);
	}
};

// Función que maneja el proceso de dibujo del texto
let drawText = (context, width, height, text) => {
	// Cálculos iniciales
	let angle = -Math.atan2(height, width); // Ángulo de rotación
	let distance = Math.sqrt(width * width + height * height); // Distancia diagonal
	let offset = (distance - width) / 2; // Offset para centrar el texto
	let fontSize = Math.floor(0.018 * distance); // Tamaño de fuente proporcional
	let lineHeight = 0.8 * fontSize; // Altura de línea
	let maxWidth = 1.8 * distance; // Ancho máximo permitido para el texto
	let trimmedText = text.trim().replace(/(?:[.,!?;:]|\s+)$/, ""); // Limpiar el texto de signos de puntuación finales
	let finalText = (trimmedText + " ⁘ ").toUpperCase(); // Añadir " ⁘ " y convertir a mayúsculas

	// Crear un canvas temporal para medir el ancho del texto
	let tempCanvas = document.createElement("canvas");
	let tempContext = tempCanvas.getContext("2d");
	if (!tempContext) return;

	tempContext.font = `${fontSize}px "Courier New"`;

	// Medir el ancho del texto
	let textWidth = measureTextWidth(tempContext, finalText);
	let repeatCount = Math.ceil(maxWidth / textWidth) + 2;
	let repeatedText = finalText.repeat(repeatCount);
	let finalTextWidth = textWidth * repeatCount;

	// Crear un canvas para dibujar el texto repetido
	let repeatCanvas = document.createElement("canvas");
	repeatCanvas.width = Math.ceil(finalTextWidth);
	repeatCanvas.height = Math.ceil(1.2 * fontSize);

	let repeatContext = repeatCanvas.getContext("2d");
	if (!repeatContext) return;

	repeatContext.font = `${fontSize}px "Courier New"`;
	repeatContext.textBaseline = "middle";
	repeatContext.clearRect(0, 0, repeatCanvas.width, repeatCanvas.height);

	// Dibujar el texto repetido con rotación
	drawRotatingText(repeatContext, repeatedText, 0, repeatCanvas.height / 2, 5, 270, 3);

	// Crear un canvas final para la animación
	let finalCanvas = document.createElement("canvas");
	finalCanvas.width = repeatCanvas.width;
	finalCanvas.height = Math.ceil((Math.ceil(maxWidth / lineHeight) + 4) * lineHeight);

	let finalContext = finalCanvas.getContext("2d");
	if (!finalContext) return;

	// Dibujar el texto repetido en las posiciones correctas
	for (let i = 0; i < Math.ceil(maxWidth / lineHeight) + 4; i++) {
			let textIndex = (i * Math.max(2, Math.floor(0.15 * finalText.length))) % finalText.length;
			let shiftedText = repeatedText.slice(-textIndex) + repeatedText.slice(0, -textIndex);

			repeatContext.clearRect(0, 0, repeatCanvas.width, repeatCanvas.height);
			drawRotatingText(repeatContext, shiftedText, 0, repeatCanvas.height / 2, 5, 270, 3);

			finalContext.drawImage(repeatCanvas, 0, i * lineHeight - (repeatCanvas.height - lineHeight) / 2);
	}

	// Dibujar el canvas final en el canvas principal con la transformación de rotación
	context.translate(width / 2, height / 2);
	context.rotate(angle);
	context.translate(-distance / 2 + offset - 0.25 * distance, 0);

	// Generar la animación o el patrón de texto en el canvas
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

	// Restablecer la transformación
	context.setTransform(1, 0, 0, 1, 0, 0);
};

// Función para medir el ancho de un texto
function measureTextWidth(context, text) {
	let width = 0;
	for (let char of text) {
			if (char === " ") {
					width += 5; // Espacio entre palabras
			} else {
					width += context.measureText(char).width;
			}
	}
	return width;
}

// Función para dibujar el texto con rotación
function drawRotatingText(context, text, x, y, lineHeight, angle, spacing) {
	let positionX = x;
	text.split("").forEach((char, index) => {
			if (char === " ") {
					positionX += lineHeight; // Ajuste de espacio para las palabras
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




// ------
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
