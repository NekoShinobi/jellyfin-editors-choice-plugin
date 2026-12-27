// @ts-check
// Export the settings to a JSON file, and import one into the form for review.
import { pluginId } from "./api.js";
import { t, translatable } from "./i18n.js";
import { filterImportedSettings, parseSettingsFile, settingsFileFormat, transferExcludedKeys } from "./settings-file.js";
import { normalizeItemId } from "./util.js";

/** @typedef {import("./types.js").PluginConfiguration} PluginConfiguration */
/**
 * An opening slide title setting: its ID key, name key, and the notes for a missing title.
 * @typedef {["OpeningSlideMediaId" | "OpeningSlideBackgroundItemId", "OpeningSlideMediaName" | "OpeningSlideBackgroundItemName", string[]]} MediaSetting
 */

/** @param {import("./types.js").Page} page */
export function createImportExport(page) {
    const { ApiClient, Dashboard, form, field, state } = page;

    /* ===== Export and import ===== */

    function exportSettings() {
        if (!state.loaded) return;
        // The file holds the settings as plain JSON.
        const settings = /** @type {Record<string, unknown>} */ (page.currentFormConfig());
        for (const key of transferExcludedKeys) delete settings[key];
        const file = {
            plugin: "Editor's Choice",
            pluginId,
            formatVersion: settingsFileFormat,
            exportedAt: new Date().toISOString(),
            settings,
        };
        const url = URL.createObjectURL(new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `editors-choice-settings-${file.exportedAt.slice(0, 10)}.json`;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    /**
     * @param {"success" | "warning" | "error"} kind
     * @param {string} message
     * @param {string[]} [notes]
     */
    function showImportResult(kind, message, notes = []) {
        const result = field("EditorsChoiceImportResult");
        const paragraph = document.createElement("p");
        paragraph.textContent = message;
        result.replaceChildren(paragraph);
        if (notes.length) {
            const list = document.createElement("ul");
            list.append(...notes.map((note) => Object.assign(document.createElement("li"), { textContent: note })));
            result.append(list);
        }
        result.classList.toggle("editorsChoiceImportResult--warning", kind === "warning");
        result.classList.toggle("editorsChoiceImportResult--error", kind === "error");
        result.hidden = false;
    }

    /**
     * @param {string} containerId
     * @returns {Map<string, string | undefined>} Each listed ID, keyed by its normalized form.
     */
    function listedIds(containerId) {
        return new Map(Array.from(/** @type {NodeListOf<HTMLInputElement>} */ (field(containerId).querySelectorAll("input[data-id]")))
            .map((input) => [normalizeItemId(input.dataset.id), input.dataset.id]));
    }

    // Libraries and collections are matched by ID, so only ones on this server are kept.
    // The note is [one, other]: the sentence for a single dropped ID and for several.
    /**
     * @param {string[]} ids
     * @param {Map<string, string | undefined>} known
     * @param {string[]} note
     * @param {string[]} notes
     */
    function keepKnownIds(ids, known, note, notes) {
        /** @type {string[]} */
        const kept = [];
        for (const id of ids) {
            const match = known.get(normalizeItemId(id));
            if (match && !kept.includes(match)) kept.push(match);
        }
        const dropped = ids.length - kept.length;
        if (dropped) notes.push(t(note[dropped === 1 ? 0 : 1], dropped));
        return kept;
    }

    /**
     * @param {Array<string | null>} ids
     * @returns {Promise<Map<string, JellyfinItem>>}
     */
    async function findItems(ids) {
        const wanted = ids.filter(Boolean);
        if (!wanted.length) return new Map();
        try {
            const response = await ApiClient.getItems(ApiClient.getCurrentUserId(), { Ids: wanted.join(","), Fields: "ProductionYear" });
            const items = Array.isArray(response?.Items) ? response.Items : [];
            return new Map(items.map((item) => [normalizeItemId(item.Id), item]));
        } catch (error) {
            console.debug("Editor's Choice: imported titles could not be checked.", error);
            return new Map();
        }
    }

    /**
     * @param {PluginConfiguration} config
     * @param {Record<string, unknown>} accepted
     * @param {string[]} notes
     */
    async function resolveImportedIds(config, accepted, notes) {
        if (Object.hasOwn(accepted, "EditorUserId") && config.EditorUserId && config.EditorUserId !== "none") {
            const users = Array.from(field("EditorUserId").options).map((option) => option.value);
            const match = users.find((id) => normalizeItemId(id) === normalizeItemId(config.EditorUserId));
            if (!match) notes.push(t("The favourites user isn't on this server, so no user is selected."));
            config.EditorUserId = match || null;
        }
        if (Object.hasOwn(accepted, "FilteredLibraries")) {
            config.FilteredLibraries = keepKnownIds(config.FilteredLibraries, listedIds("LibraryList"), [
                translatable("%s library not found on this server was left out."),
                translatable("%s libraries not found on this server were left out."),
            ], notes);
        }
        if (Object.hasOwn(accepted, "SelectedCollections")) {
            config.SelectedCollections = keepKnownIds(config.SelectedCollections, listedIds("CollectionsList"), [
                translatable("%s collection not found on this server was left out."),
                translatable("%s collections not found on this server were left out."),
            ], notes);
        }
        // Each note comes without and with the title's saved name.
        const media = /** @type {MediaSetting[]} */ ([
            ["OpeningSlideMediaId", "OpeningSlideMediaName", [
                translatable("The opening slide's featured title isn't on this server. Choose another title before saving."),
                translatable("The opening slide's featured title, %s, isn't on this server. Choose another title before saving."),
            ]],
            ["OpeningSlideBackgroundItemId", "OpeningSlideBackgroundItemName", [
                translatable("The opening slide's background title isn't on this server. Choose another title before saving."),
                translatable("The opening slide's background title, %s, isn't on this server. Choose another title before saving."),
            ]],
        ]).filter(([idKey]) => Object.hasOwn(accepted, idKey) && config[idKey]);
        const items = await findItems(media.map(([idKey]) => config[idKey]));
        for (const [idKey, nameKey, [missing, missingNamed]] of media) {
            const item = items.get(normalizeItemId(config[idKey]));
            if (item) {
                config[idKey] = item.Id;
                config[nameKey] = item.ProductionYear ? `${item.Name} (${item.ProductionYear})` : item.Name;
            } else {
                notes.push(config[nameKey] ? t(missingNamed, config[nameKey]) : t(missing));
                config[idKey] = null;
                config[nameKey] = null;
            }
        }
    }

    /**
     * Controls that applyConfig leaves alone because they render after the page loads.
     * @param {PluginConfiguration} config
     * @param {Record<string, unknown>} accepted
     * @param {string[]} notes
     */
    function applyServerSelections(config, accepted, notes) {
        field("EditorUserId").value = config.EditorUserId || "none";
        const libraries = new Set(config.FilteredLibraries || []);
        /** @type {NodeListOf<HTMLInputElement>} */ (field("LibraryList").querySelectorAll("input[data-id]")).forEach((input) => { input.checked = libraries.has(/** @type {string} */ (input.dataset.id)); });
        const collections = new Set(config.SelectedCollections || []);
        /** @type {NodeListOf<HTMLInputElement>} */ (field("CollectionsList").querySelectorAll("input[data-id]")).forEach((input) => { input.checked = collections.has(/** @type {string} */ (input.dataset.id)); });
        if (Object.hasOwn(accepted, "MaximumParentRating") || Object.hasOwn(accepted, "MaximumParentRatingSubscore")) {
            const rating = Number(config.MaximumParentRating) === -2
                ? "-2" : `${config.MaximumParentRating},${config.MaximumParentRatingSubscore ?? 0}`;
            const select = field("MaximumParentRating");
            const known = Array.from(select.options).some((option) => option.value === rating);
            if (!known) notes.push(t("The maximum parental rating isn't available on this server, so the user profile limit is used."));
            select.value = known ? rating : "-2";
        }
    }

    // A choice this version doesn't offer falls back to the first option, which is the default.
    function resetUnknownChoices() {
        form.querySelectorAll("select").forEach((select) => {
            if (select.selectedIndex === -1 && select.options.length) select.selectedIndex = 0;
        });
    }

    /** @param {File | undefined} file */
    async function importSettings(file) {
        if (!file || !state.loaded) return;
        Dashboard.showLoadingMsg();
        try {
            if (file.size > 1024 * 1024) throw new Error(t("The file is too large to be an Editor's Choice settings file."));
            const { settings, newerFormat } = parseSettingsFile(await file.text());
            await Promise.all([page.loadUsers(), page.loadLibraries(), page.loadCollections(), page.loadRatings()]);
            const config = page.currentFormConfig();
            const { accepted, ignored } = filterImportedSettings(settings, config);
            if (!Object.keys(accepted).length) throw new Error(t("The file doesn't contain any settings this version can use."));
            Object.assign(config, accepted);
            const notes = [];
            if (newerFormat) notes.push(t("The file was made by a newer version of the plugin; settings this version doesn't know were skipped."));
            await resolveImportedIds(config, accepted, notes);
            page.applyConfig(config);
            applyServerSelections(config, accepted, notes);
            resetUnknownChoices();
            // Run the values through the same limits as Save, so out-of-range numbers use their defaults.
            const normalized = page.applyFormToConfig(structuredClone(config));
            page.applyConfig(normalized);
            resetUnknownChoices();
            if (ignored.length) {
                // The count, then the setting names.
                const skipped = ignored.length === 1
                    ? translatable("Skipped %s unrecognised setting: %s.")
                    : translatable("Skipped %s unrecognised settings: %s.");
                notes.push(t(skipped, ignored.length, ignored.join(", ")));
            }
            page.refreshDirtyState();
            page.updatePreview();
            showImportResult(notes.length ? "warning" : "success",
                t("Imported %s. Review the changes, then select Save to apply them.", file.name), notes);
        } catch (error) {
            console.error("Editor's Choice: settings import failed.", error);
            showImportResult("error", `${t("%s couldn't be imported.", file.name)} ${/** @type {Error} */ (error).message || ""}`.trim());
        } finally {
            field("EditorsChoiceImportFile").value = "";
            Dashboard.hideLoadingMsg();
        }
    }

    return { exportSettings, importSettings };
}
