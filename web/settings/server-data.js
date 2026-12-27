// @ts-check
// Users, libraries, collections, and parental ratings from the server, and title search.
import { getCachedReference, parseFetchResponse } from "./api.js";
import { t } from "./i18n.js";
import { escapeHtml } from "./util.js";

/** @param {import("./types.js").Page} page */
export function createServerData(page) {
    const { ApiClient, Dashboard, field, state, showError } = page;

    /* ===== Loading and saving ===== */

    /**
     * @param {string} containerId
     * @param {JellyfinItem[]} items
     * @param {unknown} selectedIds
     */
    function renderCheckboxes(containerId, items, selectedIds) {
        const selected = new Set(Array.isArray(selectedIds) ? selectedIds : []);
        const markup = items.map((item) => {
            const id = escapeHtml(item.Id);
            const name = escapeHtml(item.Name);
            const checked = selected.has(item.Id) ? " checked" : "";
            return `<label class="emby-checkbox-label"><input is="emby-checkbox" type="checkbox" data-id="${id}"${checked}><span class="checkboxLabel">${name}</span></label>`;
        }).join("");
        field(containerId).innerHTML = markup;
        page.captureBaseline();
    }

    /**
     * @param {string} selectId
     * @param {string | null | undefined} id
     * @param {string | null | undefined} name
     */
    function restoreMediaOption(selectId, id, name) {
        const select = field(selectId);
        select.replaceChildren(new Option(t("Choose a title"), ""));
        if (id) {
            select.add(new Option(name || t("Previously selected title"), id));
            select.value = id;
        }
    }

    /**
     * @param {string} searchId
     * @param {string} selectId
     * @param {string} buttonId
     */
    async function searchOpeningMedia(searchId, selectId, buttonId) {
        const query = field(searchId).value.trim();
        if (query.length < 2) {
            Dashboard.alert(t("Enter at least two characters to search."));
            return;
        }

        const button = field(buttonId);
        button.disabled = true;
        try {
            const response = await ApiClient.getItems(ApiClient.getCurrentUserId(), {
                Recursive: true,
                SearchTerm: query,
                IncludeItemTypes: "Movie,Series",
                SortBy: "SortName",
                SortOrder: "Ascending",
                Limit: 30,
                Fields: "ProductionYear",
            });
            const items = Array.isArray(response?.Items) ? response.Items : [];
            const select = field(selectId);
            select.replaceChildren(new Option(items.length ? t("Choose a title") : t("No matching titles"), ""));
            for (const item of items) {
                const year = item.ProductionYear ? ` (${item.ProductionYear})` : "";
                select.add(new Option(`${item.Name}${year}`, item.Id));
            }
            if (items.length === 1) select.value = items[0].Id;
            page.updatePreview();
            page.refreshDirtyState();
        } catch (error) {
            showError(t("The media search could not be completed."), error);
        } finally {
            button.disabled = false;
        }
    }

    function getUsers() {
        return getCachedReference(ApiClient, "users", () => ApiClient.getUsers());
    }

    function getRootItems() {
        return getCachedReference(ApiClient, "root-items", async () => {
            const data = await ApiClient.getItems();
            return Array.isArray(data?.Items) ? data.Items : [];
        });
    }

    function getParentalRatings() {
        return getCachedReference(ApiClient, "parental-ratings", () => ApiClient.getParentalRatings());
    }

    function getCollections() {
        return getCachedReference(ApiClient, "collections", async () => {
            const rootItems = await getRootItems();
            const collectionParents = rootItems.filter((item) => item.CollectionType === "boxsets");
            const responses = await Promise.all(collectionParents.map(async (parent) => {
                const response = await ApiClient.fetch({
                    dataType: "json",
                    type: "GET",
                    url: ApiClient.getUrl(`/Items?ParentId=${encodeURIComponent(parent.Id)}`),
                });
                /** @type {JellyfinItemsResult | undefined} */
                const data = await parseFetchResponse(response);
                return Array.isArray(data?.Items) ? data.Items : [];
            }));

            const uniqueCollections = new Map();
            for (const item of responses.flat()) {
                if (item?.Id && !uniqueCollections.has(item.Id)) {
                    uniqueCollections.set(item.Id, item);
                }
            }
            return Array.from(uniqueCollections.values());
        });
    }

    async function loadUsers() {
        if (state.rendered.users) return;

        const users = await getUsers();
        const options = [new Option(t("None"), "none")];
        for (const user of users) {
            if (!user.Policy?.IsDisabled) {
                options.push(new Option(user.Name, user.Id));
            }
        }

        const select = field("EditorUserId");
        select.replaceChildren(...options);
        select.value = state.config?.EditorUserId || "none";
        state.rendered.users = true;
    }

    async function loadLibraries() {
        if (state.rendered.libraries) return;

        /** @type {Set<string | undefined>} */
        const libraryTypes = new Set(["tvshows", "movies", "mixed"]);
        const rootItems = await getRootItems();
        const libraries = rootItems.filter((item) => libraryTypes.has(item.CollectionType));
        renderCheckboxes("LibraryList", libraries, state.config?.FilteredLibraries);
        state.rendered.libraries = true;
    }

    async function loadCollections() {
        if (state.rendered.collections) return;

        const collections = await getCollections();
        renderCheckboxes("CollectionsList", collections, state.config?.SelectedCollections);
        state.rendered.collections = true;
    }

    async function loadRatings() {
        if (state.rendered.ratings) return;

        const allRatings = await getParentalRatings();
        const groupedRatings = new Map();
        for (const rating of allRatings) {
            if (rating.RatingScore == null) continue;

            const score = rating.RatingScore.score;
            const subScore = rating.RatingScore.subScore ?? 0;
            const key = `${score},${subScore}`;
            const existing = groupedRatings.get(key);
            if (existing) {
                existing.Name += `/${rating.Name}`;
            } else {
                groupedRatings.set(key, { Name: rating.Name, Value: key });
            }
        }

        const select = field("MaximumParentRating");
        const options = [new Option(t("User profile"), "-2")];
        for (const rating of groupedRatings.values()) {
            options.push(new Option(rating.Name, rating.Value));
        }
        select.replaceChildren(...options);

        const configuredValue = Number(state.config?.MaximumParentRating) === -2 || state.config?.MaximumParentRating == null
            ? "-2"
            : `${state.config.MaximumParentRating},${state.config.MaximumParentRatingSubscore ?? 0}`;
        select.value = Array.from(select.options).some((option) => option.value === configuredValue)
            ? configuredValue
            : "-2";
        state.rendered.ratings = true;
    }

    /** @param {string} mode */
    async function loadModeData(mode) {
        switch (mode) {
            case "FAVOURITES":
                await loadUsers();
                break;
            case "COLLECTIONS":
                await loadCollections();
                break;
            case "RANDOM":
                await loadLibraries();
                break;
            case "MIXED":
                await Promise.all([loadUsers(), loadCollections(), loadLibraries()]);
                break;
        }
    }

    return {
        restoreMediaOption,
        searchOpeningMedia,
        getParentalRatings,
        loadUsers,
        loadLibraries,
        loadCollections,
        loadRatings,
        loadModeData,
    };
}
