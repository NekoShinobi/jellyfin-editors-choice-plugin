// @ts-check
// Copies settings into the form and back.
import { t } from "./i18n.js";
import {
    fontFields, fonts, mixedCountFields, normalizeMode,
    presentationChoices, presentationColors, presentationNumbers, presentationToggles,
} from "./options.js";
import { easingPresets } from "./presets.js";
import { entriesOf, keysOf, normalizeColor } from "./util.js";

/** @typedef {import("./types.js").PluginConfiguration} PluginConfiguration */

/** @param {import("./types.js").Page} page */
export function createConfigForm(page) {
    const { field, state, getSelectedMode, boundedNumber } = page;

    /** @param {PluginConfiguration} config */
    function applyConfig(config) {
        const mode = normalizeMode(config.Mode);
        config.Mode = mode;
        field("FrontendInjectionMethod").value = config.FrontendInjectionMethod || "automatic";
        field("FavouritesMode").checked = mode === "FAVOURITES";
        field("RandomMode").checked = mode === "RANDOM";
        field("CollectionsMode").checked = mode === "COLLECTIONS";
        field("NewMode").checked = mode === "NEW";
        field("MixedMode").checked = mode === "MIXED";
        field("MixedFavouritesCount").value = String(config.MixedFavouritesCount ?? 2);
        field("MixedNewCount").value = String(config.MixedNewCount ?? 2);
        field("MixedCollectionsCount").value = String(config.MixedCollectionsCount ?? 0);
        field("MixedRandomCount").value = String(config.MixedRandomCount ?? 1);
        field("MixedOrder").value = ["grouped", "shuffle"].includes(config.MixedOrder) ? config.MixedOrder : "interleave";
        field("MixedFillWithRandom").checked = config.MixedFillWithRandom ?? true;
        field("AvoidRepeats").checked = config.AvoidRepeats ?? true;
        field("RandomMediaCount").value = String(config.RandomMediaCount);
        field("MinimumRating").value = String(config.MinimumRating);
        field("MinimumCriticRating").value = String(config.MinimumCriticRating);
        field("EnableAutoplay").checked = config.EnableAutoplay;
        field("ShowAutoplayButton").checked = config.ShowAutoplayButton ?? true;
        field("ShowNavigationArrows").checked = config.ShowNavigationArrows ?? true;
        field("AutoplayInterval").value = String(config.AutoplayInterval);
        field("NewTimeLimitSelect").value = config.NewTimeLimit;
        field("ShowDesc").checked = config.ShowDescription;
        field("ShowPlayButton").checked = config.ShowPlayButton;
        field("ReduceImageSize").checked = config.ReduceImageSize;
        field("BannerHeightSelect").value = String(config.BannerHeight);
        // Preserve non-standard heights from older hand-edited configurations.
        if (!field("BannerHeightSelect").value) {
            field("BannerHeightSelect").add(new Option(t("Existing (%spx)", config.BannerHeight), String(config.BannerHeight)));
            field("BannerHeightSelect").value = String(config.BannerHeight);
        }
        field("BannerHeightMode").value = ["pixels", "viewport", "fullscreen"].includes(config.BannerHeightMode) ? config.BannerHeightMode : "preset";
        field("MobileBannerHeightMode").value = ["pixels", "viewport", "fullscreen"].includes(config.MobileBannerHeightMode) ? config.MobileBannerHeightMode : "inherit";
        for (const [id, [fallback, min, max]] of entriesOf(presentationNumbers)) {
            const value = config[id];
            field(id).value = String(Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback);
        }
        for (const [id, fallback] of entriesOf(presentationToggles)) field(id).checked = config[id] ?? fallback;
        for (const [id, options] of entriesOf(presentationChoices)) {
            const value = String(config[id] ?? "");
            field(id).value = options.includes(value) ? value : options[0];
        }
        for (const [id, fallback] of entriesOf(presentationColors)) field(id).value = normalizeColor(config[id], fallback);
        field("TransitionEffectSelect").value = Array.from(field("TransitionEffectSelect").options).some((option) => option.value === config.TransitionEffect)
            ? config.TransitionEffect : "loop";
        const easing = Object.hasOwn(easingPresets, config.TransitionEasing) || config.TransitionEasing === "custom"
            ? config.TransitionEasing : "smooth";
        field("TransitionEasing").value = easing;
        page.setEasingPoints(easing === "custom"
            ? [config.TransitionEasingX1, config.TransitionEasingY1, config.TransitionEasingX2, config.TransitionEasingY2]
            : easingPresets[easing][1]);
        field("HeroBackdropPositionSelect").value = ["top", "bottom", "custom"].includes(config.HeroBackdropPosition) ? config.HeroBackdropPosition : "center";
        for (const id of fontFields) field(id).value = Object.hasOwn(fonts, config[id]) ? config[id] : "default";
        page.renderMetadataFields(config.HeroMetadataFields);
        field("HeroCustomCss").value = config.HeroCustomCss || "";
        page.validateCustomCss();
        field("ShowPlayed").checked = config.ShowPlayed;
        field("PlayButtonText").value = config.PlayButtonText || "";
        field("PlayButtonBackgroundColor").value = normalizeColor(config.PlayButtonBackgroundColor, "#7f5af0");
        field("PlayButtonTextColor").value = normalizeColor(config.PlayButtonTextColor, "#ffffff");
        field("HideOnTvLayout").checked = config.HideOnTvLayout;
        field("OpeningSlideType").value = ["message", "media"].includes(config.OpeningSlideType) ? config.OpeningSlideType : "none";
        field("OpeningSlideContinue").checked = config.OpeningSlideContinue ?? true;
        field("OpeningSlidePreset").value = "custom";
        field("OpeningSlideEyebrow").value = config.OpeningSlideEyebrow || "";
        field("OpeningSlideTitle").value = config.OpeningSlideTitle || "";
        field("OpeningSlideBody").value = config.OpeningSlideBody || "";
        field("OpeningSlideAlignment").value = ["center", "right"].includes(config.OpeningSlideAlignment)
            ? config.OpeningSlideAlignment : "left";
        field("OpeningSlideBackgroundType").value = ["media", "url"].includes(config.OpeningSlideBackgroundType)
            ? config.OpeningSlideBackgroundType : "gradient";
        field("OpeningSlideBackgroundUrl").value = config.OpeningSlideBackgroundUrl || "";
        field("OpeningSlidePrimaryButtonText").value = config.OpeningSlidePrimaryButtonText || "";
        field("OpeningSlidePrimaryButtonUrl").value = config.OpeningSlidePrimaryButtonUrl || "";
        field("OpeningSlideSecondaryButtonText").value = config.OpeningSlideSecondaryButtonText || "";
        field("OpeningSlideSecondaryButtonUrl").value = config.OpeningSlideSecondaryButtonUrl || "";
        field("OpeningSlidePrimaryButtonBackgroundColor").value = normalizeColor(config.OpeningSlidePrimaryButtonBackgroundColor, "#7f5af0");
        field("OpeningSlidePrimaryButtonTextColor").value = normalizeColor(config.OpeningSlidePrimaryButtonTextColor, "#ffffff");
        field("OpeningSlideSecondaryButtonBackgroundColor").value = normalizeColor(config.OpeningSlideSecondaryButtonBackgroundColor, "#20242c");
        field("OpeningSlideSecondaryButtonTextColor").value = normalizeColor(config.OpeningSlideSecondaryButtonTextColor, "#ffffff");
        page.restoreMediaOption("OpeningSlideMediaId", config.OpeningSlideMediaId, config.OpeningSlideMediaName);
        page.restoreMediaOption("OpeningSlideBackgroundItemId", config.OpeningSlideBackgroundItemId, config.OpeningSlideBackgroundItemName);
        page.updateConditionalVisibility();
    }


    /**
     * @param {string} containerId
     * @returns {string[]}
     */
    function selectedIds(containerId) {
        // filter(Boolean) drops the missing IDs.
        return /** @type {string[]} */ (Array.from(/** @type {NodeListOf<HTMLInputElement>} */ (field(containerId).querySelectorAll('input[is="emby-checkbox"]:checked')))
            .map((input) => input.dataset.id)
            .filter(Boolean));
    }

    /**
     * @param {PluginConfiguration} config
     * @returns {PluginConfiguration}
     */
    function applyFormToConfig(config) {
        const mode = getSelectedMode();
        const parentalRatingParts = String(field("MaximumParentRating").value || "-2").split(",");
        const editorUserId = field("EditorUserId").value;

        if (state.rendered.users) {
            config.EditorUserId = editorUserId && editorUserId !== "none" ? editorUserId : null;
        }
        config.FrontendInjectionMethod = field("FrontendInjectionMethod").value;
        config.DoScriptInject = ["automatic", "direct"].includes(config.FrontendInjectionMethod);
        config.FileTransformation = config.FrontendInjectionMethod === "file-transformation";
        config.EnableAutoplay = field("EnableAutoplay").checked;
        config.ShowAutoplayButton = field("ShowAutoplayButton").checked;
        config.ShowNavigationArrows = field("ShowNavigationArrows").checked;
        config.AutoplayInterval = boundedNumber("AutoplayInterval", 10, 1, Number.MAX_SAFE_INTEGER, true);
        config.ShowDescription = field("ShowDesc").checked;
        config.ShowPlayButton = field("ShowPlayButton").checked;
        config.ReduceImageSize = field("ReduceImageSize").checked;
        config.ShowPlayed = field("ShowPlayed").checked;
        config.HideOnTvLayout = field("HideOnTvLayout").checked;
        config.UseHeroLayout = true;
        config.Heading = null;
        for (const id of fontFields) config[id] = field(id).value;
        config.TransitionEffect = field("TransitionEffectSelect").value;
        config.TransitionEasing = field("TransitionEasing").value;
        [config.TransitionEasingX1, config.TransitionEasingY1, config.TransitionEasingX2, config.TransitionEasingY2] = page.easingPoints();
        config.BannerHeightMode = field("BannerHeightMode").value;
        config.MobileBannerHeightMode = field("MobileBannerHeightMode").value;
        for (const [id, [fallback, min, max]] of entriesOf(presentationNumbers)) {
            config[id] = boundedNumber(id, fallback, min, max, true);
        }
        for (const id of keysOf(presentationToggles)) config[id] = field(id).checked;
        for (const id of keysOf(presentationChoices)) config[id] = field(id).value;
        config.HeroContentMaxWidth = Number(config.HeroContentMaxWidth);
        for (const [id, fallback] of entriesOf(presentationColors)) config[id] = normalizeColor(field(id).value, fallback);
        config.HeroMetadataFields = page.selectedMetadataFields();
        config.HeroCustomCss = field("HeroCustomCss").value.trim();
        config.HeroBackdropPosition = field("HeroBackdropPositionSelect").value;
        config.Mode = mode;
        config.ShowRandomMedia = mode === "RANDOM";
        if (mode !== "MIXED") {
            config.RandomMediaCount = boundedNumber("RandomMediaCount", 5, 1, Number.MAX_SAFE_INTEGER, true);
        }
        for (const id of mixedCountFields) config[id] = boundedNumber(id, 0, 0, 50, true);
        config.MixedOrder = field("MixedOrder").value;
        config.MixedFillWithRandom = field("MixedFillWithRandom").checked;
        config.AvoidRepeats = field("AvoidRepeats").checked;
        config.MinimumRating = boundedNumber("MinimumRating", 0, 0, 10);
        config.MinimumCriticRating = boundedNumber("MinimumCriticRating", 0, 0, 100, true);
        if (state.rendered.ratings) {
            config.MaximumParentRating = Number(parentalRatingParts[0]);
            config.MaximumParentRatingSubscore = Number(parentalRatingParts[1] ?? 0);
        }
        if (state.rendered.libraries) {
            config.FilteredLibraries = selectedIds("LibraryList");
        }
        if (state.rendered.collections) {
            config.SelectedCollections = selectedIds("CollectionsList");
        }
        config.NewTimeLimit = field("NewTimeLimitSelect").value;
        config.BannerHeight = boundedNumber("BannerHeightSelect", 360, 1, Number.MAX_SAFE_INTEGER, true);
        config.PlayButtonText = field("PlayButtonText").value;
        config.PlayButtonBackgroundColor = field("PlayButtonBackgroundColor").value;
        config.PlayButtonTextColor = field("PlayButtonTextColor").value;
        config.OpeningSlideType = field("OpeningSlideType").value;
        config.OpeningSlideContinue = field("OpeningSlideContinue").checked;
        config.OpeningSlideMediaId = field("OpeningSlideMediaId").value || null;
        config.OpeningSlideMediaName = field("OpeningSlideMediaId").value
            ? field("OpeningSlideMediaId").selectedOptions[0]?.textContent || null : null;
        config.OpeningSlideEyebrow = field("OpeningSlideEyebrow").value.trim();
        config.OpeningSlideTitle = field("OpeningSlideTitle").value.trim();
        config.OpeningSlideBody = field("OpeningSlideBody").value.trim();
        config.OpeningSlideAlignment = field("OpeningSlideAlignment").value;
        config.OpeningSlideBackgroundType = field("OpeningSlideBackgroundType").value;
        config.OpeningSlideBackgroundItemId = field("OpeningSlideBackgroundItemId").value || null;
        config.OpeningSlideBackgroundItemName = field("OpeningSlideBackgroundItemId").value
            ? field("OpeningSlideBackgroundItemId").selectedOptions[0]?.textContent || null : null;
        config.OpeningSlideBackgroundUrl = field("OpeningSlideBackgroundUrl").value.trim() || null;
        config.OpeningSlidePrimaryButtonText = field("OpeningSlidePrimaryButtonText").value.trim() || null;
        config.OpeningSlidePrimaryButtonUrl = field("OpeningSlidePrimaryButtonUrl").value.trim() || null;
        config.OpeningSlideSecondaryButtonText = field("OpeningSlideSecondaryButtonText").value.trim() || null;
        config.OpeningSlideSecondaryButtonUrl = field("OpeningSlideSecondaryButtonUrl").value.trim() || null;
        config.OpeningSlidePrimaryButtonBackgroundColor = field("OpeningSlidePrimaryButtonBackgroundColor").value;
        config.OpeningSlidePrimaryButtonTextColor = field("OpeningSlidePrimaryButtonTextColor").value;
        config.OpeningSlideSecondaryButtonBackgroundColor = field("OpeningSlideSecondaryButtonBackgroundColor").value;
        config.OpeningSlideSecondaryButtonTextColor = field("OpeningSlideSecondaryButtonTextColor").value;
        return config;
    }

    // The settings Save would store, including changes not saved yet.
    // Before the settings load, this fills an empty object with the form's values.
    function currentFormConfig() {
        return applyFormToConfig(structuredClone(state.config || /** @type {PluginConfiguration} */ ({})));
    }

    return { applyConfig, applyFormToConfig, currentFormConfig };
}
