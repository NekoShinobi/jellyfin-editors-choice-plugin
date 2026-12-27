// @ts-check
// The settings page's elements, state, and the small helpers every feature uses.

/** @typedef {import("./types.js").FormField} FormField */

/** @param {HTMLElement} view The settings page, as Jellyfin passes it to the page's script. */
export function createPageCore(view) {
    const ApiClient = globalThis.ApiClient;
    const Dashboard = globalThis.Dashboard;
    const form = /** @type {HTMLFormElement} */ (view.querySelector(".editorsChoiceConfigurationForm"));
    const settingsHeader = /** @type {HTMLElement} */ (view.querySelector(".editorsChoiceSettingsHeader"));
    const settingsLayout = /** @type {HTMLElement} */ (view.querySelector(".editorsChoiceSettingsLayout"));
    const tabs = Array.from(/** @type {NodeListOf<HTMLElement>} */ (view.querySelectorAll(".editorsChoiceTab")));
    const panels = Array.from(/** @type {NodeListOf<HTMLElement>} */ (view.querySelectorAll("[data-tab-panel]")));
    /** @type {import("./types.js").PageState} */
    const state = {
        config: null,
        loaded: false,
        loading: false,
        activeTab: "content",
        baseline: new Map(),
        previewDevice: "desktop",
        previewIndex: 0,
        previewItems: null,
        rendered: {
            collections: false,
            libraries: false,
            ratings: false,
            users: false,
        },
    };

    /**
     * Finds a control or container in the form by ID. Like querySelector, the caller
     * says what it is (`@type` on the result); most are inputs, selects and textareas,
     * so that is the default. The page's markup defines every ID the script asks for.
     * @template {Element} [T=FormField]
     * @param {string} id
     * @returns {T}
     */
    function field(id) {
        return /** @type {T} */ (form.querySelector(`#${id}`));
    }

    /**
     * @param {string} message
     * @param {unknown} error
     */
    function showError(message, error) {
        console.error(message, error);
        Dashboard.alert(message);
    }

    /**
     * @param {string} id
     * @param {boolean} visible
     */
    function setVisible(id, visible) {
        field(id).style.display = visible ? "" : "none";
        // Hidden numeric controls must not prevent HTML form validation.
        /** @type {NodeListOf<HTMLInputElement | HTMLSelectElement>} */ (field(id).querySelectorAll("input, select"))
            .forEach((input) => { input.disabled = !visible; });
    }

    function getSelectedMode() {
        if (field("FavouritesMode").checked) return "FAVOURITES";
        if (field("CollectionsMode").checked) return "COLLECTIONS";
        if (field("NewMode").checked) return "NEW";
        if (field("MixedMode").checked) return "MIXED";
        return "RANDOM";
    }

    /** @param {string} id */
    function mixedCount(id) {
        return Number(field(id).value) > 0;
    }

    /**
     * @param {string} id
     * @param {number} fallback
     * @param {number} minimum
     * @param {number} maximum
     * @param {boolean} [integer]
     * @returns {number}
     */
    function boundedNumber(id, fallback, minimum, maximum, integer = false) {
        const rawValue = field(id).value;
        const value = integer ? Number.parseInt(rawValue, 10) : Number.parseFloat(rawValue);
        return Number.isFinite(value) && value >= minimum && value <= maximum ? value : fallback;
    }

    return {
        view,
        ApiClient,
        Dashboard,
        form,
        settingsHeader,
        settingsLayout,
        tabs,
        panels,
        state,
        field,
        showError,
        setVisible,
        getSelectedMode,
        mixedCount,
        boundedNumber,
        /** Settles once the page's text is translated; index.js sets it. */
        localization: Promise.resolve(),
    };
}
