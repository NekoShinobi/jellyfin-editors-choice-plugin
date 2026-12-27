// @ts-check
// Tabs, and the sticky tab bar, preview and save bar that stay clear of Jellyfin's header.

const previewTabs = new Set(["opening", "layout", "style", "motion"]);
const tabStorageKey = "editorsChoiceSettingsTab";

/** @param {import("./types.js").Page} page */
export function createTabs(page) {
    const { view, form, field, state, tabs, panels, settingsHeader, settingsLayout } = page;

    /* ===== Tabs ===== */

    function readStoredTab() {
        try {
            return sessionStorage.getItem(tabStorageKey);
        } catch {
            return null;
        }
    }

    /**
     * @param {string | null | undefined} name
     * @param {boolean} [focus]
     * @returns {void}
     */
    function selectTab(name, focus = false) {
        if (!name || !panels.some((panel) => panel.dataset.tabPanel === name)) name = "content";
        const changed = state.activeTab !== name;
        state.activeTab = name;
        for (const tab of tabs) {
            const selected = tab.dataset.tab === name;
            tab.setAttribute("aria-selected", String(selected));
            tab.tabIndex = selected ? 0 : -1;
            if (selected && focus) tab.focus();
        }
        for (const panel of panels) panel.hidden = panel.dataset.tabPanel !== name;
        const showPreview = previewTabs.has(name);
        field("BannerPreviewPanel").hidden = !showPreview;
        settingsLayout.classList.toggle("editorsChoiceSettingsLayout--withPreview", showPreview);
        try {
            sessionStorage.setItem(tabStorageKey, name);
        } catch {
            // Storage can be unavailable in private windows; the tab still works.
        }
        updateStickyLayout();
        page.updatePreview();
        // A tab selected while the header is pinned should start at its first row.
        if (changed) {
            const overlap = settingsHeader.getBoundingClientRect().bottom - settingsLayout.getBoundingClientRect().top;
            if (overlap > 0) (findScrollParent(form) || window).scrollBy({ top: -overlap, behavior: "instant" });
        }
    }

    /** @param {KeyboardEvent} event */
    function handleTabKeydown(event) {
        const index = tabs.indexOf(/** @type {HTMLElement} */ (event.currentTarget));
        const target = event.key === "ArrowRight" ? tabs[(index + 1) % tabs.length]
            : event.key === "ArrowLeft" ? tabs[(index - 1 + tabs.length) % tabs.length]
                : event.key === "Home" ? tabs[0]
                    : event.key === "End" ? tabs[tabs.length - 1]
                        : null;
        if (!target) return;
        event.preventDefault();
        selectTab(target.dataset.tab, true);
    }

    /** @param {Element} element */
    function findScrollParent(element) {
        for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
            const overflow = getComputedStyle(parent).overflowY;
            if ((overflow === "auto" || overflow === "scroll") && parent.scrollHeight > parent.clientHeight) return parent;
        }
        return null;
    }

    /** @param {Element} element */
    function findBackground(element) {
        for (let node = /** @type {Element | null} */ (element); node; node = node.parentElement) {
            const color = getComputedStyle(node).backgroundColor;
            if (color && color !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(color)) return color;
        }
        return "#101010";
    }

    // The tab bar, preview and save bar are sticky; keep them clear of Jellyfin's
    // fixed header and give them an opaque background matching the theme.
    // Fixed or sticky page chrome (Jellyfin's header bar) found by hit-testing the top
    // of the screen above the form, so it works whatever the header's class names are.
    function coveringHeaders() {
        const headers = new Set(document.querySelectorAll(".skinHeader, .MuiAppBar-positionFixed"));
        const box = form.getBoundingClientRect();
        if (!box.width) return headers;
        for (const x of [box.left + 8, box.left + box.width / 2, box.right - 8]) {
            for (const element of document.elementsFromPoint(x, 1)) {
                if (view.contains(element)) continue;
                for (let node = /** @type {Element | null} */ (element); node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
                    const position = getComputedStyle(node).position;
                    if (position !== "fixed" && position !== "sticky") continue;
                    // Skip full-screen layers such as Jellyfin's fixed backdrop container.
                    if (node.getBoundingClientRect().height < window.innerHeight * 0.4) headers.add(node);
                    break;
                }
            }
        }
        return headers;
    }

    /** @type {Set<Element>} */
    let observedHeaders = new Set();
    /** @type {number[]} */
    let layoutTimers = [];
    let layoutFrame = 0;
    const layoutObserver = typeof ResizeObserver === "function"
        ? new ResizeObserver(() => {
            window.cancelAnimationFrame(layoutFrame);
            layoutFrame = window.requestAnimationFrame(updateStickyLayout);
        })
        : null;

    const saveButton = /** @type {HTMLButtonElement} */ (form.querySelector('.editorsChoiceSaveBar [type="submit"]'));
    const discardButton = field("EditorsChoiceDiscard");
    const savePill = /** @type {HTMLElement} */ (form.querySelector(".editorsChoiceSavePill"));
    let viewShown = false;
    /** @type {IntersectionObserver | null} */
    let saveObserver = null;
    /** @type {number | undefined} */
    let footerHeight;
    let saveInView = true;

    function updateSavePill() {
        savePill.hidden = saveInView || discardButton.disabled;
    }

    // Some dashboard layouts clip the sticky bar. Measure the original button
    // against the viewport above Jellyfin's fixed playback controls.
    function observeSaveButton() {
        const footer = /** @type {HTMLElement | null} */ (document.querySelector(".appfooter"));
        if (footer) layoutObserver?.observe(footer);
        const height = footer?.offsetHeight || 0;
        if (height === footerHeight) return;
        footerHeight = height;
        view.style.setProperty("--ec-footer-height", `${height}px`);
        if (typeof IntersectionObserver !== "function") return;

        saveObserver?.disconnect();
        saveObserver = new IntersectionObserver((entries, observer) => {
            if (observer !== saveObserver) return;
            saveInView = entries[entries.length - 1].intersectionRatio >= 0.5;
            updateSavePill();
        }, { threshold: 0.5, rootMargin: `0px 0px -${height}px` });
        saveObserver.observe(saveButton);
    }

    function updateStickyLayout() {
        let top = 0;
        const headers = coveringHeaders();
        for (const header of headers) {
            const position = getComputedStyle(header).position;
            if (position === "fixed" || position === "sticky") top = Math.max(top, header.getBoundingClientRect().bottom);
        }
        // Re-measure when the header bar changes height, e.g. once its tabs render.
        for (const header of headers) {
            if (!observedHeaders.has(header)) layoutObserver?.observe(header);
        }
        observedHeaders = headers;
        const scroller = findScrollParent(form);
        const scrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
        if (scroller) top = Math.max(0, top - scrollerTop);
        view.style.setProperty("--ec-sticky-top", `${Math.round(top)}px`);
        // A sticky element whose offset exceeds its resting position is pushed down over
        // the settings below it. Pad the form so the header rests clear of Jellyfin's header.
        // The form's own padding does not move its box, so this stays stable across calls.
        const scrolled = scroller ? scroller.scrollTop : window.scrollY;
        const restingTop = form.getBoundingClientRect().top - scrollerTop + scrolled;
        view.style.setProperty("--ec-header-offset", `${Math.max(0, Math.ceil(top - restingTop))}px`);
        view.style.setProperty("--ec-tabs-height", `${settingsHeader.offsetHeight}px`);
        view.style.setProperty("--ec-settings-bg", findBackground(form));
        if (viewShown) observeSaveButton();
    }

    // Runs each time the page is shown.
    function startLayoutTracking() {
        viewShown = true;
        updateStickyLayout();
        window.addEventListener("resize", updateStickyLayout);
        // Jellyfin can still be laying out its header and this page when it is shown.
        window.requestAnimationFrame(updateStickyLayout);
        layoutTimers = [300, 1000].map((delay) => window.setTimeout(updateStickyLayout, delay));
        layoutObserver?.observe(view);
    }

    // Runs when the page is hidden.
    function stopLayoutTracking() {
        viewShown = false;
        window.removeEventListener("resize", updateStickyLayout);
        layoutTimers.forEach((timer) => window.clearTimeout(timer));
        layoutObserver?.disconnect();
        saveObserver?.disconnect();
        saveObserver = null;
        footerHeight = undefined;
        saveInView = true;
        updateSavePill();
        observedHeaders = new Set();
    }

    return { readStoredTab, selectTab, handleTabKeydown, updateStickyLayout, updateSavePill, startLayoutTracking, stopLayoutTracking };
}
