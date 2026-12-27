// @ts-check
// The plugin's ID and the server data the settings page reuses between visits.

export const pluginId = "70bb2ec1-f19e-46b5-b49a-942e6b96ebae";
const referenceCacheTtlMs = 5 * 60 * 1000;
const referenceCache = {
    expiresAt: 0,
    serverId: /** @type {string | null} */ (null),
    requests: /** @type {Map<string, Promise<unknown>>} */ (new Map()),
};

/**
 * @template T
 * @param {JellyfinApiClient} ApiClient
 * @param {string} key
 * @param {() => T | Promise<T>} loader
 * @returns {Promise<T>}
 */
export function getCachedReference(ApiClient, key, loader) {
    const serverId = typeof ApiClient.serverId === "function" ? ApiClient.serverId() : "default";
    const now = Date.now();

    if (referenceCache.serverId !== serverId || referenceCache.expiresAt <= now) {
        referenceCache.serverId = serverId;
        referenceCache.expiresAt = now + referenceCacheTtlMs;
        referenceCache.requests.clear();
    }

    if (!referenceCache.requests.has(key)) {
        const request = Promise.resolve()
            .then(loader)
            .catch((error) => {
                referenceCache.requests.delete(key);
                throw error;
            });
        referenceCache.requests.set(key, request);
    }

    return /** @type {Promise<T>} */ (referenceCache.requests.get(key));
}

/**
 * ApiClient.fetch resolves to a Response, or to the parsed JSON when it parsed it already.
 * Either way the result is unchecked JSON from the server, so callers state its type.
 * @param {any} response
 * @returns {Promise<any>}
 */
export async function parseFetchResponse(response) {
    return response && typeof response.json === "function" ? response.json() : response;
}
