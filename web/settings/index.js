// @ts-check
// The settings page script. Jellyfin loads it as a module and calls the default export
// with the page's view; web/build.mjs bundles it into Configuration/configPage.js.
import { createAppearance } from "./appearance.js";
import { createConfigForm } from "./config-form.js";
import { createDirtyState } from "./dirty-state.js";
import { createEasingEditor } from "./easing-editor.js";
import { localizePage, t } from "./i18n.js";
import { createImportExport } from "./import-export.js";
import { createLifecycle } from "./lifecycle.js";
import { createMetadataFields } from "./metadata-fields.js";
import { fontFields, fonts } from "./options.js";
import { createPageCore } from "./page.js";
import { easingFields, easingPresets, lookPresets, openingSlidePresets } from "./presets.js";
import { createPreview } from "./preview.js";
import { createServerData } from "./server-data.js";
import { createTabs } from "./tabs.js";
import { createVisibility } from "./visibility.js";

/** @param {HTMLElement} view */
export default function (view) {
    // Features reach each other through `page`. Every feature is added below before
    // any handler or show event can run, so the cast only covers this setup.
    const page = /** @type {import("./types.js").Page} */ (createPageCore(view));
    const { ApiClient, form, field, tabs } = page;

    for (const id of fontFields) {
        field(id).replaceChildren(...Object.entries(fonts).map(([key, [label]]) => new Option(t(label), key)));
    }
    field("TransitionEasing").replaceChildren(
        ...Object.entries(easingPresets).map(([key, [label]]) => new Option(t(label), key)),
        new Option(t("Custom"), "custom"));
    field("LookPreset").replaceChildren(...Object.entries(lookPresets).map(([key, { label }]) => new Option(t(label), key)));

    page.localization = localizePage(view, form, ApiClient);

    /** @type {import("./types.js").PageFeatures} */
    const features = {
        ...createTabs(page),
        ...createDirtyState(page),
        ...createMetadataFields(page),
        ...createAppearance(page),
        ...createEasingEditor(page),
        ...createVisibility(page),
        ...createPreview(page),
        ...createServerData(page),
        ...createConfigForm(page),
        ...createImportExport(page),
        ...createLifecycle(page),
    };
    Object.assign(page, features);
    const {
        handleSubmit, handleModeChange, handleShow, selectTab, handleTabKeydown, readStoredTab,
        updateConditionalVisibility, validateCustomCss, moveMetadataField, discardChanges,
        describeLookPreset, applyLookPreset, exportSettings, importSettings, previewTransition,
        setPreviewDevice, setEasingPoints, playEasingDemo, customizeEasing, bindEasingHandle,
        searchOpeningMedia,
    } = page;

    form.addEventListener("submit", handleSubmit);
    // Validation can fail on a field in a hidden tab; show that tab so the browser
    // can point at the field.
    form.addEventListener("invalid", (event) => {
        const panel = /** @type {HTMLElement | null | undefined} */ (/** @type {Element} */ (event.target).closest?.("[data-tab-panel]"));
        if (panel?.hidden) selectTab(panel.dataset.tabPanel);
    }, true);
    for (const tab of tabs) {
        tab.addEventListener("click", () => selectTab(tab.dataset.tab));
        tab.addEventListener("keydown", handleTabKeydown);
    }
    form.querySelectorAll('input[name="mode"]').forEach((input) => input.addEventListener("change", handleModeChange));
    field("EnableAutoplay").addEventListener("change", updateConditionalVisibility);
    field("HeroCustomCss").addEventListener("input", validateCustomCss);
    field("HeroMetadataFieldList").addEventListener("click", moveMetadataField);
    field("EditorsChoiceDiscard").addEventListener("click", discardChanges);
    field("EditorsChoicePillDiscard").addEventListener("click", discardChanges);
    field("LookPreset").addEventListener("change", () => {
        describeLookPreset();
        field("LookPresetStatus").textContent = "";
    });
    field("LookPresetApply").addEventListener("click", applyLookPreset);
    field("EditorsChoiceExport").addEventListener("click", exportSettings);
    field("EditorsChoiceImport").addEventListener("click", () => field("EditorsChoiceImportFile").click());
    field("EditorsChoiceImportFile").addEventListener("change", (event) => importSettings(/** @type {HTMLInputElement} */ (event.target).files?.[0]));
    form.addEventListener("input", (event) => {
        if (!/** @type {Element} */ (event.target).matches('input[name="mode"]')) updateConditionalVisibility();
    });
    form.addEventListener("change", (event) => {
        if (!/** @type {Element} */ (event.target).matches('input[name="mode"]')) updateConditionalVisibility();
    });
    field("PreviewTransition").addEventListener("click", previewTransition);
    field("TransitionEasing").addEventListener("change", () => {
        const preset = easingPresets[field("TransitionEasing").value];
        if (preset) setEasingPoints(preset[1]);
        updateConditionalVisibility();
        playEasingDemo();
    });
    for (const id of easingFields) field(id).addEventListener("input", () => customizeEasing());
    /** @type {NodeListOf<SVGElement>} */ (view.querySelectorAll(".editorsChoiceEasingHandle")).forEach(bindEasingHandle);
    field("TransitionEasingPlay").addEventListener("click", playEasingDemo);
    field("BannerPreviewDesktop").addEventListener("click", () => setPreviewDevice("desktop"));
    field("BannerPreviewMobile").addEventListener("click", () => setPreviewDevice("mobile"));
    field("OpeningSlidePreset").addEventListener("change", () => {
        const preset = openingSlidePresets[field("OpeningSlidePreset").value];
        if (!preset) return;
        // Templates are written in the administrator's language; every value stays editable.
        field("OpeningSlideEyebrow").value = t(preset.eyebrow);
        field("OpeningSlideTitle").value = t(preset.title);
        field("OpeningSlideBody").value = t(preset.body);
        field("OpeningSlidePrimaryButtonText").value = t(preset.primaryText);
        field("OpeningSlidePrimaryButtonUrl").value = preset.primaryUrl;
        field("OpeningSlideSecondaryButtonText").value = preset.secondaryText;
        field("OpeningSlideSecondaryButtonUrl").value = preset.secondaryUrl;
        updateConditionalVisibility();
    });
    field("OpeningSlideMediaSearchButton").addEventListener("click", () =>
        searchOpeningMedia("OpeningSlideMediaSearch", "OpeningSlideMediaId", "OpeningSlideMediaSearchButton"));
    field("OpeningSlideBackgroundSearchButton").addEventListener("click", () =>
        searchOpeningMedia("OpeningSlideBackgroundSearch", "OpeningSlideBackgroundItemId", "OpeningSlideBackgroundSearchButton"));
    for (const [inputId, selectId, buttonId] of [
        ["OpeningSlideMediaSearch", "OpeningSlideMediaId", "OpeningSlideMediaSearchButton"],
        ["OpeningSlideBackgroundSearch", "OpeningSlideBackgroundItemId", "OpeningSlideBackgroundSearchButton"],
    ]) {
        field(inputId).addEventListener("keydown", (event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            searchOpeningMedia(inputId, selectId, buttonId);
        });
    }
    describeLookPreset();
    selectTab(readStoredTab() || "content");
    view.addEventListener("viewhide", () => {
        page.cancelPreviewAnimation();
        page.cancelEasingDemo();
        page.stopLayoutTracking();
    });
    view.addEventListener("viewshow", handleShow);
}
