// Shapes of the data the banner receives from the plugin. Field names match
// BannerSettings.Create and EditorsChoiceActivityController on the server. Every
// field is optional: the pre-login bootstrap carries only the settings, and older
// servers may omit newer ones.

/** Banner settings (BannerSettings.Create), sent in the script bootstrap and with each response. */
interface BannerSettings {
    autoplay?: boolean;
    showAutoplayButton?: boolean;
    /** Milliseconds. */
    autoplayInterval?: number;
    reduceImageSizes?: boolean;
    bannerHeight?: number;
    bannerHeightMode?: string;
    bannerCustomHeight?: number;
    bannerViewportHeight?: number;
    bannerSubtractHeader?: boolean;
    mobileBannerHeightMode?: string;
    mobileBannerCustomHeight?: number;
    mobileBannerViewportHeight?: number;
    transitionDurationMs?: number;
    enableBackgroundMotion?: boolean;
    enableThemeVideos?: boolean;
    enableBackgroundDimming?: boolean;
    backgroundDimmingPercent?: number;
    useHeroLayout?: boolean;
    /** A normalized cubic-bezier() value. */
    transitionEasing?: string;
    transitionEffect?: string;
    showPlayButton?: boolean;
    showNavigationArrows?: boolean;
    hideOnTvLayout?: boolean;
    heroBackdropPosition?: string;
    heroBackdropFocusX?: number;
    heroBackdropFocusY?: number;
    useCustomPlayButtonColors?: boolean;
    playButtonBackgroundColor?: string;
    playButtonTextColor?: string;
    playButtonText?: string;
    titleFont?: string;
    metadataFont?: string;
    descriptionFont?: string;
    buttonFont?: string;
    heroContentAlignment?: string;
    mobileContentAlignment?: string;
    heroContentVerticalPosition?: string;
    heroContentMaxWidth?: number;
    heroPosterMode?: string;
    heroPosterSize?: string;
    mobileHidePoster?: boolean;
    heroFrameStyle?: string;
    heroCornerRadius?: number;
    heroBackdropBlur?: number;
    heroBackdropBrightness?: number;
    heroBackdropSaturation?: number;
    heroScrimStyle?: string;
    heroScrimColor?: string;
    heroScrimStrength?: number;
    heroAccentColor?: string;
    heroTitleDisplay?: string;
    heroTitleSize?: string;
    heroTitleColor?: string;
    heroTextColor?: string;
    heroTextShadow?: string;
    showTagline?: boolean;
    heroMetadataFields?: string[];
    heroMetadataSeparator?: string;
    heroMaxGenres?: number;
    heroOverviewMaxLines?: number;
    heroOverviewSize?: string;
    mobileHideDescription?: boolean;
    showInfoButton?: boolean;
    showTrailerButton?: boolean;
    heroButtonShape?: string;
    heroButtonVariant?: string;
    heroButtonSize?: string;
    showResumeProgress?: boolean;
    backgroundMotionIntensity?: string;
    themeVideoStartDelaySeconds?: number;
    pauseOnHover?: boolean;
    heroIndicatorStyle?: string;
    heroIndicatorPosition?: string;
    heroArrowStyle?: string;
}

/** GET /EditorsChoice/favourites. */
interface BannerResponse extends BannerSettings {
    favourites?: BannerItem[];
    isEditor?: boolean;
    openingSlide?: OpeningSlide;
    heroCustomCss?: string;
}

/** A featured movie or series (CreateMediaItem). */
interface BannerItem {
    id: string;
    name: string;
    official_rating?: string;
    hasLogo?: boolean;
    hasPoster?: boolean;
    item_type?: string;
    play_item_id?: string;
    play_item_type?: string;
    play_is_folder?: boolean;
    /** "watch", "resume", "continue" or "replay". */
    playback_action?: string;
    has_trailer?: boolean;
    theme_video_id?: string;
    trailer_item_id?: string;
    trailer_item_type?: string;
    overview_html?: string;
    tagline?: string;
    critic_rating?: number;
    genres?: string[];
    backdrop_type?: string;
    backdrop_blurhash?: string;
    year?: number;
    runtime_minutes?: number;
    episode_count?: number;
    community_rating?: number;
    progress_season?: number;
    progress_episode?: number;
    playback_position_ticks?: number;
    playback_progress_percent?: number;
    playback_remaining_minutes?: number;
}

/** The optional slide shown before the selection (CreateOpeningSlide). */
interface OpeningSlide {
    type: "message" | "media";
    continueToSelection?: boolean;
    /** Set when type is "media". */
    item?: BannerItem;
    eyebrow?: string;
    title?: string;
    bodyHtml?: string;
    alignment?: string;
    /** "media", "url" or "gradient". */
    backgroundType?: string;
    backgroundItemId?: string;
    backgroundUrl?: string;
    backgroundBlurhash?: string;
    actions?: OpeningSlideAction[];
}

interface OpeningSlideAction {
    label: string;
    url: string;
    primary?: boolean;
    backgroundColor?: string;
    textColor?: string;
    opacity?: number;
}

/** One slide to render, in order. */
type BannerSlide =
    | { type: "message"; value: OpeningSlide }
    | { type: "media"; value: BannerItem };
