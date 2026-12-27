// @ts-check
// Shared selectors and registries of the banners on the page.

export const HOME_CONTAINER_SELECTOR = "#indexPage:not(.hide) #homeTab.is-active .homeSectionsContainer";
export const EDITORS_CHOICE_ADDED_CLASS = "editorsChoiceAdded";
export const EDITORS_CHOICE_LOADING_CLASS = "editorsChoiceLoading";
/** Home containers whose banner is being created. */
export const initializingContainers = /** @type {WeakSet<Element>} */ (new WeakSet());
// Set from each banner response; read by the favourite button reminder.
export const currentUser = { isEditor: false };
/** Home containers that already have a banner, or should not get one. */
export const initializedContainers = /** @type {WeakSet<Element>} */ (new WeakSet());

/** Mounted sliders by banner element; destroyed once the banner leaves the page. */
export const bannerSliders = /** @type {Map<HTMLElement, SplideInstance>} */ (new Map());

/** Cleanup for banner shells that are still waiting for their slider, by banner element. */
export const pendingBanners = /** @type {Map<HTMLElement, () => void>} */ (new Map());
