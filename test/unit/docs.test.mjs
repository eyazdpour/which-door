// The guides name buttons and settings. A guide that names a label the game does not show sends someone looking for a button
// that is not there, on the night. These tests read every label the guides quote and look for it in the game's own sentences.
// The convention: an English guide writes a label as **“Label”** (bold, curly quotes); a Persian guide writes it as «برچسب».
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compile, readLangs, NOTE } from '../../lang/strings.mjs';
import { readPacks } from '../../packs/check.mjs';

const ROOT = new URL('../../', import.meta.url);
const read = f => fs.readFileSync(new URL(f, ROOT), 'utf8');
const SRC = ['data.js', 'data2.js', 'guide.js', 'data3.js', 'core.js', 'cards.js', 'cards2.js', 'cards3.js', 'themes.js', 'fx.js', 'host.js', 'phones.js', 'screens.js'];
const game = compile(SRC.map(f => ({ name: f, text: read('src/' + f) })), readLangs());
const packs = Object.values(readPacks().packs);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* Does the game ever show this label? Either as a whole sentence, or as a sentence with values in it («جلوه‌های تصویری: روشن»).
   A sentence that is mostly values would match anything, so the fixed words have to make up at least half of the label. */
function shows(label, sentences) {
  const want = label.replace(/\u2060/g, '').trim();
  for (const raw of sentences) {
    const t = raw.replace(NOTE, '').replace(/\u2060/g, '');
    if (t.trim() === want) return true;
    if (!/\{\d/.test(t)) continue;
    const parts = t.split(/(\{\d+(?:\|[^}]*)?\})/);
    const fixed = parts.filter(p => !/^\{\d/.test(p)).join('').trim();
    if (fixed.length * 2 < want.length) continue;
    const re = new RegExp('^\\s*' + parts.map(p => /^\{\d+\}$/.test(p) ? '.*' : /^\{\d+\|/.test(p) ? '(?:' + p.slice(1, -1).split('|').slice(1).map(esc).join('|') + ')' : esc(p)).join('') + '\\s*$');
    if (re.test(want)) return true;
  }
  return false;
}

test('every label an English guide names is on the English screen, word for word', () => {
  const sentences = game.strings.en.concat(packs.filter(p => p.lang === 'en').map(p => p.name), ['English']);
  // the check itself: a label with a value in it is found, an invented one is not, and a sentence that is all values proves nothing
  assert.ok(shows('Visual effects: on', sentences)); assert.ok(shows('Undo', sentences));
  assert.ok(!shows('Go to the moon', sentences)); assert.ok(!shows('Visual effect: on', sentences));
  let seen = 0;
  for (const f of ['README.md', 'kit/LAUNCH.md', 'docs/ai-host.md', 'CONTRIBUTING.md']) {
    for (const m of read(f).matchAll(/\*\*“([^”]+)”\*\*/g)) {
      seen++;
      assert.ok(shows(m[1], sentences), `${f} names “${m[1]}”, which the English screen never shows. Use the wording in lang/en.json.`);
    }
  }
  assert.ok(seen > 40, 'the English guides should name their labels as **“Label”** so that this test can read them: found ' + seen);
});

test('every label a Persian guide names is on the Persian screen, word for word', () => {
  // quotation marks that are not labels: the game's own name, the host's name, a word someone says, and labels of an English screen
  const said = ['کدوم در؟', 'زنگوله', 'نه', 'فارسی', 'Family', 'Canadian'];
  const sentences = game.strings.fa.concat(packs.filter(p => (p.lang || 'fa') === 'fa').map(p => p.name), said);
  let seen = 0;
  for (const f of ['README.fa.md', 'kit/LAUNCH.fa.md']) {
    for (const m of read(f).matchAll(/«([^»]+)»/g)) {
      seen++;
      assert.ok(shows(m[1], sentences), `${f} names «${m[1]}», which the Persian screen never shows.`);
    }
  }
  assert.ok(seen > 40, 'found only ' + seen + ' labels in the Persian guides');
});

test('the English guides quote no Persian label without saying so, and the pictures they show exist', () => {
  // an English reader has an English screen: a Persian label in an English guide is one they cannot find. The name of the game,
  // the host's Persian name, the switch's own label and the names of the Persian packs are the only ones allowed.
  const allowed = ['کدوم در؟', 'زنگوله', 'فارسی', 'خانوادگی', 'بهاری', 'برگرد', 'محتوا'];
  for (const f of ['README.md', 'kit/LAUNCH.md']) {
    for (const m of read(f).matchAll(/«([^»]+)»/g)) assert.ok(allowed.includes(m[1]), `${f} quotes the Persian label «${m[1]}»; an English screen shows it in English.`);
  }
  for (const f of ['README.md', 'README.fa.md']) {
    for (const m of read(f).matchAll(/\]\((docs\/screenshots\/[^)]+)\)/g)) assert.ok(fs.existsSync(new URL(m[1], ROOT)), `${f} shows ${m[1]}, which is not in the repository`);
  }
});
