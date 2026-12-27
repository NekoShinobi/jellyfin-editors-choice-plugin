// @ts-check
// Templates the form can apply: animation curves, appearance presets, and opening slides.
import { translatable } from "./i18n.js";
import { defaultMetadataFields } from "./options.js";

// Cubic Bézier control points [x1, y1, x2, y2]. Keep in sync with BannerSettings.EasingPresets.
/** @type {Record<string, [string, number[]]>} */
export const easingPresets = {
    smooth: [translatable("Smooth (default)"), [0.22, 1, 0.36, 1]],
    ease: [translatable("Ease"), [0.25, 0.1, 0.25, 1]],
    "ease-in": [translatable("Ease in"), [0.42, 0, 1, 1]],
    "ease-out": [translatable("Ease out"), [0, 0, 0.58, 1]],
    "ease-in-out": [translatable("Ease in and out"), [0.42, 0, 0.58, 1]],
    linear: [translatable("Linear"), [0, 0, 1, 1]],
    gentle: [translatable("Gentle"), [0.4, 0, 0.2, 1]],
    dramatic: [translatable("Dramatic"), [0.7, 0, 0.3, 1]],
    overshoot: [translatable("Overshoot"), [0.34, 1.56, 0.64, 1]],
    anticipate: [translatable("Anticipate (pulls back first)"), [0.36, 0, 0.66, -0.56]],
};
export const easingFields = ["TransitionEasingX1", "TransitionEasingY1", "TransitionEasingX2", "TransitionEasingY2"];
// Matches the CSS rule for x and BannerSettings' limits for y.
export const easingLimits = [[0, 1], [-2, 3], [0, 1], [-2, 3]];

/**
 * @param {readonly unknown[]} points
 * @returns {number[]}
 */
export function clampEasingPoints(points) {
    return points.map((value, index) => {
        const [minimum, maximum] = easingLimits[index];
        const number = Number(value);
        return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : easingPresets.smooth[1][index];
    });
}

// Appearance presets, keyed by form control ID. Every preset starts from the
// default look and changes only what makes it distinct, so applying one never
// keeps leftovers from another. Content, opening slide, colors, fonts, custom
// CSS, autoplay, theme videos, the Play button, and the backdrop image type and
// focus point are never changed by a preset.
export const lookPresetBase = {
    BannerHeightMode: "preset",
    BannerHeightSelect: "360",
    BannerSubtractHeader: true,
    MobileBannerHeightMode: "inherit",
    HeroContentAlignment: "left",
    MobileContentAlignment: "inherit",
    HeroContentVerticalPosition: "center",
    HeroContentMaxWidth: "0",
    HeroPosterMode: "auto",
    HeroPosterSize: "medium",
    MobileHidePoster: false,
    HeroFrameStyle: "bleed",
    HeroCornerRadius: 16,
    HeroBackdropBlur: 0,
    HeroBackdropBrightness: 100,
    HeroBackdropSaturation: 100,
    EnableBackgroundDimming: false,
    BackgroundDimmingPercent: 30,
    HeroScrimStyle: "auto",
    HeroScrimStrength: 100,
    HeroTitleDisplay: "logo",
    HeroTitleSize: "medium",
    HeroTextShadow: "none",
    ShowTagline: false,
    HeroMetadataFields: defaultMetadataFields,
    HeroMetadataSeparator: "pill",
    HeroMaxGenres: 2,
    HeroOverviewMaxLines: 4,
    HeroOverviewSize: "medium",
    MobileHideDescription: false,
    ShowInfoButton: true,
    ShowTrailerButton: false,
    HeroButtonShape: "default",
    HeroButtonVariant: "filled",
    HeroButtonSize: "medium",
    TransitionEffectSelect: "loop",
    TransitionDurationMs: 0,
    TransitionEasing: "smooth",
    EnableBackgroundMotion: true,
    BackgroundMotionIntensity: "normal",
    ShowNavigationArrows: true,
    HeroArrowStyle: "circle",
    HeroIndicatorStyle: "dots",
    HeroIndicatorPosition: "center",
};
/** @typedef {typeof lookPresetBase & { BannerViewportHeight?: number, MobileBannerViewportHeight?: number }} LookPresetValues */
/** @typedef {{ label: string, description: string, values: Partial<LookPresetValues> }} LookPreset */

/** @type {Record<string, LookPreset>} */
export const lookPresets = {
    default: {
        label: translatable("Default"),
        description: translatable("The original look: a slim banner with the logo, poster, and details on the left, sliding between titles."),
        values: {},
    },
    cinematic: {
        label: translatable("Cinematic"),
        description: translatable("A tall, film-like banner: the title sits low on the left over a bottom fade, with no poster, taglines, a trailer button, slow fade-and-zoom transitions, and a thin progress line."),
        values: {
            BannerHeightMode: "viewport",
            BannerViewportHeight: 85,
            MobileBannerHeightMode: "viewport",
            MobileBannerViewportHeight: 70,
            HeroContentVerticalPosition: "bottom",
            HeroContentMaxWidth: "50",
            HeroPosterMode: "hidden",
            HeroBackdropBrightness: 90,
            HeroBackdropSaturation: 110,
            HeroScrimStyle: "bottom",
            HeroTitleSize: "large",
            HeroTextShadow: "soft",
            ShowTagline: true,
            HeroMetadataFields: ["year", "official", "runtime", "genres"],
            HeroMetadataSeparator: "dot",
            HeroOverviewMaxLines: 3,
            MobileHideDescription: true,
            ShowTrailerButton: true,
            HeroButtonShape: "pill",
            HeroButtonSize: "large",
            TransitionEffectSelect: "zoom",
            TransitionDurationMs: 1200,
            TransitionEasing: "gentle",
            HeroArrowStyle: "hover",
            HeroIndicatorStyle: "progress",
        },
    },
    minimal: {
        label: translatable("Minimal"),
        description: translatable("A quiet banner: a small title with year and runtime, a two-line description, small outline buttons, still artwork, gentle fades, and a thin progress line."),
        values: {
            HeroContentMaxWidth: "40",
            HeroPosterMode: "hidden",
            HeroScrimStyle: "side",
            HeroScrimStrength: 80,
            HeroTitleSize: "small",
            HeroMetadataFields: ["year", "runtime"],
            HeroMetadataSeparator: "dot",
            HeroOverviewMaxLines: 2,
            HeroOverviewSize: "small",
            MobileHideDescription: true,
            ShowInfoButton: false,
            HeroButtonShape: "rounded",
            HeroButtonVariant: "outline",
            HeroButtonSize: "small",
            TransitionEffectSelect: "fade",
            TransitionDurationMs: 600,
            TransitionEasing: "ease",
            EnableBackgroundMotion: false,
            HeroArrowStyle: "minimal",
            HeroIndicatorStyle: "progress",
        },
    },
    spotlight: {
        label: translatable("Spotlight"),
        description: translatable("A centred, framed showcase: an inset card with a vignette, an extra-large title, glass pill buttons, and an iris that opens each slide from the centre."),
        values: {
            BannerHeightSelect: "500",
            HeroContentAlignment: "center",
            HeroContentMaxWidth: "60",
            HeroPosterMode: "hidden",
            HeroFrameStyle: "inset",
            HeroCornerRadius: 20,
            HeroScrimStyle: "vignette",
            HeroTitleSize: "xlarge",
            HeroTextShadow: "soft",
            ShowTagline: true,
            HeroMetadataSeparator: "dot",
            HeroOverviewMaxLines: 2,
            HeroButtonShape: "pill",
            HeroButtonVariant: "glass",
            TransitionEffectSelect: "iris",
            TransitionDurationMs: 900,
            HeroArrowStyle: "minimal",
        },
    },
    compact: {
        label: translatable("Compact"),
        description: translatable("Leaves more room for the rows below: a small poster and title, a two-line description, small buttons, quick slides, and a slide counter. Phones hide the poster."),
        values: {
            HeroPosterSize: "small",
            MobileHidePoster: true,
            HeroTitleSize: "small",
            HeroOverviewMaxLines: 2,
            HeroOverviewSize: "small",
            HeroButtonSize: "small",
            TransitionDurationMs: 450,
            HeroIndicatorStyle: "counter",
            HeroIndicatorPosition: "right",
        },
    },
};

/** @typedef {{ eyebrow: string, title: string, body: string, primaryText: string, primaryUrl: string, secondaryText: string, secondaryUrl: string }} OpeningSlidePreset */

// Starting text for the opening slide message.
/** @type {Record<string, OpeningSlidePreset>} */
export const openingSlidePresets = {
    welcome: {
        eyebrow: translatable("Welcome"),
        title: translatable("Welcome to our media library"),
        body: translatable("Browse the latest additions, continue watching, or explore something new."),
        primaryText: translatable("Browse library"),
        primaryUrl: "#/home.html",
        secondaryText: "",
        secondaryUrl: "",
    },
    help: {
        eyebrow: translatable("Getting started"),
        title: translatable("Need help getting started?"),
        body: translatable("Choose something to watch, press Play, or open the guide for help with devices and playback."),
        primaryText: translatable("Getting started"),
        primaryUrl: "",
        secondaryText: "",
        secondaryUrl: "",
    },
    announcement: {
        eyebrow: translatable("Announcement"),
        title: translatable("Something new is waiting"),
        body: translatable("Take a look at the latest additions and this week's featured picks."),
        primaryText: translatable("Explore the library"),
        primaryUrl: "#/home.html",
        secondaryText: "",
        secondaryUrl: "",
    },
};
