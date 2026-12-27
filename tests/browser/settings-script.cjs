// The settings page script is an ES module whose default export Jellyfin calls with the
// page's view. The checks load it as a classic script, so the export becomes
// window.initializeConfig.
const fs = require('node:fs');
const path = require('node:path');

module.exports = function settingsScript(root) {
    const source = fs.readFileSync(path.join(root, 'EditorsChoicePlugin/Configuration/configPage.js'), 'utf8');
    const defaultExport = /^export\s*\{\s*(\w+) as default\s*\};?\s*$/m;
    if (!defaultExport.test(source)) throw new Error('configPage.js has no default export; run npm run build.');
    return source.replace(defaultExport, 'window.initializeConfig = $1;');
};
