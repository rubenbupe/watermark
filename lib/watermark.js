const { createCanvas, loadImage, registerFont } = require('canvas');
const path = require('path');
const { renderWatermark } = require('../web/watermark-core');


registerFont(path.join(__dirname, '..', 'fonts', 'InstrumentSerif.ttf'), { family: 'Instrument Serif' });
registerFont(path.join(__dirname, '..', 'fonts', 'CourierNew.ttf'), { family: 'Courier New' });
registerFont(path.join(__dirname, '..', 'fonts', 'CalSans.ttf'), { family: 'CalSans' });
registerFont(path.join(__dirname, '..', 'fonts', 'segoe-ui-emoji.ttf'), { family: 'Segoe UI' });


// Main function to process the image and add the watermark
async function processImage(imageSrc, watermarkText) {
    const image = await loadImage(imageSrc);
    const canvas = renderWatermark(image, watermarkText, {
        createCanvas,
        // A family list makes node-canvas skip Courier New entirely; Pango falls back per glyph
        textFont: '"Courier New"',
        labelFont: '24px "CalSans"',
        // Cairo draws Courier New thinner than browsers do; this matches the reference stroke weight
        textStroke: 0.4
    });

    // Level 3 halves encoding time against the default 6, with a similar size (lossless either way)
    return canvas.toBuffer('image/png', { compressionLevel: 3 });
}

module.exports = { processImage };
