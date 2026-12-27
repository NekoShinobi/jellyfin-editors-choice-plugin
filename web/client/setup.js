// @ts-check
// Creates each banner: fetches the slides, renders them, and mounts the carousel.
import { applyBannerAppearance, applyBannerFonts, applyBannerGeometry, applyBannerTokens, bannerChoice, bannerEasing, bannerHeightPixels, bannerIndicatorStyle } from "./appearance.js";
import { applyBlurhashPlaceholders } from "./blurhash.js";
import { bannerNumber } from "./format.js";
import { pauseThemeVideos, prepareHeroBackdrop, prepareThemeVideo } from "./media.js";
import { bindBannerKeyboard, preloadSlideImages, updateSlideInertness } from "./navigation.js";
import { bannerPresentation, createBannerShell, finishBannerLoading, showBannerMessage, waitForBannerClient } from "./shell.js";
import { renderHeroSlide, renderOpeningMessage } from "./slide.js";
import { ensureSplideLoaded } from "./splide.js";
import { EDITORS_CHOICE_ADDED_CLASS, EDITORS_CHOICE_LOADING_CLASS, HOME_CONTAINER_SELECTOR, bannerSliders, currentUser, initializedContainers, initializingContainers, pendingBanners } from "./state.js";
import { getLocalizedString } from "./strings.js";
import { bannerTransition, bannerTransitionEffects } from "./transitions.js";

/* ===== Main setup ===== */
/** Adds a banner to each home page container that doesn't have one yet. */
export async function setup() {
    console.log("Attempting creation of editors choice slider.");

    // Claim each container synchronously. setup() can be scheduled again while
    // Splide is loading, so waiting before setting this marker can render the
    // same slider multiple times.
    const containers = Array.from(document.querySelectorAll(HOME_CONTAINER_SELECTOR)).filter((element) => {
        if (initializingContainers.has(element)) return false;
        if (element.querySelector(":scope > .editorsChoiceContainer")) {
            initializedContainers.add(element);
            element.classList.add(EDITORS_CHOICE_ADDED_CLASS);
            return false;
        }

        if (initializingContainers.has(element) || initializedContainers.has(element)) return false;
        if (element.classList.contains(EDITORS_CHOICE_LOADING_CLASS)) return false;

        initializingContainers.add(element);
        element.classList.add(EDITORS_CHOICE_LOADING_CLASS);
        return true;
    });
    if (!containers.length) return;

    const bootstrap = typeof editorsChoiceBootstrap === "object" ? editorsChoiceBootstrap : { bannerHeight: 360, bannerHeightMode: "preset" };
    /** @type {Map<Element, HTMLElement>} */
    const shells = new Map();
    for (const elem of containers) {
        if (bootstrap.hideOnTvLayout && document.documentElement.classList.contains("layout-tv")) {
            initializedContainers.add(elem);
            initializingContainers.delete(elem);
            elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            continue;
        }
        shells.set(elem, createBannerShell(elem, bootstrap));
    }

    for (const elem of containers) {
        if (!elem.isConnected || !elem.matches(HOME_CONTAINER_SELECTOR)) {
            initializingContainers.delete(elem);
            elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            continue;
        }

        console.log("Fetching favourites data from API...");
        const containerElem = shells.get(elem);
        if (!containerElem) continue;
        const retry = () => {
            pendingBanners.get(containerElem)?.();
            containerElem.remove();
            initializedContainers.delete(elem);
            initializingContainers.delete(elem);
            elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            setup();
        };

        Promise.all([ensureSplideLoaded(), waitForBannerClient()])
            .then(() => ApiClient.fetch({ url: ApiClient.getUrl("/EditorsChoice/favourites"), type: "GET" }))
            .then((response) => response.json())
            .then((/** @type {BannerResponse} */ data) => {
                currentUser.isEditor = data.isEditor === true;
                if (!elem.isConnected || !elem.matches(HOME_CONTAINER_SELECTOR)) return;

                if (data.hideOnTvLayout && document.documentElement.classList.contains("layout-tv")) {
                    pendingBanners.get(containerElem)?.();
                    containerElem.remove();
                    initializedContainers.add(elem);
                    elem.classList.add(EDITORS_CHOICE_ADDED_CLASS);
                    return;
                }

                const favourites = Array.isArray(data.favourites) ? data.favourites : [];
                const openingSlide = data.openingSlide && typeof data.openingSlide === "object"
                    ? data.openingSlide : null;
                /** @type {BannerSlide[]} */
                const slides = [];
                if (openingSlide?.type === "message") {
                    slides.push({ type: "message", value: openingSlide });
                } else if (openingSlide?.type === "media" && openingSlide.item) {
                    slides.push({ type: "media", value: openingSlide.item });
                }
                if (!openingSlide || openingSlide.continueToSelection !== false) {
                    const openingMediaId = openingSlide?.type === "media" ? openingSlide.item?.id : null;
                    for (const item of favourites) {
                        if (item?.id !== openingMediaId) slides.push({ type: "media", value: item });
                    }
                }
                const containerId = containerElem.id;
                const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                const autoplayEnabled = !!data.autoplay && !prefersReducedMotion && slides.length > 1;
                applyBannerFonts(data, containerElem);
                applyBannerAppearance(data, containerElem, autoplayEnabled);
                applyBannerGeometry(data, containerElem);
                containerElem.querySelector(".editorsChoiceCustomCss")?.remove();
                if (typeof data.heroCustomCss === "string" && data.heroCustomCss.trim()) {
                    const customCss = document.createElement("style");
                    customCss.className = "editorsChoiceCustomCss";
                    // Nesting scopes the administrator's selectors to this banner, and the
                    // ID lets them override the plugin's own rules.
                    customCss.textContent = `#${containerId} {\n${data.heroCustomCss}\n}`;
                    containerElem.append(customCss);
                }
                applyBannerTokens(containerElem);

                containerElem.classList.add(`editorsChoiceHeight-${data.bannerHeight}`);
                containerElem.style.setProperty("--ec-dimming", String(data.enableBackgroundDimming
                    ? bannerNumber(data.backgroundDimmingPercent, 30, 0, 100) / 100 : 0));
                const $containerElem = $(containerElem);
                if (!slides.length) {
                    showBannerMessage(containerElem, getLocalizedString("noFeaturedItems"));
                    initializedContainers.add(elem);
                    return;
                }

                // TV focus workaround for layouts where the arrows are still focusable.
                let focusResolved = false;
                containerElem.querySelectorAll(".emby-scrollbuttons button").forEach((/** @type {Element} */ button) => {
                    button.addEventListener("focus", () => {
                        if (focusResolved || !document.documentElement.classList.contains("layout-tv")) return;
                        /** @type {HTMLElement | null} */ (document.querySelector('[is="emby-tabs"] .emby-button'))?.focus();
                        focusResolved = true;
                    });
                });

                const homeTab = elem.closest("#homeTab");
                if (homeTab) homeTab.classList.add("editorsChoiceHeroMode");

                const list = /** @type {HTMLElement} */ (containerElem.querySelector(".editorsChoiceItemsContainer"));
                const $list = $(list);

                for (const slide of slides) {
                    const html = slide.type === "message"
                        ? renderOpeningMessage(slide.value, data)
                        : renderHeroSlide(slide.value, data);
                    list.insertAdjacentHTML("beforeend", html);
                }
                // Splide keeps an existing aria-label, so screen readers hear "2 of 5: Title".
                Array.from(list.children).forEach((slideElement, index) => {
                    const slide = slides[index];
                    const title = slide.type === "message" ? slide.value.title || getLocalizedString("welcome") : slide.value.name;
                    const position = getLocalizedString("slideLabel", index + 1, slides.length);
                    slideElement.setAttribute("aria-label", title ? `${position}: ${title}` : position);
                });
                applyBlurhashPlaceholders(list);

                $list.find(".editorsChoiceItemOverview a")
                    .attr("target", "_blank")
                    .attr("rel", "noopener noreferrer");

                $containerElem.on("click", ".splide__pagination, .editorsChoiceMobilePagination", function (event) {
                    event.stopPropagation();
                });

                // Toggle slider controls independently from their behaviour.
                const playPauseBtn = /** @type {HTMLElement | null} */ (containerElem.querySelector(".editorsChoicePlayPause"));
                if (playPauseBtn) playPauseBtn.style.display = autoplayEnabled && data.showAutoplayButton ? "" : "none";
                /** @type {NodeListOf<HTMLElement>} */ (containerElem.querySelectorAll(".splide__arrow, .editorsChoiceMobilePageButton")).forEach((arrow) => {
                    arrow.style.display = data.showNavigationArrows ? "" : "none";
                });

                const effect = bannerChoice(data.transitionEffect, bannerTransitionEffects, "loop");
                const customTransition = !["loop", "fade"].includes(effect);
                const slider = new Splide(`#${containerId} .splide`, {
                    type: effect === "loop" ? "loop" : "fade",
                    autoplay: autoplayEnabled,
                    arrows: !!data.showNavigationArrows,
                    rewind: true,
                    interval: data.autoplayInterval,
                    pauseOnHover: data.pauseOnHover !== false,
                    pauseOnFocus: true,
                    pagination: ["dots", "bars"].includes(bannerIndicatorStyle(data, autoplayEnabled)),
                    // bindBannerKeyboard handles arrows only while focus is in the banner;
                    // Splide's global handler would also fire during TV page navigation.
                    keyboard: false,
                    label: getLocalizedString("featuredContent"),
                    i18n: {
                        prev: getLocalizedString("previousItem"),
                        next: getLocalizedString("nextItem"),
                        first: getLocalizedString("previousItem"),
                        last: getLocalizedString("nextItem"),
                        slideX: getLocalizedString("goToSlide", "%s"),
                        pageX: getLocalizedString("goToSlide", "%s"),
                        play: getLocalizedString("startAutoplay"),
                        pause: getLocalizedString("pauseAutoplay"),
                        carousel: getLocalizedString("carousel"),
                        select: getLocalizedString("selectSlide"),
                        slide: getLocalizedString("slide"),
                        slideLabel: getLocalizedString("slideLabel", "%s", "%s"),
                    },
                    waitForTransition: true,
                    speed: effect === "instant" || prefersReducedMotion ? 0 : bannerNumber(data.transitionDurationMs, 0, 0, 3000) || 650,
                    easing: bannerEasing(data),
                    height: `${bannerHeightPixels(data, window.innerWidth < 768, window.visualViewport?.height || window.innerHeight, document.querySelector(".skinHeader")?.getBoundingClientRect().height || 0)}px`,
                });

                const updateMobilePagination = () => {
                    $containerElem.find(".editorsChoiceMobilePageCurrent").text(slider.index + 1);
                    $containerElem.find(".editorsChoiceMobilePageTotal").text(slider.length);
                };

                const getOriginalSlides = () => Array.from($list[0].children)
                    .filter((slide) => !slide.classList.contains("splide__slide--clone"));

                /** @type {(index: number, fetchPriority?: HTMLImageElement["fetchPriority"]) => Promise<void>} */
                const prepareSlideAt = (index, fetchPriority = "auto") => {
                    const slides = getOriginalSlides();
                    if (!slides.length) return Promise.resolve();
                    const normalizedIndex = ((index % slides.length) + slides.length) % slides.length;
                    const slide = slides[normalizedIndex];
                    return prepareHeroBackdrop($containerElem, slide, fetchPriority);
                };

                const themeVideoDelay = bannerNumber(data.themeVideoStartDelaySeconds, 0, 0, 10) * 1000;
                const activateThemeVideoAt = async (/** @type {number} */ index) => {
                    if (data.enableThemeVideos === false) return;
                    if ($containerElem.hasClass("editorsChoiceThemeVideoHidden")) {
                        pauseThemeVideos($containerElem[0]);
                        return;
                    }
                    const slides = getOriginalSlides();
                    if (!slides.length) return;
                    const normalizedIndex = ((index % slides.length) + slides.length) % slides.length;
                    const originalSlide = slides[normalizedIndex];
                    const originalVideo = /** @type {HTMLVideoElement | null} */ (originalSlide.querySelector(".editorsChoiceThemeVideoPlayer"));
                    pauseThemeVideos($containerElem[0]);
                    if (!originalVideo) return;

                    const themeVideoId = originalVideo.dataset.themeVideoId;
                    const activeSlide = Array.from($list[0].children).find((candidate) => {
                        const candidateVideo = /** @type {HTMLVideoElement | null} */ (candidate.querySelector(".editorsChoiceThemeVideoPlayer"));
                        return candidate.classList.contains("is-active")
                            && candidateVideo?.dataset.themeVideoId === themeVideoId;
                    });
                    const videoSlide = activeSlide || originalSlide;
                    if (themeVideoDelay) {
                        // Load during the delay so playback starts promptly afterwards.
                        prepareThemeVideo(videoSlide, false).catch(() => {});
                        await new Promise((resolve) => setTimeout(resolve, themeVideoDelay));
                        if (slider.index !== index || !containerElem.isConnected
                            || $containerElem.hasClass("editorsChoiceThemeVideoHidden")) return;
                    }
                    return prepareThemeVideo(videoSlide, true);
                };

                // Warm both neighbours so either direction lands on loaded artwork.
                const preloadFollowingSlide = () => {
                    if (slider.length <= 1) return;
                    const neighbours = slider.length > 2 ? [slider.index + 1, slider.index - 1] : [slider.index + 1];
                    for (const index of neighbours) {
                        preloadSlideImages(getOriginalSlides(), index);
                        prepareSlideAt(index, "low").catch((error) => {
                            console.debug("Editors Choice: neighbouring hero media preload unavailable.", error);
                        });
                    }
                };

                slider.on("mounted", () => {
                    updateMobilePagination();
                    $containerElem.toggleClass("editorsChoiceSingleSlide", slider.length <= 1);
                    updateSlideInertness(list);
                    // The blurred preview can replace the skeleton while the artwork downloads.
                    if (list.querySelector(".splide__slide.is-active .editorsChoiceBlurhash")) finishBannerLoading(containerElem);

                    {
                        prepareSlideAt(slider.index, "high")
                            .catch((error) => {
                                console.warn("Editors Choice: initial hero media preparation failed.", error);
                            })
                            .then(() => {
                                finishBannerLoading(containerElem);
                                return Promise.resolve().then(() => activateThemeVideoAt(slider.index));
                            })
                            .catch((error) => {
                                console.debug("Editors Choice: theme video activation unavailable.", error);
                            });
                        preloadFollowingSlide();
                    }
                });

                slider.on("active", () => updateSlideInertness(list));

                slider.on("move", (newIndex) => {
                    pauseThemeVideos($containerElem[0]);
                    prepareSlideAt(newIndex, "high").catch((error) => {
                        console.debug("Editors Choice: hero media preparation unavailable.", error);
                    });
                });

                slider.on("moved", () => {
                    updateMobilePagination();
                    const activeIndex = slider.index;
                    prepareSlideAt(activeIndex, "high")
                        .then(() => {
                            if (slider.index !== activeIndex) return;
                            return activateThemeVideoAt(activeIndex);
                        })
                        .catch((error) => {
                            console.debug("Editors Choice: theme video activation unavailable.", error);
                        });
                    preloadFollowingSlide();
                });

                $containerElem.on("click", ".editorsChoiceMobilePagePrev", function (event) {
                    event.preventDefault();
                    event.stopPropagation();
                    slider.go("<");
                });

                $containerElem.on("click", ".editorsChoiceMobilePageNext", function (event) {
                    event.preventDefault();
                    event.stopPropagation();
                    slider.go(">");
                });

                $containerElem.on("click", ".editorsChoiceThemeVideoToggle", function (event) {
                    event.preventDefault();
                    event.stopPropagation();

                    const hidden = !$containerElem.hasClass("editorsChoiceThemeVideoHidden");
                    $containerElem.toggleClass("editorsChoiceThemeVideoHidden", hidden);
                    const toggleLabel = getLocalizedString(hidden ? "showThemeVideo" : "hideThemeVideo");
                    $containerElem.find(".editorsChoiceThemeVideoToggle")
                        .attr("aria-label", toggleLabel)
                        .attr("title", toggleLabel)
                        .attr("aria-pressed", hidden ? "true" : "false")
                        .find(".material-icons")
                        .toggleClass("videocam_off", !hidden)
                        .toggleClass("videocam", hidden);

                    if (hidden) {
                        pauseThemeVideos($containerElem[0]);
                    } else {
                        activateThemeVideoAt(slider.index).catch((error) => {
                            console.debug("Editors Choice: theme video activation unavailable.", error);
                        });
                    }
                });

                bindBannerKeyboard(containerElem, slider);

                pendingBanners.get(containerElem)?.();
                slider.mount({ Presentation: bannerPresentation(data, containerElem) }, customTransition ? bannerTransition(effect) : undefined);
                bannerSliders.set(containerElem, slider);
                // Remote users change slides with Left/Right; keep spatial navigation on the
                // slide's buttons rather than the tiny indicator buttons.
                if (document.documentElement.classList.contains("layout-tv")) {
                    containerElem.querySelector(".splide__pagination")?.setAttribute("inert", "");
                }

                initializedContainers.add(elem);
                elem.classList.add(EDITORS_CHOICE_ADDED_CLASS);
            })
            .catch((e) => {
                if (!containerElem.isConnected) return;
                showBannerMessage(containerElem, getLocalizedString("loadFailed"), retry);
                initializedContainers.delete(elem);
                elem.classList.remove(EDITORS_CHOICE_ADDED_CLASS);
                console.warn("Editors Choice: failed to fetch/render.", e);
            })
            .finally(() => {
                initializingContainers.delete(elem);
                elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            });
    }
}

let setupScheduled = false;

/** Runs setup() once on the next frame, however many page changes ask for it. */
export function scheduleSetup() {
    if (setupScheduled) return;

    setupScheduled = true;
    window.requestAnimationFrame(() => {
        setupScheduled = false;
        setup();
    });
}
