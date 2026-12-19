'use strict';
// Run next to sw.js before publishing. No dependency or network access required.
// Keep credentials and personal data outside this directory. The optional
// gift.js must contain only the encrypted payload intended for distribution.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');

const worker = path.join(__dirname, 'sw.js');
const source = fs.readFileSync(worker, 'utf8');
const section = /\/\/ BEGIN OFFLINE MANIFEST[\s\S]*?\/\/ END OFFLINE MANIFEST/;
if (!section.test(source)) throw new Error('Cache-Liste in sw.js fehlt.');
const exclude = /(?:^|[-_. ])(?:docs?|tests?|specs?|__tests__|privat(?:e)?|personal|secret[s]?|local|backup|node_modules|coverage|fixtures?|drafts?|api)(?:$|[-_. ])/i;
const isAsset = /\.(?:js|css|webp|png|svg|woff2?|webmanifest)$/i;

function list(dir) {
  const items = [];
  for (const entry of fs.readdirSync(path.join(__dirname, dir), {withFileTypes: true})) {
    const name = entry.name;
    if (name === 'android' || name.startsWith('duo-') || name === 'duo.css' || name.startsWith('.') || exclude.test(name)) continue;
    const file = dir + name;
    if (entry.isDirectory()) items.push(...list(file + '/'));
    else if (entry.isFile() && file !== 'sw.js' && (file === 'index.html' || isAsset.test(file))) {
      items.push(file);
    }
  }
  return items;
}

const files = list('').sort();
if (!files.includes('index.html')) throw new Error('index.html fehlt im App-Verzeichnis.');
const entries = files.map(file => {
  const bytes = fs.readFileSync(path.join(__dirname, file));
  const integrity = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
  return [file.split('/').map(encodeURIComponent).join('/'), integrity];
});
const manifest = JSON.stringify(Object.fromEntries(entries), null, 2);
const revision = createHash('sha256').update(source.replace(section, '')).update(manifest)
  .digest('hex').slice(0, 24);
const output = source.replace(section, () => [
  '// BEGIN OFFLINE MANIFEST',
  "const REVISION = '" + revision + "';",
  'const FILES = ' + manifest + ';',
  '// END OFFLINE MANIFEST'
].join('\n'));
if (output !== source) fs.writeFileSync(worker, output);
console.log('Offline-Version ' + revision + ' · ' + files.length + ' Dateien');
