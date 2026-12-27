// @ts-check
// Backdrop downloads with readability scrims, and theme videos.

/**
 * @typedef {{ strong: number, mid: number, soft: number, faint: number }} BackdropScrim
 *   Scrim opacities for a backdrop, stronger on brighter artwork.
 * @typedef {{ image: HTMLImageElement | null, scrim: BackdropScrim | null }} BackdropAsset
 *   A downloaded backdrop; both are null when it failed or timed out.
 */

/** Backdrop downloads by URL, shared by every slide (and clone) that shows them. */
const backdropLoadCache = /** @type {Map<string, Promise<BackdropAsset>>} */ (new Map());

/**
 * @param {HTMLImageElement} image
 * @returns {BackdropScrim}
 */
function measureBackdropScrim(image) {
    const fallback = { strong: 0.95, mid: 0.85, soft: 0.55, faint: 0.25 };

    try {
        const canvas = document.createElement("canvas");
        const width = 48;
        const height = 27;
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return fallback;

        context.drawImage(image, 0, 0, width, height);
        const pixels = context.getImageData(0, 0, width, height).data;
        const sampleWidth = Math.floor(width * 0.625);
        let luminance = 0;
        let samples = 0;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < sampleWidth; x++) {
                const offset = (y * width + x) * 4;
                if (pixels[offset + 3] < 32) continue;
                luminance += (0.2126 * pixels[offset]) + (0.7152 * pixels[offset + 1]) + (0.0722 * pixels[offset + 2]);
                samples++;
            }
        }

        const brightness = samples ? luminance / samples / 255 : 0.7;
        return {
            strong: 0.7 + (brightness * 0.28),
            mid: 0.58 + (brightness * 0.3),
            soft: 0.3 + (brightness * 0.3),
            faint: 0.08 + (brightness * 0.18),
        };
    } catch (error) {
        console.debug("Editors Choice: backdrop brightness analysis unavailable.", error);
        return fallback;
    }
}

/**
 * @param {string} url
 * @param {HTMLImageElement["fetchPriority"]} [fetchPriority]
 * @returns {Promise<BackdropAsset>}
 */
function loadBackdropAsset(url, fetchPriority = "auto") {
    const cached = backdropLoadCache.get(url);
    if (cached) return cached;

    /** @type {Promise<BackdropAsset>} */
    const loadPromise = new Promise((resolve) => {
        const image = new Image();
        let settled = false;
        const finish = (/** @type {BackdropAsset} */ asset) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timeoutId);
            resolve(asset);
        };
        const timeoutId = window.setTimeout(() => {
            console.warn("Editors Choice: backdrop preload timed out; displaying it without brightness analysis.");
            finish({ image: null, scrim: null });
        }, 8000);

        image.decoding = "async";
        image.fetchPriority = fetchPriority;
        image.onload = () => finish({ image, scrim: measureBackdropScrim(image) });
        image.onerror = () => finish({ image: null, scrim: null });
        image.src = url;
    });

    backdropLoadCache.set(url, loadPromise);
    return loadPromise;
}

/**
 * Shows a slide's backdrop once it has downloaded, on the slide and on its clones.
 * @param {JQueryLike} $containerElem The banner.
 * @param {Element | undefined} slide
 * @param {HTMLImageElement["fetchPriority"]} [fetchPriority]
 * @returns {Promise<void>}
 */
export function prepareHeroBackdrop($containerElem, slide, fetchPriority = "auto") {
    const backdrop = slide && /** @type {HTMLElement | null} */ (slide.querySelector(".editorsChoiceBackdrop"));
    const url = backdrop && backdrop.dataset.backdropUrl;
    if (!url) {
        for (const target of /** @type {NodeListOf<HTMLElement>} */ ($containerElem[0].querySelectorAll(".editorsChoiceBackdrop"))) {
            if (!target.dataset.backdropUrl) {
                target.closest(".editorsChoiceItemBanner")?.classList.add("editorsChoiceSlideReady");
            }
        }
        return Promise.resolve();
    }

    return loadBackdropAsset(url, fetchPriority).then((asset) => {
        const backdrops = /** @type {NodeListOf<HTMLElement>} */ ($containerElem[0].querySelectorAll(".editorsChoiceBackdrop[data-backdrop-url]"));

        for (const target of backdrops) {
            if (target.dataset.backdropUrl !== url) continue;

            target.style.backgroundImage = 'url("' + url.replace(/"/g, "%22") + '")';
            const targetSlide = /** @type {HTMLElement | null} */ (target.closest(".editorsChoiceItemBanner"));
            if (!targetSlide) continue;

            if (asset.scrim) {
                targetSlide.style.setProperty("--editors-choice-scrim-strong", asset.scrim.strong.toFixed(3));
                targetSlide.style.setProperty("--editors-choice-scrim-mid", asset.scrim.mid.toFixed(3));
                targetSlide.style.setProperty("--editors-choice-scrim-soft", asset.scrim.soft.toFixed(3));
                targetSlide.style.setProperty("--editors-choice-scrim-faint", asset.scrim.faint.toFixed(3));
            }

            targetSlide.classList.add("editorsChoiceSlideReady");
        }
    });
}

/** @param {Element} containerElement */
export function pauseThemeVideos(containerElement) {
    const videos = /** @type {NodeListOf<HTMLVideoElement>} */ (containerElement.querySelectorAll(".editorsChoiceThemeVideoPlayer"));
    for (const video of videos) video.pause();
}

/** Whether each theme video could play, by video element. */
const themeVideoLoadCache = /** @type {WeakMap<HTMLVideoElement, Promise<boolean>>} */ (new WeakMap());

/**
 * Starts loading a theme video's stream.
 * @param {HTMLVideoElement} video
 * @returns {Promise<boolean>} Whether it can play.
 */
function loadThemeVideo(video) {
    const cached = themeVideoLoadCache.get(video);
    if (cached) return cached;

    const frame = video.closest(".editorsChoiceThemeVideo");
    const themeVideoId = video.dataset.themeVideoId;
    if (!frame || !themeVideoId) return Promise.resolve(false);

    /** @type {Promise<boolean>} */
    const loadPromise = new Promise((resolve) => {
        let settled = false;
        const finish = (/** @type {boolean} */ ready) => {
            if (settled) return;
            settled = true;
            video.removeEventListener("canplay", handleCanPlay);
            video.removeEventListener("error", handleError);
            frame.classList.toggle("editorsChoiceThemeVideoReady", ready);
            frame.classList.toggle("editorsChoiceThemeVideoUnavailable", !ready);
            resolve(ready);
        };
        const handleCanPlay = () => finish(true);
        const handleError = () => finish(false);

        video.addEventListener("canplay", handleCanPlay, { once: true });
        video.addEventListener("error", handleError, { once: true });
        video.src = ApiClient.getUrl(`Videos/${themeVideoId}/stream`, {
            Static: true,
            ApiKey: ApiClient.accessToken(),
        });
        video.load();

        if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) finish(true);
    });

    themeVideoLoadCache.set(video, loadPromise);
    return loadPromise;
}

/**
 * Loads a slide's theme video on wide screens and plays it if asked and still current.
 * @param {Element} slide
 * @param {boolean} shouldPlay
 */
export async function prepareThemeVideo(slide, shouldPlay) {
    const video = slide && /** @type {HTMLVideoElement | null} */ (slide.querySelector(".editorsChoiceThemeVideoPlayer"));
    if (!video || !window.matchMedia("(min-width: 900px)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ready = await loadThemeVideo(video);
    if (!ready || !shouldPlay || !slide.classList.contains("is-active")) return;
    if (slide.closest(".editorsChoiceThemeVideoHidden")) return;

    await video.play().catch((error) => {
        console.debug("Editors Choice: theme video autoplay unavailable.", error);
    });
}
