// Watermark algorithm shared by the API (node-canvas) and the web interface (DOM canvas).
// Canvas 2D port of the PIXI/WebGL reference algorithm, reproducing its output:
// base (document) -> wavy glyph text -> multi-bulge distortion -> adaptive contrast blend
// -> footer -> desaturated image with the color revealed along Perlin isolines.
(function (root, factory) {
	if (typeof module === "object" && module.exports) {
		module.exports = factory();
	} else {
		root.WatermarkCore = factory();
	}
})(typeof self !== "undefined" ? self : this, function () {
	const BORDER = 20;
	const BOTTOM = 110;
	const DOCUMENT_SIZE = 1000;
	const FONT_SIZE = 18;
	const TEXT_ALPHA = 0.65;
	const SEPARATOR = [" ", "⁘", " "];

	// Cryptographically secure random number in [0, 1)
	function secureRandom() {
		return crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000;
	}

	function splitGraphemes(text) {
		if (typeof Intl !== "undefined" && Intl.Segmenter) {
			let segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
			return Array.from(segmenter.segment(text), s => s.segment);
		}
		return Array.from(text);
	}

	// Ascent and descent of a font the way PIXI measures them (ink extent of "|ÉqÅ")
	function measureFont(ctx, font) {
		ctx.font = font;
		let metrics = ctx.measureText("|ÉqÅ");
		let ascent = Math.ceil(metrics.actualBoundingBoxAscent);
		let descent = Math.ceil(metrics.actualBoundingBoxDescent);
		return { ascent, descent, fontSize: ascent + descent };
	}

	// ---------------------------------------------------------------------------
	// Waves: a weighted sum of sines shared by every text line
	// ---------------------------------------------------------------------------

	function generateWaves(count, minPeriod, maxPeriod, minAmplitude, maxAmplitude) {
		let waves = [];
		for (let i = 0; i < count; i++) {
			waves.push({
				period: minPeriod + secureRandom() * (maxPeriod - minPeriod),
				phase: 2 * secureRandom() * Math.PI,
				amplitude: minAmplitude + secureRandom() * (maxAmplitude - minAmplitude),
				weight: 0.5 + 0.5 * secureRandom()
			});
		}
		return waves;
	}

	function waveY(x, start, end, waves) {
		let t = (x - start) / (end - start);
		let sum = 0;
		let weights = 0;
		for (let wave of waves) {
			sum += Math.sin((2 * Math.PI * t) / wave.period + wave.phase) * wave.amplitude * wave.weight;
			weights += wave.weight;
		}
		return weights > 0 ? sum / weights : 0;
	}

	// ---------------------------------------------------------------------------
	// Wavy text layer: one glyph sprite at a time, rotated along the wave tangent
	// ---------------------------------------------------------------------------

	// Each glyph is rasterized like a PIXI Text: ceil(advance) x (ascent + descent), baseline at ascent
	function buildGlyphCache(createCanvas, chars, font, strokeWidth) {
		let measure = createCanvas(1, 1).getContext("2d");
		let { ascent, fontSize: height } = measureFont(measure, font);
		let cache = new Map();
		for (let char of chars) {
			if (cache.has(char)) continue;
			let advance = Math.ceil(Math.max(1, measure.measureText(char).width));
			let canvas = createCanvas(advance, height);
			let ctx = canvas.getContext("2d");
			ctx.font = font;
			ctx.fillStyle = "black";
			ctx.fillText(char, 0, ascent);
			if (strokeWidth > 0) {
				ctx.lineWidth = strokeWidth;
				ctx.strokeStyle = "black";
				ctx.strokeText(char, 0, ascent);
			}
			cache.set(char, { canvas, advance, empty: !char.trim() });
		}
		return cache;
	}

	// Draws the text into `layer` (offset by `margin` on every side of the screen) and returns
	// the screen-space bounding box of the glyphs, which anchors the bulge distribution
	function drawWavyText(layer, screenWidth, screenHeight, margin, text, fontFamily, strokeWidth, createCanvas) {
		let diagonal = Math.sqrt(screenWidth * screenWidth + screenHeight * screenHeight);
		let fontSize = FONT_SIZE;
		let cycle = splitGraphemes(text).concat(SEPARATOR);
		let glyphs = buildGlyphCache(createCanvas, cycle, `${fontSize}px ${fontFamily}`, strokeWidth);

		let amplitude = 0.6 * fontSize;
		let waves = generateWaves(2, 1 / 6, 1 / 12, amplitude, 3 * amplitude);
		let startX = -diagonal / 2;
		let endX = 1.5 * diagonal;
		let angleAt = x => Math.atan((waveY(x + 1, startX, endX, waves) - waveY(x - 1, startX, endX, waves)) / 2);

		// Same culling bounds as the reference (rotation + bulge buffers)
		let maxSide = Math.max(screenWidth, screenHeight);
		let limit = maxSide / 2 + 0.2 * maxSide;
		let lineCount = 2 * Math.ceil(diagonal / fontSize);

		let rotation = -Math.PI / 2 + secureRandom() * Math.PI;
		let centerX = screenWidth / 2;
		let centerY = screenHeight / 2;
		let bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

		layer.save();
		layer.globalAlpha = TEXT_ALPHA;
		layer.translate(margin + centerX, margin + centerY);
		layer.rotate(rotation);

		for (let line = 0; line < lineCount; line++) {
			let baseY = line * fontSize - diagonal / 2;
			if (baseY + fontSize < -limit || baseY - fontSize > limit) continue;

			let x = startX + (line % 2) * 0.5 * fontSize;
			let index = (4 * line) % cycle.length;

			while (x < endX) {
				let char = cycle[index];
				index = (index + 1) % cycle.length;
				let glyph = glyphs.get(char);
				let gx = x + glyph.advance / 2;
				x += glyph.advance;

				if (gx < -limit || gx > limit) continue;
				let gy = baseY + waveY(gx, startX, endX, waves);
				if (gy < -limit || gy > limit) continue;

				let angle = angleAt(gx);
				let w = glyph.canvas.width / 2;
				let h = glyph.canvas.height / 2;

				// Screen-space corners of the rotated sprite, for the container bounds
				let cosG = Math.cos(angle);
				let sinG = Math.sin(angle);
				let cosR = Math.cos(rotation);
				let sinR = Math.sin(rotation);
				for (let [cx, cy] of [[-w, -h], [w, -h], [w, h], [-w, h]]) {
					let lx = gx + cx * cosG - cy * sinG;
					let ly = gy + cx * sinG + cy * cosG;
					let sx = centerX + lx * cosR - ly * sinR;
					let sy = centerY + lx * sinR + ly * cosR;
					if (sx < bounds.minX) bounds.minX = sx;
					if (sy < bounds.minY) bounds.minY = sy;
					if (sx > bounds.maxX) bounds.maxX = sx;
					if (sy > bounds.maxY) bounds.maxY = sy;
				}

				if (glyph.empty) continue;
				layer.save();
				layer.translate(gx, gy);
				layer.rotate(angle);
				layer.drawImage(glyph.canvas, -w, -h);
				layer.restore();
			}
		}

		layer.restore();
		return { bounds, diagonal };
	}

	// ---------------------------------------------------------------------------
	// Multi-bulge distortion over the text layer (Poisson disk distributed)
	// ---------------------------------------------------------------------------

	// Bridson's Poisson disk sampling (candidates between minDistance and 2 * minDistance)
	function poissonDisk(width, height, minDistance, tries) {
		let cellSize = minDistance / Math.SQRT2;
		let cols = Math.ceil(width / cellSize);
		let rows = Math.ceil(height / cellSize);
		let grid = new Array(cols * rows).fill(null);
		let points = [];
		let active = [];

		let add = point => {
			points.push(point);
			active.push(point);
			grid[Math.floor(point[1] / cellSize) * cols + Math.floor(point[0] / cellSize)] = point;
		};

		let isFar = (x, y) => {
			let col = Math.floor(x / cellSize);
			let row = Math.floor(y / cellSize);
			for (let r = Math.max(0, row - 2); r <= Math.min(rows - 1, row + 2); r++) {
				for (let c = Math.max(0, col - 2); c <= Math.min(cols - 1, col + 2); c++) {
					let other = grid[r * cols + c];
					if (other && (other[0] - x) ** 2 + (other[1] - y) ** 2 < minDistance * minDistance) return false;
				}
			}
			return true;
		};

		add([secureRandom() * width, secureRandom() * height]);

		while (active.length > 0) {
			let activeIndex = Math.floor(secureRandom() * active.length);
			let [px, py] = active[activeIndex];
			let found = false;
			for (let i = 0; i < tries; i++) {
				let angle = secureRandom() * 2 * Math.PI;
				let distance = minDistance * (1 + secureRandom());
				let x = px + Math.cos(angle) * distance;
				let y = py + Math.sin(angle) * distance;
				if (x >= 0 && x < width && y >= 0 && y < height && isFar(x, y)) {
					add([x, y]);
					found = true;
					break;
				}
			}
			if (!found) active.splice(activeIndex, 1);
		}

		return points;
	}

	function nextPow2(value) {
		return Math.pow(2, Math.ceil(Math.log2(Math.max(1, value))));
	}

	// Returns the distorted text coverage (0..1 per screen pixel). As in the reference shader,
	// bulge centers are sampled over a 1.5 * diagonal x diagonal area whose origin is the
	// top-left corner of the text container's bounding box (the filter frame). PIXI renders that
	// frame into a power-of-two texture, so the shader's coordinate space is the frame scaled by
	// frame / pow2 on each axis: in screen pixels the bulges end up larger, sparser and elliptical.
	function applyBulges(layer, screenWidth, screenHeight, margin, textBounds, diagonal) {
		let frameX = Math.floor(textBounds.minX);
		let frameY = Math.floor(textBounds.minY);
		let frameWidth = Math.ceil(textBounds.maxX) - frameX;
		let frameHeight = Math.ceil(textBounds.maxY) - frameY;
		let scaleX = frameWidth / nextPow2(frameWidth);
		let scaleY = frameHeight / nextPow2(frameHeight);

		let bulges = poissonDisk(1.5 * diagonal, diagonal, 300, 10).map(([x, y]) => ({
			x,
			y,
			radius: 200 + secureRandom() * 200,
			strength: 0.1 + 0.3 * secureRandom()
		}));

		let layerWidth = layer.canvas.width;
		let layerHeight = layer.canvas.height;
		let src = layer.getImageData(0, 0, layerWidth, layerHeight).data;
		let coverage = new Float32Array(screenWidth * screenHeight);
		let alphaAt = (sx, sy) => {
			if (sx < 0 || sy < 0 || sx >= layerWidth || sy >= layerHeight) return 0;
			return src[(sy * layerWidth + sx) * 4 + 3];
		};

		for (let py = 0; py < screenHeight; py++) {
			for (let px = 0; px < screenWidth; px++) {
				// Shader coordinate of this pixel
				let x = (px + 0.5 - frameX) * scaleX;
				let y = (py + 0.5 - frameY) * scaleY;

				// Same inverse mapping as BulgePinchFilter, chained over every bulge
				for (let b of bulges) {
					let dx = x - b.x;
					let dy = y - b.y;
					let distance = Math.sqrt(dx * dx + dy * dy);
					if (distance >= b.radius || distance === 0) continue;
					let percent = distance / b.radius;
					let factor = 1 + ((Math.pow(percent, 1 + b.strength * 0.75) * b.radius) / distance - 1) * (1 - percent);
					x = b.x + dx * factor;
					y = b.y + dy * factor;
				}

				// Back to screen pixels; samples outside the text frame are transparent
				let fx = x / scaleX;
				let fy = y / scaleY;
				if (fx < 0 || fy < 0 || fx > frameWidth || fy > frameHeight) continue;

				// Bilinear sampling, like the GPU texture lookup
				fx += frameX + margin - 0.5;
				fy += frameY + margin - 0.5;
				let x0 = Math.floor(fx);
				let y0 = Math.floor(fy);
				let tx = fx - x0;
				let ty = fy - y0;
				let alpha = alphaAt(x0, y0) * (1 - tx) * (1 - ty) + alphaAt(x0 + 1, y0) * tx * (1 - ty) +
					alphaAt(x0, y0 + 1) * (1 - tx) * ty + alphaAt(x0 + 1, y0 + 1) * tx * ty;
				coverage[py * screenWidth + px] = alpha / 255;
			}
		}

		return coverage;
	}

	// ---------------------------------------------------------------------------
	// Adaptive contrast: glyphs turn black over light areas and white over dark ones
	// ---------------------------------------------------------------------------

	function blendContrast(base, coverage, alpha) {
		let { width, height } = base.canvas;
		let baseData = base.getImageData(0, 0, width, height);
		let bg = baseData.data;

		for (let p = 0; p < coverage.length; p++) {
			let a = coverage[p] * alpha;
			if (a === 0) continue;
			let i = p * 4;
			let luminance = (0.299 * bg[i] + 0.587 * bg[i + 1] + 0.114 * bg[i + 2]) / 255;
			let target = luminance > 0.5 ? 0 : 255;
			bg[i] += (target - bg[i]) * a;
			bg[i + 1] += (target - bg[i + 1]) * a;
			bg[i + 2] += (target - bg[i + 2]) * a;
		}

		base.putImageData(baseData, 0, 0);
	}

	// ---------------------------------------------------------------------------
	// Footer (project's own layout and typography)
	// ---------------------------------------------------------------------------

	function addTextWatermark(ctx, canvasHeight, watermarkText, labelFont) {
		ctx.font = labelFont;
		ctx.fillStyle = "black";
		ctx.textAlign = "left";
		ctx.fillText(watermarkText, 20, canvasHeight - 20);
		ctx.textAlign = "right";
		ctx.fillStyle = "#DDDDDD";
		ctx.fillText("v1.0", ctx.canvas.width - 20, canvasHeight - 20);
	}

	// ---------------------------------------------------------------------------
	// Isolines: desaturated image with the original color showing through contour lines
	// ---------------------------------------------------------------------------

	function generatePermutationTable() {
		let p = Array.from({ length: 256 }, (_, i) => i);
		for (let i = 255; i > 0; i--) {
			let j = Math.floor(secureRandom() * (i + 1));
			[p[i], p[j]] = [p[j], p[i]];
		}
		let table = new Array(512);
		for (let i = 0; i < 512; i++) table[i] = p[i & 255];
		return table;
	}

	function perlin(p, x, y) {
		let fade = t => t * t * t * (t * (6 * t - 15) + 10);
		let lerp = (a, b, t) => a + t * (b - a);
		let grad = (hash, gx, gy) => {
			let h = hash & 15;
			let u = h < 8 ? gx : gy;
			let v = h < 4 ? gy : h === 12 || h === 14 ? gx : 0;
			return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
		};

		let X = Math.floor(x) & 255;
		let Y = Math.floor(y) & 255;
		let fx = x - Math.floor(x);
		let fy = y - Math.floor(y);
		let u = fade(fx);
		let v = fade(fy);

		return 0.5 * lerp(
			lerp(grad(p[p[X] + Y], fx, fy), grad(p[p[X + 1] + Y], fx - 1, fy), u),
			lerp(grad(p[p[X] + Y + 1], fx, fy - 1), grad(p[p[X + 1] + Y + 1], fx - 1, fy - 1), u),
			v
		) + 0.5;
	}

	// Strokes the contour lines (one per pixel cell, as the reference) into ctx
	function drawIsolines(ctx, width, height, lineWidth) {
		let p = generatePermutationTable();
		let frequency = 1.2 / Math.max(width, height);
		let field = new Float32Array(width * height);
		let min = Infinity;
		let max = -Infinity;

		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				let nx = x * frequency;
				let ny = y * frequency;
				let value = perlin(p, nx, ny) + 0.7 * perlin(p, 2 * nx, 2 * ny) +
					0.5 * perlin(p, 4 * nx, 4 * ny) + 0.3 * perlin(p, 8 * nx, 8 * ny);
				field[y * width + x] = value;
				if (value < min) min = value;
				if (value > max) max = value;
			}
		}
		for (let i = 0; i < field.length; i++) field[i] = (field[i] - min) / (max - min);

		let levels = Math.ceil(Math.max(width, height) / 30);
		ctx.lineWidth = lineWidth;
		ctx.lineCap = "butt";
		ctx.strokeStyle = "white";

		// Marching squares, one pass per level
		for (let l = 0; l <= levels; l++) {
			let level = l / levels;
			ctx.beginPath();
			for (let x = 0; x < width - 1; x++) {
				for (let y = 0; y < height - 1; y++) {
					let v0 = field[y * width + x];
					let v1 = field[y * width + x + 1];
					let v2 = field[(y + 1) * width + x + 1];
					let v3 = field[(y + 1) * width + x];
					let c0 = v0 >= level;
					let c1 = v1 >= level;
					let c2 = v2 >= level;
					let c3 = v3 >= level;
					if (c0 === c1 && c1 === c2 && c2 === c3) continue;
					let edges = [];
					if (c0 !== c3) edges.push([x, y + (level - v0) / (v3 - v0)]);
					if (c1 !== c2) edges.push([x + 1, y + (level - v1) / (v2 - v1)]);
					if (c0 !== c1) edges.push([x + (level - v0) / (v1 - v0), y]);
					if (c3 !== c2) edges.push([x + (level - v3) / (v2 - v3), y + 1]);
					if (edges.length === 2) {
						ctx.moveTo(edges[0][0], edges[0][1]);
						ctx.lineTo(edges[1][0], edges[1][1]);
					}
				}
			}
			ctx.stroke();
		}
	}

	// Composites the image: desaturated everywhere, original color where the isoline mask is set
	function applyIsolines(base, createCanvas) {
		let { width, height } = base.canvas;
		let mask = createCanvas(width, height).getContext("2d");
		drawIsolines(mask, width, height, 3);
		let maskData = mask.getImageData(0, 0, width, height).data;

		let imageData = base.getImageData(0, 0, width, height);
		let data = imageData.data;
		for (let i = 0; i < data.length; i += 4) {
			// Stencil masks are binary
			if (maskData[i + 3] >= 128) continue;
			// Plain channel average, as PIXI's ColorMatrixFilter.desaturate()
			let gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
			data[i] = data[i + 1] = data[i + 2] = gray;
		}
		base.putImageData(imageData, 0, 0);
	}

	// ---------------------------------------------------------------------------
	// Main entry point
	// ---------------------------------------------------------------------------

	// options: { createCanvas(width, height), textFont: CSS font family for the wavy text,
	//            labelFont: CSS font for the footer,
	//            textStroke?: extra glyph weight (px) for rasterizers thinner than the browser's }
	function renderWatermark(image, watermarkText, options) {
		let { createCanvas, textFont, labelFont, textStroke = 0 } = options;
		let scaleFactor = DOCUMENT_SIZE / Math.max(image.width, image.height);
		let documentWidth = image.width * scaleFactor;
		let documentHeight = image.height * scaleFactor;
		let width = Math.round(documentWidth + 2 * BORDER);
		let height = Math.round(documentHeight + BORDER + BOTTOM);
		let text = watermarkText.trim().replace(/(?:[.,!?;:]|\s+)$/, "").toUpperCase();

		// Base layer: white background and the document in full color
		let base = createCanvas(width, height).getContext("2d");
		base.fillStyle = "white";
		base.fillRect(0, 0, width, height);
		base.drawImage(image, 0, 0, image.width, image.height, BORDER, BORDER, documentWidth, documentHeight);

		// Wavy text, with a margin so bulges can pull in glyphs from outside the screen
		let margin = 400;
		let layer = createCanvas(width + 2 * margin, height + 2 * margin).getContext("2d");
		let { bounds, diagonal } = drawWavyText(layer, width, height, margin, text, textFont, textStroke, createCanvas);
		let coverage = applyBulges(layer, width, height, margin, bounds, diagonal);
		blendContrast(base, coverage, TEXT_ALPHA);

		addTextWatermark(base, height, watermarkText, labelFont);
		applyIsolines(base, createCanvas);

		return base.canvas;
	}

	return { renderWatermark };
});
