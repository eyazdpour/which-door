# Contributing

Thanks for wanting to make game night better. New games, better wording, themes, languages, content packs and reports from your own night are all welcome.

If you plan to play the game as a guest, note that the source, the language files, the content packs and the host's playbook show every surprise.

## Set up

You need [Node.js](https://nodejs.org) 18 or newer. Building and running need no packages.

```
git clone https://github.com/eyazdpour/which-door
cd which-door
node build.mjs          # builds kit/index.html from src/, lang/ and packs/
node kit/server.mjs     # http://localhost:8000/
```

The tests drive a real browser with [Playwright](https://playwright.dev):

```
npm install
npx playwright install chromium
npm test                          # everything, in every language: about twenty minutes
node test/unit.mjs                # unit tests: the engine, the languages, the packs, the guides, the launcher, the host wrapper (seconds)
node test/run.mjs checks          # one integration part: checks, types, shows, shots, net or host
TEST_LANGS=en node test/run.mjs types   # one part in one language, while you work on it
node lang/strings.mjs             # what each language is missing
node packs/check.mjs              # what each content pack is missing
node test/run.mjs docs            # rewrite the pictures in the READMEs, in both languages
```

Set `CHROME` to use a browser that is already installed. The tests have been run on Linux only.

## How the code is laid out

The game is plain JavaScript with no framework. `build.mjs` joins the files in `src/` into one page, `kit/index.html`, with the fonts, the languages and the content packs built in.

**The code is written in Persian.** Every sentence the game shows is a Persian string in the source, and stays there. The build reads them all out, and each other language words them in a file in `lang/`. So when you add or change a sentence, write it in Persian in the code and give it a wording in `lang/en.json`; [`lang/README.md`](lang/README.md) explains how, and how to add a language. If your Persian is not up to it, say so in the pull request and write the sentence as well as you can: someone will fix the wording.

| File | What it holds |
|---|---|
| `src/core.js` | State, saving and undo, turns, the running order, timers, the card stages, gifts, sauce |
| `src/cards.js`, `src/cards2.js`, `src/cards3.js` | The games |
| `lang/` | The languages: `en.json` words every sentence, `strings.mjs` gathers the sentences from the code and checks each language against them |
| `src/lang.js` | Which language this device opens in, and the function that fetches a sentence |
| `packs/` | The content packs and their checker. `packs/README.md` shows how to write one |
| `src/data.js`, `src/data2.js`, `src/data3.js` | How long each game takes, and the pools the running order is drawn from |
| `src/guide.js` | A worked example for every game, and what the door owner has at stake |
| `src/themes.js`, `src/themes.css` | The themes |
| `src/screens.js` | First screen, teams, board, final, tools, the one phone that is passed round |
| `src/phones.js` | Everyone's phone: a guest's seat, the TV's list of seats, roles on every phone, the shared drawing |
| `src/head.html` | Page shell and base styles; the colours are variables near the top |
| `src/setup.css`, `src/ltr.css` | The first screen's layout; the few rules that differ when the page reads left to right |
| `src/fx.css`, `src/fx.js` | The base look (Christmas): doors, tree, lights; and everything that moves |
| `kit/server.mjs` | The launcher: serves the page and pairs one phone |

Three ideas run through all of it:

- **One undo step per door.** A card runs inside a transaction. Closing it with × puts everything back; finishing it saves once. Change state with `mutate(...)` or the helpers, never by hand outside them.
- **Stages.** A card is a series of stages. A stage is either *talk* (the host explains, anyone may click) or *live* (a clock is running or order matters, and only the operator's keys work).
- **The operator's keys.** Space is always the positive result of a live round, N the negative, P a skip, S starts a clock, E ends a round.

## Adding a game

A game is one entry in `TYPES`. This is a complete one:

```js
twister: { name: 'تندگو', icon: '🌀', tone: 'play',
  async run({ sh, pl }) {
    const q = drawFrom('twisters');
    await sh.show({
      title: 'تندگو',
      say: pl.name + '، یک جمله می‌آید. سه بار پشتِ سرِ هم، تند و بدونِ غلط بگو.',
      body: rules(['اول یک بار آرام برایت می‌خوانیم.', 'بعد پانزده ثانیه وقت داری.']),
      actions: [{ k: 'go', label: 'جمله را نشان بده', kind: 'primary' }]
    });
    const ok = await attempt(sh, { title: 'تندگو', sec: 15, body: h('p', { class: 'bigword sm' }, q),
      okLabel: 'سه بار گفت!', failLabel: 'زبانش گرفت' });
    if (ok) { addStars(pl.id, 3); return 'سه ستاره'; }
    return 'زبانش گرفت';
  } },
```

- `pl` is the player whose turn it is. `sh` is the card on screen.
- `sh.show({...})` shows a stage and resolves with the key of the button that was pressed. `say` is the host's line.
- `attempt` runs one timed try: the prompt appears with the clock stopped, the operator starts it, then judges. `tallyRound` counts right answers against a clock.
- The string you return is printed on the opened door.
- Useful helpers: `drawFrom(bank)`, `addStars(id, n)`, `sauceFor(id, {reason})`, `giveGift(id, why, title)`, `choosePlayer({...})`, `chooseMany({...})`, `members(tribe)`, `rules([...])`, `big(text)`.

Then:

1. Put its words in a list in every pack that stands alone: `packs/fa-family.json` and `packs/en-family.json`. Describe the list in `LISTS` in `packs/check.mjs` (its kind, the fewest entries, what it is for) and in `packs/README.md`. Every list needs a name of its own.
2. Add it to a pool in `POOL` (first, middle or last round) and give it a length in minutes in `MIN`.
3. Give it a worked example in `GUIDE`: one or two sentences a host can read out. If the whole room plays, add `stake: 'double'` so the player who opened the door has something extra to win or lose.
4. Word its sentences in English: `node lang/strings.mjs --tidy en` adds them to `lang/en.json`, empty, in the game's order. Fill them in. A language with a sentence missing is left out of the page, and the unit tests fail until it is whole.
5. Describe it for the host in `kit/HOST-NOTES.md`, section 4, under its Persian and English titles. The playbook itself, `kit/AGENTS.md`, stays short: agents read it by themselves only up to a size limit, and a unit test holds it under 24,000 bytes.
6. Run `node build.mjs`, `node test/unit.mjs` and `node test/run.mjs types`, which plays every game three times in every language.

## Adding a theme

A theme changes how the night looks and what a few things are called. It never changes the layout or the rules. Eight ship with the game; a ninth needs five things:

1. **An entry in `THEMES`** (`src/themes.js`): `name` and `icon` for the chip on the first screen, `sub` (the subtitle under the show's name), `greet` (the host's greeting), `drift` (what falls across the screen: `snow`, `confetti`, `petals`, `embers` or `leaves`), optionally `ink` (the colours of what drifts), `flyer` (four pieces that cross the sky now and then), three `tribes` with a name, an emoji and a colour, and `words` for the two games that are named after the occasion.
2. **A drawing in `ART`** (same file): the scenery that stands by the title, under the scoreboard and at the sides. One SVG on a 200 by 262 canvas, built from fixed numbers. Gradient ids must start with `tg`, because several copies share a page.
3. **A block in `src/themes.css`** under `[data-theme="yourid"]`: the palette variables (including the two colours of the windows), the sky, the two door colours, the ring round the number, the string of lights, and what, if anything, lies on the door frames and the ground.
4. **A date range in `themeForDate`**, if the occasion has one. An occasion that belongs to one culture is suggested only where it fits: Yalda and Nowruz on a Persian screen, the Canadian holidays on a laptop in a Canadian time zone. Every theme can still be chosen by hand in every language.
5. **Its words in every language**: the names and lines in `THEMES` are Persian sentences like all the others, and need a wording in `lang/en.json`.

`node test/unit.mjs` then checks that the theme is complete and that its text keeps a contrast of at least 4.5 to 1 on panels and windows. `node test/run.mjs shots` checks the layout at three screen sizes in both directions, reads the name of every game on the narrowest opened doors, and writes pictures to `test/shots/`; look at them. Text has to be readable from a sofa.

## What the room changes, in the code

`audienceOf()` in `src/core.js` says who is at the table: `kids`, `family` or `friends`. Four things follow from it, and a new game should respect each:

- **Clocks.** Set a clock with `pace(30)`, not `30`, and print the result in the rules. The exceptions are clocks that are the game itself, such as ten seconds for three answers.
- **Games that step aside.** `KIDS_OUT` lists the games a children's table skips: anything built on taking someone's prize, voting someone out, bluffing a secret role, or knowing old sayings. If your game is one of those, add it there.
- **Forfeits.** Send a player to the wheel with `sauceFor(...)` and never by hand: it knows whether tonight is sauce or dares, what saying no costs in this room, and who is sitting out.
- **Words.** Draw from the lists with `drawFrom(...)`. The room's own lists are laid over the pack's before a show starts.

## Adding a language

A language is one file in `lang/` and at least one content pack in `packs/`, and no code. [`lang/README.md`](lang/README.md) has the steps. A language appears on the first screen only when every sentence has a wording.

## Naming a label in a guide

The guides name buttons, and a guide that names a button the screen does not show costs someone their evening. Write a label in an English guide as `**“Draw the teams”**` (bold, curly quotes) and in a Persian guide as `«قرعه‌کشیِ قبیله‌ها»`. A unit test reads every one and looks for it in the game's own sentences.

## Content

- A pack's own lists are family-friendly: a grandmother and a twelve-year-old are in the room. A pack may carry other lists for a children's table and for friends; `packs/README.md` says how.
- In every room: tease choices and luck, never a person. Nothing about looks, bodies, age, weight, accent, money, health, religion or politics, nothing sexual, and no forfeit that involves drinking.
- No song lyrics, poems or other copyrighted text. Titles, traditional proverbs and tongue twisters are fine, and so is anything you wrote yourself.
- No real private people. Famous names for guessing games are fine; politicians are not.
- Content for one country or culture teases the weather and the habits, never a group of people, and does not use anyone's culture as a prop.

## Pull requests

- Rebuild before you commit: `kit/index.html` must match `src/`. The build check fails otherwise.
- Say what you tested. For a new game, `types` and one full show are enough.
- Keep the Persian natural and spoken, and the English plain and short enough for its box. If you change the guides, keep them plain.
- One change per pull request.

## Reporting a night

The most useful report is what happened at your table: what confused people, where the room went quiet, what they asked to play again. Open an issue and tell it as it happened.
