// @ts-check
// Keyboard and TV remote navigation, focus containment, and image preloading.

/**
 * Lets the browser fetch a neighbouring slide's lazy poster and logo early.
 * @param {Element[]} slides The original slides, without Splide's clones.
 * @param {number} index May be out of range; it wraps.
 */
export function preloadSlideImages(slides, index) {
    if (!slides.length) return;
    const slide = slides[((index % slides.length) + slides.length) % slides.length];
    for (const image of /** @type {NodeListOf<HTMLImageElement>} */ (slide.querySelectorAll('img[loading="lazy"]'))) image.loading = "eager";
}

// Loop mode also marks the off-screen clone of the current slide as active.
const ACTIVE_SLIDE_SELECTOR = ".splide__slide.is-active:not(.splide__slide--clone)";

/**
 * Only the current slide's controls can take focus, so Tab and TV spatial
 * navigation never land on buttons in off-screen slides or Splide's clones.
 * @param {Element} list
 */
export function updateSlideInertness(list) {
    for (const slide of list.querySelectorAll(".splide__slide")) {
        slide.toggleAttribute("inert", !slide.matches(ACTIVE_SLIDE_SELECTOR));
    }
}

/** @type {Record<string, number>} */
const bannerKeyDirections = {
    ArrowLeft: -1, Left: -1, MediaTrackPrevious: -1, MediaRewind: -1,
    ArrowRight: 1, Right: 1, MediaTrackNext: 1, MediaFastForward: 1,
};

/**
 * Keyboard and TV remote navigation. Left/Right move between a slide's buttons
 * and change slides at either end, like a TV home screen. Keys handled here stop
 * propagating so Jellyfin's spatial navigation does not also move focus away.
 * @param {HTMLElement} containerElem The banner.
 * @param {SplideInstance} slider
 */
export function bindBannerKeyboard(containerElem, slider) {
    /** @type {"first" | "last" | null} */
    let focusAfterMove = null;

    /** @param {Element | null | undefined} slide */
    const focusableIn = (slide) => Array.from(/** @type {NodeListOf<HTMLElement & { disabled?: boolean }> | undefined} */ (slide?.querySelectorAll(
        ".editorsChoicePosterButton, .editorsChoiceItemActions .emby-button, .editorsChoiceOpeningAction, .editorsChoiceThemeVideoToggle"
    )) || []).filter((element) => element.offsetParent !== null && !element.disabled);

    containerElem.addEventListener("keydown", (event) => {
        const direction = bannerKeyDirections[event.key];
        if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || slider.length <= 1) return;

        const activeSlide = /** @type {Partial<Element>} */ (event.target).closest?.(ACTIVE_SLIDE_SELECTOR);
        if (!activeSlide) return;

        const buttons = focusableIn(activeSlide);
        const position = buttons.indexOf(/** @type {HTMLElement} */ (document.activeElement));
        const isMediaKey = event.key.startsWith("Media");
        if (!isMediaKey && position >= 0) {
            const target = buttons[position + direction];
            if (target) {
                event.preventDefault();
                event.stopPropagation();
                target.focus();
                return;
            }
        }

        event.preventDefault();
        event.stopPropagation();
        // Moving right lands on the first button, moving left on the last.
        focusAfterMove = direction > 0 ? "first" : "last";
        slider.go(direction > 0 ? ">" : "<");
    });

    slider.on("moved", () => {
        if (!focusAfterMove) return;
        const edge = focusAfterMove;
        focusAfterMove = null;
        // Splide marks the new slide active (and updateSlideInertness un-inerts it)
        // after this listener runs, so wait a frame before moving focus.
        window.requestAnimationFrame(() => {
            if (!containerElem.contains(document.activeElement) && document.activeElement !== document.body) return;
            const buttons = focusableIn(containerElem.querySelector(ACTIVE_SLIDE_SELECTOR));
            const target = edge === "first" ? buttons[0] : buttons[buttons.length - 1];
            target?.focus({ preventScroll: true });
        });
    });
}
