// Fügt die Quelldateien zu einer einzigen Datei ohne Abhängigkeiten zusammen.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const libs = ['logic', 'icons'].map((f) => readFileSync(`src/${f}.js`, 'utf8').replace(/^export /gm, '')).join('\n');
const card = readFileSync('src/card.js', 'utf8').replace(/^import \{[^}]*\} from '\.\/[a-z]+\.js';\n/gm, '');
if (/^import /m.test(card) || /^export /m.test(libs)) throw new Error('Unerwarteter import/export im Quelltext');

mkdirSync('dist', { recursive: true });
writeFileSync('dist/ha-kids-card.js', `/* ha-kids-card – erzeugt aus src/, nicht von Hand ändern */\n(() => {\n${libs}\n${card}\n})();\n`);
console.log('dist/ha-kids-card.js geschrieben');
