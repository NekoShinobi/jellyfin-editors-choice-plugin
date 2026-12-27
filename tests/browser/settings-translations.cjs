// Run like presentation.cjs: Playwright on NODE_PATH.
// Opens the settings page in every translated language with mocked Jellyfin responses
// and checks that no English text is left, including text written by configPage.js.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'EditorsChoicePlugin/Configuration/configPage.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'EditorsChoicePlugin/Configuration/configPage.js'), 'utf8')
    .replace('export default function (view)', 'window.initializeConfig = function (view)');
const stringsDir = path.join(root, 'EditorsChoicePlugin/Configuration/Strings');
const languages = fs.readdirSync(stringsDir).map(file => path.basename(file, '.json')).sort();
// Every English string any table translates, so a key missing from one table is caught.
const englishStrings = new Set(languages.flatMap(lang => Object.keys(JSON.parse(fs.readFileSync(path.join(stringsDir, `${lang}.json`), 'utf8')))));
const errors = [];

// Brand and example values that read the same in every language.
const untranslated = new Set(["Editor's Choice", 'X1', 'Y1', 'X2', 'Y2']);

async function openSettings(browser, lang, { strings = 'ok' } = {}) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('http://settings.test/**', route => route.fulfill({ contentType: 'text/html', body: html }));
    await page.goto('http://settings.test/');
    const table = fs.existsSync(path.join(stringsDir, `${lang}.json`))
        ? JSON.parse(fs.readFileSync(path.join(stringsDir, `${lang}.json`), 'utf8')) : null;
    await page.evaluate(({ lang, table, strings }) => {
        document.documentElement.lang = lang;
        window.config = { Mode: 'RANDOM', BannerHeight: 360, UseHeroLayout: true, EnableAutoplay: true, ShowPlayButton: true,
            ShowDescription: true, AutoplayInterval: 10, RandomMediaCount: 5, MinimumRating: 0, MinimumCriticRating: 0 };
        window.stringRequests = [];
        window.ApiClient = {
            fetch: async request => {
                stringRequests.push(request.url);
                if (strings === 'fail') throw new Error('offline');
                return { json: async () => table };
            },
            getPluginConfiguration: async () => window.config,
            getItems: async (_, query) => ({ Items: query?.ParentId ? [] : [{ Id: 'movies', Name: 'Movies', CollectionType: 'movies' }] }),
            getParentalRatings: async () => [{ Name: 'PG-13', RatingScore: { score: 13 } }],
            getUsers: async () => [{ Id: 'admin', Name: 'Admin', Policy: {} }],
            getCurrentUserId: () => 'admin',
            getUrl: (url, params) => '/' + url + (params ? '?' + new URLSearchParams(params) : ''),
            updatePluginConfiguration: async () => ({}),
        };
        window.alerts = [];
        window.Dashboard = { showLoadingMsg() {}, hideLoadingMsg() {}, alert: text => alerts.push(text), processPluginConfigurationUpdateResult() {} };
    }, { lang, table, strings });
    await page.addScriptTag({ content: script });
    await page.evaluate(() => {
        const view = document.querySelector('.editorsChoiceConfigurationPage');
        initializeConfig(view);
        view.dispatchEvent(new Event('viewshow'));
    });
    await page.waitForFunction(() => document.querySelector('#LibraryList input'));
    return { page, table };
}

async function importFile(page, name, contents) {
    await page.click('#EditorsChoiceTab-advanced');
    const chooser = page.waitForEvent('filechooser');
    await page.click('#EditorsChoiceImport');
    await (await chooser).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(contents) });
    await page.waitForFunction(name => document.querySelector('#EditorsChoiceImportResult p')?.textContent.includes(name), name);
    return page.locator('#EditorsChoiceImportResult').evaluate(el => ({
        message: el.querySelector('p').textContent, notes: Array.from(el.querySelectorAll('li'), li => li.textContent) }));
}

// Text nodes and readable attributes of the whole page, whitespace collapsed.
function pageText(page) {
    return page.evaluate(() => {
        const found = [];
        const walker = document.createTreeWalker(document.querySelector('.editorsChoiceConfigurationPage'), NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (node.parentElement.closest('style, script, code, textarea')) continue;
            const text = node.nodeValue.replace(/\s+/g, ' ').trim();
            if (text) found.push(text);
        }
        for (const element of document.querySelectorAll('[placeholder], [aria-label], [title], [aria-valuetext]')) {
            for (const name of ['placeholder', 'aria-label', 'title', 'aria-valuetext']) {
                if (element.hasAttribute(name)) found.push(element.getAttribute(name));
            }
        }
        return found;
    });
}

// Visits every state that writes text from code: each tab, the preview on both
// devices, unsaved changes, alerts, templates and the search results.
async function exercise(page) {
    for (const tab of ['content', 'opening', 'layout', 'style', 'motion', 'advanced']) await page.click(`#EditorsChoiceTab-${tab}`);
    await page.click('#EditorsChoiceTab-opening');
    await page.selectOption('#OpeningSlideType', 'message');
    await page.selectOption('#OpeningSlidePreset', 'help');
    await page.click('#EditorsChoiceTab-layout');
    await page.selectOption('#BannerHeightMode', 'viewport');
    await page.click('#BannerPreviewMobile');
    await page.click('#EditorsChoiceTab-content');
    await page.check('#MixedMode');
    for (const id of ['MixedFavouritesCount', 'MixedNewCount', 'MixedCollectionsCount', 'MixedRandomCount']) await page.fill(`#${id}`, '0');
    await page.click('button[type="submit"]');
    await page.click('#EditorsChoiceTab-opening');
    await page.selectOption('#OpeningSlideType', 'media');
    await page.fill('#OpeningSlideMediaSearch', 'x');
    await page.click('#OpeningSlideMediaSearchButton');
    await page.fill('#HeroCustomCss', '{').catch(() => {});
}

(async () => {
    const browser = await chromium.launch({
        ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}),
    });
    const screenshots = process.env.BANNER_SCREENSHOT_DIR;
    try {
        assert.deepEqual(languages, ['de', 'es', 'fr', 'it', 'ja', 'pt', 'ru', 'zh']);
        for (const lang of languages) {
            const { page, table } = await openSettings(browser, lang);
            assert.deepEqual(await page.evaluate(() => stringRequests), [`/web/ConfigurationPage?name=EditorsChoice.Strings.${lang}.json`]);
            assert.equal(await page.locator('form').evaluate(form => getComputedStyle(form).visibility), 'visible');
            assert.equal(await page.locator('#EditorsChoiceTab-content').evaluate(tab => tab.firstChild.textContent), table.Content);
            assert.equal(await page.locator('#EditorsChoiceSaveStatus').textContent(), table['All changes saved']);
            // Library and rating names come from Jellyfin and stay as they are.
            assert.equal(await page.locator('#LibraryList .checkboxLabel').textContent(), 'Movies');
            if (screenshots) {
                fs.mkdirSync(screenshots, { recursive: true });
                await page.screenshot({ path: path.join(screenshots, `settings-${lang}-content.png`), fullPage: true });
                await page.click('#EditorsChoiceTab-style');
                await page.screenshot({ path: path.join(screenshots, `settings-${lang}-style.png`), fullPage: true });
            }
            await exercise(page);
            assert.deepEqual(await page.evaluate(() => alerts), [
                table['Mixed mode needs at least one source with one or more titles.'],
                table['Enter at least two characters to search.'],
            ]);
            assert.equal(await page.inputValue('#OpeningSlideTitle'), table['Need help getting started?']);
            assert.match(await page.locator('#EditorsChoiceSaveStatus').textContent(), new RegExp('^' + table['Unsaved changes in %s'].split('%s')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
            // English text that is also some translation (French "Vignette" for Thumb) is not a leftover.
            const translations = new Set(Object.values(table));
            const english = new Set([...englishStrings].filter(key => !translations.has(key)));
            const leftover = (await pageText(page)).filter(text => english.has(text) && !untranslated.has(text));
            assert.deepEqual(leftover, [], `${lang}: English text left on the page`);
            // Import results are written by code, with names and counts filled in.
            const fill = (key, ...args) => { let index = 0; return table[key].replace(/%s/g, () => String(args[index++])); };
            let result = await importFile(page, 'broken.json', '{');
            assert.equal(result.message, `${fill('%s couldn\'t be imported.', 'broken.json')} ${table["The file isn't valid JSON."]}`);
            result = await importFile(page, 'other.json', JSON.stringify({ settings: { Mode: 'RANDOM', FilteredLibraries: ['gone-1', 'gone-2'], Unknown: 1 } }));
            assert.equal(result.message, fill('Imported %s. Review the changes, then select Save to apply them.', 'other.json'));
            assert.deepEqual(result.notes, [
                fill('%s libraries not found on this server were left out.', 2),
                fill('Skipped %s unrecognised setting: %s.', 1, 'Unknown'),
            ]);
            // A second visit uses the cached table without hiding or refetching.
            await page.evaluate(() => {
                const view = document.querySelector('.editorsChoiceConfigurationPage');
                const copy = view.cloneNode(true);
                view.replaceWith(copy);
                initializeConfig(copy);
                window.hiddenOnInit = copy.querySelector('form').classList.contains('editorsChoiceLocalizing');
            });
            assert.equal(await page.evaluate(() => hiddenOnInit), false);
            assert.equal(await page.evaluate(() => stringRequests.length), 1);
            await page.close();
            console.log(`PASS ${lang} settings page fully translated`);
        }

        // English needs no table; a failed download leaves the page usable in English.
        let { page } = await openSettings(browser, 'en');
        assert.deepEqual(await page.evaluate(() => stringRequests), []);
        assert.equal(await page.locator('#EditorsChoiceTab-content').evaluate(tab => tab.firstChild.textContent), 'Content');
        await page.close();
        ({ page } = await openSettings(browser, 'ko'));
        assert.deepEqual(await page.evaluate(() => stringRequests), []);
        await page.close();
        ({ page } = await openSettings(browser, 'de', { strings: 'fail' }));
        assert.equal(await page.locator('form').evaluate(form => getComputedStyle(form).visibility), 'visible');
        assert.equal(await page.locator('#EditorsChoiceTab-content').evaluate(tab => tab.firstChild.textContent), 'Content');
        assert.equal(await page.inputValue('#RandomMediaCount'), '5');
        await page.close();
        console.log('PASS English, untranslated languages, and failed downloads fall back to English');

        assert.deepEqual(errors.filter(error => !/offline/.test(error)), []);
        console.log('PASS no page errors');
    } finally {
        await browser.close();
    }
})().catch(error => {
    console.error(error);
    process.exit(1);
});
