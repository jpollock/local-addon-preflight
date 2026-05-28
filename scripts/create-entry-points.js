// Creates wrapper entry points that Local's AddonLoaderService requires.
// Local needs the main entry to export a callable function (not { main: fn }).
const fs = require('fs');
const path = require('path');

const libDir = path.join(__dirname, '..', 'lib');

// main.js — exports the main() function directly as a callable
fs.writeFileSync(
  path.join(libDir, 'main.js'),
  `module.exports = require('./main/index').main;\n`,
);

// renderer.js — exports the renderer() function directly as a callable
fs.writeFileSync(
  path.join(libDir, 'renderer.js'),
  `module.exports = require('./renderer/index').default || require('./renderer/index');\n`,
);

console.log('Entry points written: lib/main.js, lib/renderer.js');
