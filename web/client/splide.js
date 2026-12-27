// @ts-check
// Loads the plugin's copy of the Splide carousel.
import { waitForBannerClient } from "./shell.js";

// Splide ships with the plugin and is served next to this script, so the banner needs
// no third-party CDN. Captured now: currentScript is only set while the script first runs.
const editorsChoiceScriptUrl = /** @type {HTMLScriptElement | null} */ (document.currentScript)?.src || "";

/**
 * @param {string} file A file the plugin serves next to this script.
 * @returns {Promise<string>}
 */
async function splideUrl(file) {
    if (editorsChoiceScriptUrl) return new URL(file, editorsChoiceScriptUrl).href;
    // An inline copy of this script has no URL; ask Jellyfin's client for the server address.
    await waitForBannerClient();
    return ApiClient.getUrl("EditorsChoice/" + file);
}

/** @type {Promise<void> | null | undefined} */
let splideLoadPromise;
/**
 * Loads the plugin's copy of Splide once, unless the page already has it.
 * @returns {Promise<void>}
 */
export function ensureSplideLoaded() {
    if (window.Splide) return Promise.resolve();
    if (splideLoadPromise) return splideLoadPromise;

    splideLoadPromise = Promise.all([splideUrl("splide.min.css"), splideUrl("splide.min.js")]).then(([styleUrl, scriptUrl]) => {
        if (!document.querySelector('link[data-editorschoice-splide="1"]')) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = styleUrl;
            link.dataset.editorschoiceSplide = "1";
            link.addEventListener("error", () => link.remove(), { once: true });
            document.head.appendChild(link);
        }
        return /** @type {Promise<void>} */ (new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = scriptUrl;
            script.dataset.editorschoiceSplide = "1";
            /** @type {number | undefined} */
            let timer;
            const finish = (/** @type {Error | null} */ error) => {
                clearTimeout(timer);
                script.onload = script.onerror = null;
                if (error) {
                    script.remove();
                    reject(error);
                } else resolve();
            };
            script.onload = () => finish(window.Splide ? null : new Error("Carousel did not initialize."));
            script.onerror = () => finish(new Error("Carousel could not be downloaded."));
            timer = setTimeout(() => finish(new Error("Carousel download timed out.")), 15000);
            document.head.appendChild(script);
        }));
    }).catch(error => {
        splideLoadPromise = null;
        throw error;
    });
    return splideLoadPromise;
}
