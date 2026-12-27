// @ts-check
// Applies the size, layout, and style settings to the banner element.
import { bannerNumber } from "./format.js";

/** @type {Record<string, number>} */
export const bannerTitleScales = { small: 0.8, medium: 1, large: 1.25, xlarge: 1.5 };

/**
 * The height mode and values that apply on desktop, or on phones and tablets.
 * @param {BannerSettings} data
 * @param {boolean} mobile
 */
function bannerHeightSettings(data, mobile) {
    const heightModes = /** @type {(string | undefined)[]} */ (["pixels", "viewport", "fullscreen"]);
    const override = mobile && heightModes.includes(data.mobileBannerHeightMode);
    return {
        mode: override ? data.mobileBannerHeightMode : data.bannerHeightMode || "preset",
        pixels: bannerNumber(override ? data.mobileBannerCustomHeight : data.bannerCustomHeight, override ? 360 : 600, 240, 2160),
        percent: bannerNumber(override ? data.mobileBannerViewportHeight : data.bannerViewportHeight, override ? 60 : 75, 25, 100),
    };
}

/**
 * @param {BannerSettings} data
 * @param {boolean} mobile
 * @param {number} viewportHeight
 * @param {number} headerHeight Jellyfin's header, which full screen mode can fit beneath.
 * @returns {number} The banner height in pixels.
 */
export function bannerHeightPixels(data, mobile, viewportHeight, headerHeight) {
    const settings = bannerHeightSettings(data, mobile);
    if (settings.mode === "pixels") return settings.pixels;
    if (settings.mode === "viewport") return Math.max(1, viewportHeight * settings.percent / 100);
    if (settings.mode === "fullscreen") return Math.max(1, viewportHeight - (data.bannerSubtractHeader !== false ? headerHeight : 0));
    return bannerNumber(data.bannerHeight, 360, 1, 2160) + 120;
}

/** @type {Record<string, string>} */
const bannerFonts = {
    default: "inherit", system: "system-ui, sans-serif", noto: '"Noto Sans", sans-serif',
    arial: "Arial, Helvetica, sans-serif", verdana: "Verdana, Geneva, sans-serif",
    trebuchet: '"Trebuchet MS", sans-serif', georgia: "Georgia, serif",
    serif: '"Times New Roman", Times, serif', mono: "ui-monospace, Consolas, monospace",
};

/**
 * @param {BannerSettings} data
 * @param {HTMLElement} element The banner.
 */
export function applyBannerFonts(data, element) {
    for (const tier of /** @type {const} */ (["title", "metadata", "description", "button"])) {
        const key = data[/** @type {`${typeof tier}Font`} */ (tier + "Font")];
        const font = /** @type {string} */ (key);
        element.style.setProperty("--ec-font-" + tier, Object.hasOwn(bannerFonts, font) ? bannerFonts[font] : "inherit");
    }
}

/**
 * @template {string} T
 * @param {unknown} value
 * @param {readonly T[]} allowed
 * @param {T} fallback
 * @returns {T} The value when it is allowed, otherwise the fallback.
 */
export function bannerChoice(value, allowed, fallback) {
    return /** @type {readonly unknown[]} */ (allowed).includes(value) ? /** @type {T} */ (value) : fallback;
}

/**
 * @param {string | undefined} value
 * @returns {string | null} The value when it is a #rrggbb colour.
 */
function bannerColor(value) {
    return /^#[0-9a-f]{6}$/i.test(value || "") ? /** @type {string} */ (value) : null;
}

/**
 * @param {string} hex #rrggbb
 * @returns {number[]} Red, green, and blue, 0–255.
 */
function bannerRgb(hex) {
    const value = Number.parseInt(hex.slice(1), 16);
    return [value >> 16 & 255, value >> 8 & 255, value & 255];
}

/**
 * @param {string} hex #rrggbb
 * @returns {string} Dark text for light colours, otherwise white.
 */
function bannerContrastText(hex) {
    const [red, green, blue] = bannerRgb(hex);
    return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255 > 0.6 ? "#101010" : "#ffffff";
}

/** @type {Record<string, number>} */
const bannerMotionScales = { subtle: 1.008, strong: 1.05 };
/** @type {Record<string, string>} */
const bannerButtonRadii = { rounded: "0.6em", pill: "999px", square: "0" };
const defaultBannerEasing = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The server sends a normalized cubic-bezier(); anything else keeps the default.
 * @param {BannerSettings} data
 * @returns {string}
 */
export function bannerEasing(data) {
    const number = "-?\\d+(?:\\.\\d+)?";
    const pattern = new RegExp(`^cubic-bezier\\((${number}), ${number}, (${number}), ${number}\\)$`);
    const match = pattern.exec(data.transitionEasing || "");
    if (!match) return defaultBannerEasing;
    const inRange = (/** @type {string} */ value) => Number(value) >= 0 && Number(value) <= 1;
    return inRange(match[1]) && inRange(match[2]) ? /** @type {string} */ (data.transitionEasing) : defaultBannerEasing;
}

/**
 * Translates administrator appearance settings into data-ec-* attributes and
 * --ec-* properties. Settings at their defaults leave no trace, so the
 * stylesheet's original layout applies unchanged.
 * @param {BannerSettings} data
 * @param {HTMLElement} element The banner.
 * @param {boolean} autoplay
 */
export function applyBannerAppearance(data, element, autoplay) {
    /** @type {(name: string, value: string | null | undefined) => void} */
    const attribute = (name, value) => value
        ? element.setAttribute(`data-ec-${name}`, value)
        : element.removeAttribute(`data-ec-${name}`);
    /** @type {(name: string, value: string | null) => void} */
    const property = (name, value) => value == null
        ? element.style.removeProperty(`--ec-${name}`)
        : element.style.setProperty(`--ec-${name}`, value);
    /** @type {(value: string | undefined, fallback: string, allowed: (string | undefined)[]) => string | null | undefined} */
    const option = (value, fallback, allowed) => allowed.includes(value) && value !== fallback ? value : null;

    attribute("valign", option(data.heroContentVerticalPosition, "center", ["top", "bottom"]));
    const width = bannerNumber(data.heroContentMaxWidth, 0, 0, 90);
    attribute("width", width >= 30 ? "custom" : null);
    property("content-width", width >= 30 ? `${width}%` : null);
    attribute("poster", option(data.heroPosterMode, "auto", ["right", "hidden"]));
    attribute("poster-size", option(data.heroPosterSize, "medium", ["small", "large"]));
    attribute("mobile-poster", data.mobileHidePoster ? "hidden" : null);
    const inset = data.heroFrameStyle === "inset";
    attribute("frame", inset ? "inset" : null);
    property("radius", inset ? `${bannerNumber(data.heroCornerRadius, 16, 0, 32)}px` : null);

    const blur = bannerNumber(data.heroBackdropBlur, 0, 0, 20);
    const brightness = bannerNumber(data.heroBackdropBrightness, 100, 50, 150);
    const saturation = bannerNumber(data.heroBackdropSaturation, 100, 0, 150);
    const filters = [
        blur ? `blur(${blur}px)` : "",
        brightness !== 100 ? `brightness(${brightness}%)` : "",
        saturation !== 100 ? `saturate(${saturation}%)` : "",
    ].filter(Boolean).join(" ");
    attribute("backdrop-filter", filters ? "custom" : null);
    property("backdrop-filter", filters || null);
    attribute("backdrop-blur", blur ? "custom" : null);
    property("backdrop-blur", blur ? `${blur}px` : null);

    attribute("scrim", option(data.heroScrimStyle, "auto", ["side", "bottom", "vignette", "none"]));
    const scrimColor = bannerColor(data.heroScrimColor);
    property("scrim-rgb", scrimColor && scrimColor.toLowerCase() !== "#000000" ? bannerRgb(scrimColor).join(", ") : null);
    const scrimStrength = bannerNumber(data.heroScrimStrength, 100, 0, 100);
    property("scrim-strength", scrimStrength !== 100 ? String(scrimStrength / 100) : null);

    // Inline tokens outrank a theme's; applyBannerTokens() then enables them.
    const accent = bannerColor(data.heroAccentColor);
    const accentText = accent ? bannerContrastText(accent) : null;
    property("accent", accent);
    property("accent-text", accentText);
    property("primary-bg", accent);
    property("primary-fg", accentText);

    const titleSize = option(data.heroTitleSize, "medium", ["small", "large", "xlarge"]);
    attribute("title-size", titleSize);
    property("title-scale", titleSize ? String(bannerTitleScales[titleSize]) : null);
    const titleColor = bannerColor(data.heroTitleColor);
    const textColor = bannerColor(data.heroTextColor);
    attribute("text-colors", titleColor || textColor ? "custom" : null);
    property("title-color", titleColor);
    property("text-color", textColor);
    attribute("text-shadow", option(data.heroTextShadow, "none", ["soft", "strong"]));
    attribute("separator", option(data.heroMetadataSeparator, "pill", ["dot", "pipe", "none"]));

    const overviewLines = bannerNumber(data.heroOverviewMaxLines, 4, 1, 8);
    property("overview-lines", overviewLines !== 4 ? String(overviewLines) : null);
    property("overview-lines-compact", overviewLines < 2 ? String(overviewLines) : null);
    attribute("overview-size", option(data.heroOverviewSize, "medium", ["small", "large"]));
    attribute("mobile-overview", data.mobileHideDescription ? "hidden" : null);

    const buttonShape = option(data.heroButtonShape, "default", ["rounded", "pill", "square"]);
    attribute("button-shape", buttonShape);
    property("button-radius", buttonShape ? bannerButtonRadii[buttonShape] : null);
    attribute("button-variant", option(data.heroButtonVariant, "filled", ["outline", "glass"]));
    attribute("button-size", option(data.heroButtonSize, "medium", ["small", "large"]));

    attribute("indicator", option(bannerIndicatorStyle(data, autoplay), "dots", ["none", "bars", "counter", "progress"]));
    attribute("indicator-position", option(data.heroIndicatorPosition, "center", ["left", "right"]));
    attribute("nav", data.showNavigationArrows === false ? "hidden" : null);
    attribute("arrows", option(data.heroArrowStyle, "circle", ["minimal", "hover"]));

    const easing = bannerEasing(data);
    property("easing", easing !== defaultBannerEasing ? easing : null);
    const motion = option(data.backgroundMotionIntensity, "normal", ["subtle", "strong"]);
    property("motion-scale", motion ? String(bannerMotionScales[motion]) : null);
}

/**
 * A theme or the Advanced custom CSS can also set the public --ec-* tokens, so
 * each group is enabled from its resolved value rather than from the settings.
 * Call it once the element is in the document and any custom CSS is attached.
 * @param {HTMLElement} element The banner.
 */
export function applyBannerTokens(element) {
    const styles = getComputedStyle(element);
    const has = (/** @type {string} */ name) => styles.getPropertyValue(`--ec-${name}`).trim() !== "";
    const flag = (/** @type {string} */ name, /** @type {boolean} */ enabled) => enabled
        ? element.setAttribute(`data-ec-${name}`, "custom")
        : element.removeAttribute(`data-ec-${name}`);
    // Outline and glass are explicit settings, so theme fills don't override them.
    const filled = !element.hasAttribute("data-ec-button-variant");
    flag("accent", has("accent"));
    flag("primary", filled && (has("primary-bg") || has("accent")));
    flag("secondary", filled && has("secondary-bg"));
    flag("button-radius", has("button-radius"));
}

/**
 * An autoplay progress bar has nothing to show without autoplay, so fall back to dots.
 * @param {BannerSettings} data
 * @param {boolean} autoplay
 */
export function bannerIndicatorStyle(data, autoplay) {
    const style = bannerChoice(data.heroIndicatorStyle, ["none", "dots", "bars", "counter", "progress"], "dots");
    return style === "progress" && !autoplay ? "dots" : style;
}

/**
 * Phones can override the desktop alignment, so this runs with every resize.
 * @param {BannerSettings} data
 * @param {HTMLElement} element The banner.
 */
function applyBannerAlignment(data, element) {
    const phone = window.matchMedia("(max-width: 500px)").matches;
    const mobile = bannerChoice(data.mobileContentAlignment, ["inherit", "left", "center"], "inherit");
    const alignment = phone && mobile !== "inherit"
        ? mobile
        : bannerChoice(data.heroContentAlignment, ["left", "center", "right"], "left");
    if (alignment === "left") element.removeAttribute("data-ec-align");
    else element.setAttribute("data-ec-align", alignment);
}

/**
 * Sizes the banner for the current viewport.
 * @param {BannerSettings} data
 * @param {HTMLElement} element The banner.
 * @returns {number} The banner height in pixels.
 */
export function applyBannerGeometry(data, element) {
    applyBannerAlignment(data, element);
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const mode = bannerHeightSettings(data, mobile).mode;
    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    const headerHeight = document.querySelector(".skinHeader")?.getBoundingClientRect().height || 0;
    const root = /** @type {HTMLElement} */ (element.querySelector(".splide"));
    const previousOffset = parseFloat(element.style.getPropertyValue("--ec-fullscreen-offset")) || 0;
    element.classList.toggle("editorsChoiceCustomHeight", mode !== "preset");
    const height = bannerHeightPixels(data, mobile, viewportHeight, headerHeight);
    element.classList.toggle("editorsChoiceCompactHeight", mode !== "preset" && height < 480);
    element.classList.toggle("editorsChoiceShortHeight", mode !== "preset" && height < 360);
    root.style.height = `${height}px`;
    let offset = 0;
    if (mode === "fullscreen") {
        let scroll = window.scrollY;
        for (let parent = element.parentElement; parent && parent !== document.body && parent !== document.documentElement; parent = parent.parentElement) scroll += parent.scrollTop;
        const top = root.getBoundingClientRect().top - previousOffset + scroll;
        offset = (data.bannerSubtractHeader !== false ? headerHeight : 0) - top;
    }
    element.style.setProperty("--ec-fullscreen-offset", `${offset}px`);
    updateIndicatorClearance(element);
    return height;
}

/**
 * Reserves the height of whichever bottom indicator is showing (dots, bars, or the
 * counter pill) so slide buttons never sit behind it, whatever the banner height.
 * @param {HTMLElement} element The banner.
 */
function updateIndicatorClearance(element) {
    const track = element.querySelector(".splide__track");
    if (!track) return;
    const bottom = track.getBoundingClientRect().bottom;
    let clearance = 0;
    for (const indicator of element.querySelectorAll(".splide__pagination, .editorsChoiceMobilePagination")) {
        const box = indicator.getBoundingClientRect();
        if (!box.height || getComputedStyle(indicator).display === "none") continue;
        clearance = Math.max(clearance, bottom - box.top + 12);
    }
    element.style.setProperty("--ec-indicator-clearance", `${Math.ceil(clearance)}px`);
}
