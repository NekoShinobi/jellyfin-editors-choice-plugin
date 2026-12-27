// @ts-check
// Appearance presets and the custom CSS check.
import { t } from "./i18n.js";
import { easingPresets, lookPresetBase, lookPresets } from "./presets.js";

/**
 * Mirrors BannerSettings.NormalizeCustomCss: the banner nests this CSS inside
 * its container, so an unbalanced brace would leak rules onto the whole page.
 * @param {string} css
 */
function customCssIsBalanced(css) {
    let depth = 0;
    let quote = "";
    for (let index = 0; index < css.length; index++) {
        const character = css[index];
        if (quote) {
            if (character === "\\") index++;
            else if (character === quote) quote = "";
            continue;
        }
        if (character === "/" && css[index + 1] === "*") {
            const end = css.indexOf("*/", index + 2);
            if (end < 0) return false;
            index = end + 1;
        } else if (character === '"' || character === "'") {
            quote = character;
        } else if (character === "{") {
            depth++;
        } else if (character === "}" && --depth < 0) {
            return false;
        }
    }
    return depth === 0 && !quote;
}

/** @param {import("./types.js").Page} page */
export function createAppearance(page) {
    const { field } = page;

    /* ===== Appearance presets ===== */

    function describeLookPreset() {
        const description = lookPresets[field("LookPreset").value]?.description;
        field("LookPresetDescription").textContent = description ? t(description) : "";
    }

    // Fills the form only; the preview, unsaved-change markers, Discard, and Save
    // treat the result like any other edit.
    function applyLookPreset() {
        const preset = lookPresets[field("LookPreset").value];
        if (!preset) return;
        const values = { ...lookPresetBase, ...preset.values };
        for (const [id, value] of Object.entries(values)) {
            if (id === "HeroMetadataFields" || id === "TransitionEasing") continue;
            const control = field(id);
            // Checkbox settings hold booleans.
            if (control.type === "checkbox") control.checked = /** @type {boolean} */ (value);
            else control.value = String(value);
        }
        field("TransitionEasing").value = values.TransitionEasing;
        page.setEasingPoints(easingPresets[values.TransitionEasing][1]);
        page.renderMetadataFields(values.HeroMetadataFields);
        page.updateConditionalVisibility();
        field("LookPresetStatus").textContent = t("%s applied. Review Layout, Style, and Motion in the preview, then save, or discard the changes.", t(preset.label));
    }

    function validateCustomCss() {
        const input = field("HeroCustomCss");
        input.setCustomValidity(customCssIsBalanced(input.value)
            ? ""
            : t("Check the braces: every { needs a matching } and comments and quotes must be closed."));
    }

    return { describeLookPreset, applyLookPreset, validateCustomCss };
}
