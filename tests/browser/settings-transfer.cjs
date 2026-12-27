// Run like presentation.cjs with Playwright on NODE_PATH.
// Covers exporting settings to JSON and importing them back on the settings page.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const settingsScript = require('./settings-script.cjs');
const errors = [];

async function settingsPage(browser, config) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('http://settings.test/**', route => route.fulfill({ contentType: 'text/html',
        body: fs.readFileSync(path.join(root, 'EditorsChoicePlugin/Configuration/configPage.html'), 'utf8') }));
    await page.goto('http://settings.test/');
    await page.evaluate((config) => {
        window.config = config;
        const titles = [{ Id: 'aaaa1111', Name: 'Salt & Signal', ProductionYear: 2024 }];
        window.ApiClient = {
            getPluginConfiguration: async () => structuredClone(window.config),
            getUsers: async () => [{ Id: 'user-1', Name: 'Editor', Policy: {} }],
            getItems: async (_, query) => {
                if (query?.Ids) return { Items: titles.filter(item => query.Ids.split(',').includes(item.Id)) };
                return { Items: [
                    { Id: 'lib-movies', Name: 'Movies', CollectionType: 'movies' },
                    { Id: 'lib-shows', Name: 'Shows', CollectionType: 'tvshows' },
                    { Id: 'boxsets', Name: 'Collections', CollectionType: 'boxsets' },
                ] };
            },
            fetch: async () => ({ json: async () => ({ Items: [{ Id: 'col-noir', Name: 'Noir' }, { Id: 'col-picks', Name: 'Staff picks' }] }) }),
            getParentalRatings: async () => [
                { Name: 'PG', RatingScore: { score: 10, subScore: null } },
                { Name: 'PG-13', RatingScore: { score: 13, subScore: null } },
            ],
            getCurrentUserId: () => 'admin',
            getUrl: path => '/' + path,
            updatePluginConfiguration: async (_, config) => { window.saved = structuredClone(config); return {}; },
        };
        window.alerts = [];
        window.Dashboard = { showLoadingMsg() {}, hideLoadingMsg() {}, alert: text => alerts.push(text), processPluginConfigurationUpdateResult() {} };
    }, config);
    await page.addScriptTag({ content: settingsScript(root) });
    await page.evaluate(() => {
        const view = document.querySelector('.editorsChoiceConfigurationPage');
        initializeConfig(view);
        view.dispatchEvent(new Event('viewshow'));
    });
    await page.waitForFunction(() => document.querySelector('#EditorsChoiceSaveStatus').textContent === 'All changes saved');
    await page.click('#EditorsChoiceTab-advanced');
    return page;
}

async function importFile(page, name, contents) {
    // The previous result stays on screen, so hide it to wait for this import's result.
    await page.locator('#EditorsChoiceImportResult').evaluate(el => { el.hidden = true; });
    const chooser = page.waitForEvent('filechooser');
    await page.click('#EditorsChoiceImport');
    await (await chooser).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(contents) });
    await page.waitForFunction(() => !document.querySelector('#EditorsChoiceImportResult').hidden);
    return page.locator('#EditorsChoiceImportResult').evaluate(el => ({
        kind: el.className, message: el.querySelector('p').textContent, notes: Array.from(el.querySelectorAll('li'), li => li.textContent) }));
}

(async () => {
    const browser = await chromium.launch({
        ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}),
    });
    const shots = process.env.BANNER_SCREENSHOT_DIR;
    if (shots) fs.mkdirSync(shots, { recursive: true });
    try {
        const source = await settingsPage(browser, {
            Mode: 'MIXED', EditorUserId: 'user-1', FilteredLibraries: ['lib-movies'], SelectedCollections: ['col-noir'],
            MixedFavouritesCount: 3, MixedCollectionsCount: 2, BannerHeight: 500, EnableAutoplay: true, ShowPlayButton: true,
            AutoplayInterval: 12, RandomMediaCount: 5, MinimumRating: 6.5, MinimumCriticRating: 0, NewTimeLimit: '6month',
            MaximumParentRating: 13, MaximumParentRatingSubscore: 0, HeroAccentColor: '#ff8800', UseHeroAccentColor: true,
            TransitionEffect: 'fade', OpeningSlideType: 'media', OpeningSlideMediaId: 'aaaa1111', OpeningSlideMediaName: 'Salt & Signal (2024)',
            DoScriptInject: true, UseHeroLayout: true, Heading: 'Legacy',
        });
        assert.equal(await source.locator('#EditorsChoiceImportResult').isVisible(), false);
        // Unsaved edits are part of the export.
        await source.fill('#HeroCustomCss', '.editorsChoiceItemTitle { letter-spacing: .02em; }');
        const download = source.waitForEvent('download');
        await source.click('#EditorsChoiceExport');
        const exported = await download;
        assert.match(exported.suggestedFilename(), /^editors-choice-settings-\d{4}-\d{2}-\d{2}\.json$/);
        const file = JSON.parse(fs.readFileSync(await exported.path(), 'utf8'));
        assert.equal(file.pluginId, '70bb2ec1-f19e-46b5-b49a-942e6b96ebae');
        assert.equal(file.formatVersion, 1);
        const settings = file.settings;
        assert.equal(settings.Mode, 'MIXED');
        assert.equal(settings.MixedFavouritesCount, 3);
        assert.equal(settings.HeroAccentColor, '#ff8800');
        assert.equal(settings.HeroCustomCss, '.editorsChoiceItemTitle { letter-spacing: .02em; }');
        assert.deepEqual(settings.FilteredLibraries, ['lib-movies']);
        assert.deepEqual(settings.SelectedCollections, ['col-noir']);
        assert.equal(settings.MaximumParentRating, 13);
        assert.equal(settings.OpeningSlideMediaId, 'aaaa1111');
        for (const key of ['DoScriptInject', 'FileTransformation', 'UseHeroLayout', 'Heading', 'ShowRandomMedia']) assert.equal(key in settings, false, key);
        if (shots) await source.locator('#EditorsChoicePanel-advanced').screenshot({ path: path.join(shots, 'settings-transfer.png') });
        await source.close();
        console.log('PASS export downloads the form values without derived or legacy settings');

        // A fresh server: the import fills the form without saving.
        const target = await settingsPage(browser, { Mode: 'RANDOM', BannerHeight: 360, EnableAutoplay: true, ShowPlayButton: true,
            AutoplayInterval: 10, RandomMediaCount: 5, MinimumRating: 0, MinimumCriticRating: 0, NewTimeLimit: '1month' });
        let result = await importFile(target, 'shared.json', JSON.stringify(file));
        assert.deepEqual(result.notes, []);
        assert.match(result.kind, /editorsChoiceImportResult(?!--)/);
        assert.equal(result.message, 'Imported shared.json. Review the changes, then select Save to apply them.');
        assert.equal(await target.locator('#EditorsChoiceSaveStatus').textContent(), 'Unsaved changes in Content, Opening slide, Layout, Style, Motion, Advanced');
        assert.equal(await target.evaluate(() => window.saved), undefined);
        await target.click('#EditorsChoiceTab-content');
        assert.equal(await target.locator('#MixedMode').isChecked(), true);
        assert.equal(await target.locator('#EditorUserId').inputValue(), 'user-1');
        assert.equal(await target.locator('#MaximumParentRating').inputValue(), '13,0');
        assert.equal(await target.locator('#LibraryList input[data-id="lib-movies"]').isChecked(), true);
        assert.equal(await target.locator('#CollectionsList input[data-id="col-noir"]').isChecked(), true);
        await target.locator('form').evaluate(el => el.requestSubmit());
        await target.waitForFunction(() => window.saved);
        const saved = await target.evaluate(() => window.saved);
        for (const key of ['Mode', 'MixedFavouritesCount', 'MinimumRating', 'NewTimeLimit', 'HeroAccentColor', 'HeroCustomCss', 'TransitionEffect', 'OpeningSlideMediaId']) {
            assert.deepEqual(saved[key], settings[key], key);
        }
        assert.equal(saved.ShowRandomMedia, false);
        assert.equal(await target.locator('#EditorsChoiceSaveStatus').textContent(), 'All changes saved');
        console.log('PASS import fills the form for review and saves the shared settings');

        // IDs from another server, out-of-range values, unknown choices and keys.
        await target.click('#EditorsChoiceTab-advanced');
        result = await importFile(target, 'other-server.json', JSON.stringify({ ...file, settings: { ...settings,
            EditorUserId: 'someone-else', FilteredLibraries: ['lib-movies', 'lib-gone'], SelectedCollections: ['col-gone', 'col-missing'],
            OpeningSlideMediaId: 'bbbb2222', OpeningSlideMediaName: 'Elsewhere', MaximumParentRating: 18,
            AutoplayInterval: -4, MinimumRating: 42, HeroCornerRadius: 900, NewTimeLimit: 'forever', HeroScrimStyle: 'neon',
            HeroAccentColor: 'orange', RandomMediaCount: 'many', SomethingNew: true } }));
        assert.match(result.kind, /--warning/);
        assert.deepEqual(result.notes, [
            "The favourites user isn't on this server, so no user is selected.",
            '1 library not found on this server was left out.',
            '2 collections not found on this server were left out.',
            "The opening slide's featured title, Elsewhere, isn't on this server. Choose another title before saving.",
            "The maximum parental rating isn't available on this server, so the user profile limit is used.",
            'Skipped 2 unrecognised settings: RandomMediaCount, SomethingNew.',
        ]);
        if (shots) await target.locator('#EditorsChoicePanel-advanced').screenshot({ path: path.join(shots, 'settings-transfer-warnings.png') });
        await target.click('#EditorsChoiceTab-content');
        assert.equal(await target.locator('#EditorUserId').inputValue(), 'none');
        assert.equal(await target.locator('#LibraryList input[data-id="lib-movies"]').isChecked(), true);
        assert.equal(await target.locator('#CollectionsList input:checked').count(), 0);
        assert.equal(await target.locator('#MaximumParentRating').inputValue(), '-2');
        assert.equal(await target.locator('#AutoplayInterval').inputValue(), '10');
        assert.equal(await target.locator('#MinimumRating').inputValue(), '0');
        assert.equal(await target.locator('#NewTimeLimitSelect').inputValue(), '1month');
        assert.equal(await target.locator('#HeroCornerRadius').inputValue(), '32');
        assert.equal(await target.locator('#HeroScrimStyle').inputValue(), 'auto');
        assert.equal(await target.locator('#HeroAccentColor').inputValue(), '#00a4dc');
        assert.equal(await target.locator('#OpeningSlideMediaId').inputValue(), '');
        // The cleared featured title is the only field left to fix.
        assert.deepEqual(await target.evaluate(() => Array.from(document.querySelectorAll('form :invalid'), el => el.id)), ['OpeningSlideMediaId']);
        // Discard returns to the saved settings.
        await target.click('#EditorsChoiceDiscard');
        assert.equal(await target.locator('#EditorsChoiceSaveStatus').textContent(), 'All changes saved');
        assert.equal(await target.locator('#EditorUserId').inputValue(), 'user-1');
        console.log('PASS import drops IDs from other servers and applies the save limits');

        // The raw API response imports too; broken files change nothing.
        await target.click('#EditorsChoiceTab-advanced');
        result = await importFile(target, 'api.json', JSON.stringify({ ShowTagline: true, HeroTitleSize: 'large' }));
        assert.deepEqual(result.notes, []);
        assert.equal(await target.locator('#ShowTagline').isChecked(), true);
        await target.click('#EditorsChoiceDiscard');
        result = await importFile(target, 'broken.json', '{ "Mode": ');
        assert.match(result.kind, /--error/);
        assert.equal(result.message, "broken.json couldn't be imported. The file isn't valid JSON.");
        if (shots) await target.locator('#EditorsChoiceImportResult').screenshot({ path: path.join(shots, 'settings-transfer-error.png') });
        result = await importFile(target, 'other-plugin.json', JSON.stringify({ pluginId: '00000000-0000-0000-0000-000000000000', settings: { Mode: 'NEW' } }));
        assert.equal(result.message, "other-plugin.json couldn't be imported. The file holds settings for a different plugin.");
        result = await importFile(target, 'empty.json', JSON.stringify({ settings: { Unknown: 1 } }));
        assert.equal(result.message, "empty.json couldn't be imported. The file doesn't contain any settings this version can use.");
        assert.equal(await target.locator('#EditorsChoiceSaveStatus').textContent(), 'All changes saved');
        assert.deepEqual(await target.evaluate(() => alerts), []);
        await target.close();
        console.log('PASS raw API objects import and invalid files are rejected');
        assert.deepEqual(errors, []);
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
