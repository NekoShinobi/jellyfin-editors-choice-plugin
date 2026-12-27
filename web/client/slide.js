// @ts-check
// HTML for media and opening slides: title, metadata, description, poster, and buttons.
import { bannerHeightPixels, bannerTitleScales } from "./appearance.js";
import { bannerNumber, buildCustomButtonStyle, escapeHtml, formatRuntime, isFiniteNumber, isInteger } from "./format.js";
import { getLocalizedString } from "./strings.js";

const heroMetadataFields = ["type", "rating", "critic", "year", "runtime", "official", "genres", "ends"];
const defaultHeroMetadataFields = ["type", "rating", "year", "runtime", "official"];

/**
 * @param {BannerSettings} data
 * @returns {string[]} The metadata fields to show, in order.
 */
function getMetadataFields(data) {
    if (!Array.isArray(data?.heroMetadataFields)) return defaultHeroMetadataFields;
    return [...new Set(data.heroMetadataFields.filter((field) => heroMetadataFields.includes(field)))];
}

/**
 * @param {string} content HTML.
 * @param {string} [className] Extra classes, with a leading space.
 * @param {string} [label] Accessible label.
 */
function metadataItem(content, className = "", label = "") {
    const ariaLabel = label ? ` aria-label="${escapeHtml(label)}"` : "";
    return `<span role="listitem" class="editorsChoiceMetadataItem${className}"${ariaLabel}>${content}</span>`;
}

/**
 * @param {BannerItem} item
 * @returns {string} "Ends at 21:30", or "" when the end time is unknown.
 */
function formatEndTime(item) {
    const minutes = item.playback_action === "resume" && isInteger(item.playback_remaining_minutes)
        ? item.playback_remaining_minutes
        : item.item_type === "Movie" ? item.runtime_minutes : null;
    if (!isFiniteNumber(minutes) || minutes <= 0) return "";
    const end = new Date(Date.now() + minutes * 60000);
    return getLocalizedString("endsAt") + " " + end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** @param {string} type */
function mediaTypeLabel(type) {
    return type === "Movie" ? getLocalizedString("movie") : type === "Series" ? getLocalizedString("series") : type;
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} [data]
 * @returns {string} HTML.
 */
function buildMetadata(item, data = {}) {
    const rating = typeof item.community_rating === "number" ? Number(item.community_rating.toFixed(1)) : 0;
    /** @type {Record<string, () => string>} */
    const builders = {
        type: () => item.item_type ? metadataItem(escapeHtml(mediaTypeLabel(item.item_type)), " editorsChoiceMediaType") : "",
        rating: () => rating > 0
            ? metadataItem('<span class="material-icons starIcon star" aria-hidden="true"></span>' + rating,
                "", getLocalizedString("communityRating", rating))
            : "",
        critic: () => isFiniteNumber(item.critic_rating) && item.critic_rating > 0
            ? metadataItem('<span class="material-icons editorsChoiceCriticIcon thumb_up" aria-hidden="true"></span>' +
                Math.round(item.critic_rating) + "%", "", getLocalizedString("criticRating", Math.round(item.critic_rating) + "%"))
            : "",
        year: () => isInteger(item.year) && item.year > 0 ? metadataItem(String(item.year)) : "",
        runtime: () => {
            if (item.item_type === "Movie") {
                const runtime = formatRuntime(item.runtime_minutes);
                return runtime ? metadataItem(runtime) : "";
            }
            if (item.item_type === "Series" && isInteger(item.episode_count) && item.episode_count > 0) {
                const episodeLabel = getLocalizedString(item.episode_count === 1 ? "episode" : "episodes");
                return metadataItem(item.episode_count + " " + escapeHtml(episodeLabel));
            }
            return "";
        },
        official: () => item.official_rating
            ? metadataItem(escapeHtml(item.official_rating), " editorsChoiceOfficialRating")
            : "",
        genres: () => Array.isArray(item.genres) && item.genres.length
            ? metadataItem(escapeHtml(item.genres.slice(0, bannerNumber(data.heroMaxGenres, 2, 1, 5)).join(", ")))
            : "",
        ends: () => {
            const endTime = formatEndTime(item);
            return endTime ? metadataItem(escapeHtml(endTime)) : "";
        },
    };
    const metadata = getMetadataFields(data).map((field) => builders[field]()).filter(Boolean);

    return metadata.length
        ? '<div class="editorsChoiceItemMetadata" role="list">' + metadata.join("") + '</div>'
        : "";
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildLogoOrTitle(item, data) {
    const display = /** @type {(string | undefined)[]} */ (["title", "both"]).includes(data.heroTitleDisplay) ? data.heroTitleDisplay : "logo";
    const title = '<h1 class="editorsChoiceItemTitle">' + escapeHtml(item.name) + '</h1>';
    if (!item.hasLogo || display === "title") return title;
    const logoWidth = Math.round(300 * (bannerTitleScales[/** @type {string} */ (data.heroTitleSize)] || 1));
    const logoSize = data.reduceImageSizes ? `?width=${logoWidth}` : "";
    const logo = '<img class="editorsChoiceItemLogo" src="../Items/' + item.id +
        '/Images/Logo/0' + logoSize + '" alt="' + escapeHtml(item.name) + '"/>';
    return display === "both"
        ? logo + '<h2 class="editorsChoiceItemTitle editorsChoiceItemTitle--secondary">' + escapeHtml(item.name) + '</h2>'
        : logo;
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildTagline(item, data) {
    if (!data.showTagline || typeof item.tagline !== "string" || !item.tagline.trim()) return "";
    return '<p class="editorsChoiceItemTagline">' + escapeHtml(item.tagline.trim()) + '</p>';
}

/**
 * Jellyfin item action attributes that play the item's trailer.
 * @param {BannerItem} item
 */
function trailerAttributes(item) {
    const hasLocalTrailer = !!item.trailer_item_id;
    const trailerAction = hasLocalTrailer ? "play" : "playtrailer";
    const trailerItemId = item.trailer_item_id || item.id;
    const trailerItemType = item.trailer_item_type || item.item_type;
    const trailerIsFolder = hasLocalTrailer ? false : !!item.play_is_folder;
    return `data-action="${trailerAction}" data-id="${escapeHtml(trailerItemId)}" data-serverid="${escapeHtml(ApiClient.serverId())}" data-type="${escapeHtml(trailerItemType)}" data-mediatype="Video" data-isfolder="${trailerIsFolder ? "true" : "false"}" data-positionticks="0"`;
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildPoster(item, data) {
    if (!item.hasPoster || data.heroPosterMode === "hidden") return "";

    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    const headerHeight = document.querySelector(".skinHeader")?.getBoundingClientRect().height || 0;
    const largestConfiguredHeight = Math.max(
        bannerHeightPixels(data, false, viewportHeight, headerHeight),
        bannerHeightPixels(data, true, viewportHeight, headerHeight)
    );
    const requestedHeight = Math.min(600, Math.max(180, Math.ceil(largestConfiguredHeight - 60)));
    const posterSize = data.reduceImageSizes ? `?height=${requestedHeight}` : "";
    const image = `<img class="editorsChoiceItemPoster" src="../Items/${escapeHtml(item.id)}/Images/Primary/0${posterSize}" alt="${escapeHtml(getLocalizedString("poster", item.name))}" loading="lazy" decoding="async"/>`;

    if (!item.has_trailer) return image;

    return `<button type="button" is="emby-button" class="editorsChoicePosterButton itemAction emby-button" ${trailerAttributes(item)} title="${escapeHtml(getLocalizedString("playTrailer"))}" aria-label="${escapeHtml(getLocalizedString("playTrailer"))}: ${escapeHtml(item.name)}">${image}<span class="material-icons editorsChoiceTrailerIcon play_circle_filled" aria-hidden="true"></span></button>`;
}

/**
 * @param {BannerItem} item
 * @returns {string} HTML.
 */
function buildThemeVideo(item) {
    if (!item.theme_video_id) return "";

    return `<div class="editorsChoiceThemeVideo" aria-hidden="true"><video class="editorsChoiceThemeVideoPlayer" muted loop playsinline preload="auto" data-theme-video-id="${escapeHtml(item.theme_video_id)}"></video></div><button type="button" is="emby-button" class="editorsChoiceThemeVideoToggle emby-button" aria-label="${escapeHtml(getLocalizedString("hideThemeVideo"))}" title="${escapeHtml(getLocalizedString("hideThemeVideo"))}" aria-pressed="false"><span class="material-icons videocam_off" aria-hidden="true"></span></button>`;
}

/**
 * @param {BannerItem} item
 * @param {string} [fallback] Shown when the server sent an empty overview.
 * @returns {string} HTML.
 */
function buildOverview(item, fallback = "") {
    const hasOverview = item && typeof item.overview_html === "string";
    const overview = hasOverview ? item.overview_html : "";
    const content = overview || (hasOverview ? escapeHtml(fallback) : "");
    return content ? '<div class="editorsChoiceItemOverview">' + content + '</div>' : "";
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 */
function getPlayButtonLabel(item, data) {
    const hasEpisode = isInteger(item.progress_season) && isInteger(item.progress_episode);
    const episode = hasEpisode ? " S" + item.progress_season + " E" + item.progress_episode : "";
    const remaining = isInteger(item.playback_remaining_minutes) && item.playback_remaining_minutes > 0
        ? " · " + formatRuntime(item.playback_remaining_minutes) + " " + getLocalizedString("left")
        : "";

    if (item.playback_action === "resume") return getLocalizedString("resume") + episode + remaining;
    if (item.playback_action === "continue") return getLocalizedString("continueWatching") + episode;
    if (item.playback_action === "replay") return getLocalizedString("watchAgain");
    return data.playButtonText || getLocalizedString("watchNow");
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildPlayButton(item, data) {
    if (!data.showPlayButton) return "";

    const buttonText = getPlayButtonLabel(item, data);
    const playItemId = item.play_item_id || item.id;
    const playItemType = item.play_item_type || item.item_type;
    const nativeAction = item.playback_action === "resume" ? "resume" : "play";
    const positionTicks = isFiniteNumber(item.playback_position_ticks) ? item.playback_position_ticks : 0;
    const progress = isFiniteNumber(item.playback_progress_percent)
        ? Math.max(0, Math.min(100, item.playback_progress_percent))
        : 0;
    const progressBar = progress > 0 && data.showResumeProgress !== false
        ? `<span class="editorsChoicePlaybackProgress" role="progressbar" aria-label="${escapeHtml(getLocalizedString("playbackProgress"))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span class="editorsChoicePlaybackProgressFill" style="width:${progress}%"></span></span>`
        : "";
    const customStyle = data.useCustomPlayButtonColors
        ? buildCustomButtonStyle(data.playButtonBackgroundColor, data.playButtonTextColor)
        : { className: "", attribute: "" };

    return `<div class="editorsChoicePlayAction"><button type="button" is="emby-button" class="editorsChoiceItemButton editorsChoiceButton editorsChoiceButton--primary itemAction raised button-submit emby-button${customStyle.className}"${customStyle.attribute} data-action="${nativeAction}" data-id="${escapeHtml(playItemId)}" data-serverid="${escapeHtml(ApiClient.serverId())}" data-type="${escapeHtml(playItemType)}" data-mediatype="Video" data-isfolder="${item.play_is_folder ? "true" : "false"}" data-positionticks="${positionTicks}" aria-label="${escapeHtml(buttonText)}: ${escapeHtml(item.name)}"><span class="material-icons editorsChoicePlayIcon play_arrow" aria-hidden="true"></span><span>${escapeHtml(buttonText)}</span></button>${progressBar}</div>`;
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildInfoButton(item, data) {
    if (data.showInfoButton === false) return "";
    return `<button type="button" is="emby-button" class="editorsChoiceInfoButton editorsChoiceButton editorsChoiceButton--secondary itemAction raised emby-button" data-action="link" data-id="${escapeHtml(item.id)}" data-serverid="${escapeHtml(ApiClient.serverId())}" data-type="${escapeHtml(item.item_type)}" data-mediatype="Video" data-isfolder="${item.play_is_folder ? "true" : "false"}" aria-label="${escapeHtml(getLocalizedString("moreInformation"))}: ${escapeHtml(item.name)}"><span class="material-icons editorsChoiceInfoIcon info" aria-hidden="true"></span></button>`;
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildTrailerButton(item, data) {
    if (!data.showTrailerButton || !item.has_trailer) return "";
    const label = getLocalizedString("trailer");
    return `<button type="button" is="emby-button" class="editorsChoiceTrailerButton editorsChoiceButton editorsChoiceButton--secondary itemAction raised emby-button" ${trailerAttributes(item)} aria-label="${escapeHtml(label)}: ${escapeHtml(item.name)}"><span class="material-icons movie" aria-hidden="true"></span><span>${escapeHtml(label)}</span></button>`;
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildActions(item, data) {
    const buttons = buildPlayButton(item, data) + buildTrailerButton(item, data) + buildInfoButton(item, data);
    return buttons ? `<div class="editorsChoiceItemActions">${buttons}</div>` : "";
}

/**
 * @param {boolean | undefined} reduceImageSizes
 * @returns {string} A query string that requests screen-sized artwork, or "".
 */
function buildBannerSizeParam(reduceImageSizes) {
    if (!reduceImageSizes) return "";
    const w = Math.max(window.screen.width, window.screen.height);
    return `?width=${w}`;
}

/**
 * @param {string | undefined} hash
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
function buildBlurhash(hash, data) {
    return typeof hash === "string" && hash
        ? `<div class="editorsChoiceBlurhash"${backdropFocusStyle(data)} data-blurhash="${escapeHtml(hash)}" aria-hidden="true"></div>`
        : "";
}

/* ===== Render ===== */
/**
 * A custom focus point overrides the position classes with an inline style.
 * @param {BannerSettings} data
 * @returns {string} A style attribute with a leading space, or "".
 */
function backdropFocusStyle(data) {
    if (data.heroBackdropPosition !== "custom") return "";
    const x = bannerNumber(data.heroBackdropFocusX, 50, 0, 100);
    const y = bannerNumber(data.heroBackdropFocusY, 50, 0, 100);
    return ` style="background-position:${x}% ${y}%"`;
}

/**
 * @param {BannerItem} item
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
export function renderHeroSlide(item, data) {
    const metadata = buildMetadata(item, data);
    const logoOrTitle = buildLogoOrTitle(item, data);
    const tagline = buildTagline(item, data);
    const overview = buildOverview(item, getLocalizedString("noDescription"));
    const actions = buildActions(item, data);
    const poster = buildPoster(item, data);
    const themeVideo = data.enableThemeVideos !== false ? buildThemeVideo(item) : "";
    const bannerClass = `editorsChoiceItemBanner editorsChoiceMediaSlide splide__slide${themeVideo ? " editorsChoiceItemBanner--withThemeVideo" : ""}`;
    const contentClass = `editorsChoiceContent${poster ? " editorsChoiceContent--withPoster" : ""}`;
    const infoClass = `editorsChoiceInfo${actions ? " editorsChoiceInfo--withAction" : ""}`;

    const backdropSize = buildBannerSizeParam(data.reduceImageSizes);
    const backdropType = /** @type {(string | undefined)[]} */ (["Thumb", "Primary"]).includes(item.backdrop_type) ? item.backdrop_type : "Backdrop";
    const backdropUrl = `../Items/${item.id}/Images/${backdropType}/0${backdropSize}`;
    const extraClass = data.heroBackdropPosition === "center" ? "editorsChoiceBackdropCenter" :
        data.heroBackdropPosition === "top" ? "editorsChoiceBackdropTop" :
        data.heroBackdropPosition === "bottom" ? "editorsChoiceBackdropBottom" : "";

    return `<article class="${bannerClass}">${buildBlurhash(item.backdrop_blurhash, data)}<div class="editorsChoiceBackdrop ${extraClass}"${backdropFocusStyle(data)} data-backdrop-url="${escapeHtml(backdropUrl)}"></div>${themeVideo}<div class="editorsChoiceDimming" aria-hidden="true"></div><div class="${contentClass}">${poster}<div class="${infoClass}"><div class="editorsChoiceContentMain">${logoOrTitle}${tagline}${metadata}${overview}</div>${actions}</div></div></article>`;
}

/**
 * @param {OpeningSlideAction[] | undefined} actions
 * @returns {string} HTML.
 */
function renderOpeningActions(actions) {
    if (!Array.isArray(actions) || !actions.length) return "";

    const buttons = actions.map((action) => {
        if (!action?.label || !action?.url) return "";
        const roleClass = action.primary ? "editorsChoiceButton--primary button-submit" : "editorsChoiceButton--secondary";
        const external = /^https?:\/\//i.test(action.url);
        const externalAttributes = external ? ' target="_blank" rel="noopener noreferrer"' : "";
        const icon = action.primary ? "arrow_forward" : "help_outline";
        const customStyle = buildCustomButtonStyle(action.backgroundColor, action.textColor, action.opacity);
        return `<a is="emby-linkbutton" class="editorsChoiceOpeningAction editorsChoiceButton ${roleClass} raised emby-button${customStyle.className}"${customStyle.attribute} href="${escapeHtml(action.url)}"${externalAttributes}><span class="material-icons" aria-hidden="true">${icon}</span><span>${escapeHtml(action.label)}</span></a>`;
    }).join("");

    return buttons ? `<div class="editorsChoiceItemActions">${buttons}</div>` : "";
}

/**
 * @param {OpeningSlide} slide
 * @param {BannerSettings} data
 * @returns {string} HTML.
 */
export function renderOpeningMessage(slide, data) {
    const backdropSize = buildBannerSizeParam(data.reduceImageSizes);
    const backdropUrl = slide.backgroundType === "media" && slide.backgroundItemId
        ? `../Items/${escapeHtml(slide.backgroundItemId)}/Images/Backdrop/0${backdropSize}`
        : slide.backgroundType === "url" && slide.backgroundUrl
            ? slide.backgroundUrl
            : "";
    const backgroundClass = backdropUrl ? "" : " editorsChoiceOpeningSlide--gradient";
    const alignment = /** @type {(string | undefined)[]} */ (["center", "right"]).includes(slide.alignment) ? slide.alignment : "left";
    const extraClass = data.heroBackdropPosition === "top" ? "editorsChoiceBackdropTop"
        : data.heroBackdropPosition === "bottom" ? "editorsChoiceBackdropBottom"
            : "editorsChoiceBackdropCenter";
    const actions = renderOpeningActions(slide.actions);
    const infoClass = `editorsChoiceInfo${actions ? " editorsChoiceInfo--withAction" : ""}`;
    const body = slide.bodyHtml ? `<div class="editorsChoiceItemOverview">${slide.bodyHtml}</div>` : "";

    return `<article class="editorsChoiceItemBanner editorsChoiceOpeningSlide editorsChoiceOpeningSlide--${alignment}${backgroundClass} splide__slide">${slide.backgroundType === "media" ? buildBlurhash(slide.backgroundBlurhash, data) : ""}<div class="editorsChoiceBackdrop ${extraClass}"${backdropFocusStyle(data)} data-backdrop-url="${escapeHtml(backdropUrl)}"></div><div class="editorsChoiceDimming" aria-hidden="true"></div><div class="editorsChoiceContent"><div class="${infoClass}"><div class="editorsChoiceContentMain"><div class="editorsChoiceItemMetadata" role="list"><span role="listitem" class="editorsChoiceMetadataItem">${escapeHtml(slide.eyebrow || getLocalizedString("welcome"))}</span></div><h1 class="editorsChoiceItemTitle">${escapeHtml(slide.title || getLocalizedString("welcome"))}</h1>${body}</div>${actions}</div></div></article>`;
}
