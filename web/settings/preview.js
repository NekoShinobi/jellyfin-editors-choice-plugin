// @ts-check
// The live preview beside the Opening slide, Layout, Style, and Motion tabs.
import { pageLanguage, t } from "./i18n.js";
import { fonts } from "./options.js";
import { fallbackPreviewItems } from "./preview-items.js";
import { escapeHtml, hexToRgb, normalizeColor } from "./util.js";

/** @typedef {import("./types.js").PreviewItem} PreviewItem */
// Lookup tables keyed by a setting's value.
/** @typedef {Record<string, string>} Lookup */

const openingGradient = "radial-gradient(circle at 78% 28%, rgba(126, 87, 194, 0.48), transparent 31%), radial-gradient(circle at 65% 78%, rgba(0, 164, 220, 0.3), transparent 34%), linear-gradient(125deg, #0d111a 8%, #1b2030 48%, #131722 100%)";

/**
 * @param {number} value
 * @param {string} unit
 * @param {string} fallbackSuffix
 */
function formatDurationUnit(value, unit, fallbackSuffix) {
    try {
        return new Intl.NumberFormat(pageLanguage(), { style: "unit", unit, unitDisplay: "narrow" }).format(value);
    } catch {
        return value + fallbackSuffix;
    }
}

/**
 * Matches the banner's runtime format.
 * @param {number | undefined} totalMinutes
 */
function formatRuntime(totalMinutes) {
    if (totalMinutes === undefined || !Number.isFinite(totalMinutes) || totalMinutes <= 0) return "";
    const minutes = Math.round(totalMinutes);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!hours) return formatDurationUnit(minutes, "minute", "m");
    const hourText = formatDurationUnit(hours, "hour", "h");
    return remainder ? hourText + " " + formatDurationUnit(remainder, "minute", "m") : hourText;
}

/** @param {import("./types.js").Page} page */
export function createPreview(page) {
    const { view, ApiClient, field, state, boundedNumber } = page;
    /** @type {Animation | undefined} */
    let previewAnimation;

    /* ===== Preview ===== */

    /** @param {boolean} mobile */
    function previewBannerHeight(mobile) {
        const override = mobile && field("MobileBannerHeightMode").value !== "inherit";
        const prefix = override ? "MobileBanner" : "Banner";
        const mode = field(prefix + "HeightMode").value;
        const viewport = mobile ? 844 : 900;
        const height = mode === "pixels" ? boundedNumber(prefix + "CustomHeight", 600, 240, 2160)
            : mode === "viewport" ? viewport * boundedNumber(prefix + "ViewportHeight", 75, 25, 100) / 100
            : mode === "fullscreen" ? viewport - (field("BannerSubtractHeader").checked ? 80 : 0)
            : boundedNumber("BannerHeightSelect", 360, 1, 2160) + 120;
        return { height, mode };
    }


    /**
     * @param {string} style
     * @param {string} alignment
     * @param {string} rgb
     * @param {number} strength
     */
    function scrimBackground(style, alignment, rgb, strength) {
        /** @param {number} alpha */
        const color = (alpha) => `rgba(${rgb}, ${(alpha * strength).toFixed(3)})`;
        const clear = `rgba(${rgb}, 0)`;
        if (style === "none") return "none";
        if (style === "bottom") return `linear-gradient(0deg, ${color(0.95)} 0%, ${color(0.5)} 38%, ${clear} 75%)`;
        if (style === "vignette") return `radial-gradient(ellipse at center, ${clear} 30%, ${color(0.9)} 100%)`;
        if (alignment === "center") return `linear-gradient(90deg, ${color(0.22)}, ${color(0.78)} 50%, ${color(0.22)})`;
        if (style === "side") {
            return `linear-gradient(${alignment === "right" ? 270 : 90}deg, ${color(0.92)} 0%, ${color(0.6)} 38%, ${clear} 72%)`;
        }
        // Automatic uses the banner's defaults for artwork of average brightness.
        return `linear-gradient(${alignment === "right" ? 225 : 135}deg, ${color(0.95)} 0%, ${color(0.85)} 15%, ${color(0.55)} 30%, ${color(0.25)} 50%, ${color(0.08)} 65%, ${clear} 80%)`;
    }

    /** @param {PreviewItem} item */
    function previewMetadata(item) {
        const endMinutes = item.resume?.remainingMinutes || (item.type === "Movie" ? item.runtimeMinutes ?? 0 : 0);
        /** @type {Lookup} */
        const values = {
            // Labels the types the banner translates; other types show as Jellyfin names them.
            type: escapeHtml(item.type === "Movie" ? t("Movie") : item.type === "Series" ? t("Series") : item.type || ""),
            rating: item.rating !== undefined && item.rating > 0 ? `<span class="material-icons star" aria-hidden="true" style="color:#f2b01e;font-size:1em;margin-right:.25em"></span>${Number(item.rating).toFixed(1)}` : "",
            critic: item.critic !== undefined && item.critic > 0 ? `<span class="material-icons thumb_up" aria-hidden="true" style="font-size:1em;margin-right:.25em"></span>${Math.round(item.critic)}%` : "",
            year: item.year ? String(item.year) : "",
            runtime: item.type === "Movie" ? formatRuntime(item.runtimeMinutes)
                : item.episodes ? `${item.episodes} ${t("episodes")}` : "",
            official: item.official ? escapeHtml(item.official) : "",
            genres: item.genres?.length ? escapeHtml(item.genres.slice(0, boundedNumber("HeroMaxGenres", 2, 1, 5, true)).join(", ")) : "",
            ends: endMinutes > 0
                ? t("Ends at") + " " + new Date(Date.now() + endMinutes * 60000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
                : "",
        };
        return page.selectedMetadataFields().map((key) => values[key]).filter(Boolean);
    }

    /**
     * @param {string} label
     * @param {string} icon
     * @param {string} style
     * @param {boolean} [iconOnly]
     */
    function previewButton(label, icon, style, iconOnly = false) {
        const iconMarkup = icon ? `<span class="material-icons ${icon}" aria-hidden="true"></span>` : "";
        const text = iconOnly ? "" : `<span>${escapeHtml(label)}</span>`;
        const className = `editorsChoicePreviewButton${iconOnly ? " editorsChoicePreviewButton--icon" : ""}`;
        return `<span class="${className}" style="${style}">${iconMarkup}${text}</span>`;
    }

    function updatePreview() {
        previewAnimation?.cancel();
        const mobile = state.previewDevice === "mobile";
        const { height, mode } = previewBannerHeight(mobile);
        const width = mobile ? 390 : 1440;
        const customHeight = mode !== "preset";
        const preview = field("BannerPreview");
        // The preview's markup has every part.
        /** @param {string} name */
        const part = (name) => /** @type {HTMLElement} */ (preview.querySelector(`.editorsChoicePreview${name}`));
        field("BannerPreviewStage").classList.toggle("editorsChoicePreviewStage--mobile", mobile);
        field("BannerPreviewDesktop").setAttribute("aria-pressed", String(!mobile));
        field("BannerPreviewMobile").setAttribute("aria-pressed", String(mobile));
        preview.style.aspectRatio = `${width} / ${Math.round(height)}`;
        // Pixel values in the real banner shrink by this factor in the preview.
        const scale = (preview.clientWidth || 440) / width;

        const openingType = state.activeTab === "opening" ? field("OpeningSlideType").value : "none";
        const message = openingType === "message";
        const previewItems = state.previewItems || fallbackPreviewItems();
        const sample = previewItems[state.previewIndex % previewItems.length];
        const selectedTitle = field("OpeningSlideMediaId").selectedOptions[0]?.textContent;
        const item = openingType === "media" && field("OpeningSlideMediaId").value
            ? { ...sample, name: selectedTitle, logoUrl: "", tagline: "", description: t("Artwork and details come from Jellyfin.") }
            : sample;

        // Layout
        const desktopAlignment = field("HeroContentAlignment").value;
        const mobileAlignment = field("MobileContentAlignment").value;
        const alignment = message ? field("OpeningSlideAlignment").value
            : mobile && mobileAlignment !== "inherit" ? mobileAlignment : desktopAlignment;
        const vertical = message ? "center" : field("HeroContentVerticalPosition").value;
        const inset = field("HeroFrameStyle").value === "inset";
        preview.dataset.frame = inset ? "inset" : "bleed";
        preview.style.borderRadius = inset ? `${boundedNumber("HeroCornerRadius", 16, 0, 32) * scale}px` : "";
        part("HeaderBar").hidden = customHeight;

        const content = part("Content");
        const info = part("Info");
        const poster = part("Poster");
        const posterMode = field("HeroPosterMode").value;
        const showPoster = !message && posterMode !== "hidden" && !(mobile && field("MobileHidePoster").checked);
        const posterRight = posterMode === "right";
        const maxWidth = Number(field("HeroContentMaxWidth").value);
        const textColumn = mobile ? "minmax(0, 1fr)" : maxWidth >= 30 ? `minmax(0, ${maxWidth}%)` : "minmax(0, min(40.6em, 100%))";
        content.style.top = `${(customHeight ? 30 : 120) / height * 100}%`;
        content.style.bottom = `${30 / height * 100}%`;
        content.style.left = content.style.right = mobile ? "5.2%" : "3.3%";
        content.style.columnGap = mobile ? ".85em" : "2.5em";
        content.style.gridTemplateColumns = showPoster ? (posterRight ? `${textColumn} auto` : `auto ${textColumn}`) : textColumn;
        content.style.justifyContent = { center: "center", right: "end" }[alignment] || "start";
        content.style.alignItems = { top: "start", bottom: "end" }[vertical] || "center";
        poster.hidden = !showPoster;
        poster.style.order = posterRight ? "2" : "";
        poster.style.alignSelf = content.style.alignItems;
        const posterSize = field("HeroPosterSize").value;
        /** @type {Record<string, string[]>} */
        const posterHeights = mobile
            ? { small: ["50%", "80%", "7.8em", "9.5em"], medium: ["65%", "100%", "9.87em", "12em"], large: ["80%", "100%", "11.7em", "14.5em"] }
            : { small: ["60%", "80%", "25.2em", "29em"], medium: ["75%", "100%", "32.4em", "37.5em"], large: ["88%", "100%", "39.6em", "45em"] };
        const [presetShare, customShare, viewportLimit, absoluteLimit] = posterHeights[posterSize] || posterHeights.medium;
        poster.style.height = `min(${customHeight ? customShare : presetShare}, ${viewportLimit}, ${absoluteLimit})`;
        poster.style.backgroundImage = item.posterUrl ? `url("${item.posterUrl.replaceAll('"', "%22")}")` : item.scene || "";
        poster.style.backgroundSize = item.posterUrl ? "cover" : "300% 170%";
        info.style.height = customHeight ? "100%" : mobile ? "82%" : "75%";
        info.style.justifyContent = { top: "flex-start", bottom: "flex-end" }[vertical] || "center";
        info.style.alignItems = { center: "center", right: "flex-end" }[alignment] || "stretch";
        info.style.textAlign = alignment;
        const main = part("Main");
        main.style.alignItems = info.style.alignItems;

        // Backdrop
        const backdrop = part("Backdrop");
        let backdropUrl = "";
        if (message) {
            const backgroundType = field("OpeningSlideBackgroundType").value;
            backdropUrl = backgroundType === "url" ? field("OpeningSlideBackgroundUrl").value
                : backgroundType === "media" && field("OpeningSlideBackgroundItemId").value
                    ? ApiClient.getUrl(`Items/${field("OpeningSlideBackgroundItemId").value}/Images/Backdrop/0`)
                    : "";
        } else {
            backdropUrl = item.images?.[field("HeroBackdropImageType").value] || item.images?.Backdrop || "";
        }
        backdrop.style.backgroundImage = backdropUrl ? `url("${backdropUrl.replaceAll('"', "%22")}")`
            : message ? openingGradient : item.scene || "";
        backdrop.style.backgroundSize = backdropUrl || message ? "cover" : "170% 170%";
        const position = field("HeroBackdropPositionSelect").value;
        backdrop.style.backgroundPosition = position === "custom"
            ? `${boundedNumber("HeroBackdropFocusX", 50, 0, 100)}% ${boundedNumber("HeroBackdropFocusY", 50, 0, 100)}%`
            : { top: "center top", bottom: "center bottom" }[position] || "center";
        const blur = boundedNumber("HeroBackdropBlur", 0, 0, 20);
        const brightness = boundedNumber("HeroBackdropBrightness", 100, 50, 150);
        const saturation = boundedNumber("HeroBackdropSaturation", 100, 0, 150);
        backdrop.style.filter = `blur(${(blur * scale).toFixed(2)}px) brightness(${brightness}%) saturate(${saturation}%)`;
        backdrop.style.inset = blur ? `${(-2 * blur * scale).toFixed(2)}px` : "";
        const scrimStyle = field("HeroScrimStyle").value;
        part("Scrim").style.background = scrimBackground(
            scrimStyle,
            alignment,
            hexToRgb(normalizeColor(field("HeroScrimColor").value, "#000000")),
            boundedNumber("HeroScrimStrength", 100, 0, 100) / 100);
        part("Dimming").style.background = field("EnableBackgroundDimming").checked
            ? `rgba(0, 0, 0, ${boundedNumber("BackgroundDimmingPercent", 30, 0, 100) / 100})` : "";

        // Title
        const titleScale = { small: 0.8, large: 1.25, xlarge: 1.5 }[field("HeroTitleSize").value] || 1;
        const titleDisplay = field("HeroTitleDisplay").value;
        const hasLogo = !message && !!item.logoUrl;
        const showLogo = hasLogo && titleDisplay !== "title";
        const customColors = field("UseCustomTextColors").checked;
        const titleColor = customColors ? field("HeroTitleColor").value : "";
        const textColor = customColors ? field("HeroTextColor").value : "";
        const logo = /** @type {HTMLImageElement} */ (part("Logo"));
        logo.hidden = !showLogo;
        // showLogo means the item has a logo.
        if (showLogo && logo.getAttribute("src") !== item.logoUrl) logo.src = /** @type {string} */ (item.logoUrl);
        logo.style.height = `${(mobile ? 3.75 : 5) * titleScale}em`;
        logo.style.width = `min(${18.75 * titleScale}em, 100%)`;
        logo.style.objectPosition = { center: "center", right: "right center" }[alignment] || "left center";
        const title = part("Title");
        title.hidden = showLogo;
        title.textContent = message ? field("OpeningSlideTitle").value || t("Your headline") : item.name;
        title.style.fontSize = `${1.8 * titleScale}em`;
        title.style.height = `${(mobile ? 3.75 : 5) / 1.8}em`;
        title.style.justifyContent = { center: "center", right: "flex-end" }[alignment] || "";
        title.style.fontFamily = (fonts[field("TitleFont").value] || fonts.default)[1];
        title.style.color = titleColor;
        const subtitle = part("Subtitle");
        subtitle.hidden = !(showLogo && titleDisplay === "both");
        subtitle.textContent = item.name;
        subtitle.style.fontSize = `${1.15 * titleScale}em`;
        subtitle.style.color = titleColor;
        const tagline = part("Tagline");
        tagline.hidden = message || !field("ShowTagline").checked || !item.tagline;
        tagline.textContent = item.tagline || "";
        tagline.style.color = textColor;
        const shadow = { soft: "0 1px 6px rgba(0, 0, 0, .55)", strong: "0 2px 3px rgba(0, 0, 0, .9), 0 0 18px rgba(0, 0, 0, .6)" }[field("HeroTextShadow").value];
        main.style.textShadow = shadow || "";
        logo.style.filter = shadow ? `drop-shadow(${shadow.split(", ")[0]})` : "";

        // Metadata and description
        const meta = part("Meta");
        const metadata = message ? [escapeHtml(field("OpeningSlideEyebrow").value || t("Welcome"))] : previewMetadata(item);
        meta.dataset.separator = message ? "pill" : field("HeroMetadataSeparator").value;
        meta.innerHTML = metadata.map((value) => `<span>${value}</span>`).join("");
        meta.hidden = !metadata.length;
        meta.style.justifyContent = title.style.justifyContent;
        meta.style.textTransform = message ? "uppercase" : "";
        meta.style.letterSpacing = message ? ".14em" : "";
        meta.style.fontFamily = (fonts[field("MetadataFont").value] || fonts.default)[1];
        meta.style.color = textColor;
        const description = part("Description");
        const lines = boundedNumber("HeroOverviewMaxLines", 4, 1, 8, true);
        description.textContent = message ? field("OpeningSlideBody").value || t("Your message") : item.description;
        description.hidden = !message && (!field("ShowDesc").checked || (mobile && field("MobileHideDescription").checked) || !item.description);
        description.style.webkitLineClamp = String(lines);
        description.style.maxHeight = `${1.45 * lines}em`;
        description.style.fontSize = { small: ".9em", large: "1.12em" }[field("HeroOverviewSize").value] || "";
        description.style.fontFamily = (fonts[field("DescriptionFont").value] || fonts.default)[1];
        description.style.color = textColor;

        // Buttons
        const accent = field("UseHeroAccentColor").checked ? field("HeroAccentColor").value : "";
        preview.style.setProperty("--ec-preview-accent", accent || "");
        const themeAccent = getComputedStyle(view).getPropertyValue("--ec-accent").trim() || "#00a4dc";
        const variant = field("HeroButtonVariant").value;
        const radius = { rounded: ".6em", pill: "999px", square: "0" }[field("HeroButtonShape").value] || ".2em";
        const baseStyle = `border-radius:${radius};font-family:${(fonts[field("ButtonFont").value] || fonts.default)[1]}`;
        const primaryBackground = field("UseCustomPlayButtonColors").checked ? field("PlayButtonBackgroundColor").value : accent || themeAccent;
        const primaryText = field("UseCustomPlayButtonColors").checked ? field("PlayButtonTextColor").value : "#fff";
        const customPrimary = field("UseCustomPlayButtonColors").checked;
        const primaryStyle = variant === "outline" && !customPrimary
            ? `${baseStyle};background:transparent;border:2px solid ${accent || "#fff"}`
            : variant === "glass" && !customPrimary
                ? `${baseStyle};background:rgba(255,255,255,.24);border-color:rgba(255,255,255,.26)`
                : `${baseStyle};background:${primaryBackground};color:${primaryText}`;
        const secondaryStyle = variant === "outline"
            ? `${baseStyle};background:transparent;border:2px solid rgba(255,255,255,.72)`
            : `${baseStyle};background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.2)`;
        let actions = "";
        if (message) {
            const customStyles = field("OpeningSlideUseCustomButtonStyles").checked;
            /**
             * @param {string} prefix
             * @param {string} fallback
             */
            const openingStyle = (prefix, fallback) => customStyles
                ? `${baseStyle};background:${field(prefix + "BackgroundColor").value};color:${field(prefix + "TextColor").value};opacity:${boundedNumber(prefix + "Opacity", 100, 0, 100) / 100}`
                : fallback;
            if (field("OpeningSlidePrimaryButtonText").value) {
                actions += previewButton(field("OpeningSlidePrimaryButtonText").value, "arrow_forward", openingStyle("OpeningSlidePrimaryButton", primaryStyle));
            }
            if (field("OpeningSlideSecondaryButtonText").value) {
                actions += previewButton(field("OpeningSlideSecondaryButtonText").value, "help_outline", openingStyle("OpeningSlideSecondaryButton", secondaryStyle));
            }
        } else {
            if (field("ShowPlayButton").checked) {
                const resume = item.resume;
                const label = resume
                    ? `${t("Resume")} S${resume.season} E${resume.episode} · ${formatRuntime(resume.remainingMinutes)} ${t("left")}`
                    : field("PlayButtonText").value || t("Watch Now");
                const progress = resume && field("ShowResumeProgress").checked
                    ? `<span class="editorsChoicePreviewProgressTrack"><span style="width:${resume.percent}%"></span></span>` : "";
                actions += `<span style="position:relative">${previewButton(label, "play_arrow", primaryStyle)}${progress}</span>`;
            }
            if (field("ShowTrailerButton").checked) actions += previewButton(t("Trailer"), "movie", secondaryStyle);
            if (field("ShowInfoButton").checked) actions += previewButton(t("More information"), "info", secondaryStyle, true);
        }
        const actionBar = part("Actions");
        actionBar.innerHTML = actions;
        actionBar.hidden = !actions;
        info.style.paddingBottom = actions ? "" : "0";
        actionBar.style.fontSize = { small: ".88em", large: "1.15em" }[field("HeroButtonSize").value] || "";
        const centeredActions = alignment === "center" || (mobile && alignment === "left");
        actionBar.style.left = alignment === "right" ? "auto" : centeredActions ? "50%" : "0";
        actionBar.style.right = alignment === "right" ? "0" : "auto";
        actionBar.style.transform = centeredActions ? "translateX(-50%)" : "";

        // Navigation
        const autoplay = field("EnableAutoplay").checked;
        let indicator = field("HeroIndicatorStyle").value;
        if (indicator === "progress" && !autoplay) indicator = "dots";
        const showArrows = field("ShowNavigationArrows").checked;
        const controls = part("Controls");
        controls.dataset.style = field("HeroArrowStyle").value;
        controls.style.top = customHeight ? ".5em" : "7.5em";
        const controlIcons = [
            showArrows && !mobile ? "chevron_left" : "",
            autoplay && field("ShowAutoplayButton").checked ? "pause" : "",
            showArrows && !mobile ? "chevron_right" : "",
        ].filter(Boolean);
        controls.innerHTML = controlIcons.map((icon) => `<span class="material-icons ${icon}"></span>`).join("");
        controls.hidden = !controlIcons.length;
        const indicatorBar = part("Indicator");
        const total = 5;
        const current = state.previewIndex % total;
        const mobileCounter = mobile && indicator !== "none" && indicator !== "progress";
        indicatorBar.dataset.style = indicator;
        if (mobileCounter || indicator === "counter") {
            const arrows = mobile && showArrows;
            indicatorBar.innerHTML = `${arrows ? '<span class="material-icons chevron_left"></span>' : ""}<span>${current + 1} / ${total}</span>${arrows ? '<span class="material-icons chevron_right"></span>' : ""}`;
        } else if (indicator === "dots" || indicator === "bars") {
            indicatorBar.innerHTML = Array.from({ length: total }, (_, index) => `<i class="${index === current ? "is-active" : ""}"></i>`).join("");
        } else {
            indicatorBar.innerHTML = mobile && showArrows ? '<span class="material-icons chevron_left"></span><span class="material-icons chevron_right"></span>' : "";
        }
        indicatorBar.hidden = !indicatorBar.innerHTML;
        const indicatorPosition = field("HeroIndicatorPosition").value;
        indicatorBar.style.left = indicatorPosition === "left" ? "3.3%" : indicatorPosition === "right" ? "auto" : "50%";
        indicatorBar.style.right = indicatorPosition === "right" ? "3.3%" : "auto";
        indicatorBar.style.transform = indicatorPosition === "center" ? "translateX(-50%)" : "";
        part("Autoplay").hidden = indicator !== "progress";

        const effect = field("TransitionEffectSelect");
        const pixels = Math.round(height);
        field("BannerPreviewSummary").textContent = [
            mobile ? t("Mobile") : t("Desktop"),
            ["viewport", "fullscreen"].includes(mode) ? t("%spx on this example screen", pixels) : `${pixels}px`,
            effect.selectedOptions[0]?.textContent || t("Slide (default)"),
        ].join(" · ");
    }

    function previewTransition() {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const effect = field("TransitionEffectSelect").value;
        state.previewIndex++;
        updatePreview();
        if (reduced || effect === "instant") return;
        // One preview surface, so these approximate how the next slide arrives.
        const frames = ["loop", "parallax"].includes(effect) ? [{ transform: "translateX(100%)" }, { transform: "translateX(0)" }]
            : effect === "wipe" ? [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }]
            : effect === "zoom" ? [{ opacity: 0, transform: "scale(1.08)" }, { opacity: 1, transform: "scale(1)" }]
            : effect === "dip" ? [{ opacity: 1 }, { opacity: 0, offset: 0.45 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }]
            : effect === "iris" ? [{ clipPath: "circle(0% at 25% 50%)" }, { clipPath: "circle(150% at 25% 50%)" }]
            : [{ opacity: 0 }, { opacity: 1 }];
        previewAnimation = field("BannerPreview").animate(frames, {
            duration: boundedNumber("TransitionDurationMs", 0, 0, 3000) || 650,
            easing: page.easingCss(),
        });
    }

    /** @param {string} device "desktop" or "mobile" */
    function setPreviewDevice(device) {
        state.previewDevice = device;
        updatePreview();
    }

    // Prefer real titles from the library so the preview shows representative artwork.
    async function loadPreviewItems() {
        try {
            const response = await ApiClient.getItems(ApiClient.getCurrentUserId(), {
                Recursive: true,
                IncludeItemTypes: "Movie,Series",
                ImageTypes: "Backdrop",
                SortBy: "Random",
                Limit: 2,
                Fields: "Overview,Genres,Taglines,OfficialRating,CommunityRating,CriticRating,ProductionYear,RunTimeTicks",
            });
            const items = (Array.isArray(response?.Items) ? response.Items : []).filter((item) => item.BackdropImageTags?.length);
            if (!items.length || !view.isConnected) return;
            /**
             * @param {JellyfinItem} item
             * @param {string} type
             * @param {string | undefined} tag
             * @param {number} maxWidth
             */
            const image = (item, type, tag, maxWidth) => tag
                ? ApiClient.getUrl(`Items/${item.Id}/Images/${type}/0`, { tag, maxWidth }) : "";
            state.previewItems = items.map((item) => ({
                name: item.Name,
                tagline: item.Taglines?.[0] || "",
                type: item.Type,
                rating: item.CommunityRating,
                critic: item.CriticRating,
                year: item.ProductionYear,
                runtimeMinutes: item.RunTimeTicks ? item.RunTimeTicks / 600000000 : 0,
                official: item.OfficialRating,
                genres: item.Genres || [],
                description: item.Overview || "",
                images: {
                    // Only titles with a backdrop are kept.
                    Backdrop: image(item, "Backdrop", /** @type {string[]} */ (item.BackdropImageTags)[0], 1280),
                    Thumb: image(item, "Thumb", item.ImageTags?.Thumb, 1280),
                    Primary: image(item, "Primary", item.ImageTags?.Primary, 1280),
                },
                posterUrl: image(item, "Primary", item.ImageTags?.Primary, 400),
                logoUrl: image(item, "Logo", item.ImageTags?.Logo, 600),
            }));
            field("BannerPreviewSource").textContent = t("Uses titles from your library. Artwork cropping and header size depend on the device. Changes apply to the home page after saving and refreshing.");
            updatePreview();
        } catch (error) {
            console.debug("Editor's Choice: preview titles unavailable; using built-in artwork.", error);
        }
    }

    // Runs when the page is hidden.
    function cancelPreviewAnimation() {
        previewAnimation?.cancel();
    }

    return { updatePreview, previewTransition, setPreviewDevice, loadPreviewItems, cancelPreviewAnimation };
}
