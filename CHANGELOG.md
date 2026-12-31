# Changelog

## 2.1.1, 30 December 2026

Two things on the first screen, found by GitHub's own test machine after 2.1.0 was pushed.

- **Fixed: the plan could run under the bottom bar.** Browsers do not all wrap the same text at the same word. On GitHub's machine the lines under the settings ran to one more than on the machine the release was built on, and with the new **“Who's here”** row there was less than a line to spare: in English, at the middle stakes, the last line slid under the bar. The lines under the settings are now set a little smaller and the rows sit a touch closer, so the plan ends three lines above the bar on the machine this was written on. The tests add a line and look again, at three screen sizes, in both languages, in every room and at every stakes level, so the margin is checked wherever they run.
- **Fixed: the top of the first few themes did not answer a click.** The title's letters are tall, and the area a browser tests a click against reached down, unseen, over the upper part of the first four themes. It had been so since 2.0.0. The title no longer takes clicks, and a test presses every button of the first screen near its top, its middle and its bottom.
- The roadmap links the list of checks that need real people ([#26](https://github.com/eyazdpour/which-door/issues/26)).

## 2.1.0, 30 December 2026

The room sets the tone, and the host comes in the box.

- **Who's here.** The first setting on the first screen: **“Kids”**, **“Family”** or **“Friends”** («با بچه‌ها», «خانوادگی», «دوستانه»). **“Family”** is the game as it has always played.
- **With children at the table** there is no hot sauce at all: the wheel gives small, silly dares, and saying no costs one star instead of three. The stakes are the gentlest and stay there; the first screen shows both settings, dimmed. Clocks run half as long again. The games draw from simpler lists written for children. The games built on taking someone's prize, voting someone out, bluffing a secret role or finishing an old saying step aside (ten of them, besides the three about the sauce), and nobody is taken out of the race for the grand prize before the final.
- **Among friends** the wheel's dares are bolder and the prompts cheekier, clocks run about a fifth shorter, and the stakes start at the top, where the operator can lower them.
- **The same limits in every room.** Forfeits stay voluntary and a guest marked as sitting out is never asked. No list for any room has anything sexual, a drinking forfeit, or a joke about anyone's body, age, accent, money, health, faith or politics; a unit test reads every list and fails on a word that would mean one had drifted. One of the first night's wheel dares asked for another city's accent; it now asks for a pirate.
- **Lists for a room live in the packs.** A pack can carry lists for children and for friends beside its own, checked by the same rules, and a pack that builds on another inherits them. All four packs have them: 22 lists for children and 6 for friends in English, 11 and 6 in Persian, and a few Canadian ones on top.
- **The two reference packs have new names**, so that "family" means the room and nothing else: the English one is **“Classic”**, the Persian one «اصلی».
- **Start here, with an AI host.** `kit/START-HERE.md` (and `START-HERE.fa.md`) goes from the downloaded folder to a host that talks: what to install, how to add the folder as a project in Codex, which permissions to expect and what each one allows, how to turn the voice on, and what to do when the voice conversation reaches its time limit in the middle of a night. It says plainly which steps were tested by the project and which were written from OpenAI's documentation of 30 December 2026 without a real machine and a microphone.
- **The words that start the host** are a file, `kit/HOST-PROMPT.md`: a version to paste and five sentences to say. Both are spoiler-free.
- **`node host.mjs check`** says whether everything is ready for a host and, if not, what is missing. **`node host.mjs setup`** prints how to give an agent the tool server, with this laptop's own paths, including the full path of Node.
- **The playbook was cut in two.** Codex reads `AGENTS.md` by itself but stops at 32 KiB for all instruction files together, and the playbook had grown to 44 KB: the end of it was not being read. `kit/AGENTS.md` is now the 15 KB a host must know, including how to behave in each room and in each language; `kit/HOST-NOTES.md` is the reference behind it, with a note on every one of the forty-seven cards under its Persian and English titles, and lines to borrow in both languages. A unit test holds the playbook under 24,000 bytes.
- **The host is told who is in the room**: its status has a `room` line beside the language and the occasion. Its three tools now say which of them only read and that none reaches beyond this laptop, for agents that decide by that when to ask before a call.
- **Fixed:** on a night of dares the briefing still said that the tip of a toothpick was enough, and called one of the two things that change hands "hot". It now describes the dare wheel.
- **Fixed:** on a night of dares the line at the top of a card could still name the sauce wheel, and so could the status the AI host reads, which takes a card's heading and the host's cue as they were written. Both are reworded now, like everything else on the screen. The integration check that should have caught this was asking the page for the show in a way that always answered "no show", so it never looked; it looks now, in every game, in both languages.
- **Fixed:** a night without sauce could still draw a word to act out, a thing to guess or a sentence to lip-read that was about the sauce (the Persian reference pack has four such entries, in-jokes from the first night). Those entries now step aside with the sauce, in every list and every room; a night with sauce keeps them. This is what the repaired check found first.
- **Fixed, in the tests:** the scripted hosts check that no status gives away a word one player must not hear. That check looked for the word anywhere, so it failed by chance whenever the drawn word sat inside one of the game's own («ستار» in «ستاره»). It now looks for whole words, leaves out a drawn word the game itself also uses, says in each show's line how many it looked for, and fails if it looked for none.
- Tests: 80 unit tests (the room in the engine, lists for a room, the limits, the playbook's size and its notes on every game, the host's new commands, every command a guide names). The integration suite adds whole shows for children and for friends in both languages and on every pack, every game that stays played at a children's table, the room on the first screen at three sizes, a children's night across a reload and an undo, and scripted hosts that set the room themselves.

## 2.0.0, 30 December 2026

English, and an edition for tables in Canada. The game was written for one Persian-speaking family; friends who do not read Persian could not play it.

- **The whole game in English.** Every screen, every game, the phones, the host's status: 1,371 sentences, left to right, with Latin digits and proper plurals. Persian is unchanged and is still the language the game is written in.
- **A switch on the first screen**: **“English”** and **«فارسی»**. The language belongs to the device: a new laptop opens in the language its browser speaks and remembers what you choose; a laptop that played the Persian version keeps Persian. Phones follow the TV they join. A show keeps the language it started in until it is over. An address can ask for a language: `?lang=en`.
- **English content.** Two packs: **“Family”**, in plain international English, and **“Canadian”**, which builds on it with the weather, the cottage, the rink and the politeness. The first screen offers the packs written in the language on screen.
- **Three Canadian themes**: Canada Day, Thanksgiving, and a winter night under the northern lights, each with its own palette, doors, scenery, teams and occasion words. That makes eight. Every theme is available in every language.
- **Suggestions that fit the table.** A laptop whose clock is set to a Canadian time zone starts from the Canadian pack and is offered the Canadian holidays by the calendar, in either language. Yalda and Nowruz are suggested on a Persian screen. Nothing is looked up and nothing leaves the laptop.
- **A night without sauce reads right in English too.** The rules for rewording the sauce wheel into a dare wheel are part of each language file.
- **A first screen with room for all of it.** The language switch, eight theme chips in a row, and the plan in a grid that fits a 720-line screen.
- **Opened doors read in full.** On the three largest walls a game's name takes up to three short lines beside its number, so the longer English names fit.
- **“Undo”** is what the English top bar calls the button that takes back a step. Persian uses one word for that and for leaving a window; the language tool can now tell two uses of one sentence apart.
- **For translators**: `lang/README.md`. A language is one file and a content pack, and no code. The build finds every sentence in the source by itself, joins the ones the code assembles from pieces, and leaves a language out of the page until every sentence has a wording.
- **For pack writers**: a pack says which language it is written in and, if it likes, which country it calls home.
- **Guides**: the READMEs, the launch guides and the contributor guide follow, with pictures in both languages. The English guides now name the English labels, and a unit test looks up every label a guide names in the game's own sentences.
- The host's playbook has a section on the language of the night, and a name for the host in English. The playbook in Persian is now its own issue (#25).
- Fixed along the way: on the scoreboard, a long name no longer splits the note that someone is sitting out the sauce across two lines.
- Tests: 65 unit tests (the language tool, the English file, numbers and plurals, which language a device opens in, a show's own language, packs by language and country, eight themes, the guides' labels). The integration suite now runs every part in both languages: every game three times, whole shows on all four packs and all eight themes, layouts in both directions, every game's name on the narrowest doors, phones that join a TV in the other language, and a scripted host in English.

## 1.7.0, 27 December 2026

Content in files anyone can edit, and a night without hot sauce.

- **Content packs.** Every list the games draw from has moved out of the code into `packs/`, one pack per file, in a format described in `packs/README.md`. The build checks every pack and refuses one with something missing, with a message that says what to add. The first screen chooses the pack («محتوا»), and a show keeps the pack it started with.
- **A second pack, «بهاری»**, for Nowruz and spring. It builds on the reference pack and replaces five lists, which is all a new pack needs: no code.
- **Forfeit packs.** «جریمه‌ی گردونه» on the first screen: «سسِ تند», or «جرئت؛ بدونِ سس» for a house with no hot sauce in it. The wheel then hands out dares from the pack, mild to wild; the three games that are about the sauce itself step aside; and no screen names the sauce.
- **A Persian launch guide**, `kit/LAUNCH.fa.md`.
- **Releases and a hosted copy** are prepared as two workflows that are started by hand: one builds, tests, zips the kit, checks that the zip runs on a clean machine and publishes it as a release; the other publishes the page to GitHub Pages once the repository is public.
- Not in this release: interface languages. The interface is still Persian only; see the roadmap.
- Tests: unit tests for the pack checker's messages, the shipped packs, pack inheritance, and the night without sauce (49 in all); integration checks for the first-screen choices, whole shows on the second pack and without sauce, and every game once more without sauce.

## 1.6.0, 27 December 2026

Everyone's phone. On the first night the secret-role games shared one phone, the last person to hold it could tap on to the answer, and the drawing game asked a whole table to share one mouse.

- **Join from your own phone.** One code on the TV («اتصالِ گوشی»): a guest on the same Wi-Fi scans it and taps their own name, and that phone becomes their seat. A phone that sleeps or reloads keeps its seat; a second device cannot take a claimed seat; the operator can free one. The phone wears the night's theme and shows its owner's tribe and stars.
- **Private roles.** In the two secret-role games every phone shows its owner's role and nobody else's. The spies and the word are drawn by the launcher on the laptop, kept in memory only, and told to each phone for its own seat alone. The TV shows how many have looked, never a role.
- **Draw on your own phone.** In the drawing game each player draws one line on their own screen in their turn, and the TV and every other phone show the line as it is drawn. The laptop can take a line back or pass over a turn.
- **The answer waits for the laptop.** After the vote the operator presses «جواب را آزاد کن». Until then the answer is on no screen, in no saved game and in no reply the launcher gives. With everyone's phones the TV then shows the spy and the word itself, so nobody has to say who it was.
- **One phone passed round is still a full option**, for roles and for drawing. After the last role that phone locks: nothing on it opens the answer, and it cannot go back to an earlier role by itself; the laptop can send it one person back. The same phone carries the canvas for the drawing.
- **No phone at all still works**, the first night's way.
- **Fixed:** in 1.5.0 the picture-proverb game («ضرب‌المثلِ تصویری») came up empty, because a new list had been given the name of its list. The lists have separate names again, a unit test refuses a name used twice, and the automated player now fails if any window ever shows an unfilled value.
- The launcher's banner, the launch guide, the host's playbook and both READMEs follow.
- Tests: unit tests for the launcher's seats, roles, release, drawing and the fairness of the draw; integration tests with ten simulated phones joining by the machine's network address (own role only, no secret on the laptop before the release, a line on the TV and on another phone within half a second, a reload keeps the seat, a freed seat can be retaken), the one-phone lock and release, and the no-phone way.

## 1.5.0, 27 December 2026

Themes for the next occasions, and more behind the doors.

- **Five themes**, chosen beside the title on the first screen: Christmas (the look of the first night), New Year's Eve, Nowruz, Yalda, and «جشن», a celebration that takes a title of your own for birthdays and everything else. A theme sets the palette, the scenery, the door style, what drifts across the screen, the string of lights, the subtitle, the names and signs of the tribes, and the occasion's words in two game titles. Nothing about the layout or the rules changes.
- **The date suggests the theme** when nothing has been chosen, and the choice is remembered for the next night.
- **The theme can be changed in the middle of a show**, under «ابزار». Scores, doors, gifts and turns stay exactly as they were.
- **Motion stays optional in every theme**: the effects switch and the system's reduced-motion setting stop everything that drifts or twinkles.
- **The windows follow the theme too**: cards and dialogs take the theme's colours.
- **The host is told the occasion**: the status carries the subtitle and a greeting that fits it.
- **Six new games**, forty-seven in all. They are not named here, so that whoever reads this can still be surprised on the night; they are in `src/cards3.js` and `src/data3.js`.
- A show saved by an earlier version keeps the look of the first night.
- Tests: unit tests for theme completeness, contrast (4.5 to 1 on panels and windows), date suggestions and the new decks; integration checks for the picker, the remembered choice, the change in the middle of a show, motion off and reduced motion in every theme, every theme at three screen sizes, and one whole automated show per theme.

## 1.4.0, 27 December 2026

Fairer, with more bite. On the first night a penalty on a player with no stars cost nothing, some doors started a game for everyone in which the choice of door changed nothing, and the game felt too safe.

- **Stars can go below zero.** A penalty always counts, at every stakes level. The board, the spotlight, the tribe averages and the final ranking show the minus.
- **Spending needs stars.** A player below zero cannot buy at the closing auction or pay their way out of anything until they are back above zero.
- **The door owner has a stake.** In the thirteen games that involve the whole room, the player who opened the door has something extra to win or lose, and the card says so before play. In most of them the owner plays double: what they win is doubled, and an empty hand costs a star.
- **A stakes setting** on the first screen: «ملایم» keeps every protection of the first night, «جدی» (the default) lets the same player be targeted again and pays less for an empty door, «بی‌رحم» removes shields and the promise that nobody goes home without a gift. Hot sauce is voluntary at every level.
- A show saved by an earlier version keeps the rules it started with.

## 1.3.0, 27 December 2026

Clearer. On the first night nobody knew how the evening would unfold, games started with people unsure what to do, the scoreboard could not be read from the sofa, and the clock ran well past the estimate.

- **An opening briefing.** Before the first door, five short screens explain how the night is won: the doors and choices, why stars are personal, what tribes are for, gifts and sauce, and how a turn works, with the night's own numbers. It names no game and no surprise. A table that knows the game skips it with one press; a reload resumes it; «ابزار» reopens it.
- **Rules and a worked example on every game.** Each of the 41 games opens with its rules and one example the host acts out. Games that only had a spoken introduction now have written rules. The second time a game comes up in the same night, the example folds away.
- **A standings spotlight.** After every complete round, before anything else happens, the whole screen shows every tribe and every player, large enough to read across a room. «جدول» in the top bar opens it at any time.
- **Honest time.** The estimate now allows for explaining, settling and laughing, and says so. Every card records how long it really took, the closing screen shows the length of the night, and each real night corrects the next estimate on that laptop.
- The host's playbook explains the briefing, the fuller explanations and the spotlight.

## 1.2.0, 27 December 2026

A host that keeps up. On the first night the room waited in silence while the AI host read the page before every step.

- **The game describes itself.** After every step it writes a few lines of text for the host: the phase, whose turn it is, the card on screen, the line to say, the rules and the controls on offer. The host answers with a short command (`door 12`, `press 1`), and the reply is the next status. One step is one call, and the host never looks at the page.
- **Three ways in:** inside the page (`whichDoor.status()`), through the launcher on the laptop (`/api/host/...`), and `kit/host.mjs`, which works as a command and as a tool server (Model Context Protocol) for agents that take tools.
- **Timed rounds stay with the operator.** During a live round the game refuses the host's presses, and a waiting host is woken the moment the result is recorded.
- **Nothing secret reaches the host.** Words that one player must not hear, cards that have not been opened and the private director's window are left out of the status.
- **Laptop only.** The launcher refuses host calls from any other device, from look-alike addresses and from other web pages.
- **Cue lines leave the TV** while a host is connected, and stay on the cards for a human host.
- The playbook teaches the interface. `docs/ai-host.md` shows how to connect an agent.
- **Unit tests** join the automated player: the engine, the launcher and the wrapper are tested without a browser (`node test/unit.mjs`). They found a flaw at once: at large tables in the compact pace, two identical openers could come up in a row. Fixed.
- GitHub now runs the unit tests and the whole integration suite on every push.

## 1.1.0, 25 December 2026

- **A name.** The game is now «کدوم در؟», Which Door?, the question the host asks on every turn. On the first night its title was simply the number of doors.
- **The wall sizes itself.** The number of doors follows the players and their choices, from 12 to 50, so that every choice has a door, about a quarter of the wall stays shut, and a late guest still fits. «کمتر» and «بیشتر» set it by hand; «خودکار» hands it back.
- Doors keep their shape on small walls, and their numbers scale with the door.

## 1.0.0, 24 December 2026

The build that ran its first night on Christmas Eve 2026, under the working title 24 Doors, with one change: the first screen no longer starts with names filled in.

- A wall of 24, 36 or 40 doors, with two or three choices for every player in complete rounds.
- 41 game formats. The running order is drawn fresh for every show: three easy openers, team rounds and reversals in the middle, decisions with consequences at the end.
- Stars, tribes drawn by lot, numbered gifts in a vault, a hot-sauce wheel, two twists between rounds, a final for the grand prize and a closing auction.
- One undo step per door, cancel on every card, and a show that survives closing the browser.
- Clocks that start only after the question has been read, and timed rounds controlled from the keyboard by the operator.
- A rehearsal mode with placeholder words and its own save.
- A local launcher that pairs one phone by QR code to deal secret roles, which never reach the TV.
- A playbook for an AI voice host, with a character and rules for telling who is speaking.
- A Christmas look: doors with wreaths and snow, a lit tree, falling snow, and a switch to turn the motion off.
- An automated player that tests full shows, every game, recovery, input guards and three screen sizes.
