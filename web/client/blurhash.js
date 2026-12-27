// @ts-check
// Blurred placeholders drawn from Jellyfin's image blurhashes while backdrops download.

/* ===== Blurhash placeholders ===== */

// Decoder for Jellyfin's image blurhashes (https://github.com/woltapp/blurhash).
const blurhashDigits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";
/** Data URLs by hash; "" for a hash that could not be decoded. */
const blurhashCache = /** @type {Map<string, string>} */ (new Map());

/**
 * @param {string} text
 * @param {number} start
 * @param {number} end
 * @returns {number}
 */
function decodeBase83(text, start, end) {
    let value = 0;
    for (let index = start; index < end; index++) {
        const digit = blurhashDigits.indexOf(text[index]);
        if (digit < 0) throw new Error("Invalid blurhash.");
        value = value * 83 + digit;
    }
    return value;
}

/** @param {number} value 0–255. */
function srgbToLinear(value) {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

/** @param {number} value Linear 0–1. */
function linearToSrgb(value) {
    const channel = Math.max(0, Math.min(1, value));
    return Math.round((channel <= 0.0031308 ? channel * 12.92 : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055) * 255);
}

/**
 * @param {string} hash
 * @param {number} width
 * @param {number} height
 * @returns {Uint8ClampedArray<ArrayBuffer>} RGBA pixels.
 */
function decodeBlurhash(hash, width, height) {
    const size = decodeBase83(hash, 0, 1);
    const componentsX = (size % 9) + 1;
    const componentsY = Math.floor(size / 9) + 1;
    if (hash.length !== 4 + 2 * componentsX * componentsY) throw new Error("Invalid blurhash length.");

    const maximum = (decodeBase83(hash, 1, 2) + 1) / 166;
    const signedSquare = (/** @type {number} */ value) => Math.sign(value) * value * value;
    const colors = [];
    const dc = decodeBase83(hash, 2, 6);
    colors.push([srgbToLinear(dc >> 16), srgbToLinear((dc >> 8) & 255), srgbToLinear(dc & 255)]);
    for (let index = 1; index < componentsX * componentsY; index++) {
        const ac = decodeBase83(hash, 4 + index * 2, 6 + index * 2);
        colors.push([
            signedSquare((Math.floor(ac / 361) - 9) / 9) * maximum,
            signedSquare((Math.floor(ac / 19) % 19 - 9) / 9) * maximum,
            signedSquare((ac % 19 - 9) / 9) * maximum,
        ]);
    }

    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let red = 0;
            let green = 0;
            let blue = 0;
            for (let j = 0; j < componentsY; j++) {
                for (let i = 0; i < componentsX; i++) {
                    const basis = Math.cos(Math.PI * x * i / width) * Math.cos(Math.PI * y * j / height);
                    const color = colors[i + j * componentsX];
                    red += color[0] * basis;
                    green += color[1] * basis;
                    blue += color[2] * basis;
                }
            }
            const offset = 4 * (x + y * width);
            pixels[offset] = linearToSrgb(red);
            pixels[offset + 1] = linearToSrgb(green);
            pixels[offset + 2] = linearToSrgb(blue);
            pixels[offset + 3] = 255;
        }
    }
    return pixels;
}

/**
 * Returns a small data URL, or "" when the hash is missing or invalid.
 * @param {string | undefined} hash
 * @returns {string}
 */
function blurhashDataUrl(hash) {
    if (typeof hash !== "string" || hash.length < 6) return "";
    const cached = blurhashCache.get(hash);
    if (cached !== undefined) return cached;

    let url = "";
    try {
        const width = 32;
        const height = 18;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (context) {
            context.putImageData(new ImageData(decodeBlurhash(hash, width, height), width, height), 0, 0);
            url = canvas.toDataURL();
        }
    } catch (error) {
        console.debug("Editors Choice: blurhash placeholder unavailable.", error);
    }
    blurhashCache.set(hash, url);
    return url;
}

/**
 * Paints each slide's placeholder before Splide clones the slides.
 * @param {Element} list
 */
export function applyBlurhashPlaceholders(list) {
    const placeholders = /** @type {NodeListOf<HTMLElement>} */ (list.querySelectorAll(".editorsChoiceBlurhash[data-blurhash]"));
    for (const placeholder of placeholders) {
        const url = blurhashDataUrl(placeholder.dataset.blurhash);
        if (url) placeholder.style.backgroundImage = `url("${url}")`;
        else placeholder.remove();
    }
}
