// @ts-check
// Built-in sample titles for the live preview.
import { t } from "./i18n.js";
import { escapeHtml } from "./util.js";

/** @param {string} text */
function textLogo(text) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 150"><text x="0" y="118" textLength="600" lengthAdjust="spacingAndGlyphs" font-family="Impact, 'Arial Narrow', sans-serif" font-size="128" fill="#fff">${escapeHtml(text.toUpperCase())}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// Used when the library has no titles with backdrops (or before they load).
// Built when shown so the sample text follows the page language.
/** @returns {import("./types.js").PreviewItem[]} */
export function fallbackPreviewItems() {
    return [
        {
            name: "Salt & Signal",
            tagline: t("Every lighthouse keeps a secret."),
            type: "Movie",
            rating: 7.8,
            critic: 82,
            year: 2024,
            runtimeMinutes: 131,
            official: "PG-13",
            genres: [t("Drama"), t("Mystery"), t("Thriller")],
            description: t("When the keeper of a remote northern lighthouse vanishes during a winter storm, his estranged daughter returns to the island and finds the station still transmitting a signal no one can trace."),
            scene: "radial-gradient(circle at 68% 44%, #ffd89a 0 2.5%, #f39a4e 6%, rgba(240,120,70,.35) 16%, transparent 30%), linear-gradient(180deg, #16223a 0%, #3b3552 26%, #b05a4c 44%, #f0a15b 50%, #1b3b46 50.6%, #10262f 70%, #081419 100%)",
            logoUrl: textLogo("Salt & Signal"),
        },
        {
            name: "Low Orbit",
            tagline: t("Six crew. One window home."),
            type: "Series",
            rating: 8.4,
            critic: 91,
            year: 2025,
            episodes: 10,
            official: "TV-14",
            genres: [t("Science Fiction"), t("Drama")],
            description: t("A maintenance crew aboard an ageing research station has ninety days to keep it in orbit after the agency that built it quietly stops answering their calls."),
            scene: "radial-gradient(circle at 76% 72%, #9cc6ff 0 16%, #3a67c4 22%, #1b2f66 25%, transparent 25.4%), radial-gradient(circle at 20% 20%, #fff 0 .15%, transparent .4%), radial-gradient(circle at 42% 12%, #fff 0 .12%, transparent .35%), linear-gradient(160deg, #04060d 0%, #0b1330 60%, #1a2448 100%)",
            logoUrl: textLogo("Low Orbit"),
            resume: { season: 1, episode: 4, percent: 62, remainingMinutes: 23 },
        },
    ];
}
