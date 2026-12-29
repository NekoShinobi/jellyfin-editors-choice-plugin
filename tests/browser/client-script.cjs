// The banner script as EditorsChoiceActivityController.GetClientScript serves it: the
// generated client.js in a function that also holds the presentation settings.
const fs = require('node:fs');
const path = require('node:path');

const client = fs.readFileSync(path.resolve(__dirname, '../../EditorsChoicePlugin/Api/client.js'), 'utf8');

module.exports = function clientScript(settings) {
    return '(() => {\nconst editorsChoiceBootstrap = ' + JSON.stringify(settings) + ';\n' + client + '})();\n';
};
