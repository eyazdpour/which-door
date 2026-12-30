#!/usr/bin/env node
// Content packs: what a pack must hold, and a checker that says in plain words what is missing.
//   node packs/check.mjs            checks every pack in this folder
// The build runs the same check and refuses to write a page from a pack that fails it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/* Every list a game draws from: its kind, the fewest entries a night needs, and what it is for. */
/* The countries a pack may name as its home. The page tells them apart by the laptop's time zone (HOMES in src/core.js). */
export const HOMES = ['CA'];
/* The rooms a pack may carry lists of its own for ("audiences"). A family night plays with the pack's own lists. */
export const ROOMS = ['kids', 'friends'];
export const LISTS = {
  whoFamous: ['text', 20, 'famous people, for the game where a player guesses who they are'],
  whoChars: ['text', 20, 'characters from stories and films, for the same game'],
  whoThings: ['text', 20, 'things and places, for the same game'],
  spyPlaces: ['text', 20, 'places, for the spy game'],
  drawWords: ['groups', 3, 'words to draw, in named groups of at least ten'],
  charades: ['text', 24, 'words to act out'],
  five: ['text', 16, 'prompts that ask for three answers in ten seconds'],
  dares: ['text', 8, 'small dares for the dare card'],
  likely: ['text', 8, 'prompts of the kind: who here is most likely to…'],
  duels: ['duel', 5, 'duels: a title (t) and what the two players do (d)'],
  proverbs: ['picture', 12, 'proverbs told in pictures: the emoji (e) and the answer (a)'],
  estimate: ['text', 6, 'things in the room to count or guess'],
  shelf: ['text', 12, 'objects for the memory shelf'],
  pictures: ['text', 12, 'emoji pictures that are uncovered piece by piece'],
  clueWords: ['text', 16, 'words for the one-word clue relay'],
  orders: ['text', 4, 'orders to line up in without speaking'],
  twisters: ['text', 10, 'tongue twisters'],
  lips: ['text', 16, 'short sentences to lip-read'],
  taboo: ['taboo', 16, 'words to describe (w) with three words that may not be said (x)'],
  meld: ['text', 12, 'categories for the say-the-same-thing game'],
  truthTopics: ['text', 6, 'topics for two truths and a lie'],
  letters: ['text', 10, 'letters to start a word with'],
  familCats: ['text', 6, 'categories for name-place-animal'],
  hoops: ['text', 3, 'counting rules for the counting game'],
  yesno: ['text', 10, 'questions for the game where yes and no are forbidden'],
  flies: ['flier', 24, 'things that fly or do not: the word (w) and true or false (f), at least ten of each'],
  whispers: ['text', 16, 'sentences to whisper down a line'],
  tunes: ['text', 20, 'tunes everyone can hum, by title'],
  proverbHalves: ['text', 24, 'the first half of proverbs the room can finish'],
  songwords: ['text', 20, 'single words to find in a song'],
  forfeits: ['text', 12, 'dares for the wheel on a night without hot sauce, from the mildest to the wildest']
};
const isText = v => typeof v === 'string' && v.trim().length > 0;
const near = name => { const k = Object.keys(LISTS).find(x => x.toLowerCase() === String(name).toLowerCase() || x.toLowerCase().startsWith(String(name).toLowerCase().slice(0, 4))); return k ? ` Did you mean "${k}"?` : ''; };

/* The lists a pack ends up with: its own, on top of the pack it builds on. */
export function resolve(pack, all) {
  const seen = [];
  let lists = {};
  for (let p = pack; p; p = p.base ? all[p.base] : null) {
    if (seen.includes(p.id)) break;
    seen.push(p.id);
    lists = Object.assign({}, p.lists, lists);
  }
  return lists;
}
/* The lists a pack plays with in one kind of room instead of its own: the ones it carries for that room, on top of the ones the pack
   it builds on carries. A list written for the room always outranks a list written for everyone, whichever of the two packs holds it. */
export function resolveRoom(pack, all, room) {
  const seen = [];
  let lists = {};
  for (let p = pack; p; p = p.base ? all[p.base] : null) {
    if (seen.includes(p.id)) break;
    seen.push(p.id);
    const own = p.audiences && typeof p.audiences === 'object' && p.audiences[room];
    if (own && typeof own === 'object' && !Array.isArray(own)) lists = Object.assign({}, own, lists);
  }
  return lists;
}
/* One list against its rules: its kind, the fewest entries, nothing twice. `at` names the list in the message. */
function checkList(k, v, say, at, own) {
  const [kind, min, what] = LISTS[k];
  if (kind === 'groups') {
    if (typeof v !== 'object' || Array.isArray(v)) { say(`${at} should be groups in curly brackets: a group name, then a list of words.`); return; }
    const g = Object.keys(v);
    if (g.length < min) say(`${at} needs at least ${min} groups and has ${g.length}. Add ${min - g.length} more.`);
    for (const n of g) {
      if (!Array.isArray(v[n]) || !v[n].every(isText)) { say(`${at}, group "${n}": should be a list of words in quotes.`); continue; }
      if (v[n].length < 10) say(`${at}, group "${n}" needs at least 10 words and has ${v[n].length}. Add ${10 - v[n].length} more.`);
      const dup = v[n].find((x, i) => v[n].indexOf(x) !== i); if (dup) say(`${at}, group "${n}" has "${dup}" twice. Remove one.`);
    }
    return;
  }
  if (!Array.isArray(v)) { say(`${at} should be a list in square brackets.`); return; }
  if (v.length < min) say(`${at}${own} needs at least ${min} entries and has ${v.length}. Add ${min - v.length} more: ${what}.`);
  v.forEach((x, i) => {
    const here = `${at}, entry ${i + 1}`;
    if (kind === 'text') { if (!isText(x)) say(`${here}: should be words in quotes, and is ${JSON.stringify(x)}.`); }
    else if (!x || typeof x !== 'object' || Array.isArray(x)) say(`${here}: should be in curly brackets.`);
    else if (kind === 'duel') { if (!isText(x.t) || !isText(x.d)) say(`${here}: needs a title "t" and a description "d", both in quotes.`); }
    else if (kind === 'picture') { if (!isText(x.e) || !isText(x.a)) say(`${here}: needs the pictures "e" and the answer "a", both in quotes.`); }
    else if (kind === 'taboo') { if (!isText(x.w) || !Array.isArray(x.x) || x.x.length !== 3 || !x.x.every(isText)) say(`${here}: needs the word "w" and exactly three forbidden words in "x".`); }
    else if (kind === 'flier') { if (!isText(x.w) || typeof x.f !== 'boolean') say(`${here}: needs the word "w" and "f" as true or false, without quotes.`); }
  });
  const key = x => typeof x === 'string' ? x : x && (x.w || x.a || x.t);
  const dup = v.map(key).find((x, i, a) => x && a.indexOf(x) !== i); if (dup) say(`${at} has "${dup}" twice. Remove one.`);
  if (kind === 'flier' && v.every(x => x && typeof x.f === 'boolean')) { const up = v.filter(x => x.f).length; if (up < 10 || v.length - up < 10) say(`${at} needs at least ten things that fly and ten that do not; it has ${up} and ${v.length - up}.`); }
}
/* Everything wrong with one pack, as sentences someone who is not a programmer can act on. An empty answer means the pack is good. */
export function checkPack(pack, all = {}) {
  const out = [], say = m => out.push(`Pack "${pack && pack.id ? pack.id : '?'}": ${m}`);
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) return ['A pack is one object in curly brackets, with "id", "name" and "lists".'];
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(pack.id || '')) say('"id" should be a short name in small Latin letters, digits and hyphens, such as "fa-family".');
  if (!isText(pack.name)) say('"name" is missing. It is what the first screen shows, a word or two.');
  if (pack.lang != null && !/^[a-z]{2}(-[A-Za-z]{2,8})?$/.test(pack.lang)) say('"lang" should be the code of the language the pack is written in, such as "fa" or "en". The first screen offers a pack only when the screen is in its language.');
  if (pack.home != null && !HOMES.includes(pack.home)) say(`"home" is optional: the country the pack is written for. A laptop whose clock is set to that country starts from this pack. The game knows these countries by their time zones: ${HOMES.join(', ')}. To add one, list its time zones in HOMES in src/core.js and its two letters in HOMES in packs/check.mjs.`);
  if (!pack.lists || typeof pack.lists !== 'object' || Array.isArray(pack.lists)) { say('"lists" is missing. It holds the lists of words, by name.'); return out; }
  if (pack.base != null) {
    if (!all[pack.base]) say(`it builds on "${pack.base}", and there is no pack with that id in this folder.`);
    else if (pack.base === pack.id) say('a pack cannot build on itself.');
    else if ((all[pack.base].lang || 'fa') !== (pack.lang || 'fa')) say(`it builds on "${pack.base}", which is written in another language. A pack takes the lists it leaves out from its base, so the two must be in the same language.`);
  }
  for (const k of Object.keys(pack.lists)) if (!LISTS[k]) say(`the list "${k}" is not one the game knows.${near(k)}`);
  const lists = resolve(pack, all);
  for (const [k, [, , what]] of Object.entries(LISTS)) {
    const v = lists[k], own = Object.prototype.hasOwnProperty.call(pack.lists, k) ? '' : ` (taken from "${pack.base}")`;
    if (v == null) { say(`the list "${k}" is missing: ${what}.${pack.base ? '' : ' A pack that builds on another one ("base") may leave lists out; this one stands alone, so it needs them all.'}`); continue; }
    checkList(k, v, say, `the list "${k}"`, own);
  }
  // lists for one kind of room take the place of the pack's own on such a night, and are held to the same rules
  if (pack.audiences != null) {
    if (typeof pack.audiences !== 'object' || Array.isArray(pack.audiences)) say('"audiences" should be in curly brackets: a room ("kids" or "friends"), then the lists that room plays with instead of the pack\'s own.');
    else for (const [room, own] of Object.entries(pack.audiences)) {
      if (!ROOMS.includes(room)) { say(`"audiences" has "${room}", which is not a room the game knows. The rooms are: ${ROOMS.join(', ')}. (A family night plays with the pack's own lists.)`); continue; }
      if (!own || typeof own !== 'object' || Array.isArray(own)) { say(`"audiences", "${room}": should hold lists by name, in curly brackets.`); continue; }
      for (const [k, v] of Object.entries(own)) {
        if (!LISTS[k]) { say(`for "${room}", the list "${k}" is not one the game knows.${near(k)}`); continue; }
        checkList(k, v, say, `for "${room}", the list "${k}"`, '');
      }
    }
  }
  return out;
}
/* Read every pack in a folder. A file that is not valid JSON is reported with the place of the mistake. */
export function readPacks(dir = HERE) {
  const packs = {}, problems = [];
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (p && p.id && p.id + '.json' !== f) problems.push(`${f}: the file name and the "id" inside should match ("${p.id}.json").`);
      if (p && p.id && packs[p.id]) problems.push(`${f}: another file already has the id "${p.id}".`);
      if (p && p.id) packs[p.id] = p; else problems.push(`${f}: "id" is missing.`);
    } catch (e) { problems.push(`${f} is not valid JSON: ${e.message}. A comma or a quote is usually missing near that place.`); }
  }
  for (const p of Object.values(packs)) problems.push(...checkPack(p, packs));
  return { packs, problems };
}
/* What the page is given: every good pack with its lists filled in. The reference pack comes first, and in each language the packs
   that stand alone come before the ones that build on another: the first pack of a language is the one a new night starts from. */
export function bundle(packs) {
  const rank = id => (id === 'fa-family' ? '0' : '1') + (packs[id].lang || 'fa') + (packs[id].base ? '1' : '0') + id;
  const ids = Object.keys(packs).sort((a, b) => rank(a).localeCompare(rank(b)));
  return Object.fromEntries(ids.map(id => [id, { name: packs[id].name, about: packs[id].about || '', lang: packs[id].lang || 'fa', home: packs[id].home || '', lists: resolve(packs[id], packs), aud: Object.fromEntries(ROOMS.map(r => [r, resolveRoom(packs[id], packs, r)]).filter(x => Object.keys(x[1]).length)) }]));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { packs, problems } = readPacks();
  if (problems.length) { console.error(problems.join('\n')); console.error(`\n${problems.length} thing${problems.length === 1 ? '' : 's'} to fix.`); process.exit(1); }
  const rooms = p => ROOMS.filter(r => p.audiences && p.audiences[r]).map(r => `${Object.keys(p.audiences[r]).length} for ${r}`).join(', ');
  console.log(Object.values(packs).map(p => `${p.id}: «${p.name}»${p.base ? ' (builds on ' + p.base + ')' : ''}, ${Object.keys(p.lists).length} lists of its own${rooms(p) ? '; ' + rooms(p) : ''}`).join('\n') + '\nAll packs are complete.');
}
