// @ts-check
// Unsaved changes: which tabs differ from the saved settings, and Discard.
import { t } from "./i18n.js";

/** @typedef {import("./types.js").FormField} FormField */

const untrackedFields = new Set(["LookPreset", "OpeningSlidePreset", "OpeningSlideMediaSearch", "OpeningSlideBackgroundSearch", "EditorsChoiceImportFile"]);

/** @param {import("./types.js").Page} page */
export function createDirtyState(page) {
    const { form, field, state, tabs } = page;

    /* ===== Unsaved changes ===== */

    /**
     * @param {FormField} control
     * @returns {string | null}
     */
    function controlKey(control) {
        if (control.id) return untrackedFields.has(control.id) ? null : control.id;
        const list = control.closest(".checkboxList");
        return list && control.dataset.id ? `${list.id}:${control.dataset.id}` : null;
    }

    /** @param {FormField} control */
    function controlValue(control) {
        return control.type === "checkbox" || control.type === "radio" ? control.checked : control.value;
    }

    // Each returned control has a key.
    function trackedControls() {
        return Array.from(/** @type {NodeListOf<FormField>} */ (form.querySelectorAll("input, select, textarea"))).filter((control) => controlKey(control));
    }

    /**
     * Records the current value of every control not yet tracked. Lists that
     * render later (libraries, collections) join the baseline as they appear.
     * @param {boolean} [reset]
     */
    function captureBaseline(reset = false) {
        if (reset) state.baseline = new Map();
        for (const control of trackedControls()) {
            const key = /** @type {string} */ (controlKey(control));
            if (!state.baseline.has(key)) state.baseline.set(key, controlValue(control));
        }
        refreshDirtyState();
    }

    function refreshDirtyState() {
        if (!state.loaded) return;
        const dirtyTabs = new Set();
        for (const control of trackedControls()) {
            const key = /** @type {string} */ (controlKey(control));
            if (state.baseline.has(key) && state.baseline.get(key) !== controlValue(control)) {
                dirtyTabs.add(/** @type {HTMLElement | null} */ (control.closest("[data-tab-panel]"))?.dataset.tabPanel);
            }
        }
        const names = [];
        for (const tab of tabs) {
            const dirty = dirtyTabs.has(tab.dataset.tab);
            tab.classList.toggle("editorsChoiceTab--dirty", dirty);
            /** @type {HTMLElement} */ (tab.querySelector(".editorsChoiceTabStatus")).textContent = dirty ? ` ${t("(unsaved changes)")}` : "";
            // Each tab starts with its name.
            if (dirty) names.push(/** @type {string} */ (/** @type {ChildNode} */ (tab.firstChild).textContent).trim());
        }
        const status = field("EditorsChoiceSaveStatus");
        status.textContent = names.length ? t("Unsaved changes in %s", names.join(t(", "))) : t("All changes saved");
        status.classList.toggle("editorsChoiceSaveStatus--dirty", names.length > 0);
        field("EditorsChoiceDiscard").disabled = names.length === 0;
        page.updateSavePill();
    }

    function discardChanges() {
        page.restoreMediaOption("OpeningSlideMediaId", state.config?.OpeningSlideMediaId, state.config?.OpeningSlideMediaName);
        page.restoreMediaOption("OpeningSlideBackgroundItemId", state.config?.OpeningSlideBackgroundItemId, state.config?.OpeningSlideBackgroundItemName);
        page.orderMetadataFields(String(state.baseline.get("HeroMetadataOrder") || "").split(","));
        for (const control of trackedControls()) {
            const key = /** @type {string} */ (controlKey(control));
            if (!state.baseline.has(key)) continue;
            // The baseline holds each control's own kind of value.
            if (control.type === "checkbox" || control.type === "radio") control.checked = /** @type {boolean} */ (state.baseline.get(key));
            else control.value = /** @type {string} */ (state.baseline.get(key));
        }
        page.syncMetadataOrder();
        page.validateCustomCss();
        field("LookPresetStatus").textContent = "";
        page.updateConditionalVisibility();
        page.loadModeData(page.getSelectedMode()).catch((error) => page.showError(t("The data for this Editor's Choice mode could not be loaded."), error));
    }

    return { captureBaseline, refreshDirtyState, discardChanges };
}
