// @ts-check
// The banner shell shown while slides load, loading and error states, and the Splide extension that keeps its size current.
import { applyBannerAppearance, applyBannerFonts, applyBannerGeometry, applyBannerTokens } from "./appearance.js";
import { bannerNumber } from "./format.js";
import { pauseThemeVideos } from "./media.js";
import { EDITORS_CHOICE_ADDED_CLASS, bannerSliders, pendingBanners } from "./state.js";
import { getLocalizedString } from "./strings.js";
import { container } from "./template.js";

/**
 * The shell template is parsed before Jellyfin applies the user's language.
 * @param {Element} element The banner.
 */
function localizeBannerShell(element) {
    /** @type {(selector: string, attribute: string, key: string) => void} */
    const label = (selector, attribute, key) => {
        for (const node of element.querySelectorAll(selector)) node.setAttribute(attribute, getLocalizedString(key));
    };
    label(".splide__arrow--prev", "title", "previous");
    label(".splide__arrow--next", "title", "next");
    label(".editorsChoiceMobilePagination", "aria-label", "carouselPages");
    label(".editorsChoiceMobilePagePrev", "aria-label", "previousItem");
    label(".editorsChoiceMobilePageNext", "aria-label", "nextItem");
}

/**
 * Inserts the banner with its loading skeleton at the configured height, so the
 * page doesn't shift when the slides arrive.
 * @param {Element} parent The home sections container.
 * @param {BannerSettings} data
 * @returns {HTMLElement} The banner.
 */
export function createBannerShell(parent, data) {
    const template = document.createElement("template");
    template.innerHTML = container.trim();
    const element = /** @type {HTMLElement} */ (template.content.querySelector(".editorsChoiceContainer"));
    element.id = `editorsChoice-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    element.classList.add("editorsChoiceIsLoading");
    element.setAttribute("aria-busy", "true");
    localizeBannerShell(element);
    parent.closest("#homeTab")?.classList.add("editorsChoiceHeroMode");
    parent.classList.add(EDITORS_CHOICE_ADDED_CLASS);
    parent.prepend(template.content);
    applyBannerFonts(data, element);
    applyBannerAppearance(data, element, !!data.autoplay);
    applyBannerTokens(element);
    const update = () => applyBannerGeometry(data, element);
    update();
    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    const header = document.querySelector(".skinHeader");
    const observer = header && typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (observer) observer.observe(/** @type {Element} */ (header));
    pendingBanners.set(element, () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", update);
        window.visualViewport?.removeEventListener("resize", update);
        observer?.disconnect();
        pendingBanners.delete(element);
    });
    return element;
}

/** @param {Element} element The banner. */
export function finishBannerLoading(element) {
    element.classList.remove("editorsChoiceIsLoading");
    element.setAttribute("aria-busy", "false");
}

/**
 * Replaces the skeleton with a message, and a retry button when given a retry action.
 * @param {Element} element The banner.
 * @param {string} text
 * @param {() => void} [retry]
 */
export function showBannerMessage(element, text, retry) {
    finishBannerLoading(element);
    element.classList.add("editorsChoiceMessage");
    const message = document.createElement("div");
    message.className = "editorsChoiceMessageText";
    message.setAttribute("role", "status");
    const label = document.createElement("p");
    label.textContent = text;
    message.append(label);
    if (retry) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "emby-button raised";
        button.textContent = getLocalizedString("retry");
        button.addEventListener("click", retry, { once: true });
        message.append(button);
    }
    /** @type {Element} */ (element.querySelector(".splide")).append(message);
}

/** Waits up to 15 seconds for Jellyfin's API client and jQuery. */
export async function waitForBannerClient() {
    const deadline = Date.now() + 15000;
    while (!window.ApiClient?.fetch || typeof window.$ !== "function") {
        if (Date.now() >= deadline) throw new Error("Jellyfin client did not become ready.");
        await new Promise(resolve => setTimeout(resolve, 50));
    }
}

/**
 * A Splide extension that keeps the banner's size and motion settings current.
 * @param {BannerSettings} data
 * @param {HTMLElement} element The banner.
 * @returns {SplideComponentFactory}
 */
export function bannerPresentation(data, element) {
    return (slider) => {
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const header = document.querySelector(".skinHeader");
        /** @type {ResizeObserver | undefined} */
        let headerObserver;
        /** @type {number | undefined} */
        let layoutFrame;
        const customDuration = bannerNumber(data.transitionDurationMs, 0, 0, 3000);
        function update() {
            const height = applyBannerGeometry(data, element);
            element.classList.toggle("editorsChoiceNoBackgroundMotion", data.enableBackgroundMotion === false || motion.matches);
            element.classList.toggle("editorsChoiceInstant", data.transitionEffect === "instant" || motion.matches);
            if (slider.options.height !== `${height}px`) slider.options = { height: `${height}px` };
            const speed = data.transitionEffect === "instant" || motion.matches ? 0 : customDuration || 650;
            if (slider.options.speed !== speed) slider.options = { speed };
            if (motion.matches) {
                slider.Components.Autoplay?.pause();
                pauseThemeVideos(element);
            }
        }
        return {
            mount() {
                slider.on("mounted", () => {
                    update();
                    // The home container's layout class is applied after mount.
                    layoutFrame = window.requestAnimationFrame(update);
                });
                window.addEventListener("resize", update);
                window.visualViewport?.addEventListener("resize", update);
                motion.addEventListener("change", update);
                if (header && typeof ResizeObserver !== "undefined") {
                    headerObserver = new ResizeObserver(update);
                    headerObserver.observe(header);
                }
            },
            destroy() {
                window.removeEventListener("resize", update);
                window.visualViewport?.removeEventListener("resize", update);
                motion.removeEventListener("change", update);
                headerObserver?.disconnect();
                // Never mounted leaves this undefined, which cancelAnimationFrame ignores.
                window.cancelAnimationFrame(/** @type {number} */ (layoutFrame));
                pauseThemeVideos(element);
                bannerSliders.delete(element);
            },
        };
    };
}
