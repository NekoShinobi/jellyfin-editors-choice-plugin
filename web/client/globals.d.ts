// Globals the banner uses from Jellyfin's web client, the plugin's script endpoint,
// and the bundled Splide carousel. Only the members the banner calls are declared.

/**
 * Declared by EditorsChoiceActivityController.GetClientScript in a function around the
 * script, so it is not a real global; absent in an inline copy.
 */
declare const editorsChoiceBootstrap: BannerSettings | undefined;

interface Window {
    /** Set by the first copy of the script to run. The only global name the banner adds. */
    editorsChoiceLoaded?: boolean;
}

/** Jellyfin's API client for the signed-in server. */
declare var ApiClient: JellyfinApiClient;
/** Jellyfin's dialog helpers. */
declare var Dashboard: { confirm(text: string): unknown };
/** The jQuery copy Jellyfin's web client loads. */
declare var $: (element: Element) => JQueryLike;
/** Splide 4, loaded on demand by ensureSplideLoaded(). */
declare var Splide: SplideConstructor;

interface JellyfinApiClient {
    fetch(request: { url: string; type: string }): Promise<Response>;
    getUrl(path: string, params?: Record<string, string | number | boolean>): string;
    serverId(): string;
    accessToken(): string;
}

interface JQueryLike {
    readonly [index: number]: HTMLElement;
    on(events: string, selector: string, handler: (this: HTMLElement, event: Event) => void): JQueryLike;
    find(selector: string): JQueryLike;
    hasClass(className: string): boolean;
    toggleClass(className: string, state?: boolean): JQueryLike;
    attr(name: string, value: string): JQueryLike;
    text(value: string | number): JQueryLike;
}

interface SplideConstructor {
    new (target: string | HTMLElement, options?: SplideOptions): SplideInstance;
}

interface SplideOptions {
    type?: "slide" | "loop" | "fade";
    autoplay?: boolean;
    arrows?: boolean;
    rewind?: boolean;
    interval?: number;
    pauseOnHover?: boolean;
    pauseOnFocus?: boolean;
    pagination?: boolean;
    keyboard?: boolean;
    label?: string;
    i18n?: Record<string, string>;
    waitForTransition?: boolean;
    speed?: number;
    easing?: string;
    height?: string;
}

/** Options after Splide fills in its defaults. */
interface SplideResolvedOptions extends SplideOptions {
    speed: number;
    easing: string;
}

interface SplideState {
    is(state: number): boolean;
}

interface SplideSlide {
    readonly slide: HTMLElement;
    readonly index: number;
    style(property: string, value: string): void;
}

interface SplideComponents {
    Slides: {
        forEach(iteratee: (slide: SplideSlide) => void): void;
        getAt(index: number): SplideSlide | undefined;
    };
    Autoplay?: { pause(): void };
}

interface SplideInstance {
    readonly root: HTMLElement;
    readonly index: number;
    readonly length: number;
    readonly state: SplideState;
    readonly Components: SplideComponents;
    /** Reading returns the merged options; assigning merges the given ones. */
    get options(): SplideResolvedOptions;
    set options(options: SplideOptions);
    on(events: "move" | "moved", handler: (index: number, previous: number, destination: number) => void): SplideInstance;
    on(events: string, handler: () => void): SplideInstance;
    go(control: number | string): void;
    mount(extensions?: Record<string, SplideComponentFactory>, transition?: SplideComponentFactory): SplideInstance;
    destroy(completely?: boolean): void;
}

/** A Splide extension or transition: called with the slider when it mounts. */
type SplideComponentFactory = (slider: SplideInstance, components: SplideComponents) => SplideComponent;

interface SplideComponent {
    mount?(): void;
    destroy?(completely?: boolean): void;
    /** Transition components only. */
    start?(index: number, done: () => void): void;
    cancel?(): void;
}
