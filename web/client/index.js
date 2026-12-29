// @ts-check
// Entry point: watches for Jellyfin's home page and adds the banner to it.
import { scheduleSetup, setup } from "./setup.js";
import { HOME_CONTAINER_SELECTOR, bannerSliders, currentUser, pendingBanners } from "./state.js";
import { getLocalizedString } from "./strings.js";

/**
 * @param {Node} node
 * @returns {boolean} Whether the node is, contains, or is inside a home sections container.
 */
function nodeContainsHomeContainer(node) {
    if (!(node instanceof Element)) return false;

    return node.matches(HOME_CONTAINER_SELECTOR)
        || !!node.querySelector(HOME_CONTAINER_SELECTOR)
        || !!node.closest(HOME_CONTAINER_SELECTOR);
}

/** Adds the banner now if the home page is showing, and whenever it appears later. */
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
        const ratingButton = /** @type {Partial<Element>} */ (event.target).closest?.('[is="emby-ratingbutton"]');
        if (!ratingButton || ratingButton.classList.contains("ratingbutton-withrating")) return;

        // Plugin configuration is admin-only; the banner response says whether this user is the editor.
        if (currentUser.isEditor) Dashboard.confirm(getLocalizedString("editorNotice"));
    });
}

// The page can end up with two script tags, such as a manual one next to an injected one.
// Only the first copy may watch the page and listen for clicks.
if (!window.editorsChoiceLoaded) {
    window.editorsChoiceLoaded = true;
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeEditorsChoice, { once: true });
    } else {
        initializeEditorsChoice();
    }
}
