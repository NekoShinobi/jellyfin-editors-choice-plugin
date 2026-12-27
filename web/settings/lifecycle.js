// @ts-check
// Showing the page, changing the content mode, and saving.
import { pluginId } from "./api.js";
import { t } from "./i18n.js";
import { mixedCountFields } from "./options.js";

/** @param {import("./types.js").Page} page */
export function createLifecycle(page) {
    const { ApiClient, Dashboard, field, state, showError, getSelectedMode, mixedCount } = page;

    async function handleShow() {
        page.startLayoutTracking();
        if (state.loaded || state.loading) return;

        state.loading = true;
        Dashboard.showLoadingMsg();
        try {
            const configRequest = ApiClient.getPluginConfiguration(pluginId);
            const ratingsRequest = page.getParentalRatings();
            // Translate the page before configuration and library names are written into it.
            await page.localization;
            state.config = await configRequest;
            page.applyConfig(state.config);
            await Promise.all([
                ratingsRequest.then(() => page.loadRatings()),
                page.loadModeData(state.config.Mode),
            ]);
            state.loaded = true;
            page.captureBaseline(true);
            page.loadPreviewItems();
        } catch (error) {
            showError(t("The Editor's Choice settings could not be loaded."), error);
        } finally {
            state.loading = false;
            Dashboard.hideLoadingMsg();
        }
    }

    async function handleModeChange() {
        page.updateConditionalVisibility();
        Dashboard.showLoadingMsg();
        try {
            await page.loadModeData(getSelectedMode());
        } catch (error) {
            showError(t("The data for this Editor's Choice mode could not be loaded."), error);
        } finally {
            Dashboard.hideLoadingMsg();
        }
    }

    /** @param {Event} event */
    async function handleSubmit(event) {
        event.preventDefault();
        if (getSelectedMode() === "MIXED" && !mixedCountFields.some(mixedCount)) {
            page.selectTab("content");
            Dashboard.alert(t("Mixed mode needs at least one source with one or more titles."));
            return;
        }
        Dashboard.showLoadingMsg();
        try {
            const config = state.config || await ApiClient.getPluginConfiguration(pluginId);
            state.config = page.applyFormToConfig(config);
            const result = await ApiClient.updatePluginConfiguration(pluginId, state.config);
            Dashboard.processPluginConfigurationUpdateResult(result);
            field("LookPresetStatus").textContent = "";
            page.captureBaseline(true);
        } catch (error) {
            Dashboard.hideLoadingMsg();
            showError(t("The Editor's Choice settings could not be saved."), error);
        }
    }

    return { handleShow, handleModeChange, handleSubmit };
}
