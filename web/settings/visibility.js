// @ts-check
// Shows each setting only when it applies, then refreshes the preview and unsaved-change markers.

/** @param {import("./types.js").Page} page */
export function createVisibility(page) {
    const { field, setVisible, getSelectedMode, mixedCount } = page;

    function updateConditionalVisibility() {
        const openingType = field("OpeningSlideType").value;
        const backgroundType = field("OpeningSlideBackgroundType").value;
        setVisible("OpeningSlideMessage-container", openingType === "message");
        setVisible("OpeningSlideMedia-container", openingType === "media");
        setVisible("OpeningSlideContinue-container", openingType !== "none");
        setVisible("OpeningSlideBackgroundMedia-container", openingType === "message" && backgroundType === "media");
        setVisible("OpeningSlideBackgroundUrl-container", openingType === "message" && backgroundType === "url");
        setVisible("OpeningSlidePrimaryButtonStyle-container", openingType === "message" && field("OpeningSlideUseCustomButtonStyles").checked);
        setVisible("OpeningSlideSecondaryButtonStyle-container", openingType === "message" && field("OpeningSlideUseCustomButtonStyles").checked);
        setVisible("PlayButtonText-container", field("ShowPlayButton").checked);
        setVisible("PlayButtonColors-container", field("ShowPlayButton").checked && field("UseCustomPlayButtonColors").checked);
        field("OpeningSlideMediaId").required = openingType === "media";
        field("OpeningSlideBackgroundItemId").required = openingType === "message" && backgroundType === "media";
        setVisible("SelectionRefreshMinutes-container", field("EnableSelectionCache").checked);
        const mode = getSelectedMode();
        const mixed = mode === "MIXED";
        setVisible("MixedSources-container", mixed);
        setVisible("RandomMediaCount-container", !mixed);
        setVisible("EditorUserId-container", mode === "FAVOURITES" || (mixed && mixedCount("MixedFavouritesCount")));
        setVisible("LibraryList-container", mode === "RANDOM"
            || (mixed && (mixedCount("MixedRandomCount") || field("MixedFillWithRandom").checked)));
        setVisible("CollectionsList-container", mode === "COLLECTIONS" || (mixed && mixedCount("MixedCollectionsCount")));
        setVisible("NewTimeLimit-container", mode === "NEW" || (mixed && mixedCount("MixedNewCount")));
        setVisible("AutoplayInterval-container", field("EnableAutoplay").checked);
        setVisible("ShowAutoplayButton-container", field("EnableAutoplay").checked);
        setVisible("PauseOnHover-container", field("EnableAutoplay").checked);
        const heightMode = field("BannerHeightMode").value;
        const mobileMode = field("MobileBannerHeightMode").value;
        setVisible("BannerHeight-container", heightMode === "preset");
        setVisible("BannerCustomHeight-container", heightMode === "pixels");
        setVisible("BannerViewportHeight-container", heightMode === "viewport");
        setVisible("MobileBannerCustomHeight-container", mobileMode === "pixels");
        setVisible("MobileBannerViewportHeight-container", mobileMode === "viewport");
        setVisible("BannerSubtractHeader-container", heightMode === "fullscreen" || mobileMode === "fullscreen");
        setVisible("BackgroundDimmingPercent-container", field("EnableBackgroundDimming").checked);
        setVisible("TransitionDurationMs-container", field("TransitionEffectSelect").value !== "instant");
        setVisible("TransitionEasing-container", field("TransitionEffectSelect").value !== "instant");
        page.renderEasingEditor();
        setVisible("HeroPosterSize-container", field("HeroPosterMode").value !== "hidden");
        setVisible("HeroCornerRadius-container", field("HeroFrameStyle").value === "inset");
        setVisible("HeroBackdropFocus-container", field("HeroBackdropPositionSelect").value === "custom");
        setVisible("HeroScrimOptions-container", field("HeroScrimStyle").value !== "none");
        setVisible("HeroAccentColor-container", field("UseHeroAccentColor").checked);
        setVisible("HeroTextColors-container", field("UseCustomTextColors").checked);
        setVisible("HeroMaxGenres-container", !!field("HeroMetadataField-genres")?.checked);
        setVisible("HeroDescriptionOptions-container", field("ShowDesc").checked);
        setVisible("BackgroundMotionIntensity-container", field("EnableBackgroundMotion").checked);
        setVisible("ThemeVideoStartDelaySeconds-container", field("EnableThemeVideos").checked);
        setVisible("HeroIndicatorPosition-container", !["none", "progress"].includes(field("HeroIndicatorStyle").value));
        setVisible("HeroArrowStyle-container", field("ShowNavigationArrows").checked);
        page.updatePreview();
        page.refreshDirtyState();
    }

    return { updateConditionalVisibility };
}
