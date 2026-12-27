// @ts-check
// Small helpers shared by the settings page modules.

/** @param {unknown} value */
export function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** @param {unknown} id */
export function normalizeItemId(id) {
    return String(id || "").replaceAll("-", "").toLowerCase();
}

/**
 * @param {string | null | undefined} value
 * @param {string} fallback
 * @returns {string}
 */
export function normalizeColor(value, fallback) {
    return /^#[0-9a-f]{6}$/i.test(value || "") ? /** @type {string} */ (value) : fallback;
}

/** @param {string} hex A #rrggbb color. */
export function hexToRgb(hex) {
    const value = Number.parseInt(hex.slice(1), 16);
    return `${value >> 16 & 255}, ${value >> 8 & 255}, ${value & 255}`;
}

/**
 * Object.entries for a table written in this code, keeping its key names.
 * @template {object} T
 * @param {T} object
 * @returns {Array<[keyof T & string, T[keyof T]]>}
 */
export function entriesOf(object) {
    return /** @type {Array<[keyof T & string, T[keyof T]]>} */ (Object.entries(object));
}

/**
 * Object.keys for a table written in this code, keeping its key names.
 * @template {object} T
 * @param {T} object
 * @returns {Array<keyof T & string>}
 */
export function keysOf(object) {
    return /** @type {Array<keyof T & string>} */ (Object.keys(object));
}
