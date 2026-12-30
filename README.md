<div align="center">

# Which Door? · کدوم در؟

**A game-show night for your living room, in English or Persian.**

A wall of numbered doors on the TV. Behind each one: a party game, a wrapped gift, a hot-sauce dare or a twist.

[فارسی](README.fa.md) · [Quick start](#quick-start) · [How a night runs](#how-a-night-runs) · [Who's here](#whos-here-children-family-or-friends) · [Languages](#languages-and-the-canadian-edition) · [An AI host](kit/START-HERE.md) · [Roadmap](ROADMAP.md)

[![build](https://github.com/eyazdpour/which-door/actions/workflows/ci.yml/badge.svg)](https://github.com/eyazdpour/which-door/actions/workflows/ci.yml)
![licence: MIT](https://img.shields.io/badge/licence-MIT-2ea44f)
![dependencies: none](https://img.shields.io/badge/dependencies-none-2ea44f)

![The wall of doors in the middle of a show](docs/screenshots/en/board.jpg)

</div>

## What it is

Which Door? («کدوم در؟», *kodoom dar*) turns a gathering into a TV game show. One laptop, mirrored to the TV, shows a wall of numbered doors. Players take turns choosing a door, and what is behind it is drawn fresh for every show from forty-seven formats: quick solo challenges, team rounds, secret-role games dealt to everyone's own phone, gifts that change hands, and hot sauce for the unlucky. Stars decide who reaches the final, and one person takes the grand prize.

The name is the question the host asks on every turn. The game was written in Persian for a Christmas Eve gathering in 2026 and first played that night by a table of ten. Since version 2.0 it also plays in English, with content of its own and an edition for tables in Canada.

- **It runs on your laptop.** The game is one HTML file. There are no accounts, nothing is sent anywhere, and it works without internet.
- **Two languages, each complete.** English, left to right, and Persian, right to left: every screen, every game, the phones. A switch on the first screen chooses.
- **Everyone gets the same chances.** Each player chooses the same number of doors, in complete rounds. Late guests catch up.
- **Mistakes are cheap.** Any step can be undone, any card can be cancelled, and a closed browser picks up where it stopped.
- **The show is different every time.** The running order is shuffled for each new game while the shape of the evening stays the same.
- **It reads the room.** One setting says who is at the table: children, a family of all ages, or friends. The forfeits, the clocks, the words, which games come up and the host's manner all follow.
- **It dresses for the occasion.** Eight themes: Christmas, New Year's Eve, Nowruz, Yalda, Canada Day, Thanksgiving, a winter night under the northern lights, and a celebration with a title of your own. The game suggests one from the date.
- **No hot sauce in the house?** The wheel hands out dares instead.
- **It can have a voice.** An optional AI host follows a playbook, has a character, and speaks the language on the screen. [Start here](kit/START-HERE.md) to set one up.

| | |
|---|---|
| ![First screen: names and settings](docs/screenshots/en/first-screen.jpg) | ![Teams drawn by lot](docs/screenshots/en/tribes.jpg) |
| ![A card: the question is read before the clock starts](docs/screenshots/en/card.jpg) | ![A gift changes hands](docs/screenshots/en/gift-handoff.jpg) |
| ![One code on the TV: everyone joins from their own phone, and each phone is shown its own secret role](docs/screenshots/en/phone-pairing.jpg) | ![On an ultrawide screen the wall stays centred](docs/screenshots/en/board-ultrawide.jpg) |

The same wall in the other seven themes:

| | |
|---|---|
| ![New Year's Eve](docs/screenshots/en/theme-newyear.jpg) | ![Canada Day](docs/screenshots/en/theme-canadaday.jpg) |
| ![Thanksgiving](docs/screenshots/en/theme-thanksgiving.jpg) | ![Northern lights](docs/screenshots/en/theme-aurora.jpg) |
| ![Nowruz](docs/screenshots/en/theme-nowruz.jpg) | ![Yalda](docs/screenshots/en/theme-yalda.jpg) |
| ![A celebration with its own title](docs/screenshots/en/theme-party.jpg) | ![The same night in Persian, right to left](docs/screenshots/board.jpg) |

## Quick start

1. **Get it.** Download the zip of the latest [release](https://github.com/eyazdpour/which-door/releases) and unpack it: that folder is everything you need on the night. If no release has been published yet, press the green **Code** button, choose **Download ZIP** and use the `kit` folder inside.
2. **Start it.**
   - Windows: double-click `kit/start.cmd`.
   - macOS and Linux: run `./start.sh` inside `kit`.
   - No Node.js? Open `kit/index.html` in a browser. Everything works except the phones.
3. **Set the table.** Mirror the laptop to the TV, say who is at the table under **“Who's here”**, type the players' names, one per line in seating order, and press **“Draw the teams”**.

The page opens in English, or in Persian if your browser speaks Persian. The switch is at the top of the first screen.

[`kit/LAUNCH.md`](kit/LAUNCH.md) covers the phones, the rehearsal mode, the settings and what to do when something goes wrong. [`kit/START-HERE.md`](kit/START-HERE.md) sets up an AI host. Neither contains spoilers.

> **Planning to play too?** Read those two and nothing else. The host's playbook and notes (`kit/AGENTS.md`, `kit/HOST-NOTES.md`), the content packs, the language files and the source list every surprise.

### What to have ready

- A laptop with a current browser, and a TV to mirror it to.
- [Node.js](https://nodejs.org) 18 or newer for the launcher. It is only needed for the phones.
- Small wrapped gifts, numbered from 1 with stickers (17 by default; any number from 0 to 40), and one grand prize kept apart.
- Hot sauces in order from mild to fierce (11 by default; 3 to 15), with toothpicks, bread, milk and yogurt. Or none at all: set **“Wheel forfeit”** to **“Dares; no sauce”**.
- Sticky notes and a marker, two red and two black playing cards, a bead or a coin.
- Phones on the same Wi-Fi, if you like: two games deal secret roles and let people draw. Everyone can use their own, one phone can be passed round, or you can play those games with no phone at all.

Hot sauce is always optional: anyone can be marked as not eating it on the first screen, and anyone may decline at the table. For children and teenagers, their parents decide.

## How a night runs

1. **Names and teams.** Players are drawn into teams by lot: two teams for four to eight players, three for nine or more.
2. **The briefing.** Five short screens say how the night is won, before the first door. A table that knows the game skips it.
3. **Rounds of doors.** In each round every player chooses one door. A show has two or three rounds. The wall sizes itself to the table, from 12 to 50 doors, so that about a quarter of them stay shut for ever.
4. **Behind a door.** Every game opens with its rules and a worked example. Then: a solo challenge, a duel, a team round, a whole-room game, a gift from the vault, a meeting with the sauce wheel, or a card that turns the standings upside down.
5. **Between rounds.** The standings fill the screen, large enough to read from the sofa. And the show interrupts itself. Twice.
6. **The final.** The leaders, and one player the others bring back, face a last challenge for the grand prize. Then the stars are spent at an auction for the gifts that are left.

The first screen shows an estimate of the running time that allows for explaining, settling and laughing: about two hours for ten players with three choices each, about an hour and forty minutes with two. The game times every card it plays, shows the real length of the night at the end, and uses it to correct that laptop's next estimate.

### Who does what

| Role | What they do |
|---|---|
| **Players** | Choose doors, play, win and lose stars and gifts. |
| **The operator** | Sits at the laptop. Clicks through cards and presses the keys during timed rounds. Can play too, with a helper for their own turns. |
| **The host** | Talks: announces, explains, teases. A person with the playbook, or an AI voice host. |

## Who's here: children, family or friends

The first setting on the first screen is who is at the table. It sets the tone of the whole night.

| | **“Kids”** | **“Family”** | **“Friends”** |
|---|---|---|---|
| The wheel | Small, silly dares. No hot sauce at all | Hot sauce, or dares if the house has none | Hot sauce or dares, and the dares are bolder |
| Saying no to a forfeit | Always allowed; costs one star | Always allowed; costs three | Always allowed; costs three |
| Stakes | The gentlest, and fixed there | Your choice; starts in the middle | Starts at the top; lower it if you like |
| Clocks | Half as long again | As the game was written | About a fifth shorter |
| Words | Simpler lists, written for children | The pack's own | Cheekier lists, written for adults |
| Games | The gentler ones only, and nobody is taken out of the race for the grand prize | All of them | All of them |
| The host | Patient and plain; hypes everyone, teases no one | Warm and clean | Quicker and drier |

**“Family”** is how the game has always played, and it is where a new night starts.

Some things are the same in every room, because the game cannot know who is at the table: forfeits are voluntary, a guest marked as sitting out is never asked, and nothing teases a person rather than a choice. There is nothing sexual and no drinking forfeit in any list, and no joke about anyone's body, age, accent, money, health, faith or politics. The tests read every list for every room and fail if one drifts.

The room's lists live in the content packs, beside the pack's own; [`packs/README.md`](packs/README.md) shows how to write them.

## Languages and the Canadian edition

The switch at the top of the first screen changes the whole page: direction, digits, every sentence, and the content the games draw from.

- **The language belongs to the device.** A new laptop opens in the language its browser speaks, and remembers what you choose. A laptop that played the Persian version before keeps Persian.
- **Phones follow the TV.** A guest who scans the code gets the page in the language of the show, whatever their own phone is set to.
- **Each language plays with its own words.** Under **“Content”** an English screen offers **“Classic”**, in plain international English, and **“Canadian”**, which builds on it with the weather, the cottage, the rink and the politeness. A Persian screen offers «اصلی» and «بهاری».
- **A laptop in Canada starts from the Canadian pack**, and is offered Canada Day, Thanksgiving and the northern lights when the calendar says so. The game goes by the laptop's own time zone. It looks nothing up and sends nothing anywhere.
- **Every theme in every language.** A Persian-speaking family in Canada can hold a Canada Day night in Persian, and an English-speaking table can hold a Nowruz night.

An address can also ask for a language: `http://localhost:8000/?lang=fa` opens in Persian without changing what the laptop remembers.

[`lang/README.md`](lang/README.md) shows how to add a language, and [`packs/README.md`](packs/README.md) how to write a content pack. Neither needs programming.

## The AI host

**[`kit/START-HERE.md`](kit/START-HERE.md) goes from the downloaded folder to a host that talks**: what to install, how to open the folder as a project, which permissions to expect and what each one allows, and the five sentences that start the host ([`kit/HOST-PROMPT.md`](kit/HOST-PROMPT.md)). Its worked example is Codex in the ChatGPT desktop app with voice, which is what hosted the first night.

`kit/AGENTS.md` is the host's playbook: what to say, when to stay silent, how to tell who is speaking, how to behave with children, a family or friends, and a character: an old-school variety-show host with a weakness for drama and bad jokes, called «زنگوله» in Persian and Jingle in English. `kit/HOST-NOTES.md` holds its notes on every card.

The game describes itself to the host: a few lines of text for every step, and short commands such as `door 12` in return. The host never looks at the page, so the room never waits for it to work out where the game is. Any voice-capable AI agent that reads an `AGENTS.md` file from its working folder and can take a tool server, run a command or drive a browser can use it. [`docs/ai-host.md`](docs/ai-host.md) has the background.

Timed rounds stay with the person at the laptop, the host is never told a word that one player must not hear, and the interface answers that laptop only.

## Settings

All on the first screen. The labels here are the English ones; [README.fa.md](README.fa.md) has the Persian.

| Setting | Choices |
|---|---|
| Language | **“English”** or **«فارسی»**, at the top |
| **“Who's here”** | **“Kids”**, **“Family”** or **“Friends”**. It sets the stakes a night starts from, and with children it fixes them and the forfeit |
| Theme | Eight chips under the title. With nothing chosen the date decides. **“Party”** takes a title of your own, typed where the subtitle is. The theme can also be changed in the middle of a show, under **“Tools”** |
| **“Doors each player picks”** | Two or three |
| **“Wall”** | **“Auto”** sizes it to the players and choices; or set it by hand, from 12 to 50 doors |
| **“Pace”** | **“Compact”** keeps close to your time; **“Full”** lets long rounds run in full |
| **“Stakes”** | **“Mild”**, **“Standard”** or **“Ruthless”**: how much protection the night gives. Forfeits are voluntary at all three |
| **“Content”** | Which pack of words the games draw from, among the packs written in the language on screen |
| **“Wheel forfeit”** | **“Hot sauce”**, or **“Dares; no sauce”** for a house with no hot sauce in it. The wheel then hands out dares, and the three games that are about the sauce itself step aside |
| Time, sauces, gifts | 45 to 180 minutes, 3 to 15 sauces, 0 to 40 gifts |
| **“Rehearsal”** | A rehearsal with placeholder words, its own save and no surprises |

## For developers

```
node build.mjs          # builds kit/index.html from src/, lang/ and packs/
node kit/server.mjs     # serves it at http://localhost:8000/
```

No packages are needed to build or run. The tests use [Playwright](https://playwright.dev):

```
npm install
npx playwright install chromium
npm test
```

| Path | What it holds |
|---|---|
| `kit/` | What runs on the night: the built page, the launcher, the host's command, playbook and notes, the guides |
| `src/core.js` | State, saving and undo, turns, the running order, timers, card stages, gifts, sauce |
| `src/cards.js`, `src/cards2.js`, `src/cards3.js` | The games, one entry each |
| `lang/` | The languages: a wording for every sentence, and the tool that gathers the sentences from the code |
| `packs/` | The content packs: every list the games draw from, the lists for children and for friends, and the checker the build runs on them |
| `src/data.js`, `src/data2.js`, `src/data3.js` | How long each game takes and the pools the running order is drawn from |
| `src/themes.js`, `src/themes.css` | The themes: names, teams, scenery and occasion words; palettes and door styles |
| `src/host.js` | The host interface: the game's state as text, and named actions |
| `src/screens.js` | First screen, teams, board, final, tools, the one phone that is passed round |
| `src/phones.js` | Everyone's phone: a guest's seat, the TV's list of seats, roles on every phone, the shared drawing |
| `src/head.html`, `src/fx.css`, `src/fx.js` | Page shell, base styles, the base (Christmas) look, and what moves on screen |
| `test/run.mjs` | Integration tests. An automated player, in every language: full shows, every card, recovery, input guards, screen sizes, phones, and a scripted host that runs whole shows through the host interface |
| `test/unit/` | Unit tests for the engine, the room, the languages, the packs, the guides, the launcher and the host's command: `node test/unit.mjs` |

The code is written in Persian, and stays that way: the build reads every sentence out of it and each language words them in a file of its own. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add a game, a theme or a language, and what a pull request needs.

## Roadmap

Everything the first night asked for has shipped. What is open now:

- **A real night with the AI host set up from the start-here page**, by someone who has not seen the project. The page says which of its steps are still unverified.
- **A third language.** French is the obvious one for a Canadian edition, and it needs a native speaker.
- **More games**, always.

Details are in [ROADMAP.md](ROADMAP.md). Ideas and pull requests are welcome.

## Privacy

The game keeps its state in your browser's local storage and nowhere else. The launcher serves one page to your own Wi-Fi and has no public address. Secret roles never reach the TV, the links or the logs before you release the answer: with one phone passed round they are drawn on that phone and stay there, and with everyone's phones they are drawn by the launcher on your laptop, kept in memory only, and shown to each phone for its own seat alone. The language and the Canadian suggestions come from the browser's language and the laptop's clock; nothing is looked up. There is no analytics and no telemetry.

## Credits and licence

Which Door? is released under the [MIT licence](LICENSE).

It includes the typefaces [Vazirmatn](https://github.com/rastikerdar/vazirmatn) and [Lalezar](https://github.com/BornaIz/Lalezar), both under the SIL Open Font License 1.1, and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase under the MIT licence. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
