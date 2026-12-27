// The Jellyfin web client globals the settings page uses, typed for the calls it makes.

interface JellyfinItem {
    Id: string;
    Name: string;
    Type?: string;
    CollectionType?: string;
    ProductionYear?: number;
    Taglines?: string[];
    CommunityRating?: number;
    CriticRating?: number;
    RunTimeTicks?: number;
    OfficialRating?: string;
    Genres?: string[];
    Overview?: string;
    BackdropImageTags?: string[];
    ImageTags?: Record<string, string>;
}

interface JellyfinItemsResult {
    Items?: JellyfinItem[];
}

interface JellyfinUser {
    Id: string;
    Name: string;
    Policy?: { IsDisabled?: boolean };
}

interface JellyfinParentalRating {
    Name: string;
    RatingScore?: { score: number; subScore?: number | null } | null;
}

interface JellyfinApiClient {
    fetch(request: { type: string; dataType: string; url: string }): Promise<unknown>;
    getUrl(path: string, params?: Record<string, string | number | undefined>): string;
    serverId?(): string;
    getCurrentUserId(): string;
    getItems(userId?: string, query?: Record<string, string | number | boolean>): Promise<JellyfinItemsResult>;
    getUsers(): Promise<JellyfinUser[]>;
    getParentalRatings(): Promise<JellyfinParentalRating[]>;
    getPluginConfiguration(pluginId: string): Promise<import("./types.js").PluginConfiguration>;
    updatePluginConfiguration(pluginId: string, configuration: import("./types.js").PluginConfiguration): Promise<unknown>;
}

interface JellyfinDashboard {
    alert(message: string): void;
    showLoadingMsg(): void;
    hideLoadingMsg(): void;
    processPluginConfigurationUpdateResult(result: unknown): void;
}

declare var ApiClient: JellyfinApiClient;
declare var Dashboard: JellyfinDashboard;

