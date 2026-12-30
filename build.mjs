#!/usr/bin/env node
// Assemble the single-file page: the shell and styles, the QR library, then the game scripts, with the two fonts inlined
// (their Arabic-script and Latin parts), the content packs and every language that is complete.
// No packages needed. Usage: node build.mjs [output path]      (default: kit/index.html)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { readPacks, bundle } from './packs/check.mjs';
import { compile, readLangs } from './lang/strings.mjs';

const here = dirname(fileURLToPath(import.meta.url));
// Windows checkouts may turn line ends into CRLF; the page is always built with LF.
const read = p => readFileSync(join(here, p), 'utf8').replace(/\r\n/g, '\n');
const b64 = p => readFileSync(join(here, p)).toString('base64');
const out = resolve(process.argv[2] || join(here, 'kit', 'index.html'));
const scripts = ['data.js', 'data2.js', 'guide.js', 'data3.js', 'core.js', 'cards.js', 'cards2.js', 'cards3.js', 'themes.js', 'fx.js', 'host.js', 'phones.js', 'screens.js'];

// every pack is checked before a page is written from it
const { packs, problems } = readPacks(join(here, 'packs'));
if (problems.length) { console.error('\nThe content packs need attention:\n\n' + problems.join('\n') + '\n'); process.exit(1); }

// every sentence of the game goes into one table per language; a language with a sentence missing is left out, and named
const L = compile(scripts.map(f => ({ name: f, text: read('src/' + f) })), readLangs(join(here, 'lang')));
for (const [k, v] of Object.entries(L.report)) if (!v.complete) console.error(`Language "${k}" is not complete (${v.missing.length} missing, ${v.wrong.length} with a wrong slot) and is left out of the page. Run: node lang/strings.mjs`);
if (L.loose.length) console.error(`${L.loose.length} places in the source could not be read as whole sentences. Run: node lang/strings.mjs`);

let s = read('src/head.html')
  + '<script>\n/* qrcode-generator 2.0.4 by Kazuhiko Arase, MIT licence: draws the phone link as a QR code. */\n'
  + read('vendor/qrcode.js')
  + '\n</script>\n<script>\n'
  + "'use strict';\n/* The content packs, checked by packs/check.mjs. */\nconst PACKS = " + JSON.stringify(bundle(packs)) + ';\n'
  + '/* Every sentence of the game, by language (lang/). */\nconst STRINGS = ' + JSON.stringify(L.strings) + ';\nconst LANGS = ' + JSON.stringify(L.meta) + ';\n'
  + read('src/lang.js') + '\n' + L.code
  + '</script>\n</body>\n</html>\n';

// the theme styles go at the end of the one style block, so they win over the base styles
const mark = '</style>\n</head>';
if (!s.includes(mark)) throw new Error('src/head.html no longer ends its styles with </style></head>');
s = s.replace(mark, () => read('src/fx.css') + read('src/themes.css') + read('src/setup.css') + read('src/ltr.css') + '\n' + mark);
s = s.split('@@VAZIR@@').join(b64('fonts/vazirmatn-arabic-wght-normal.woff2'))
  .split('@@LALEZAR@@').join(b64('fonts/lalezar-arabic-400-normal.woff2'))
  .split('@@VAZIR_LATIN@@').join(b64('fonts/vazirmatn-latin-wght-normal.woff2'))
  .split('@@LALEZAR_LATIN@@').join(b64('fonts/lalezar-latin-400-normal.woff2'));

// the game scripts become one script: keep a single 'use strict'
const first = s.indexOf("'use strict';");
if (first >= 0) s = s.slice(0, first + 13) + s.slice(first + 13).split("'use strict';\n").join('');

// refuse to write a page whose script does not parse
const js = s.slice(s.lastIndexOf('<script>') + 8, s.lastIndexOf('</script>'));
new vm.Script(js, { filename: 'game.js' });

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, s, 'utf8');
console.log(out + '  ' + Buffer.byteLength(s) + ' bytes  sha256 ' + createHash('sha256').update(s).digest('hex'));
