// @ts-check
// Reading and checking settings files written by Export.
import { pluginId } from "./api.js";
import { t } from "./i18n.js";
import { isPlainObject } from "./util.js";

export const settingsFileFormat = 1;
// Derived from other settings or kept only for older XML files, so never exported or imported.
export const transferExcludedKeys = new Set(["DoScriptInject", "FileTransformation", "UseHeroLayout", "Heading", "ShowRandomMedia"]);
const nullableTransferKeys = new Set([
    "EditorUserId", "PlayButtonText", "OpeningSlideMediaId", "OpeningSlideMediaName",
    "OpeningSlideBackgroundItemId", "OpeningSlideBackgroundItemName", "OpeningSlideBackgroundUrl",
    "OpeningSlidePrimaryButtonText", "OpeningSlidePrimaryButtonUrl",
    "OpeningSlideSecondaryButtonText", "OpeningSlideSecondaryButtonUrl",
]);

/**
 * Accepts a file written by Export, or the raw object from GET /Plugins/{id}/Configuration.
 * @param {string} text
 * @returns {{ settings: Record<string, unknown>, newerFormat: boolean }}
 */
export function parseSettingsFile(text) {
    /** @type {unknown} */
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error(t("The file isn't valid JSON."));
    }
    if (!isPlainObject(data)) throw new Error(t("The file doesn't contain Editor's Choice settings."));
    if (data.pluginId && String(data.pluginId).toLowerCase() !== pluginId) {
        throw new Error(t("The file holds settings for a different plugin."));
    }
    const settings = Object.hasOwn(data, "settings") ? data.settings : data;
    if (!isPlainObject(settings)) throw new Error(t("The file doesn't contain Editor's Choice settings."));
    return { settings, newerFormat: Number(data.formatVersion) > settingsFileFormat };
}

/**
 * @param {string} key
 * @param {unknown} current
 * @param {unknown} value
 */
function transferValueMatches(key, current, value) {
    if (nullableTransferKeys.has(key)) return value === null || typeof value === "string";
    if (Array.isArray(current)) return Array.isArray(value) && value.every((entry) => typeof entry === "string");
    if (current === null || current === undefined) return value === null || typeof value === "string";
    if (typeof current === "number") return typeof value === "number" && Number.isFinite(value);
    return typeof value === typeof current;
}

/**
 * Keeps only settings this version knows, with the type it expects.
 * @param {Record<string, unknown>} settings
 * @param {Record<string, unknown>} template
 */
export function filterImportedSettings(settings, template) {
    /** @type {Record<string, unknown>} */
    const accepted = {};
    /** @type {string[]} */
    const ignored = [];
    for (const [key, value] of Object.entries(settings)) {
        if (transferExcludedKeys.has(key)) continue;
        if (!Object.hasOwn(template, key) || !transferValueMatches(key, template[key], value)) {
            ignored.push(key);
            continue;
        }
        accepted[key] = Array.isArray(value) ? [...value] : value;
    }
    return { accepted, ignored };
}
