# Which Door? Product requirements for 1.2 to 2.1

Owner: Erfan Yazdpour · Written 26 December 2026, before the work started · Extended 30 December 2026 for English, the Canadian edition, audience modes and the host's start-here guide (2.0 and 2.1) · The status table at the end is kept up to date as releases land.

This document is safe for a player to read. It describes how the show works and never what is behind a door.

## 1. Why this work

The first real night was 24 December 2026: ten players, an operator who also played, and an AI voice host driving the browser. It was a success, and it showed where the game is weak. Every requirement below traces back to something that happened that night or to an idea that followed it. The numbers in brackets are issues in the tracker.

| What happened | What it becomes |
|---|---|
| The room waited in silence while the host read the page before every step. This was the main problem. | A text interface for the host [#1, #2, #3] |
| Nobody knew how the night would unfold or why stars were personal when tribes existed. | An opening briefing [#4] |
| Games were explained in a sentence or two, and people started unsure. | Fuller rules and a worked example on every card [#5] |
| The scoreboard was too small to follow from the sofa. | A standings spotlight after every round [#6] |
| The time estimate ignored setting up, explaining and laughing. | Honest estimates, measured on real nights [#7] |
| A penalty on a player with no stars cost nothing. | Stars below zero [#8] |
| Some doors started a game for everyone, and the choice of door changed nothing. | A stake for the chooser and their tribe [#9] |
| The game was too safe. | A stakes setting [#10] |
| The look is Christmas only. | Themes for the next occasions [#11, #12] |
| One laptop and one mouse for a drawing game; one phone where the last holder could peek. | Everyone's phone [#13, #14, #15] |
| The words and customs are wired into the code. | Content packs, forfeit packs, languages [#16, #17, #18] |
| Getting it takes Git. | A release zip and a hosted copy [#19, #20] |
| A table that plays twice should meet new games. | More games [#21] |
| Friends in Canada who do not read Persian cannot play it. | An English interface, English content and a Canadian edition [#17, #22] |
| A table of children, a table with grandparents and a table of old friends are three different nights. | An audience setting [#23] |
| The download is a web page; the host that made the night is nowhere in it. | A start-here guide that ends with a talking host [#24] |

## 2. Goals

In priority order:

1. **No dead air.** The host never makes the room wait while it works out where the game is.
2. **Everyone understands** the night before the first door and each game before it starts.
3. **Scoring is fair** and the choice of a door matters.
4. **The room can follow** who is ahead without leaving the sofa.
5. **One game, many occasions and many tables.** Themes change the look; phones are welcome and never required.
6. **Other people can adopt it and adapt it** without programming.
7. **A family that reads no Persian gets the same night.** Another language is a whole night, with its own words to play with, and never a Persian night with English buttons.
8. **The room sets the tone.** The same show is gentle with children at the table, clean with three generations, and sharper among friends.
9. **The host comes in the box.** Someone who downloads the project can have a voice host running it without working out how by themselves.

Not goals: play over the internet, accounts, a hosted backend, scoring by voice recognition, replacing the operator in timed rounds, native apps.

## 3. Rules that hold in every release

These are not up for trade against any feature.

- **Local only.** The game runs on one laptop and the home Wi-Fi. No internet-facing service, no port forwarding, no accounts. The launcher serves the game page and a small local interface, and nothing else from the disk.
- **One page, no dependencies at run time.** The game stays a single self-contained page that also opens as a file. The launcher and the host wrapper need only Node.js.
- **Persian, right to left, is the reference.** Every screen is designed and tested in Persian first. Every other language is held to the same tests, in its own direction.
- **The operator is in control.** A person at the laptop records every timed or order-sensitive moment. Nothing an AI hears or says ever scores.
- **Forfeits are voluntary.** Anyone may refuse hot sauce or any other forfeit; guests marked as opted out are never asked; for children and teenagers their parents decide. No setting weakens this.
- **Private stays private.** A secret role or word is shown only to the person it belongs to. It is never on the TV, in a link, in a log, in a saved game, or in anything the host is told, until the operator releases it.
- **No spoilers on shared surfaces.** The first screen, the tools window and progress reports never name what is coming. The operator may be playing.
- **A night survives accidents.** Reload, undo and closing a card early keep working for every new feature.
- **An unjoined visitor on the Wi-Fi sees nothing** but the page itself: no roles, no controls, no host interface.

## 4. People

- **Operator.** Sets up the night, holds the keyboard for timed moments, often plays too.
- **Players.** Four to sixteen, mixed ages, on a sofa three or four metres from the TV.
- **Host.** An AI voice agent or a person. Speaks to the room, explains, announces. Presses only untimed steps.
- **Contributor.** Someone adding a theme, a content pack, a language or a game.

## 5. Requirements, and what good looks like

Each release lists what must be true and how it is checked. **[I]** is an integration test: the automated player in `test/run.mjs` drives the real page, and where relevant the real launcher and several devices, in a real browser. **[U]** is a unit test on a function or on the launcher's interface. **[R]** needs a real room and cannot be automated; these are collected in section 7.

### 1.2 A host that keeps up [#1, #2, #3]

Requirements

- **H1 Status in one call.** The game describes its state as a short text: the phase, whose turn it is, the round and choice counts, the open card and whether it is a talking or a live stage, the line to say, the rules to explain, what the room can see on screen, the controls on offer with their keys, the clock, and the standings. A structured form of the same is available for programs.
- **H2 Named actions.** Open a door, press a control, pick a player, set a number, type a name, undo, and wait for a change. Every action answers with the new status, so one step is one call.
- **H3 Three ways in.** Inside the page, for agents that drive a browser. Through the launcher, for agents on the same laptop. And a small wrapper in the kit that works as a command and as a tool server for agents that take tools.
- **H4 Cue lines belong to the host.** While a host is connected, the lines written for the host reach it through the interface and are not drawn on the TV. On a night with a human host they stay on the cards, and a switch under tools controls them.
- **H5 Live rounds stay with the operator.** The status says a round is live. Host presses are refused until it ends. Waiting returns as soon as the operator records the result.
- **H6 Nothing secret.** The status never holds a card that has not been opened, a hidden word, name or number, a role, or the private director's window.
- **H7 Laptop only.** Every host endpoint refuses a caller that is not on the laptop itself.
- **H8 The playbook teaches the interface**, and gets shorter.

What good looks like

- [I] A scripted host finishes complete shows (ten players with three choices, nine with two, five with three) using only status, actions and wait. It never reads the page and never moves the mouse.
- [I] Every step is one call: the reply to an action already contains the next status.
- [I] No status in those shows is longer than 2,500 characters, and the typical one is under 1,200.
- [I] A status call or a press through the launcher returns in under 300 ms on the laptop. Opening a door returns when its card is on screen, after the door's own swing of about a second.
- [I] During a live stage every host press is refused, and wait returns within one second of the operator's press.
- [I] Secret scan: across those shows no status contains any hidden word, name, number or role the game drew, or the title of a card before its door is open.
- [I] The same calls from another address on the network are refused.
- [I] With a host connected the TV shows no cue line; with none, it shows them.
- [U] Command parsing, status formatting and the tool-server handshake.
- [R] With the real voice host, the only pause before it speaks is its own thinking. It takes no screenshots during a show.

### 1.3 Clearer [#4, #5, #6, #7]

Requirements

- **C1 Opening briefing.** Before the first door the TV and the host explain the goal of the night, how stars lead to the final, what tribes are for, what gifts and forfeits mean and how a turn works, using the night's real numbers. It can be skipped by a table that knows the game and reopened from tools.
- **C2 Rules and an example on every card.** Each game opens with its rules in two to four lines and a short worked example the host can act out. The second time a game comes up in the same night, the rules shrink to a reminder.
- **C3 Standings spotlight.** After every complete round the whole screen shows every tribe and every player, large enough to read across a room. It is also one press away at any time.
- **C4 Honest time.** The estimate allows for explaining, settling and laughing. The game records how long each card and the whole night really took, shows it at the end, and uses a laptop's own past nights to correct its next estimate.

What good looks like

- [I] The briefing appears once per show, before the first door, with the right counts of doors, choices, gifts and tribes. Skipping works, and a reload in the middle resumes it.
- [U] Every game has rules and an example. [I] The rules stage appears for every game in the run that plays each game three times.
- [I] In the spotlight at 1920×1080 a player's name is at least 40 px tall for ten players and 30 px for sixteen. Nothing overflows at 1280×720, 1920×1080 or 5120×1440.
- [I] The spotlight follows every complete round, before any end-of-round event.
- [U] The estimate grows with players and choices and is never below the play time alone. The correction from past nights is bounded.
- [I] After an automated show, every card played has a recorded duration and the closing screen shows the total.
- [R] A table that has never played can say how the night is won before the first door opens.
- [R] On a laptop's second night the estimate is within fifteen minutes of the real length.

### 1.4 Fairer, with more bite [#8, #9, #10]

Requirements

- **F1 Penalties always count.** Stars can go below zero, at every stakes level. Negative totals show with a minus on the board, in the spotlight, in tribe averages and in the final ranking.
- **F2 Spending needs stars.** A player in debt cannot bid at the closing auction or pay for anything until they are back above zero.
- **F3 The door owner has a stake.** In every game that involves the whole room, the player who chose the door, or their tribe, has something extra to win or lose, and the card says so before play.
- **F4 A stakes setting** with three levels on the first screen. The gentlest keeps every protection of the first night. Each level up removes protections, and the first screen says in plain words what the chosen level means, without naming any game.

What good looks like

- [U] A penalty always lowers the total: three off one star leaves minus two.
- [I] Automated shows finish with negative totals handled on the board, in the spotlight, in the final ranking and at the auction, where a player in debt cannot be recorded as paying.
- [I] In every whole-room game the door owner's result differs from a bystander's in at least one outcome.
- [I] Complete shows pass at all three levels. At the gentlest level nobody ends the night without a gift, as on the first night.
- [I] At every level a forfeit can be refused and an opted-out guest is never asked.
- [R] The table feels the difference between levels, and the gentlest still suits a mixed-age family.

### 1.5 Themes, and more games [#11, #12, #21]

Requirements

- **T1 A theme is one choice on the first screen**, remembered for the next night and changeable during a show without touching scores or doors.
- **T2 What a theme sets:** palette, scenery, door style, drifting particles, the string of lights, the subtitle, tribe names and emblems, and the occasion words in game titles.
- **T3 Five themes:** Christmas (the look of the first night), New Year's Eve, Nowruz, Yalda, and a celebration theme with a title line of your own, for birthdays and everything else.
- **T4 The game suggests a theme from the date.**
- **T5 The motion switch and the system's reduced-motion setting are honoured in every theme.**
- **G1 At least five new games join the pool.** They are not described here.

What good looks like

- [I] In every theme a complete automated show finishes without error and the layout checks pass at three screen sizes.
- [I] Changing theme in the middle of a show keeps every score, door and gift.
- [U] Every theme defines every key a theme must have, and its text colours keep a contrast of at least 4.5 to 1 against their panels.
- [I] With motion off, no theme animates.
- [I] Every new game passes the three-plays run and obeys the running-order rules.
- [R] Each theme looks like its occasion on a real TV.

### 1.6 Everyone's phone [#13, #14, #15]

Requirements

- **P1 Join.** One code on the TV. A guest on the same Wi-Fi scans it, picks their name, and the phone becomes their seat. A phone that sleeps or reloads gets its seat back. The operator can free a seat.
- **P2 Private roles.** In the secret-role games each phone shows its owner's role and nobody else's. Roles are drawn inside the launcher and kept in memory only. The TV shows progress and never a role.
- **P3 Draw on your own phone.** In the drawing game each player draws on their own screen in their turn, and the TV and every other phone show the line as it is drawn.
- **P4 One phone passed round** remains a full option, for roles and for drawing. In this mode the phone locks after the last role is dealt, and only the operator's laptop can release the answer, after the vote.
- **P5 No phone at all** still works, with the manual steps of the first night.

What good looks like

- [I] Ten simulated phones join. Each one receives only its own role. Before the operator releases the answer, no role or secret word can be found in the TV page's state, its saved game, the host status, or any reply the launcher gives to a device that does not own it.
- [I] A line drawn on one phone appears on the TV and on another phone within half a second.
- [I] A phone that reloads gets its seat and its role back. A second device cannot take a claimed seat. A device that has not joined sees no roles and no controls.
- [I] In one-phone mode, after the last role the phone cannot show the answer until the laptop releases it.
- [U] The launcher's join, deal, draw and release handlers, and the fairness of the draw.
- [R] Real phones on real Wi-Fi, on iPhone and Android, including the Windows firewall prompt.

### 1.7 Content packs and forfeits [#16, #18]

Requirements

- **K1 Content packs.** Every list a game draws from lives in a pack file with a documented format. Packs sit in one folder, the build puts them into the page and refuses a pack with something missing, and the first screen chooses one.
- **K2 The Persian pack is the reference.** A second pack ships to prove that adding one takes no code.
- **K3 Forfeit packs.** Hot sauce is one pack. A pack of dares is another, for a night with no sauce in the house. Games that only make sense with real sauce step aside when there is none.

What good looks like

- [U] The pack checker rejects a pack with a missing or short list, with a message a non-programmer can act on.
- [I] A complete show passes on every shipped pack. With a no-sauce forfeit pack, no sauce step appears anywhere in an automated show.

### 2.0 English, and a Canadian edition [#17, #22]

Extended on 30 December 2026. The packs and forfeits above shipped in 1.7. This is the rest of 2.0, and it grew: the request is no longer "make translation possible" but "my friends in Canada should be able to play this at New Year".

Requirements

- **L1 Language files.** All interface text lives in language files, one per language. The game's code stays written in Persian; the build collects every sentence, including the ones the code assembles from pieces, and a language gives its own wording for each whole sentence, so word order is never forced on it. The direction of the page comes from the language, and layouts mirror.
- **L2 A language is in the page only when it is complete**: every screen, every game, the phone screens. A half-translated night is worse than none. The build names what is missing.
- **L3 Persian guides.** The launch guide has a Persian version, and both READMEs are kept in step. A Persian version of the host's playbook was part of #17 and is now #25: an AI host reads the playbook as it is, and it changes again in 2.1.
- **L4 English is the second language.** Left to right, Latin digits, "1 star" and "2 stars", and "team" where Persian says «قبیله».
- **L5 The language belongs to the device, and a show keeps its own.** The first screen has a switch, and the choice is remembered. A laptop that has already played keeps Persian; a new one starts in the browser's language and stays in it. Phones follow the TV they join. A show that has started stays in the language it started in until it is over.
- **L7 Two uses, two wordings.** Where one Persian sentence serves two purposes that another language words differently, a note in the code tells them apart, and Persian never shows it.
- **L8 The guides cannot drift.** A label that a guide names has to be a label the game shows, in that guide's language.
- **L6 Words the game swaps by itself** (hot sauce becomes dares on a night with no sauce) are swapped per language, by rules in the language file.
- **C1 English content.** A complete pack in plain international English. The first screen offers only the packs written in the language on screen.
- **C2 A Canadian pack** that builds on it: people, places, food, weather and habits a table in Canada recognises from coast to coast. It teases the weather and the politeness, never a group of people. No politicians. No Indigenous cultural items used as props. A plain word where a brand or a league would be the lazy choice. Song titles only, never lyrics.
- **C3 Canadian themes**: Canada Day, Thanksgiving, and a winter night under the northern lights. Each has its palette, doors, scenery, teams and occasion words, and passes the same contrast and layout checks as the first five.
- **C4 Every theme in every language.** A Persian-speaking family in Canada can hold a Canada Day night in Persian; an English-speaking table can hold a Nowruz night.
- **C5 Suggestions fit the table.** The theme and pack offered first follow the date, the language, and for Canadian holidays the laptop's own time zone. Nothing is looked up; nothing leaves the laptop.

What good looks like

- [U] The language tool turns every Persian sentence in the code into a numbered template, refuses a language with a sentence missing or a slot its template does not have, and reports both by name. English is complete, and no English sentence contains a Persian letter.
- [U] Numbers in each language: digits, the minus sign, the decimal mark, and the right word for zero, one and two of a thing. The sauce-to-dare swap in English, including a word that only looks like sauce.
- [U] Every pack is complete, says which language it is in, and each language has a pack to start from. Eight themes pass the contrast checks. Date suggestions are right for both languages and both kinds of time zone.
- [I] In English: every game three times with no Persian letter anywhere on screen; whole shows from first screen to credits on both English packs and on every Canadian theme; layouts at three screen sizes, left to right; phones that join an English TV are in English; a night without sauce never shows the word.
- [I] The switch on the first screen changes direction, digits and content, and survives a reload. A laptop with a saved Persian night opens in Persian. A new English laptop is still English after names are typed. A show in English stays English when the address or the device asks for Persian, comes back in English from the rehearsal, and gives way to the device's language once it is cleared.
- [U] Every label the four guides name is found in the game's own sentences for that language.
- [I] Everything that passed in Persian still passes, on a page pinned to Persian.
- [R] A native English speaker, and someone who grew up in Canada, each read a full night.

### 2.1 The room sets the tone, and the host comes in the box [#23, #24]

Requirements

- **A1 An audience setting** on the first screen: children at the table, family of all ages, or friends. Family is the default and is how the game has behaved so far.
- **A2 Children at the table.** No hot sauce at all: the wheel gives small silly dares. The most protective stakes, fixed. More time on every clock. Simpler words. Games built on taking someone's prize, voting someone out, bluffing a secret role or finishing an old saying step aside, and nobody is taken out of the race for the big prize before the final.
- **A3 Family.** Clean, and comfortable for grandparents and parents in the same room as teenagers.
- **A4 Friends.** Bolder dares, cheekier prompts, shorter clocks, and the top stakes unless the operator lowers them. Cheeky, never crude: nothing sexual, no drinking forfeits, and no joke about anyone's body, age, accent, money, health, faith or politics, in any mode.
- **A5 Content by audience.** A pack may carry lists for children and for friends that take the place of its own. They are checked like every other list. Both English packs and the Persian reference pack carry them.
- **A6 The host follows the room.** The host's status says who is in the room and in which language; the playbook has a register for each, and the lines it never crosses.
- **A7 Forfeits stay voluntary in every mode**, and a guest marked as sitting out is never asked.
- **H1 Start here, with an AI host.** One page takes someone from the download to a host that talks: what to install, how to add the folder to Codex as a project, which permission prompts to expect and what each one allows, the one prompt to paste or say, and how to turn the voice on. Checked against Codex's current documentation, and honest about which steps were verified on a real machine.
- **H2 The prompt is a file** in the kit, to copy. It works with any agent that can run a command in the folder; Codex is the worked example.
- **H3 The playbook covers both languages**: the host speaks the language on screen, and has a name and sample lines in each.
- **H4 The playbook is read whole.** Agents load `AGENTS.md` by themselves only up to a limit (Codex: 32 KiB for all instruction files together). The playbook holds what a host must know and stays well under it; the notes on every card are a second file the host reads on request.
- **H5 The game says whether it is ready.** One command checks the launcher, the page, the language and the room, and one prints the tool server's set-up with the laptop's own paths.

What good looks like

- [U] The pack checker holds audience lists to the same rules. In children mode the running order never contains a game that steps aside, the stakes and the forfeit cannot be changed, and clocks are longer; in friends mode clocks are shorter.
- [I] Whole shows in children mode and in friends mode, in both languages: no sauce step and none of the stepped-aside games in a children's night; the setting survives reload and undo; the host's status names the audience and the language.
- [U] Every command a guide or the prompt names is run against the launcher. The playbook is under 24,000 bytes, names no game, and the notes have every game under both its titles. The set-up command prints a tool server that really starts.
- [U] No list for any room in any pack contains a word that would mean it had crossed the limits in A4.
- [R] A night with real children, a night with friends, and a first-timer following the start-here guide with Codex and a microphone.

### Getting it to people [#19, #20]

- **D1 Releases.** One workflow builds, runs the tests, zips the kit and publishes a release. The README's first step becomes "download the latest release".
- **D2 A hosted copy** of the page, published with each version, to try before downloading. It needs the repository to be public.

What good looks like

- [I] The zip produced by the workflow starts on a clean machine and passes the two-device check.
- The hosted copy opens and the README links to it.

## 6. How it is tested, and when it is pushed

**Integration tests carry the most weight.** The automated player opens the real page in a real browser, with the real launcher and several simulated devices where the feature needs them, and plays the way a table would: full shows from first screen to credits, every game three times, undo and reload in the middle of things, key guards, three screen sizes. Every release adds its own part to this player, listed above.

**Unit tests** cover what can be decided without a browser: the running order, wall sizes, scoring, estimates, pack and theme checks, the launcher's interface and the host wrapper. They run in seconds with Node's own test runner.

**The gate.** A release is pushed only when all of these hold on the exact build being pushed:

1. The build is reproducible: building from the sources gives the committed page.
2. Every unit test passes.
3. The whole integration suite passes, old parts and new.
4. The guides and the changelog describe what changed.

If a release cannot meet its own definition of good, it is not pushed. Its issues stay open with a note saying what is missing. The same commands run on GitHub for every push.

## 7. Checks that need a real room

No machine can run these. They are the list for the next real night.

- The voice host's pauses, with the interface in use.
- Whether a first-time table understands the briefing.
- Names in the spotlight, read from the sofa on the real TV.
- The estimate against the clock.
- How each stakes level feels.
- Each theme on the real TV.
- Real phones joining over the real Wi-Fi.
- A full night read in English by a native speaker, and the Canadian pack by someone who grew up there.
- The three new themes on the real TV.
- Children mode with real children, and friends mode with friends.
- The start-here guide, followed by someone who has never seen the project, with Codex and a microphone.

## 8. Decisions taken where an issue left a choice

Change any of these and the work follows.

1. **Stars go below zero at every stakes level.** The first night's floor at zero is gone everywhere, since it was the unfair part. The gentlest level keeps every other protection.
2. **The middle stakes level is the default.** The first night felt too safe, so a new night starts one step up from it.
3. **A connected host switches the cue lines off the TV by itself.** No setting to remember.
4. **With everyone's phones, roles are drawn by the launcher**, in memory, instead of by one phone. It is the only place that can hand each phone its own role without the TV ever holding them.
5. **The celebration theme carries a title line of your own**, so one theme covers birthdays, anniversaries and plain game nights.
6. **A language is all or nothing.** It ships when every screen and game is translated.
7. **One release per milestone, in roadmap order**, each pushed on its own once it passes the gate.
8. **The code stays written in Persian.** English is a file of wordings beside it. The first night's language remains the one every sentence is written in first.
9. **English says "team".** The Persian word is «قبیله»; its literal English is a word with a history in Canada that a party game has no business borrowing.
10. **The language is the device's, and a show keeps the one it started in.** It is chosen on the first screen, remembered, and applied by loading the page again. A laptop that has already played stays in Persian until someone switches it. A show in progress is never re-languaged: what its opened doors say and the words it plays with are in the language it began in, so the board has no switch.
11. **Two English packs.** One in plain international English, and a Canadian one that builds on it, so a table outside Canada is not handed jokes about a country it does not live in.
12. **Canadian holidays are suggested by the laptop's time zone**, in either language. Persian occasions are suggested only in Persian. Every theme can still be picked by hand.
13. **Children mode fixes its protections.** No sauce and the gentlest stakes are part of the mode, and the first screen says so. An operator who wants otherwise picks Family.
14. **Friends mode is cheeky, not crude.** The limits in A4 are the same in every mode, because the game cannot know who is at the table.
15. **Codex is the worked example for the host**, since it is the one that ran the first night. The steps that only a real machine can confirm are marked as such.
16. **The Persian playbook is its own issue (#25).** Issue #17 is closed by the interface languages, which is what its "done when" asks for.
17. **English says "Undo" where Persian says «برگرد».** Persian uses one word for undoing a step and for leaving a window; English does not, so the language tool learned to tell two uses of one sentence apart.
18. **The first screen was rearranged for eight themes and a language switch**, and a row was left for the audience setting. The doors of the three largest walls show a game's name on up to three short lines, because English names are longer.
19. **The room is called "Who's here", and its three settings are Kids, Family and Friends.** The two reference packs were renamed "Classic" and «اصلی» so that the word family means one thing on the screen.
20. **Saying no to a dare costs a child one star, not three.** A penalty that teaches a six-year-old to do things they do not want to do is the wrong penalty.
21. **A children's night has no second twist.** Nobody is taken out of the race before the final, so the final is filled from the whole table and the room, not a jury, sends the extra finalist.
22. **Clocks that are the game itself do not follow the room**: ten seconds for three answers, and the minute everyone counts in their head.
23. **The playbook is two files.** The first is short enough for any agent to load whole; the second is the reference. The alternative was to ask every host to raise a setting in their agent, which the people this is for would not do.
24. **The tool server is the recommended way in for Codex**, because the app starts it itself, outside the sandbox that keeps commands off the network. Commands still work, and the guide says which permission they need.

## 9. Outside this work

- **Making the repository public.** GitHub is waiting for the owner's verification code. The hosted copy depends on it.
- **Version tags.** This workspace cannot push tags, so releases are cut by running the release workflow.

## 10. Status

| Release | Issues | State |
|---|---|---|
| 1.2 A host that keeps up | #1 #2 #3 | Shipped in 1.2.0 |
| 1.3 Clearer | #4 #5 #6 #7 | Shipped in 1.3.0. The two room checks wait for the next real night. |
| 1.4 Fairer, with more bite | #8 #9 #10 | Shipped in 1.4.0. How each level feels waits for a real night. |
| 1.5 Themes, and more games | #11 #12 #21 | Shipped in 1.5.0: five themes and six new games (forty-seven in all). #21 stays open by design. How each theme looks on a real TV waits for a real night. |
| 1.6 Everyone's phone | #13 #14 #15 | Shipped in 1.6.0. Tested with ten simulated phones on this machine's network address; real phones on real Wi-Fi, on iPhone and Android, wait for a real night. |
| 2.0 Packs, languages and a Canadian edition | #16 #17 #18 #22 | Packs and forfeits shipped in 1.7.0. Languages (L1 to L8) and the Canadian edition (C1 to C5) shipped in 2.0.0: English is whole (1,371 sentences), with two English packs and three Canadian themes. The native read-through and the new themes on a real TV wait for real people. The Persian playbook moved to #25. |
| 2.1 The room sets the tone | #23 #24 | Shipped in 2.1.0. Audience modes (A1 to A7) in both languages with lists for each room in every pack; the start-here guide, the prompt, the two host commands and the split playbook (H1 to H5). A night with real children, a night with friends, and the guide followed on a real machine with Codex and a microphone wait for real people (#26); the guide says which of its steps are unverified. 2.1.1 fixed two things on the first screen that GitHub's machine found: the plan could run under the bar where a browser wraps one line more, and the title lay over the top of the first themes. |
| Getting it to people | #19 #20 | Both workflows are in the repository and are started by hand. The release workflow has been run as a draft, and a draft waits for the owner to publish it: publishing a release is the owner's call. The hosted copy needs a public repository; that workflow has not run yet. |
