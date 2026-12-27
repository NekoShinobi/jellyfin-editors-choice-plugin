// @ts-check
import { parseFetchResponse } from "./api.js";

/* ===== Translations ===== */

// The page is written in English, and each translation table maps the English text
// to its translation. Anything a table lacks stays in English. Tables are embedded
// as Configuration/Strings/<language>.json and served as plugin pages.
const translatedLanguages = new Set(["de", "es", "fr", "it", "ja", "pt", "ru", "zh"]);
/** @type {Map<string, Record<string, string>>} */
const loadedStrings = new Map();
const stringsTimeoutMs = 5000;
/** @type {Record<string, string>} */
let strings = {};

// Jellyfin sets the page language to the user's display language, as the banner reads it.
export function pageLanguage() {
    return (document.documentElement.lang || navigator.language || "en").slice(0, 2).toLowerCase();
}

/**
 * Replaces each %s with the next argument, e.g. t("Move %s up", label).
 * @param {string} text
 * @param {...unknown} args
 * @returns {string}
 */
export function t(text, ...args) {
    const translated = Object.hasOwn(strings, text) ? strings[text] : text;
    let index = 0;
    return translated.replace(/%s/g, () => String(args[index++] ?? ""));
}

/**
 * Marks English text that is stored now and passed through t() where it is shown.
 * @param {string} text
 * @returns {string}
 */
export function translatable(text) {
    return text;
}

/**
 * @param {JellyfinApiClient} ApiClient
 * @param {string} language
 * @returns {Promise<Record<string, string>>}
 */
async function fetchStrings(ApiClient, language) {
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Timed out")), stringsTimeoutMs);
    });
    try {
        const response = await Promise.race([
            ApiClient.fetch({
                type: "GET",
                dataType: "json",
                url: ApiClient.getUrl("web/ConfigurationPage", { name: `EditorsChoice.Strings.${language}.json` }),
            }),
            timeout,
        ]);
        const table = await parseFetchResponse(response);
        return table && typeof table === "object" ? table : {};
    } finally {
        clearTimeout(timer);
    }
}

const localizedAttributes = ["placeholder", "aria-label", "title"];

/**
 * Translates the page's own text: text nodes and the attributes people read or hear.
 * Runs once, before any library or configuration values are written into the page.
 * @param {HTMLElement} root
 */
function localizeTree(root) {
    /** @param {string} text */
    const lookup = (text) => {
        const key = text.replace(/\s+/g, " ").trim();
        return key && Object.hasOwn(strings, key) ? text.replace(text.trim(), () => strings[key]) : null;
    };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.parentElement?.closest("style, script, code, textarea")) continue;
        // Text nodes always have a value.
        const translated = lookup(/** @type {string} */ (node.nodeValue));
        if (translated !== null) node.nodeValue = translated;
    }
    for (const element of root.querySelectorAll(localizedAttributes.map((name) => `[${name}]`).join(", "))) {
        for (const name of localizedAttributes) {
            const translated = element.hasAttribute(name) ? lookup(/** @type {string} */ (element.getAttribute(name))) : null;
            if (translated !== null) element.setAttribute(name, translated);
        }
    }
}

/**
 * Cached tables apply at once. Otherwise the form stays hidden until its strings
 * arrive (or fail to, leaving English) so it does not switch language in view.
 * @param {HTMLElement} view
 * @param {HTMLFormElement} form
 * @param {JellyfinApiClient} ApiClient
 * @returns {Promise<void>} Settles once the page is translated or left in English.
 */
export function localizePage(view, form, ApiClient) {
    const language = pageLanguage();
    let localization = Promise.resolve();
    if (!translatedLanguages.has(language)) {
        strings = {};
    } else if (loadedStrings.has(language)) {
        strings = /** @type {Record<string, string>} */ (loadedStrings.get(language));
        localizeTree(view);
    } else {
        strings = {};
        form.classList.add("editorsChoiceLocalizing");
        localization = fetchStrings(ApiClient, language)
            .then((table) => {
                loadedStrings.set(language, table);
                strings = table;
            }, (error) => console.warn(`Editor's Choice: ${language} settings translations unavailable; using English.`, error))
            .then(() => {
                localizeTree(view);
                form.classList.remove("editorsChoiceLocalizing");
            });
    }
    return localization;
}
