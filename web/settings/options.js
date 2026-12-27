// @ts-check
// The choices and limits behind the form's controls, keyed by control ID.
import { translatable } from "./i18n.js";

/** @type {Record<string, string>} */
export const metadataFieldLabels = {
    type: translatable("Media type"),
    rating: translatable("Community rating"),
    critic: translatable("Critic rating"),
    year: translatable("Year"),
    runtime: translatable("Runtime or episode count"),
    official: translatable("Parental rating"),
    genres: translatable("Genres"),
    ends: translatable("End time"),
};
export const defaultMetadataFields = ["type", "rating", "year", "runtime", "official"];

/**
 * @param {unknown} fields
 * @returns {string[]}
 */
export function normalizeMetadataFields(fields) {
    if (!Array.isArray(fields)) return defaultMetadataFields;
    return [...new Set(fields.filter((key) => Object.hasOwn(metadataFieldLabels, key)))];
}

/** @param {string} mode */
export function normalizeMode(mode) {
    return ["FAVOURITES", "RANDOM", "COLLECTIONS", "NEW", "MIXED"].includes(mode) ? mode : "RANDOM";
}

// [fallback, minimum, maximum]
export const presentationNumbers = {
    SelectionRefreshMinutes: [30, 1, 1440],
    BannerCustomHeight: [600, 240, 2160],
    BannerViewportHeight: [75, 25, 100],
    MobileBannerCustomHeight: [360, 240, 2160],
    MobileBannerViewportHeight: [60, 25, 100],
    TransitionDurationMs: [0, 0, 3000],
    BackgroundDimmingPercent: [30, 0, 100],
    OpeningSlidePrimaryButtonOpacity: [100, 0, 100],
    OpeningSlideSecondaryButtonOpacity: [85, 0, 100],
    HeroCornerRadius: [16, 0, 32],
    HeroBackdropFocusX: [50, 0, 100],
    HeroBackdropFocusY: [50, 0, 100],
    HeroBackdropBlur: [0, 0, 20],
    HeroBackdropBrightness: [100, 50, 150],
    HeroBackdropSaturation: [100, 0, 150],
    HeroScrimStrength: [100, 0, 100],
    HeroMaxGenres: [2, 1, 5],
    HeroOverviewMaxLines: [4, 1, 8],
    ThemeVideoStartDelaySeconds: [0, 0, 10],
};
export const presentationToggles = {
    EnableSelectionCache: true,
    BannerSubtractHeader: true,
    EnableBackgroundDimming: false,
    EnableBackgroundMotion: true,
    EnableThemeVideos: true,
    OpeningSlideUseCustomButtonStyles: false,
    UseCustomPlayButtonColors: false,
    MobileHidePoster: false,
    UseHeroAccentColor: false,
    UseCustomTextColors: false,
    ShowTagline: false,
    MobileHideDescription: false,
    ShowInfoButton: true,
    ShowTrailerButton: false,
    ShowResumeProgress: true,
    PauseOnHover: true,
};
// The first value is the default.
export const presentationChoices = {
    HeroContentAlignment: ["left", "center", "right"],
    MobileContentAlignment: ["inherit", "left", "center"],
    HeroContentVerticalPosition: ["center", "top", "bottom"],
    HeroContentMaxWidth: ["0", "40", "50", "60", "70", "80", "90"],
    HeroPosterMode: ["auto", "right", "hidden"],
    HeroPosterSize: ["medium", "small", "large"],
    HeroFrameStyle: ["bleed", "inset"],
    HeroBackdropImageType: ["Backdrop", "Thumb", "Primary"],
    HeroScrimStyle: ["auto", "side", "bottom", "vignette", "none"],
    HeroTitleDisplay: ["logo", "title", "both"],
    HeroTitleSize: ["medium", "small", "large", "xlarge"],
    HeroTextShadow: ["none", "soft", "strong"],
    HeroMetadataSeparator: ["pill", "dot", "pipe", "none"],
    HeroOverviewSize: ["medium", "small", "large"],
    HeroButtonShape: ["default", "rounded", "pill", "square"],
    HeroButtonVariant: ["filled", "outline", "glass"],
    HeroButtonSize: ["medium", "small", "large"],
    BackgroundMotionIntensity: ["normal", "subtle", "strong"],
    HeroIndicatorStyle: ["dots", "bars", "counter", "progress", "none"],
    HeroIndicatorPosition: ["center", "left", "right"],
    HeroArrowStyle: ["circle", "minimal", "hover"],
};
export const presentationColors = {
    HeroScrimColor: "#000000",
    HeroAccentColor: "#00a4dc",
    HeroTitleColor: "#ffffff",
    HeroTextColor: "#ffffff",
};

// [label, CSS font-family]
/** @type {Record<string, [string, string]>} */
export const fonts = {
    default: [translatable("Jellyfin default"), "inherit"],
    system: [translatable("System UI"), "system-ui, sans-serif"],
    noto: ["Noto Sans", '"Noto Sans", sans-serif'],
    arial: ["Arial", "Arial, Helvetica, sans-serif"],
    verdana: ["Verdana", "Verdana, Geneva, sans-serif"],
    trebuchet: ["Trebuchet MS", '"Trebuchet MS", sans-serif'],
    georgia: ["Georgia", "Georgia, serif"],
    serif: [translatable("Classic serif"), '"Times New Roman", Times, serif'],
    mono: [translatable("Monospace"), "ui-monospace, Consolas, monospace"],
};
export const fontFields = /** @type {const} */ (["TitleFont", "MetadataFont", "DescriptionFont", "ButtonFont"]);

export const mixedCountFields = /** @type {const} */ (["MixedFavouritesCount", "MixedNewCount", "MixedCollectionsCount", "MixedRandomCount"]);
