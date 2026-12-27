import bannerHtml from "./banner.html";
import bannerCss from "./banner.css";

const container = "\n" + bannerHtml + "\n<style>\n" + bannerCss + "</style>\n";

const HOME_CONTAINER_SELECTOR = "#indexPage:not(.hide) #homeTab.is-active .homeSectionsContainer";
const EDITORS_CHOICE_ADDED_CLASS = "editorsChoiceAdded";
const EDITORS_CHOICE_LOADING_CLASS = "editorsChoiceLoading";
const initializingContainers = new WeakSet();
let currentUserIsEditor = false;
const initializedContainers = new WeakSet();

/* ===== Utils ===== */

// Jellyfin sets the page language to the user's display language.
function getLanguage() {
    return (document.documentElement.lang || navigator.language || "en").slice(0, 2).toLowerCase();
}

// Replaces each %s with the next argument, e.g. getLocalizedString("slideLabel", 2, 5).
function getLocalizedString(key, ...args) {
    const localization = {
        watchNow: {
            en: "Watch Now",
            fr: "Regarder",
            es: "Ver",
            de: "Ansehen",
            it: "Guarda",
            pt: "Assistir",
            zh: "观看",
            ja: "見る",
            ru: "Смотреть",
        },
        resume: {
            en: "Resume",
            fr: "Reprendre",
            es: "Reanudar",
            de: "Fortsetzen",
            it: "Riprendi",
            pt: "Retomar",
            zh: "继续播放",
            ja: "再開",
            ru: "Продолжить",
        },
        continueWatching: {
            en: "Continue",
            fr: "Continuer",
            es: "Continuar",
            de: "Weiter",
            it: "Continua",
            pt: "Continuar",
            zh: "继续",
            ja: "続ける",
            ru: "Продолжить",
        },
        watchAgain: {
            en: "Watch Again",
            fr: "Revoir",
            es: "Ver de nuevo",
            de: "Erneut ansehen",
            it: "Guarda di nuovo",
            pt: "Assistir novamente",
            zh: "再次观看",
            ja: "もう一度見る",
            ru: "Смотреть снова",
        },
        left: {
            en: "left",
            fr: "restantes",
            es: "restantes",
            de: "übrig",
            it: "rimanenti",
            pt: "restantes",
            zh: "剩余",
            ja: "残り",
            ru: "осталось",
        },
        episode: {
            en: "episode",
            fr: "épisode",
            es: "episodio",
            de: "Folge",
            it: "episodio",
            pt: "episódio",
            zh: "集",
            ja: "話",
            ru: "эпизод",
        },
        episodes: {
            en: "episodes",
            fr: "épisodes",
            es: "episodios",
            de: "Folgen",
            it: "episodi",
            pt: "episódios",
            zh: "集",
            ja: "話",
            ru: "эпизодов",
        },
        endsAt: {
            en: "Ends at",
            fr: "Se termine à",
            es: "Termina a las",
            de: "Endet um",
            it: "Finisce alle",
            pt: "Termina às",
            zh: "结束于",
            ja: "終了",
            ru: "Окончание в",
        },
        trailer: {
            en: "Trailer",
            fr: "Bande-annonce",
            es: "Tráiler",
            de: "Trailer",
            it: "Trailer",
            pt: "Trailer",
            zh: "预告片",
            ja: "予告編",
            ru: "Трейлер",
        },
        previous: {
            en: "Previous",
            fr: "Précédent",
            es: "Anterior",
            de: "Zurück",
            it: "Precedente",
            pt: "Anterior",
            zh: "上一个",
            ja: "前へ",
            ru: "Назад",
        },
        next: {
            en: "Next",
            fr: "Suivant",
            es: "Siguiente",
            de: "Weiter",
            it: "Successivo",
            pt: "Próximo",
            zh: "下一个",
            ja: "次へ",
            ru: "Далее",
        },
        previousItem: {
            en: "Previous item",
            fr: "Élément précédent",
            es: "Elemento anterior",
            de: "Vorheriger Titel",
            it: "Elemento precedente",
            pt: "Item anterior",
            zh: "上一项",
            ja: "前の項目",
            ru: "Предыдущий элемент",
        },
        nextItem: {
            en: "Next item",
            fr: "Élément suivant",
            es: "Elemento siguiente",
            de: "Nächster Titel",
            it: "Elemento successivo",
            pt: "Próximo item",
            zh: "下一项",
            ja: "次の項目",
            ru: "Следующий элемент",
        },
        carouselPages: {
            en: "Carousel pages",
            fr: "Pages du carrousel",
            es: "Páginas del carrusel",
            de: "Karussellseiten",
            it: "Pagine del carosello",
            pt: "Páginas do carrossel",
            zh: "轮播页面",
            ja: "カルーセルのページ",
            ru: "Страницы карусели",
        },
        featuredContent: {
            en: "Featured content",
            fr: "Contenu à la une",
            es: "Contenido destacado",
            de: "Empfohlene Inhalte",
            it: "Contenuti in evidenza",
            pt: "Conteúdo em destaque",
            zh: "精选内容",
            ja: "おすすめコンテンツ",
            ru: "Рекомендуемое",
        },
        carousel: {
            en: "carousel",
            fr: "carrousel",
            es: "carrusel",
            de: "Karussell",
            it: "carosello",
            pt: "carrossel",
            zh: "轮播",
            ja: "カルーセル",
            ru: "карусель",
        },
        slide: {
            en: "slide",
            fr: "diapositive",
            es: "diapositiva",
            de: "Folie",
            it: "diapositiva",
            pt: "slide",
            zh: "幻灯片",
            ja: "スライド",
            ru: "слайд",
        },
        slideLabel: {
            en: "%s of %s",
            fr: "%s sur %s",
            es: "%s de %s",
            de: "%s von %s",
            it: "%s di %s",
            pt: "%s de %s",
            zh: "第 %s 项，共 %s 项",
            ja: "%s / %s",
            ru: "%s из %s",
        },
        goToSlide: {
            en: "Go to slide %s",
            fr: "Aller à la diapositive %s",
            es: "Ir a la diapositiva %s",
            de: "Zu Folie %s wechseln",
            it: "Vai alla diapositiva %s",
            pt: "Ir para o slide %s",
            zh: "转到第 %s 张",
            ja: "スライド %s へ移動",
            ru: "Перейти к слайду %s",
        },
        selectSlide: {
            en: "Select a slide to show",
            fr: "Sélectionnez une diapositive à afficher",
            es: "Selecciona una diapositiva para mostrar",
            de: "Folie zum Anzeigen auswählen",
            it: "Seleziona una diapositiva da mostrare",
            pt: "Selecione um slide para mostrar",
            zh: "选择要显示的幻灯片",
            ja: "表示するスライドを選択",
            ru: "Выберите слайд для показа",
        },
        startAutoplay: {
            en: "Start autoplay",
            fr: "Lancer le défilement automatique",
            es: "Iniciar reproducción automática",
            de: "Automatische Wiedergabe starten",
            it: "Avvia scorrimento automatico",
            pt: "Iniciar reprodução automática",
            zh: "开始自动播放",
            ja: "自動再生を開始",
            ru: "Включить автопрокрутку",
        },
        pauseAutoplay: {
            en: "Pause autoplay",
            fr: "Suspendre le défilement automatique",
            es: "Pausar reproducción automática",
            de: "Automatische Wiedergabe pausieren",
            it: "Metti in pausa lo scorrimento automatico",
            pt: "Pausar reprodução automática",
            zh: "暂停自动播放",
            ja: "自動再生を一時停止",
            ru: "Приостановить автопрокрутку",
        },
        playTrailer: {
            en: "Play trailer",
            fr: "Lire la bande-annonce",
            es: "Reproducir tráiler",
            de: "Trailer abspielen",
            it: "Riproduci trailer",
            pt: "Reproduzir trailer",
            zh: "播放预告片",
            ja: "予告編を再生",
            ru: "Смотреть трейлер",
        },
        hideThemeVideo: {
            en: "Hide theme video",
            fr: "Masquer la vidéo thème",
            es: "Ocultar vídeo temático",
            de: "Titelvideo ausblenden",
            it: "Nascondi video tematico",
            pt: "Ocultar vídeo temático",
            zh: "隐藏主题视频",
            ja: "テーマ動画を非表示",
            ru: "Скрыть тематическое видео",
        },
        showThemeVideo: {
            en: "Show theme video",
            fr: "Afficher la vidéo thème",
            es: "Mostrar vídeo temático",
            de: "Titelvideo einblenden",
            it: "Mostra video tematico",
            pt: "Mostrar vídeo temático",
            zh: "显示主题视频",
            ja: "テーマ動画を表示",
            ru: "Показать тематическое видео",
        },
        playbackProgress: {
            en: "Playback progress",
            fr: "Progression de la lecture",
            es: "Progreso de reproducción",
            de: "Wiedergabefortschritt",
            it: "Avanzamento della riproduzione",
            pt: "Progresso da reprodução",
            zh: "播放进度",
            ja: "再生の進行状況",
            ru: "Прогресс просмотра",
        },
        moreInformation: {
            en: "More information",
            fr: "Plus d'informations",
            es: "Más información",
            de: "Weitere Informationen",
            it: "Altre informazioni",
            pt: "Mais informações",
            zh: "更多信息",
            ja: "詳細情報",
            ru: "Подробнее",
        },
        communityRating: {
            en: "Community rating %s",
            fr: "Note de la communauté %s",
            es: "Valoración de la comunidad %s",
            de: "Community-Bewertung %s",
            it: "Voto della community %s",
            pt: "Avaliação da comunidade %s",
            zh: "社区评分 %s",
            ja: "コミュニティ評価 %s",
            ru: "Рейтинг зрителей %s",
        },
        criticRating: {
            en: "Critic rating %s",
            fr: "Note des critiques %s",
            es: "Valoración de la crítica %s",
            de: "Kritikerbewertung %s",
            it: "Voto della critica %s",
            pt: "Avaliação da crítica %s",
            zh: "影评人评分 %s",
            ja: "批評家の評価 %s",
            ru: "Рейтинг критиков %s",
        },
        noDescription: {
            en: "No description available",
            fr: "Aucune description disponible",
            es: "No hay descripción disponible",
            de: "Keine Beschreibung verfügbar",
            it: "Nessuna descrizione disponibile",
            pt: "Nenhuma descrição disponível",
            zh: "暂无简介",
            ja: "説明はありません",
            ru: "Описание отсутствует",
        },
        welcome: {
            en: "Welcome",
            fr: "Bienvenue",
            es: "Bienvenido",
            de: "Willkommen",
            it: "Benvenuto",
            pt: "Bem-vindo",
            zh: "欢迎",
            ja: "ようこそ",
            ru: "Добро пожаловать",
        },
        retry: {
            en: "Retry",
            fr: "Réessayer",
            es: "Reintentar",
            de: "Erneut versuchen",
            it: "Riprova",
            pt: "Tentar novamente",
            zh: "重试",
            ja: "再試行",
            ru: "Повторить",
        },
        noFeaturedItems: {
            en: "No featured items available.",
            fr: "Aucun contenu à la une disponible.",
            es: "No hay contenido destacado disponible.",
            de: "Keine empfohlenen Inhalte verfügbar.",
            it: "Nessun contenuto in evidenza disponibile.",
            pt: "Nenhum conteúdo em destaque disponível.",
            zh: "暂无精选内容。",
            ja: "おすすめのコンテンツはありません。",
            ru: "Нет рекомендуемого контента.",
        },
        loadFailed: {
            en: "Featured content could not be loaded.",
            fr: "Impossible de charger le contenu à la une.",
            es: "No se pudo cargar el contenido destacado.",
            de: "Empfohlene Inhalte konnten nicht geladen werden.",
            it: "Impossibile caricare i contenuti in evidenza.",
            pt: "Não foi possível carregar o conteúdo em destaque.",
            zh: "无法加载精选内容。",
            ja: "おすすめコンテンツを読み込めませんでした。",
            ru: "Не удалось загрузить рекомендуемое.",
        },
        movie: {
            en: "Movie",
            fr: "Film",
            es: "Película",
            de: "Film",
            it: "Film",
            pt: "Filme",
            zh: "电影",
            ja: "映画",
            ru: "Фильм",
        },
        series: {
            en: "Series",
            fr: "Série",
            es: "Serie",
            de: "Serie",
            it: "Serie",
            pt: "Série",
            zh: "剧集",
            ja: "シリーズ",
            ru: "Сериал",
        },
        poster: {
            en: "%s poster",
            fr: "Affiche de %s",
            es: "Póster de %s",
            de: "Poster von %s",
            it: "Locandina di %s",
            pt: "Pôster de %s",
            zh: "%s 海报",
            ja: "%s のポスター",
            ru: "Постер: %s",
        },
        editorNotice: {
            en: "You are the featured items editor! Your favourites will be displayed on the home page for all users, if enabled.",
            fr: "Vous êtes l'éditeur des contenus à la une ! Si l'option est activée, vos favoris seront affichés sur la page d'accueil de tous les utilisateurs.",
            es: "¡Eres el editor del contenido destacado! Si está activado, tus favoritos se mostrarán en la página de inicio de todos los usuarios.",
            de: "Sie sind der Redakteur der empfohlenen Inhalte! Falls aktiviert, werden Ihre Favoriten allen Benutzern auf der Startseite angezeigt.",
            it: "Sei l'editor dei contenuti in evidenza! Se l'opzione è attiva, i tuoi preferiti verranno mostrati nella home page di tutti gli utenti.",
            pt: "Você é o editor dos destaques! Se ativado, seus favoritos serão exibidos na página inicial de todos os usuários.",
            zh: "你是精选内容编辑！启用后，你的收藏将显示在所有用户的主页上。",
            ja: "あなたはおすすめコンテンツの編集者です。有効な場合、お気に入りはすべてのユーザーのホーム画面に表示されます。",
            ru: "Вы редактор рекомендуемого! Если функция включена, ваше избранное будет показано на главной странице всем пользователям.",
        },
    };

    const lang = getLanguage();
    const text = (localization[key] && (localization[key][lang] || localization[key].en)) || "";
    let index = 0;
    return text.replace(/%s/g, () => String(args[index++] ?? ""));
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function buildCustomButtonStyle(backgroundColor, textColor, opacity = 100) {
    if (!/^#[0-9a-f]{6}$/i.test(backgroundColor || "") || !/^#[0-9a-f]{6}$/i.test(textColor || "")) {
        return { className: "", attribute: "" };
    }

    const normalizedOpacity = Math.min(100, Math.max(0, Number(opacity)));
    const alpha = Number.isFinite(normalizedOpacity) ? normalizedOpacity / 100 : 1;
    return {
        className: " editorsChoiceCustomButton",
        attribute: ` style="--ec-button-bg:${backgroundColor};--ec-button-fg:${textColor};--ec-button-opacity:${alpha}"`,
    };
}

function formatDurationUnit(value, unit, fallbackSuffix) {
    try {
        return new Intl.NumberFormat(getLanguage(), { style: "unit", unit, unitDisplay: "narrow" }).format(value);
    } catch {
        return value + fallbackSuffix;
    }
}

function formatRuntime(totalMinutes) {
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "";
    const minutes = Math.round(totalMinutes);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!hours) return formatDurationUnit(minutes, "minute", "m");
    const hourText = formatDurationUnit(hours, "hour", "h");
    return remainder ? hourText + " " + formatDurationUnit(remainder, "minute", "m") : hourText;
}

const heroMetadataFields = ["type", "rating", "critic", "year", "runtime", "official", "genres", "ends"];
const defaultHeroMetadataFields = ["type", "rating", "year", "runtime", "official"];

function getMetadataFields(data) {
    if (!Array.isArray(data?.heroMetadataFields)) return defaultHeroMetadataFields;
    return [...new Set(data.heroMetadataFields.filter((field) => heroMetadataFields.includes(field)))];
}

function metadataItem(content, className = "", label = "") {
    const ariaLabel = label ? ` aria-label="${escapeHtml(label)}"` : "";
    return `<span role="listitem" class="editorsChoiceMetadataItem${className}"${ariaLabel}>${content}</span>`;
}

function formatEndTime(item) {
    const minutes = item.playback_action === "resume" && Number.isInteger(item.playback_remaining_minutes)
        ? item.playback_remaining_minutes
        : item.item_type === "Movie" ? item.runtime_minutes : null;
    if (!Number.isFinite(minutes) || minutes <= 0) return "";
    const end = new Date(Date.now() + minutes * 60000);
    return getLocalizedString("endsAt") + " " + end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function mediaTypeLabel(type) {
    return type === "Movie" ? getLocalizedString("movie") : type === "Series" ? getLocalizedString("series") : type;
}

function buildMetadata(item, data = {}) {
    const rating = typeof item.community_rating === "number" ? Number(item.community_rating.toFixed(1)) : 0;
    const builders = {
        type: () => item.item_type ? metadataItem(escapeHtml(mediaTypeLabel(item.item_type)), " editorsChoiceMediaType") : "",
        rating: () => rating > 0
            ? metadataItem('<span class="material-icons starIcon star" aria-hidden="true"></span>' + rating,
                "", getLocalizedString("communityRating", rating))
            : "",
        critic: () => Number.isFinite(item.critic_rating) && item.critic_rating > 0
            ? metadataItem('<span class="material-icons editorsChoiceCriticIcon thumb_up" aria-hidden="true"></span>' +
                Math.round(item.critic_rating) + "%", "", getLocalizedString("criticRating", Math.round(item.critic_rating) + "%"))
            : "",
        year: () => Number.isInteger(item.year) && item.year > 0 ? metadataItem(String(item.year)) : "",
        runtime: () => {
            if (item.item_type === "Movie") {
                const runtime = formatRuntime(item.runtime_minutes);
                return runtime ? metadataItem(runtime) : "";
            }
            if (item.item_type === "Series" && Number.isInteger(item.episode_count) && item.episode_count > 0) {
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

const bannerTitleScales = { small: 0.8, medium: 1, large: 1.25, xlarge: 1.5 };

function buildLogoOrTitle(item, data) {
    const display = ["title", "both"].includes(data.heroTitleDisplay) ? data.heroTitleDisplay : "logo";
    const title = '<h1 class="editorsChoiceItemTitle">' + escapeHtml(item.name) + '</h1>';
    if (!item.hasLogo || display === "title") return title;
    const logoWidth = Math.round(300 * (bannerTitleScales[data.heroTitleSize] || 1));
    const logoSize = data.reduceImageSizes ? `?width=${logoWidth}` : "";
    const logo = '<img class="editorsChoiceItemLogo" src="../Items/' + item.id +
        '/Images/Logo/0' + logoSize + '" alt="' + escapeHtml(item.name) + '"/>';
    return display === "both"
        ? logo + '<h2 class="editorsChoiceItemTitle editorsChoiceItemTitle--secondary">' + escapeHtml(item.name) + '</h2>'
        : logo;
}

function buildTagline(item, data) {
    if (!data.showTagline || typeof item.tagline !== "string" || !item.tagline.trim()) return "";
    return '<p class="editorsChoiceItemTagline">' + escapeHtml(item.tagline.trim()) + '</p>';
}

function trailerAttributes(item) {
    const hasLocalTrailer = !!item.trailer_item_id;
    const trailerAction = hasLocalTrailer ? "play" : "playtrailer";
    const trailerItemId = item.trailer_item_id || item.id;
    const trailerItemType = item.trailer_item_type || item.item_type;
    const trailerIsFolder = hasLocalTrailer ? false : !!item.play_is_folder;
    return `data-action="${trailerAction}" data-id="${escapeHtml(trailerItemId)}" data-serverid="${escapeHtml(ApiClient.serverId())}" data-type="${escapeHtml(trailerItemType)}" data-mediatype="Video" data-isfolder="${trailerIsFolder ? "true" : "false"}" data-positionticks="0"`;
}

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

function buildThemeVideo(item) {
    if (!item.theme_video_id) return "";

    return `<div class="editorsChoiceThemeVideo" aria-hidden="true"><video class="editorsChoiceThemeVideoPlayer" muted loop playsinline preload="auto" data-theme-video-id="${escapeHtml(item.theme_video_id)}"></video></div><button type="button" is="emby-button" class="editorsChoiceThemeVideoToggle emby-button" aria-label="${escapeHtml(getLocalizedString("hideThemeVideo"))}" title="${escapeHtml(getLocalizedString("hideThemeVideo"))}" aria-pressed="false"><span class="material-icons videocam_off" aria-hidden="true"></span></button>`;
}

function buildOverview(item, fallback = "") {
    const hasOverview = item && typeof item.overview_html === "string";
    const overview = hasOverview ? item.overview_html : "";
    const content = overview || (hasOverview ? escapeHtml(fallback) : "");
    return content ? '<div class="editorsChoiceItemOverview">' + content + '</div>' : "";
}

function getPlayButtonLabel(item, data) {
    const hasEpisode = Number.isInteger(item.progress_season) && Number.isInteger(item.progress_episode);
    const episode = hasEpisode ? " S" + item.progress_season + " E" + item.progress_episode : "";
    const remaining = Number.isInteger(item.playback_remaining_minutes) && item.playback_remaining_minutes > 0
        ? " · " + formatRuntime(item.playback_remaining_minutes) + " " + getLocalizedString("left")
        : "";

    if (item.playback_action === "resume") return getLocalizedString("resume") + episode + remaining;
    if (item.playback_action === "continue") return getLocalizedString("continueWatching") + episode;
    if (item.playback_action === "replay") return getLocalizedString("watchAgain");
    return data.playButtonText || getLocalizedString("watchNow");
}

function buildPlayButton(item, data) {
    if (!data.showPlayButton) return "";

    const buttonText = getPlayButtonLabel(item, data);
    const playItemId = item.play_item_id || item.id;
    const playItemType = item.play_item_type || item.item_type;
    const nativeAction = item.playback_action === "resume" ? "resume" : "play";
    const positionTicks = Number.isFinite(item.playback_position_ticks) ? item.playback_position_ticks : 0;
    const progress = Number.isFinite(item.playback_progress_percent)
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

function buildInfoButton(item, data) {
    if (data.showInfoButton === false) return "";
    return `<button type="button" is="emby-button" class="editorsChoiceInfoButton editorsChoiceButton editorsChoiceButton--secondary itemAction raised emby-button" data-action="link" data-id="${escapeHtml(item.id)}" data-serverid="${escapeHtml(ApiClient.serverId())}" data-type="${escapeHtml(item.item_type)}" data-mediatype="Video" data-isfolder="${item.play_is_folder ? "true" : "false"}" aria-label="${escapeHtml(getLocalizedString("moreInformation"))}: ${escapeHtml(item.name)}"><span class="material-icons editorsChoiceInfoIcon info" aria-hidden="true"></span></button>`;
}

function buildTrailerButton(item, data) {
    if (!data.showTrailerButton || !item.has_trailer) return "";
    const label = getLocalizedString("trailer");
    return `<button type="button" is="emby-button" class="editorsChoiceTrailerButton editorsChoiceButton editorsChoiceButton--secondary itemAction raised emby-button" ${trailerAttributes(item)} aria-label="${escapeHtml(label)}: ${escapeHtml(item.name)}"><span class="material-icons movie" aria-hidden="true"></span><span>${escapeHtml(label)}</span></button>`;
}

function buildActions(item, data) {
    const buttons = buildPlayButton(item, data) + buildTrailerButton(item, data) + buildInfoButton(item, data);
    return buttons ? `<div class="editorsChoiceItemActions">${buttons}</div>` : "";
}

function buildBannerSizeParam(reduceImageSizes) {
    if (!reduceImageSizes) return "";
    const w = Math.max(window.screen.width, window.screen.height);
    return `?width=${w}`;
}

const backdropLoadCache = new Map();

/* ===== Blurhash placeholders ===== */

// Decoder for Jellyfin's image blurhashes (https://github.com/woltapp/blurhash).
const blurhashDigits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";
const blurhashCache = new Map();

function decodeBase83(text, start, end) {
    let value = 0;
    for (let index = start; index < end; index++) {
        const digit = blurhashDigits.indexOf(text[index]);
        if (digit < 0) throw new Error("Invalid blurhash.");
        value = value * 83 + digit;
    }
    return value;
}

function srgbToLinear(value) {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function linearToSrgb(value) {
    const channel = Math.max(0, Math.min(1, value));
    return Math.round((channel <= 0.0031308 ? channel * 12.92 : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055) * 255);
}

function decodeBlurhash(hash, width, height) {
    const size = decodeBase83(hash, 0, 1);
    const componentsX = (size % 9) + 1;
    const componentsY = Math.floor(size / 9) + 1;
    if (hash.length !== 4 + 2 * componentsX * componentsY) throw new Error("Invalid blurhash length.");

    const maximum = (decodeBase83(hash, 1, 2) + 1) / 166;
    const signedSquare = (value) => Math.sign(value) * value * value;
    const colors = [];
    const dc = decodeBase83(hash, 2, 6);
    colors.push([srgbToLinear(dc >> 16), srgbToLinear((dc >> 8) & 255), srgbToLinear(dc & 255)]);
    for (let index = 1; index < componentsX * componentsY; index++) {
        const ac = decodeBase83(hash, 4 + index * 2, 6 + index * 2);
        colors.push([
            signedSquare((Math.floor(ac / 361) - 9) / 9) * maximum,
            signedSquare((Math.floor(ac / 19) % 19 - 9) / 9) * maximum,
            signedSquare((ac % 19 - 9) / 9) * maximum,
        ]);
    }

    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let red = 0;
            let green = 0;
            let blue = 0;
            for (let j = 0; j < componentsY; j++) {
                for (let i = 0; i < componentsX; i++) {
                    const basis = Math.cos(Math.PI * x * i / width) * Math.cos(Math.PI * y * j / height);
                    const color = colors[i + j * componentsX];
                    red += color[0] * basis;
                    green += color[1] * basis;
                    blue += color[2] * basis;
                }
            }
            const offset = 4 * (x + y * width);
            pixels[offset] = linearToSrgb(red);
            pixels[offset + 1] = linearToSrgb(green);
            pixels[offset + 2] = linearToSrgb(blue);
            pixels[offset + 3] = 255;
        }
    }
    return pixels;
}

// Returns a small data URL, or "" when the hash is missing or invalid.
function blurhashDataUrl(hash) {
    if (typeof hash !== "string" || hash.length < 6) return "";
    if (blurhashCache.has(hash)) return blurhashCache.get(hash);

    let url = "";
    try {
        const width = 32;
        const height = 18;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (context) {
            context.putImageData(new ImageData(decodeBlurhash(hash, width, height), width, height), 0, 0);
            url = canvas.toDataURL();
        }
    } catch (error) {
        console.debug("Editors Choice: blurhash placeholder unavailable.", error);
    }
    blurhashCache.set(hash, url);
    return url;
}

// Paints each slide's placeholder before Splide clones the slides.
function applyBlurhashPlaceholders(list) {
    for (const placeholder of list.querySelectorAll(".editorsChoiceBlurhash[data-blurhash]")) {
        const url = blurhashDataUrl(placeholder.dataset.blurhash);
        if (url) placeholder.style.backgroundImage = `url("${url}")`;
        else placeholder.remove();
    }
}

function buildBlurhash(hash, data) {
    return typeof hash === "string" && hash
        ? `<div class="editorsChoiceBlurhash"${backdropFocusStyle(data)} data-blurhash="${escapeHtml(hash)}" aria-hidden="true"></div>`
        : "";
}

function measureBackdropScrim(image) {
    const fallback = { strong: 0.95, mid: 0.85, soft: 0.55, faint: 0.25 };

    try {
        const canvas = document.createElement("canvas");
        const width = 48;
        const height = 27;
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return fallback;

        context.drawImage(image, 0, 0, width, height);
        const pixels = context.getImageData(0, 0, width, height).data;
        const sampleWidth = Math.floor(width * 0.625);
        let luminance = 0;
        let samples = 0;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < sampleWidth; x++) {
                const offset = (y * width + x) * 4;
                if (pixels[offset + 3] < 32) continue;
                luminance += (0.2126 * pixels[offset]) + (0.7152 * pixels[offset + 1]) + (0.0722 * pixels[offset + 2]);
                samples++;
            }
        }

        const brightness = samples ? luminance / samples / 255 : 0.7;
        return {
            strong: 0.7 + (brightness * 0.28),
            mid: 0.58 + (brightness * 0.3),
            soft: 0.3 + (brightness * 0.3),
            faint: 0.08 + (brightness * 0.18),
        };
    } catch (error) {
        console.debug("Editors Choice: backdrop brightness analysis unavailable.", error);
        return fallback;
    }
}

function loadBackdropAsset(url, fetchPriority = "auto") {
    if (backdropLoadCache.has(url)) return backdropLoadCache.get(url);

    const loadPromise = new Promise((resolve) => {
        const image = new Image();
        let settled = false;
        const finish = (asset) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timeoutId);
            resolve(asset);
        };
        const timeoutId = window.setTimeout(() => {
            console.warn("Editors Choice: backdrop preload timed out; displaying it without brightness analysis.");
            finish({ image: null, scrim: null });
        }, 8000);

        image.decoding = "async";
        image.fetchPriority = fetchPriority;
        image.onload = () => finish({ image, scrim: measureBackdropScrim(image) });
        image.onerror = () => finish({ image: null, scrim: null });
        image.src = url;
    });

    backdropLoadCache.set(url, loadPromise);
    return loadPromise;
}

function prepareHeroBackdrop($containerElem, slide, fetchPriority = "auto") {
    const backdrop = slide && slide.querySelector(".editorsChoiceBackdrop");
    const url = backdrop && backdrop.dataset.backdropUrl;
    if (!url) {
        for (const target of $containerElem[0].querySelectorAll(".editorsChoiceBackdrop")) {
            if (!target.dataset.backdropUrl) {
                target.closest(".editorsChoiceItemBanner")?.classList.add("editorsChoiceSlideReady");
            }
        }
        return Promise.resolve();
    }

    return loadBackdropAsset(url, fetchPriority).then((asset) => {
        const backdrops = $containerElem[0].querySelectorAll(".editorsChoiceBackdrop[data-backdrop-url]");

        for (const target of backdrops) {
            if (target.dataset.backdropUrl !== url) continue;

            target.style.backgroundImage = 'url("' + url.replace(/"/g, "%22") + '")';
            const targetSlide = target.closest(".editorsChoiceItemBanner");
            if (!targetSlide) continue;

            if (asset.scrim) {
                targetSlide.style.setProperty("--editors-choice-scrim-strong", asset.scrim.strong.toFixed(3));
                targetSlide.style.setProperty("--editors-choice-scrim-mid", asset.scrim.mid.toFixed(3));
                targetSlide.style.setProperty("--editors-choice-scrim-soft", asset.scrim.soft.toFixed(3));
                targetSlide.style.setProperty("--editors-choice-scrim-faint", asset.scrim.faint.toFixed(3));
            }

            targetSlide.classList.add("editorsChoiceSlideReady");
        }
    });
}

function pauseThemeVideos(containerElement) {
    const videos = containerElement.querySelectorAll(".editorsChoiceThemeVideoPlayer");
    for (const video of videos) video.pause();
}

const themeVideoLoadCache = new WeakMap();

function loadThemeVideo(video) {
    if (themeVideoLoadCache.has(video)) return themeVideoLoadCache.get(video);

    const frame = video.closest(".editorsChoiceThemeVideo");
    const themeVideoId = video.dataset.themeVideoId;
    if (!frame || !themeVideoId) return Promise.resolve(false);

    const loadPromise = new Promise((resolve) => {
        let settled = false;
        const finish = (ready) => {
            if (settled) return;
            settled = true;
            video.removeEventListener("canplay", handleCanPlay);
            video.removeEventListener("error", handleError);
            frame.classList.toggle("editorsChoiceThemeVideoReady", ready);
            frame.classList.toggle("editorsChoiceThemeVideoUnavailable", !ready);
            resolve(ready);
        };
        const handleCanPlay = () => finish(true);
        const handleError = () => finish(false);

        video.addEventListener("canplay", handleCanPlay, { once: true });
        video.addEventListener("error", handleError, { once: true });
        video.src = ApiClient.getUrl(`Videos/${themeVideoId}/stream`, {
            Static: true,
            ApiKey: ApiClient.accessToken(),
        });
        video.load();

        if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) finish(true);
    });

    themeVideoLoadCache.set(video, loadPromise);
    return loadPromise;
}

async function prepareThemeVideo(slide, shouldPlay) {
    const video = slide && slide.querySelector(".editorsChoiceThemeVideoPlayer");
    if (!video || !window.matchMedia("(min-width: 900px)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ready = await loadThemeVideo(video);
    if (!ready || !shouldPlay || !slide.classList.contains("is-active")) return;
    if (slide.closest(".editorsChoiceThemeVideoHidden")) return;

    await video.play().catch((error) => {
        console.debug("Editors Choice: theme video autoplay unavailable.", error);
    });
}

function bannerNumber(value, fallback, min, max) {
    const number = Number(value);
    return value != null && Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function bannerHeightSettings(data, mobile) {
    const override = mobile && ["pixels", "viewport", "fullscreen"].includes(data.mobileBannerHeightMode);
    return {
        mode: override ? data.mobileBannerHeightMode : data.bannerHeightMode || "preset",
        pixels: bannerNumber(override ? data.mobileBannerCustomHeight : data.bannerCustomHeight, override ? 360 : 600, 240, 2160),
        percent: bannerNumber(override ? data.mobileBannerViewportHeight : data.bannerViewportHeight, override ? 60 : 75, 25, 100),
    };
}

function bannerHeightPixels(data, mobile, viewportHeight, headerHeight) {
    const settings = bannerHeightSettings(data, mobile);
    if (settings.mode === "pixels") return settings.pixels;
    if (settings.mode === "viewport") return Math.max(1, viewportHeight * settings.percent / 100);
    if (settings.mode === "fullscreen") return Math.max(1, viewportHeight - (data.bannerSubtractHeader !== false ? headerHeight : 0));
    return bannerNumber(data.bannerHeight, 360, 1, 2160) + 120;
}

// Fade layout supplies stacked, accessible slides; this component controls the
// animation and tells Splide when it finishes so navigation cannot overlap it.
const bannerTransitionEffects = ["loop", "fade", "zoom", "wipe", "parallax", "dip", "stagger", "iris", "instant"];

function bannerTransition(effect) {
    return (slider, components) => {
        let previous = slider.index;
        let direction = 1;
        let animations = [];
        let outgoing;
        let incoming;
        let generation = 0;
        function cancel() {
            generation++;
            animations.forEach((animation) => animation.cancel());
            animations = [];
            outgoing?.classList.remove("editorsChoiceTransitionOutgoing");
            outgoing?.style.removeProperty("z-index");
            incoming?.style.removeProperty("z-index");
        }
        function init() {
            components.Slides.forEach((slide) => slide.style("transform", `translateX(-${100 * slide.index}%)`));
        }
        function captureDirection(index, previousIndex, destinationIndex) {
            let delta = (destinationIndex === previousIndex ? index : destinationIndex) - previousIndex;
            // Fade mode reports a wrapped index rather than an out-of-range
            // destination. Choose the shortest route so last → first remains
            // forward and first → last remains backward.
            if (delta > slider.length / 2) delta -= slider.length;
            if (delta < -slider.length / 2) delta += slider.length;
            direction = delta >= 0 ? 1 : -1;
        }
        return {
            mount() {
                slider.on("mounted refresh", init);
                slider.on("move", captureDirection);
            },
            start(index, done) {
                cancel();
                incoming = components.Slides.getAt(index)?.slide;
                outgoing = components.Slides.getAt(previous)?.slide;
                const previousIndex = previous;
                previous = index;
                // Kept until the next move so the text reveal continues once the slide is active.
                slider.root.querySelectorAll(".editorsChoiceTransitionIncoming")
                    .forEach((slide) => slide.classList.remove("editorsChoiceTransitionIncoming"));
                const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : slider.options.speed;
                if (!incoming || !outgoing || incoming === outgoing || !duration || effect === "instant" || !incoming.animate) {
                    done();
                    return;
                }
                const run = generation;
                incoming.style.zIndex = "2";
                outgoing.style.zIndex = "1";
                outgoing.classList.add("editorsChoiceTransitionOutgoing");
                incoming.classList.add("editorsChoiceTransitionIncoming");
                const { animations: started, revealDelay } = bannerTransitionAnimations(effect, {
                    incoming, outgoing, direction, duration, easing: slider.options.easing,
                    incomingPosition: `translateX(-${100 * index}%)`,
                    outgoingPosition: `translateX(-${100 * previousIndex}%)`,
                });
                animations = started;
                // Delays the incoming slide's text reveal until the effect has shown it.
                incoming.style.setProperty("--ec-reveal-delay", `${Math.round(revealDelay)}ms`);
                outgoing.style.removeProperty("--ec-reveal-delay");
                Promise.all(animations.map((animation) => animation.finished)).then(() => {
                    if (run !== generation) return;
                    cancel();
                    done();
                }).catch(() => { /* Cancellation is handled by Splide's move lifecycle. */ });
            },
            cancel,
            destroy: cancel,
        };
    };
}

// Keyframes for the effects that animate slides directly. Slides share one
// position in Splide's fade layout; the incoming slide is drawn on top. Splide
// keeps a slide transparent until it becomes active after the move, so every
// effect sets the incoming slide's opacity itself.
function bannerTransitionAnimations(effect, { incoming, outgoing, direction, duration, easing, incomingPosition, outgoingPosition }) {
    const eased = { duration, easing, fill: "both" };
    // Multi-step effects ease each step separately via per-keyframe easing.
    const stepped = { duration, easing: "linear", fill: "both" };
    const layers = (slide) => Array.from(slide.querySelectorAll(":scope > :is(.editorsChoiceBackdrop, .editorsChoiceBlurhash)"));

    if (effect === "wipe") {
        const wipeStart = direction > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
        return {
            revealDelay: 0,
            animations: [
                incoming.animate([{ clipPath: wipeStart, opacity: 1 }, { clipPath: "inset(0 0% 0 0)", opacity: 1 }], eased),
                outgoing.animate([{ opacity: 1 }, { opacity: 1 }], eased),
            ],
        };
    }

    if (effect === "parallax") {
        // Slides push across while their artwork trails at half speed. Each slide is
        // clipped to its own box so the offset artwork never covers its neighbour.
        const shift = direction * 100;
        return {
            revealDelay: 0,
            animations: [
                incoming.animate([
                    { transform: `${incomingPosition} translateX(${shift}%)`, clipPath: "inset(0)", opacity: 1 },
                    { transform: incomingPosition, clipPath: "inset(0)", opacity: 1 },
                ], eased),
                outgoing.animate([
                    { transform: outgoingPosition, clipPath: "inset(0)", opacity: 1 },
                    { transform: `${outgoingPosition} translateX(${-shift}%)`, clipPath: "inset(0)", opacity: 1 },
                ], eased),
                ...layers(incoming).map((layer) => layer.animate([{ translate: `${-shift / 2}% 0` }, { translate: "0 0" }], eased)),
                ...layers(outgoing).map((layer) => layer.animate([{ translate: "0 0" }, { translate: `${shift / 2}% 0` }], eased)),
            ],
        };
    }

    if (effect === "dip") {
        // Out to the page background, a brief hold, then in.
        return {
            revealDelay: duration * 0.55,
            animations: [
                outgoing.animate([{ opacity: 1, easing }, { opacity: 0, offset: 0.45 }, { opacity: 0 }], stepped),
                incoming.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55, easing }, { opacity: 1 }], stepped),
            ],
        };
    }

    if (effect === "stagger") {
        // Old text leaves first, the artwork crossfades, then the new text arrives
        // piece by piece through the reveal delay.
        const animations = [
            incoming.animate([{ opacity: 0 }, { opacity: 0, offset: 0.25, easing }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], stepped),
            outgoing.animate([{ opacity: 1 }, { opacity: 1 }], stepped),
        ];
        const content = outgoing.querySelector(":scope > .editorsChoiceContent");
        if (content) {
            animations.push(content.animate([
                { opacity: 1, transform: "translateY(0)", easing },
                { opacity: 0, transform: "translateY(-0.6rem)", offset: 0.35 },
                { opacity: 0, transform: "translateY(-0.6rem)" },
            ], stepped));
        }
        return { revealDelay: duration * 0.6, animations };
    }

    if (effect === "iris") {
        // A circle opens from the incoming poster, or the centre when none is shown.
        const box = incoming.getBoundingClientRect();
        const poster = incoming.querySelector(".editorsChoicePosterButton, .editorsChoiceItemPoster")?.getBoundingClientRect();
        const origin = poster?.width
            ? `${Math.round(poster.left + poster.width / 2 - box.left)}px ${Math.round(poster.top + poster.height / 2 - box.top)}px`
            : "50% 50%";
        // The diagonal covers every corner from any origin inside the slide.
        const radius = Math.ceil(Math.hypot(box.width, box.height));
        const animations = [
            incoming.animate([
                { clipPath: `circle(0px at ${origin})`, opacity: 1 },
                { clipPath: `circle(${radius}px at ${origin})`, opacity: 1 },
            ], eased),
            outgoing.animate([{ opacity: 1 }, { opacity: 1 }], eased),
        ];
        // The old text fades out before the circle reaches it, and the new text's
        // reveal waits until then, so the two never show at once in the same place.
        const content = outgoing.querySelector(":scope > .editorsChoiceContent");
        if (content) {
            animations.push(content.animate([{ opacity: 1, easing }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], stepped));
        }
        return { revealDelay: duration * 0.35, animations };
    }

    // Fade + Zoom.
    return {
        revealDelay: 0,
        animations: [
            incoming.animate([{ opacity: 0, transform: `${incomingPosition} scale(1.08)` }, { opacity: 1, transform: `${incomingPosition} scale(1)` }], eased),
            outgoing.animate([{ opacity: 1 }, { opacity: 0 }], eased),
        ],
    };
}

const bannerSliders = new Map();

const bannerFonts = {
    default: "inherit", system: "system-ui, sans-serif", noto: '"Noto Sans", sans-serif',
    arial: "Arial, Helvetica, sans-serif", verdana: "Verdana, Geneva, sans-serif",
    trebuchet: '"Trebuchet MS", sans-serif', georgia: "Georgia, serif",
    serif: '"Times New Roman", Times, serif', mono: "ui-monospace, Consolas, monospace",
};

function applyBannerFonts(data, element) {
    for (const tier of ["title", "metadata", "description", "button"]) {
        const key = data[tier + "Font"];
        element.style.setProperty("--ec-font-" + tier, Object.hasOwn(bannerFonts, key) ? bannerFonts[key] : "inherit");
    }
}

function bannerChoice(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
}

function bannerColor(value) {
    return /^#[0-9a-f]{6}$/i.test(value || "") ? value : null;
}

function bannerRgb(hex) {
    const value = Number.parseInt(hex.slice(1), 16);
    return [value >> 16 & 255, value >> 8 & 255, value & 255];
}

function bannerContrastText(hex) {
    const [red, green, blue] = bannerRgb(hex);
    return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255 > 0.6 ? "#101010" : "#ffffff";
}

const bannerMotionScales = { subtle: 1.008, strong: 1.05 };
const bannerButtonRadii = { rounded: "0.6em", pill: "999px", square: "0" };
const defaultBannerEasing = "cubic-bezier(0.22, 1, 0.36, 1)";

// The server sends a normalized cubic-bezier(); anything else keeps the default.
function bannerEasing(data) {
    const number = "-?\\d+(?:\\.\\d+)?";
    const pattern = new RegExp(`^cubic-bezier\\((${number}), ${number}, (${number}), ${number}\\)$`);
    const match = pattern.exec(data.transitionEasing || "");
    if (!match) return defaultBannerEasing;
    const inRange = (value) => Number(value) >= 0 && Number(value) <= 1;
    return inRange(match[1]) && inRange(match[2]) ? data.transitionEasing : defaultBannerEasing;
}

// Translates administrator appearance settings into data-ec-* attributes and
// --ec-* properties. Settings at their defaults leave no trace, so the
// stylesheet's original layout applies unchanged.
function applyBannerAppearance(data, element, autoplay) {
    const attribute = (name, value) => value
        ? element.setAttribute(`data-ec-${name}`, value)
        : element.removeAttribute(`data-ec-${name}`);
    const property = (name, value) => value == null
        ? element.style.removeProperty(`--ec-${name}`)
        : element.style.setProperty(`--ec-${name}`, value);
    const option = (value, fallback, allowed) => allowed.includes(value) && value !== fallback ? value : null;

    attribute("valign", option(data.heroContentVerticalPosition, "center", ["top", "bottom"]));
    const width = bannerNumber(data.heroContentMaxWidth, 0, 0, 90);
    attribute("width", width >= 30 ? "custom" : null);
    property("content-width", width >= 30 ? `${width}%` : null);
    attribute("poster", option(data.heroPosterMode, "auto", ["right", "hidden"]));
    attribute("poster-size", option(data.heroPosterSize, "medium", ["small", "large"]));
    attribute("mobile-poster", data.mobileHidePoster ? "hidden" : null);
    const inset = data.heroFrameStyle === "inset";
    attribute("frame", inset ? "inset" : null);
    property("radius", inset ? `${bannerNumber(data.heroCornerRadius, 16, 0, 32)}px` : null);

    const blur = bannerNumber(data.heroBackdropBlur, 0, 0, 20);
    const brightness = bannerNumber(data.heroBackdropBrightness, 100, 50, 150);
    const saturation = bannerNumber(data.heroBackdropSaturation, 100, 0, 150);
    const filters = [
        blur ? `blur(${blur}px)` : "",
        brightness !== 100 ? `brightness(${brightness}%)` : "",
        saturation !== 100 ? `saturate(${saturation}%)` : "",
    ].filter(Boolean).join(" ");
    attribute("backdrop-filter", filters ? "custom" : null);
    property("backdrop-filter", filters || null);
    attribute("backdrop-blur", blur ? "custom" : null);
    property("backdrop-blur", blur ? `${blur}px` : null);

    attribute("scrim", option(data.heroScrimStyle, "auto", ["side", "bottom", "vignette", "none"]));
    const scrimColor = bannerColor(data.heroScrimColor);
    property("scrim-rgb", scrimColor && scrimColor.toLowerCase() !== "#000000" ? bannerRgb(scrimColor).join(", ") : null);
    const scrimStrength = bannerNumber(data.heroScrimStrength, 100, 0, 100);
    property("scrim-strength", scrimStrength !== 100 ? String(scrimStrength / 100) : null);

    // Inline tokens outrank a theme's; applyBannerTokens() then enables them.
    const accent = bannerColor(data.heroAccentColor);
    const accentText = accent ? bannerContrastText(accent) : null;
    property("accent", accent);
    property("accent-text", accentText);
    property("primary-bg", accent);
    property("primary-fg", accentText);

    const titleSize = option(data.heroTitleSize, "medium", ["small", "large", "xlarge"]);
    attribute("title-size", titleSize);
    property("title-scale", titleSize ? String(bannerTitleScales[titleSize]) : null);
    const titleColor = bannerColor(data.heroTitleColor);
    const textColor = bannerColor(data.heroTextColor);
    attribute("text-colors", titleColor || textColor ? "custom" : null);
    property("title-color", titleColor);
    property("text-color", textColor);
    attribute("text-shadow", option(data.heroTextShadow, "none", ["soft", "strong"]));
    attribute("separator", option(data.heroMetadataSeparator, "pill", ["dot", "pipe", "none"]));

    const overviewLines = bannerNumber(data.heroOverviewMaxLines, 4, 1, 8);
    property("overview-lines", overviewLines !== 4 ? String(overviewLines) : null);
    property("overview-lines-compact", overviewLines < 2 ? String(overviewLines) : null);
    attribute("overview-size", option(data.heroOverviewSize, "medium", ["small", "large"]));
    attribute("mobile-overview", data.mobileHideDescription ? "hidden" : null);

    const buttonShape = option(data.heroButtonShape, "default", ["rounded", "pill", "square"]);
    attribute("button-shape", buttonShape);
    property("button-radius", buttonShape ? bannerButtonRadii[buttonShape] : null);
    attribute("button-variant", option(data.heroButtonVariant, "filled", ["outline", "glass"]));
    attribute("button-size", option(data.heroButtonSize, "medium", ["small", "large"]));

    attribute("indicator", option(bannerIndicatorStyle(data, autoplay), "dots", ["none", "bars", "counter", "progress"]));
    attribute("indicator-position", option(data.heroIndicatorPosition, "center", ["left", "right"]));
    attribute("nav", data.showNavigationArrows === false ? "hidden" : null);
    attribute("arrows", option(data.heroArrowStyle, "circle", ["minimal", "hover"]));

    const easing = bannerEasing(data);
    property("easing", easing !== defaultBannerEasing ? easing : null);
    const motion = option(data.backgroundMotionIntensity, "normal", ["subtle", "strong"]);
    property("motion-scale", motion ? String(bannerMotionScales[motion]) : null);
}

// A theme or the Advanced custom CSS can also set the public --ec-* tokens, so
// each group is enabled from its resolved value rather than from the settings.
// Call it once the element is in the document and any custom CSS is attached.
function applyBannerTokens(element) {
    const styles = getComputedStyle(element);
    const has = (name) => styles.getPropertyValue(`--ec-${name}`).trim() !== "";
    const flag = (name, enabled) => enabled
        ? element.setAttribute(`data-ec-${name}`, "custom")
        : element.removeAttribute(`data-ec-${name}`);
    // Outline and glass are explicit settings, so theme fills don't override them.
    const filled = !element.hasAttribute("data-ec-button-variant");
    flag("accent", has("accent"));
    flag("primary", filled && (has("primary-bg") || has("accent")));
    flag("secondary", filled && has("secondary-bg"));
    flag("button-radius", has("button-radius"));
}

// An autoplay progress bar has nothing to show without autoplay, so fall back to dots.
function bannerIndicatorStyle(data, autoplay) {
    const style = bannerChoice(data.heroIndicatorStyle, ["none", "dots", "bars", "counter", "progress"], "dots");
    return style === "progress" && !autoplay ? "dots" : style;
}

// Phones can override the desktop alignment, so this runs with every resize.
function applyBannerAlignment(data, element) {
    const phone = window.matchMedia("(max-width: 500px)").matches;
    const mobile = bannerChoice(data.mobileContentAlignment, ["inherit", "left", "center"], "inherit");
    const alignment = phone && mobile !== "inherit"
        ? mobile
        : bannerChoice(data.heroContentAlignment, ["left", "center", "right"], "left");
    if (alignment === "left") element.removeAttribute("data-ec-align");
    else element.setAttribute("data-ec-align", alignment);
}

function applyBannerGeometry(data, element) {
    applyBannerAlignment(data, element);
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const mode = bannerHeightSettings(data, mobile).mode;
    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    const headerHeight = document.querySelector(".skinHeader")?.getBoundingClientRect().height || 0;
    const root = element.querySelector(".splide");
    const previousOffset = parseFloat(element.style.getPropertyValue("--ec-fullscreen-offset")) || 0;
    element.classList.toggle("editorsChoiceCustomHeight", mode !== "preset");
    const height = bannerHeightPixels(data, mobile, viewportHeight, headerHeight);
    element.classList.toggle("editorsChoiceCompactHeight", mode !== "preset" && height < 480);
    element.classList.toggle("editorsChoiceShortHeight", mode !== "preset" && height < 360);
    root.style.height = `${height}px`;
    let offset = 0;
    if (mode === "fullscreen") {
        let scroll = window.scrollY;
        for (let parent = element.parentElement; parent && parent !== document.body && parent !== document.documentElement; parent = parent.parentElement) scroll += parent.scrollTop;
        const top = root.getBoundingClientRect().top - previousOffset + scroll;
        offset = (data.bannerSubtractHeader !== false ? headerHeight : 0) - top;
    }
    element.style.setProperty("--ec-fullscreen-offset", `${offset}px`);
    updateIndicatorClearance(element);
    return height;
}

// Reserves the height of whichever bottom indicator is showing (dots, bars, or the
// counter pill) so slide buttons never sit behind it, whatever the banner height.
function updateIndicatorClearance(element) {
    const track = element.querySelector(".splide__track");
    if (!track) return;
    const bottom = track.getBoundingClientRect().bottom;
    let clearance = 0;
    for (const indicator of element.querySelectorAll(".splide__pagination, .editorsChoiceMobilePagination")) {
        const box = indicator.getBoundingClientRect();
        if (!box.height || getComputedStyle(indicator).display === "none") continue;
        clearance = Math.max(clearance, bottom - box.top + 12);
    }
    element.style.setProperty("--ec-indicator-clearance", `${Math.ceil(clearance)}px`);
}

const pendingBanners = new Map();

// The shell template is parsed before Jellyfin applies the user's language.
function localizeBannerShell(element) {
    const label = (selector, attribute, key) => {
        for (const node of element.querySelectorAll(selector)) node.setAttribute(attribute, getLocalizedString(key));
    };
    label(".splide__arrow--prev", "title", "previous");
    label(".splide__arrow--next", "title", "next");
    label(".editorsChoiceMobilePagination", "aria-label", "carouselPages");
    label(".editorsChoiceMobilePagePrev", "aria-label", "previousItem");
    label(".editorsChoiceMobilePageNext", "aria-label", "nextItem");
}

function createBannerShell(parent, data) {
    const template = document.createElement("template");
    template.innerHTML = container.trim();
    const element = template.content.querySelector(".editorsChoiceContainer");
    element.id = `editorsChoice-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    element.classList.add("editorsChoiceIsLoading");
    element.setAttribute("aria-busy", "true");
    localizeBannerShell(element);
    parent.closest("#homeTab")?.classList.add("editorsChoiceHeroMode");
    parent.classList.add(EDITORS_CHOICE_ADDED_CLASS);
    parent.prepend(template.content);
    applyBannerFonts(data, element);
    applyBannerAppearance(data, element, !!data.autoplay);
    applyBannerTokens(element);
    const update = () => applyBannerGeometry(data, element);
    update();
    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    const header = document.querySelector(".skinHeader");
    const observer = header && typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (observer) observer.observe(header);
    pendingBanners.set(element, () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", update);
        window.visualViewport?.removeEventListener("resize", update);
        observer?.disconnect();
        pendingBanners.delete(element);
    });
    return element;
}

function finishBannerLoading(element) {
    element.classList.remove("editorsChoiceIsLoading");
    element.setAttribute("aria-busy", "false");
}

function showBannerMessage(element, text, retry) {
    finishBannerLoading(element);
    element.classList.add("editorsChoiceMessage");
    const message = document.createElement("div");
    message.className = "editorsChoiceMessageText";
    message.setAttribute("role", "status");
    const label = document.createElement("p");
    label.textContent = text;
    message.append(label);
    if (retry) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "emby-button raised";
        button.textContent = getLocalizedString("retry");
        button.addEventListener("click", retry, { once: true });
        message.append(button);
    }
    element.querySelector(".splide").append(message);
}

async function waitForBannerClient() {
    const deadline = Date.now() + 15000;
    while (!window.ApiClient?.fetch || typeof window.$ !== "function") {
        if (Date.now() >= deadline) throw new Error("Jellyfin client did not become ready.");
        await new Promise(resolve => setTimeout(resolve, 50));
    }
}

function bannerPresentation(data, element) {
    return (slider) => {
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const header = document.querySelector(".skinHeader");
        let headerObserver;
        let layoutFrame;
        const customDuration = bannerNumber(data.transitionDurationMs, 0, 0, 3000);
        function update() {
            const height = applyBannerGeometry(data, element);
            element.classList.toggle("editorsChoiceNoBackgroundMotion", data.enableBackgroundMotion === false || motion.matches);
            element.classList.toggle("editorsChoiceInstant", data.transitionEffect === "instant" || motion.matches);
            if (slider.options.height !== `${height}px`) slider.options = { height: `${height}px` };
            const speed = data.transitionEffect === "instant" || motion.matches ? 0 : customDuration || 650;
            if (slider.options.speed !== speed) slider.options = { speed };
            if (motion.matches) {
                slider.Components.Autoplay?.pause();
                pauseThemeVideos(element);
            }
        }
        return {
            mount() {
                slider.on("mounted", () => {
                    update();
                    // The home container's layout class is applied after mount.
                    layoutFrame = window.requestAnimationFrame(update);
                });
                window.addEventListener("resize", update);
                window.visualViewport?.addEventListener("resize", update);
                motion.addEventListener("change", update);
                if (header && typeof ResizeObserver !== "undefined") {
                    headerObserver = new ResizeObserver(update);
                    headerObserver.observe(header);
                }
            },
            destroy() {
                window.removeEventListener("resize", update);
                window.visualViewport?.removeEventListener("resize", update);
                motion.removeEventListener("change", update);
                headerObserver?.disconnect();
                window.cancelAnimationFrame(layoutFrame);
                pauseThemeVideos(element);
                bannerSliders.delete(element);
            },
        };
    };
}

// Splide ships with the plugin and is served next to this script, so the banner needs
// no third-party CDN. Captured now: currentScript is only set while the script first runs.
const editorsChoiceScriptUrl = document.currentScript?.src || "";

async function splideUrl(file) {
    if (editorsChoiceScriptUrl) return new URL(file, editorsChoiceScriptUrl).href;
    // An inline copy of this script has no URL; ask Jellyfin's client for the server address.
    await waitForBannerClient();
    return ApiClient.getUrl("EditorsChoice/" + file);
}

let splideLoadPromise;
function ensureSplideLoaded() {
    if (window.Splide) return Promise.resolve();
    if (splideLoadPromise) return splideLoadPromise;

    splideLoadPromise = Promise.all([splideUrl("splide.min.css"), splideUrl("splide.min.js")]).then(([styleUrl, scriptUrl]) => {
        if (!document.querySelector('link[data-editorschoice-splide="1"]')) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = styleUrl;
            link.dataset.editorschoiceSplide = "1";
            link.addEventListener("error", () => link.remove(), { once: true });
            document.head.appendChild(link);
        }
        return new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = scriptUrl;
            script.dataset.editorschoiceSplide = "1";
            let timer;
            const finish = (error) => {
                clearTimeout(timer);
                script.onload = script.onerror = null;
                if (error) {
                    script.remove();
                    reject(error);
                } else resolve();
            };
            script.onload = () => finish(window.Splide ? null : new Error("Carousel did not initialize."));
            script.onerror = () => finish(new Error("Carousel could not be downloaded."));
            timer = setTimeout(() => finish(new Error("Carousel download timed out.")), 15000);
            document.head.appendChild(script);
        });
    }).catch(error => {
        splideLoadPromise = null;
        throw error;
    });
    return splideLoadPromise;
}

/* ===== Render ===== */
// A custom focus point overrides the position classes with an inline style.
function backdropFocusStyle(data) {
    if (data.heroBackdropPosition !== "custom") return "";
    const x = bannerNumber(data.heroBackdropFocusX, 50, 0, 100);
    const y = bannerNumber(data.heroBackdropFocusY, 50, 0, 100);
    return ` style="background-position:${x}% ${y}%"`;
}

function renderHeroSlide(item, data) {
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
    const backdropType = ["Thumb", "Primary"].includes(item.backdrop_type) ? item.backdrop_type : "Backdrop";
    const backdropUrl = `../Items/${item.id}/Images/${backdropType}/0${backdropSize}`;
    const extraClass = data.heroBackdropPosition === "center" ? "editorsChoiceBackdropCenter" :
        data.heroBackdropPosition === "top" ? "editorsChoiceBackdropTop" :
        data.heroBackdropPosition === "bottom" ? "editorsChoiceBackdropBottom" : "";

    return `<article class="${bannerClass}">${buildBlurhash(item.backdrop_blurhash, data)}<div class="editorsChoiceBackdrop ${extraClass}"${backdropFocusStyle(data)} data-backdrop-url="${escapeHtml(backdropUrl)}"></div>${themeVideo}<div class="editorsChoiceDimming" aria-hidden="true"></div><div class="${contentClass}">${poster}<div class="${infoClass}"><div class="editorsChoiceContentMain">${logoOrTitle}${tagline}${metadata}${overview}</div>${actions}</div></div></article>`;
}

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

// Lets the browser fetch a neighbouring slide's lazy poster and logo early.
function preloadSlideImages(slides, index) {
    if (!slides.length) return;
    const slide = slides[((index % slides.length) + slides.length) % slides.length];
    for (const image of slide.querySelectorAll('img[loading="lazy"]')) image.loading = "eager";
}

// Loop mode also marks the off-screen clone of the current slide as active.
const ACTIVE_SLIDE_SELECTOR = ".splide__slide.is-active:not(.splide__slide--clone)";

// Only the current slide's controls can take focus, so Tab and TV spatial
// navigation never land on buttons in off-screen slides or Splide's clones.
function updateSlideInertness(list) {
    for (const slide of list.querySelectorAll(".splide__slide")) {
        slide.toggleAttribute("inert", !slide.matches(ACTIVE_SLIDE_SELECTOR));
    }
}

const bannerKeyDirections = {
    ArrowLeft: -1, Left: -1, MediaTrackPrevious: -1, MediaRewind: -1,
    ArrowRight: 1, Right: 1, MediaTrackNext: 1, MediaFastForward: 1,
};

// Keyboard and TV remote navigation. Left/Right move between a slide's buttons
// and change slides at either end, like a TV home screen. Keys handled here stop
// propagating so Jellyfin's spatial navigation does not also move focus away.
function bindBannerKeyboard(containerElem, slider) {
    let focusAfterMove = null;

    const focusableIn = (slide) => Array.from(slide?.querySelectorAll(
        ".editorsChoicePosterButton, .editorsChoiceItemActions .emby-button, .editorsChoiceOpeningAction, .editorsChoiceThemeVideoToggle"
    ) || []).filter((element) => element.offsetParent !== null && !element.disabled);

    containerElem.addEventListener("keydown", (event) => {
        const direction = bannerKeyDirections[event.key];
        if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || slider.length <= 1) return;

        const activeSlide = event.target.closest?.(ACTIVE_SLIDE_SELECTOR);
        if (!activeSlide) return;

        const buttons = focusableIn(activeSlide);
        const position = buttons.indexOf(document.activeElement);
        const isMediaKey = event.key.startsWith("Media");
        if (!isMediaKey && position >= 0) {
            const target = buttons[position + direction];
            if (target) {
                event.preventDefault();
                event.stopPropagation();
                target.focus();
                return;
            }
        }

        event.preventDefault();
        event.stopPropagation();
        // Moving right lands on the first button, moving left on the last.
        focusAfterMove = direction > 0 ? "first" : "last";
        slider.go(direction > 0 ? ">" : "<");
    });

    slider.on("moved", () => {
        if (!focusAfterMove) return;
        const edge = focusAfterMove;
        focusAfterMove = null;
        // Splide marks the new slide active (and updateSlideInertness un-inerts it)
        // after this listener runs, so wait a frame before moving focus.
        window.requestAnimationFrame(() => {
            if (!containerElem.contains(document.activeElement) && document.activeElement !== document.body) return;
            const buttons = focusableIn(containerElem.querySelector(ACTIVE_SLIDE_SELECTOR));
            const target = edge === "first" ? buttons[0] : buttons[buttons.length - 1];
            target?.focus({ preventScroll: true });
        });
    });
}

function renderOpeningMessage(slide, data) {
    const backdropSize = buildBannerSizeParam(data.reduceImageSizes);
    const backdropUrl = slide.backgroundType === "media" && slide.backgroundItemId
        ? `../Items/${escapeHtml(slide.backgroundItemId)}/Images/Backdrop/0${backdropSize}`
        : slide.backgroundType === "url" && slide.backgroundUrl
            ? slide.backgroundUrl
            : "";
    const backgroundClass = backdropUrl ? "" : " editorsChoiceOpeningSlide--gradient";
    const alignment = ["center", "right"].includes(slide.alignment) ? slide.alignment : "left";
    const extraClass = data.heroBackdropPosition === "top" ? "editorsChoiceBackdropTop"
        : data.heroBackdropPosition === "bottom" ? "editorsChoiceBackdropBottom"
            : "editorsChoiceBackdropCenter";
    const actions = renderOpeningActions(slide.actions);
    const infoClass = `editorsChoiceInfo${actions ? " editorsChoiceInfo--withAction" : ""}`;
    const body = slide.bodyHtml ? `<div class="editorsChoiceItemOverview">${slide.bodyHtml}</div>` : "";

    return `<article class="editorsChoiceItemBanner editorsChoiceOpeningSlide editorsChoiceOpeningSlide--${alignment}${backgroundClass} splide__slide">${slide.backgroundType === "media" ? buildBlurhash(slide.backgroundBlurhash, data) : ""}<div class="editorsChoiceBackdrop ${extraClass}"${backdropFocusStyle(data)} data-backdrop-url="${escapeHtml(backdropUrl)}"></div><div class="editorsChoiceDimming" aria-hidden="true"></div><div class="editorsChoiceContent"><div class="${infoClass}"><div class="editorsChoiceContentMain"><div class="editorsChoiceItemMetadata" role="list"><span role="listitem" class="editorsChoiceMetadataItem">${escapeHtml(slide.eyebrow || getLocalizedString("welcome"))}</span></div><h1 class="editorsChoiceItemTitle">${escapeHtml(slide.title || getLocalizedString("welcome"))}</h1>${body}</div>${actions}</div></div></article>`;
}

/* ===== Main setup ===== */
async function setup() {
    console.log("Attempting creation of editors choice slider.");

    // Claim each container synchronously. setup() can be scheduled again while
    // Splide is loading, so waiting before setting this marker can render the
    // same slider multiple times.
    const containers = Array.from(document.querySelectorAll(HOME_CONTAINER_SELECTOR)).filter((element) => {
        if (initializingContainers.has(element)) return false;
        if (element.querySelector(":scope > .editorsChoiceContainer")) {
            initializedContainers.add(element);
            element.classList.add(EDITORS_CHOICE_ADDED_CLASS);
            return false;
        }

        if (initializingContainers.has(element) || initializedContainers.has(element)) return false;
        if (element.classList.contains(EDITORS_CHOICE_LOADING_CLASS)) return false;

        initializingContainers.add(element);
        element.classList.add(EDITORS_CHOICE_LOADING_CLASS);
        return true;
    });
    if (!containers.length) return;

    const bootstrap = typeof editorsChoiceBootstrap === "object" ? editorsChoiceBootstrap : { bannerHeight: 360, bannerHeightMode: "preset" };
    const shells = new Map();
    for (const elem of containers) {
        if (bootstrap.hideOnTvLayout && document.documentElement.classList.contains("layout-tv")) {
            initializedContainers.add(elem);
            initializingContainers.delete(elem);
            elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            continue;
        }
        shells.set(elem, createBannerShell(elem, bootstrap));
    }

    for (const elem of containers) {
        if (!elem.isConnected || !elem.matches(HOME_CONTAINER_SELECTOR)) {
            initializingContainers.delete(elem);
            elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            continue;
        }

        console.log("Fetching favourites data from API...");
        const containerElem = shells.get(elem);
        if (!containerElem) continue;
        const retry = () => {
            pendingBanners.get(containerElem)?.();
            containerElem.remove();
            initializedContainers.delete(elem);
            initializingContainers.delete(elem);
            elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            setup();
        };

        Promise.all([ensureSplideLoaded(), waitForBannerClient()])
            .then(() => ApiClient.fetch({ url: ApiClient.getUrl("/EditorsChoice/favourites"), type: "GET" }))
            .then((response) => response.json())
            .then((data) => {
                currentUserIsEditor = data.isEditor === true;
                if (!elem.isConnected || !elem.matches(HOME_CONTAINER_SELECTOR)) return;

                if (data.hideOnTvLayout && document.documentElement.classList.contains("layout-tv")) {
                    pendingBanners.get(containerElem)?.();
                    containerElem.remove();
                    initializedContainers.add(elem);
                    elem.classList.add(EDITORS_CHOICE_ADDED_CLASS);
                    return;
                }

                const favourites = Array.isArray(data.favourites) ? data.favourites : [];
                const openingSlide = data.openingSlide && typeof data.openingSlide === "object"
                    ? data.openingSlide : null;
                const slides = [];
                if (openingSlide?.type === "message") {
                    slides.push({ type: "message", value: openingSlide });
                } else if (openingSlide?.type === "media" && openingSlide.item) {
                    slides.push({ type: "media", value: openingSlide.item });
                }
                if (!openingSlide || openingSlide.continueToSelection !== false) {
                    const openingMediaId = openingSlide?.type === "media" ? openingSlide.item?.id : null;
                    for (const item of favourites) {
                        if (item?.id !== openingMediaId) slides.push({ type: "media", value: item });
                    }
                }
                const containerId = containerElem.id;
                const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                const autoplayEnabled = !!data.autoplay && !prefersReducedMotion && slides.length > 1;
                applyBannerFonts(data, containerElem);
                applyBannerAppearance(data, containerElem, autoplayEnabled);
                applyBannerGeometry(data, containerElem);
                containerElem.querySelector(".editorsChoiceCustomCss")?.remove();
                if (typeof data.heroCustomCss === "string" && data.heroCustomCss.trim()) {
                    const customCss = document.createElement("style");
                    customCss.className = "editorsChoiceCustomCss";
                    // Nesting scopes the administrator's selectors to this banner, and the
                    // ID lets them override the plugin's own rules.
                    customCss.textContent = `#${containerId} {\n${data.heroCustomCss}\n}`;
                    containerElem.append(customCss);
                }
                applyBannerTokens(containerElem);

                containerElem.classList.add(`editorsChoiceHeight-${data.bannerHeight}`);
                containerElem.style.setProperty("--ec-dimming", data.enableBackgroundDimming
                    ? bannerNumber(data.backgroundDimmingPercent, 30, 0, 100) / 100 : 0);
                const $containerElem = $(containerElem);
                if (!slides.length) {
                    showBannerMessage(containerElem, getLocalizedString("noFeaturedItems"));
                    initializedContainers.add(elem);
                    return;
                }

                // TV focus workaround for layouts where the arrows are still focusable.
                let focusResolved = false;
                containerElem.querySelectorAll(".emby-scrollbuttons button").forEach((button) => {
                    button.addEventListener("focus", () => {
                        if (focusResolved || !document.documentElement.classList.contains("layout-tv")) return;
                        document.querySelector('[is="emby-tabs"] .emby-button')?.focus();
                        focusResolved = true;
                    });
                });

                const homeTab = elem.closest("#homeTab");
                if (homeTab) homeTab.classList.add("editorsChoiceHeroMode");

                const list = containerElem.querySelector(".editorsChoiceItemsContainer");
                const $list = $(list);

                for (const slide of slides) {
                    const html = slide.type === "message"
                        ? renderOpeningMessage(slide.value, data)
                        : renderHeroSlide(slide.value, data);
                    list.insertAdjacentHTML("beforeend", html);
                }
                // Splide keeps an existing aria-label, so screen readers hear "2 of 5: Title".
                Array.from(list.children).forEach((slideElement, index) => {
                    const slide = slides[index];
                    const title = slide.type === "message" ? slide.value.title || getLocalizedString("welcome") : slide.value.name;
                    const position = getLocalizedString("slideLabel", index + 1, slides.length);
                    slideElement.setAttribute("aria-label", title ? `${position}: ${title}` : position);
                });
                applyBlurhashPlaceholders(list);

                $list.find(".editorsChoiceItemOverview a")
                    .attr("target", "_blank")
                    .attr("rel", "noopener noreferrer");

                $containerElem.on("click", ".splide__pagination, .editorsChoiceMobilePagination", function (event) {
                    event.stopPropagation();
                });

                // Toggle slider controls independently from their behaviour.
                const playPauseBtn = containerElem.querySelector(".editorsChoicePlayPause");
                if (playPauseBtn) playPauseBtn.style.display = autoplayEnabled && data.showAutoplayButton ? "" : "none";
                containerElem.querySelectorAll(".splide__arrow, .editorsChoiceMobilePageButton").forEach((arrow) => {
                    arrow.style.display = data.showNavigationArrows ? "" : "none";
                });

                const effect = bannerTransitionEffects.includes(data.transitionEffect) ? data.transitionEffect : "loop";
                const customTransition = !["loop", "fade"].includes(effect);
                const slider = new Splide(`#${containerId} .splide`, {
                    type: effect === "loop" ? "loop" : "fade",
                    autoplay: autoplayEnabled,
                    arrows: !!data.showNavigationArrows,
                    rewind: true,
                    interval: data.autoplayInterval,
                    pauseOnHover: data.pauseOnHover !== false,
                    pauseOnFocus: true,
                    pagination: ["dots", "bars"].includes(bannerIndicatorStyle(data, autoplayEnabled)),
                    // bindBannerKeyboard handles arrows only while focus is in the banner;
                    // Splide's global handler would also fire during TV page navigation.
                    keyboard: false,
                    label: getLocalizedString("featuredContent"),
                    i18n: {
                        prev: getLocalizedString("previousItem"),
                        next: getLocalizedString("nextItem"),
                        first: getLocalizedString("previousItem"),
                        last: getLocalizedString("nextItem"),
                        slideX: getLocalizedString("goToSlide", "%s"),
                        pageX: getLocalizedString("goToSlide", "%s"),
                        play: getLocalizedString("startAutoplay"),
                        pause: getLocalizedString("pauseAutoplay"),
                        carousel: getLocalizedString("carousel"),
                        select: getLocalizedString("selectSlide"),
                        slide: getLocalizedString("slide"),
                        slideLabel: getLocalizedString("slideLabel", "%s", "%s"),
                    },
                    waitForTransition: true,
                    speed: effect === "instant" || prefersReducedMotion ? 0 : bannerNumber(data.transitionDurationMs, 0, 0, 3000) || 650,
                    easing: bannerEasing(data),
                    height: `${bannerHeightPixels(data, window.innerWidth < 768, window.visualViewport?.height || window.innerHeight, document.querySelector(".skinHeader")?.getBoundingClientRect().height || 0)}px`,
                });

                const updateMobilePagination = () => {
                    $containerElem.find(".editorsChoiceMobilePageCurrent").text(slider.index + 1);
                    $containerElem.find(".editorsChoiceMobilePageTotal").text(slider.length);
                };

                const getOriginalSlides = () => Array.from($list[0].children)
                    .filter((slide) => !slide.classList.contains("splide__slide--clone"));

                const prepareSlideAt = (index, fetchPriority = "auto") => {
                    const slides = getOriginalSlides();
                    if (!slides.length) return Promise.resolve();
                    const normalizedIndex = ((index % slides.length) + slides.length) % slides.length;
                    const slide = slides[normalizedIndex];
                    return prepareHeroBackdrop($containerElem, slide, fetchPriority);
                };

                const themeVideoDelay = bannerNumber(data.themeVideoStartDelaySeconds, 0, 0, 10) * 1000;
                const activateThemeVideoAt = async (index) => {
                    if (data.enableThemeVideos === false) return;
                    if ($containerElem.hasClass("editorsChoiceThemeVideoHidden")) {
                        pauseThemeVideos($containerElem[0]);
                        return;
                    }
                    const slides = getOriginalSlides();
                    if (!slides.length) return;
                    const normalizedIndex = ((index % slides.length) + slides.length) % slides.length;
                    const originalSlide = slides[normalizedIndex];
                    const originalVideo = originalSlide.querySelector(".editorsChoiceThemeVideoPlayer");
                    pauseThemeVideos($containerElem[0]);
                    if (!originalVideo) return;

                    const themeVideoId = originalVideo.dataset.themeVideoId;
                    const activeSlide = Array.from($list[0].children).find((candidate) => {
                        const candidateVideo = candidate.querySelector(".editorsChoiceThemeVideoPlayer");
                        return candidate.classList.contains("is-active")
                            && candidateVideo?.dataset.themeVideoId === themeVideoId;
                    });
                    const videoSlide = activeSlide || originalSlide;
                    if (themeVideoDelay) {
                        // Load during the delay so playback starts promptly afterwards.
                        prepareThemeVideo(videoSlide, false).catch(() => {});
                        await new Promise((resolve) => setTimeout(resolve, themeVideoDelay));
                        if (slider.index !== index || !containerElem.isConnected
                            || $containerElem.hasClass("editorsChoiceThemeVideoHidden")) return;
                    }
                    return prepareThemeVideo(videoSlide, true);
                };

                // Warm both neighbours so either direction lands on loaded artwork.
                const preloadFollowingSlide = () => {
                    if (slider.length <= 1) return;
                    const neighbours = slider.length > 2 ? [slider.index + 1, slider.index - 1] : [slider.index + 1];
                    for (const index of neighbours) {
                        preloadSlideImages(getOriginalSlides(), index);
                        prepareSlideAt(index, "low").catch((error) => {
                            console.debug("Editors Choice: neighbouring hero media preload unavailable.", error);
                        });
                    }
                };

                slider.on("mounted", () => {
                    updateMobilePagination();
                    $containerElem.toggleClass("editorsChoiceSingleSlide", slider.length <= 1);
                    updateSlideInertness(list);
                    // The blurred preview can replace the skeleton while the artwork downloads.
                    if (list.querySelector(".splide__slide.is-active .editorsChoiceBlurhash")) finishBannerLoading(containerElem);

                    {
                        prepareSlideAt(slider.index, "high")
                            .catch((error) => {
                                console.warn("Editors Choice: initial hero media preparation failed.", error);
                            })
                            .then(() => {
                                finishBannerLoading(containerElem);
                                return Promise.resolve().then(() => activateThemeVideoAt(slider.index));
                            })
                            .catch((error) => {
                                console.debug("Editors Choice: theme video activation unavailable.", error);
                            });
                        preloadFollowingSlide();
                    }
                });

                slider.on("active", () => updateSlideInertness(list));

                slider.on("move", (newIndex) => {
                    pauseThemeVideos($containerElem[0]);
                    prepareSlideAt(newIndex, "high").catch((error) => {
                        console.debug("Editors Choice: hero media preparation unavailable.", error);
                    });
                });

                slider.on("moved", () => {
                    updateMobilePagination();
                    const activeIndex = slider.index;
                    prepareSlideAt(activeIndex, "high")
                        .then(() => {
                            if (slider.index !== activeIndex) return;
                            return activateThemeVideoAt(activeIndex);
                        })
                        .catch((error) => {
                            console.debug("Editors Choice: theme video activation unavailable.", error);
                        });
                    preloadFollowingSlide();
                });

                $containerElem.on("click", ".editorsChoiceMobilePagePrev", function (event) {
                    event.preventDefault();
                    event.stopPropagation();
                    slider.go("<");
                });

                $containerElem.on("click", ".editorsChoiceMobilePageNext", function (event) {
                    event.preventDefault();
                    event.stopPropagation();
                    slider.go(">");
                });

                $containerElem.on("click", ".editorsChoiceThemeVideoToggle", function (event) {
                    event.preventDefault();
                    event.stopPropagation();

                    const hidden = !$containerElem.hasClass("editorsChoiceThemeVideoHidden");
                    $containerElem.toggleClass("editorsChoiceThemeVideoHidden", hidden);
                    const toggleLabel = getLocalizedString(hidden ? "showThemeVideo" : "hideThemeVideo");
                    $containerElem.find(".editorsChoiceThemeVideoToggle")
                        .attr("aria-label", toggleLabel)
                        .attr("title", toggleLabel)
                        .attr("aria-pressed", hidden ? "true" : "false")
                        .find(".material-icons")
                        .toggleClass("videocam_off", !hidden)
                        .toggleClass("videocam", hidden);

                    if (hidden) {
                        pauseThemeVideos($containerElem[0]);
                    } else {
                        activateThemeVideoAt(slider.index).catch((error) => {
                            console.debug("Editors Choice: theme video activation unavailable.", error);
                        });
                    }
                });

                bindBannerKeyboard(containerElem, slider);

                pendingBanners.get(containerElem)?.();
                slider.mount({ Presentation: bannerPresentation(data, containerElem) }, customTransition ? bannerTransition(effect) : undefined);
                bannerSliders.set(containerElem, slider);
                // Remote users change slides with Left/Right; keep spatial navigation on the
                // slide's buttons rather than the tiny indicator buttons.
                if (document.documentElement.classList.contains("layout-tv")) {
                    containerElem.querySelector(".splide__pagination")?.setAttribute("inert", "");
                }

                initializedContainers.add(elem);
                elem.classList.add(EDITORS_CHOICE_ADDED_CLASS);
            })
            .catch((e) => {
                if (!containerElem.isConnected) return;
                showBannerMessage(containerElem, getLocalizedString("loadFailed"), retry);
                initializedContainers.delete(elem);
                elem.classList.remove(EDITORS_CHOICE_ADDED_CLASS);
                console.warn("Editors Choice: failed to fetch/render.", e);
            })
            .finally(() => {
                initializingContainers.delete(elem);
                elem.classList.remove(EDITORS_CHOICE_LOADING_CLASS);
            });
    }
}

let setupScheduled = false;

function scheduleSetup() {
    if (setupScheduled) return;

    setupScheduled = true;
    window.requestAnimationFrame(() => {
        setupScheduled = false;
        setup();
    });
}

function nodeContainsHomeContainer(node) {
    if (!(node instanceof Element)) return false;

    return node.matches(HOME_CONTAINER_SELECTOR)
        || !!node.querySelector(HOME_CONTAINER_SELECTOR)
        || !!node.closest(HOME_CONTAINER_SELECTOR);
}

function initializeEditorsChoice() {
    // Jellyfin 12 mounts the legacy home tab as a nested React subtree. Observe
    // the React root when available and fall back to body for older web clients.
    const target = document.getElementById("reactRoot") || document.body;
    if (!target) {
        console.warn("Editors Choice: page root not found.");
        return;
    }

    const observer = new MutationObserver((mutations) => {
        for (const [element, cleanup] of pendingBanners) {
            if (!element.isConnected) cleanup();
        }
        for (const [element, slider] of bannerSliders) {
            if (!element.isConnected) slider.destroy(true);
        }
        for (const mutation of mutations) {
            if (mutation.type === "attributes") {
                const element = mutation.target;
                if (element instanceof Element && element.matches("#indexPage, #homeTab")) {
                    scheduleSetup();
                    return;
                }
            }

            for (const node of mutation.addedNodes) {
                if (nodeContainsHomeContainer(node)) {
                    scheduleSetup();
                    return;
                }
            }
        }
    });

    observer.observe(target, {
        attributes: true,
        attributeFilter: ["class"],
        childList: true,
        subtree: true,
    });

    // Reserve space immediately when the home page is already present.
    setup();

    // Remind user that their favourites will be public when they add a new favourite.
    document.body.addEventListener("click", (event) => {
        const ratingButton = event.target.closest?.('[is="emby-ratingbutton"]');
        if (!ratingButton || ratingButton.classList.contains("ratingbutton-withrating")) return;

        // Plugin configuration is admin-only; the banner response says whether this user is the editor.
        if (currentUserIsEditor) Dashboard.confirm(getLocalizedString("editorNotice"));
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeEditorsChoice, { once: true });
} else {
    initializeEditorsChoice();
}
