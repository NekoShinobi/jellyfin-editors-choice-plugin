// @ts-check
// Small formatting and number helpers.
import { getLanguage } from "./strings.js";

/**
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Class name and style attribute for an administrator-coloured button, or empty
 * strings when either colour is not a #rrggbb value.
 * @param {string | undefined} backgroundColor
 * @param {string | undefined} textColor
 * @param {number} [opacity] Percent.
 * @returns {{ className: string, attribute: string }}
 */
export function buildCustomButtonStyle(backgroundColor, textColor, opacity = 100) {
    if (!/^#[0-9a-f]{6}$/i.test(backgroundColor || "") || !/^#[0-9a-f]{6}$/i.test(textColor || "")) {
        return { className: "", attribute: "" };
    }

    const normalizedOpacity = Math.min(100, Math.max(0, Number(opacity)));
    const alpha = Number.isFinite(normalizedOpacity) ? normalizedOpacity / 100 : 1;
    return {
        className: " editorsChoiceCustomButton",
        attribute: ` style="--ec-button-bg:${backgroundColor};--ec-button-fg:${textColor};--ec-button-opacity:${alpha}"`,
    };
}

/**
 * @param {number} value
 * @param {"hour" | "minute"} unit
 * @param {string} fallbackSuffix Used when Intl cannot format the unit.
 * @returns {string}
 */
function formatDurationUnit(value, unit, fallbackSuffix) {
    try {
        return new Intl.NumberFormat(getLanguage(), { style: "unit", unit, unitDisplay: "narrow" }).format(value);
    } catch {
        return value + fallbackSuffix;
    }
}

/**
 * @param {number | undefined} totalMinutes
 * @returns {string} "1h 35m" in the page language, or "" for no runtime.
 */
export function formatRuntime(totalMinutes) {
    if (!isFiniteNumber(totalMinutes) || totalMinutes <= 0) return "";
    const minutes = Math.round(totalMinutes);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!hours) return formatDurationUnit(minutes, "minute", "m");
    const hourText = formatDurationUnit(hours, "hour", "h");
    return remainder ? hourText + " " + formatDurationUnit(remainder, "minute", "m") : hourText;
}

/**
 * A setting clamped to [min, max], or the fallback when it is missing or not a number.
 * @param {unknown} value
 * @param {number} fallback
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function bannerNumber(value, fallback, min, max) {
    const number = Number(value);
    return value != null && Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

/**
 * Number.isFinite as a type guard.
 * @param {unknown} value
 * @returns {value is number}
 */
export function isFiniteNumber(value) {
    return Number.isFinite(value);
}

/**
 * Number.isInteger as a type guard.
 * @param {unknown} value
 * @returns {value is number}
 */
export function isInteger(value) {
    return Number.isInteger(value);
}
