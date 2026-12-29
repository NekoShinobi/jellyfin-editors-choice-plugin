# Presentation browser checks

These checks use Chromium with the actual Splide carousel and mocked Jellyfin
responses. They cover all transitions with Hero and legacy layout settings, cleanup during navigation,
pixel/percentage/fullscreen heights, mobile overrides, header resizing, reduced
motion, dimming, video suppression, font choices, settings validation/save/reload, early skeleton height, stable
hydration, empty results, and error recovery. They also check that Splide loads from
the plugin, with or without a base path, and that nothing is requested from a CDN. `features.cjs` covers blurhash
placeholders, carousel labels, keyboard and TV remote navigation, neighbour
preloading, translations, the editor reminder, and sharing the page with scripts that
use the same global names. `settings-transfer.cjs` covers
exporting and importing settings as JSON. `settings-translations.cjs` opens the
settings page in every translated language and fails on any English text left on
the page, including text written by the page's script.

The checks load the generated `client.js` and `configPage.js`, so run `npm run build`
first after changing anything in `web/`.

From the repository root, install the test dependencies outside the source tree:

```sh
npm install --prefix /tmp/editors-choice-browser-tests playwright@1.66.1 @splidejs/splide@4.1.4 jquery@4.1.0
/tmp/editors-choice-browser-tests/node_modules/.bin/playwright install chromium
NODE_PATH=/tmp/editors-choice-browser-tests/node_modules node tests/browser/presentation.cjs
NODE_PATH=/tmp/editors-choice-browser-tests/node_modules node tests/browser/features.cjs
NODE_PATH=/tmp/editors-choice-browser-tests/node_modules node tests/browser/settings-transfer.cjs
NODE_PATH=/tmp/editors-choice-browser-tests/node_modules node tests/browser/settings-translations.cjs
```

The `Browser checks` job in `.github/workflows/build.yml` runs all four scripts
headless on every push and pull request, and a release waits for it to pass. If a
check fails, the job uploads the screenshots as the `browser-screenshots` artifact.
Keep the package versions there in step with the command above.

On a minimal Linux host, install the browser's OS libraries using Playwright's
documented setup. `BROWSER_EXECUTABLE` can point to an existing Chromium binary.
Set `BANNER_SCREENSHOT_DIR` to save the Hero banner and settings preview images,
and the settings page in each translated language.
