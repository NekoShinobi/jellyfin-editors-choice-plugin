// @ts-check
// The list of metadata shown on each slide, with its order.
import { t } from "./i18n.js";
import { metadataFieldLabels, normalizeMetadataFields } from "./options.js";
import { escapeHtml } from "./util.js";

/** @param {import("./types.js").Page} page */
export function createMetadataFields(page) {
    const { field } = page;

    /* ===== Metadata fields ===== */

    /** @param {unknown} selected */
    function renderMetadataFields(selected) {
        const chosen = normalizeMetadataFields(selected);
        const order = [...chosen, ...Object.keys(metadataFieldLabels).filter((key) => !chosen.includes(key))];
        field("HeroMetadataFieldList").innerHTML = order.map((key) => {
            const label = t(metadataFieldLabels[key]);
            const checked = chosen.includes(key) ? " checked" : "";
            return `<li data-metadata-field="${key}"><label class="emby-checkbox-label"><input is="emby-checkbox" type="checkbox" id="HeroMetadataField-${key}"${checked}><span class="checkboxLabel">${escapeHtml(label)}</span></label><button type="button" is="paper-icon-button-light" class="paper-icon-button-light" data-move="-1" aria-label="${escapeHtml(t("Move %s up", label))}"><span class="material-icons arrow_upward" aria-hidden="true"></span></button><button type="button" is="paper-icon-button-light" class="paper-icon-button-light" data-move="1" aria-label="${escapeHtml(t("Move %s down", label))}"><span class="material-icons arrow_downward" aria-hidden="true"></span></button></li>`;
        }).join("");
        syncMetadataOrder();
    }

    function metadataRows() {
        return Array.from(/** @type {HTMLCollectionOf<HTMLLIElement>} */ (field("HeroMetadataFieldList").children));
    }

    /** @param {string[]} order */
    function orderMetadataFields(order) {
        const list = field("HeroMetadataFieldList");
        for (const key of order) {
            const row = list.querySelector(`[data-metadata-field="${key}"]`);
            if (row) list.append(row);
        }
    }

    // Each row has an up and a down button and a checkbox; see renderMetadataFields.
    function syncMetadataOrder() {
        const rows = metadataRows();
        rows.forEach((row, index) => {
            /** @type {HTMLButtonElement} */ (row.querySelector('[data-move="-1"]')).disabled = index === 0;
            /** @type {HTMLButtonElement} */ (row.querySelector('[data-move="1"]')).disabled = index === rows.length - 1;
        });
        field("HeroMetadataOrder").value = rows.map((row) => row.dataset.metadataField).join(",");
    }

    /** @returns {string[]} */
    function selectedMetadataFields() {
        return metadataRows()
            .filter((row) => /** @type {HTMLInputElement} */ (row.querySelector("input")).checked)
            .map((row) => /** @type {string} */ (row.dataset.metadataField));
    }

    /** @param {MouseEvent} event */
    function moveMetadataField(event) {
        const button = /** @type {HTMLButtonElement | null} */ (/** @type {Element} */ (event.target).closest("[data-move]"));
        if (!button) return;
        const row = /** @type {HTMLLIElement} */ (button.closest("li"));
        if (button.dataset.move === "-1") row.previousElementSibling?.before(row);
        else row.nextElementSibling?.after(row);
        syncMetadataOrder();
        (button.disabled ? /** @type {HTMLInputElement} */ (row.querySelector("input")) : button).focus();
        page.updateConditionalVisibility();
    }

    return { renderMetadataFields, orderMetadataFields, syncMetadataOrder, selectedMetadataFields, moveMetadataField };
}
