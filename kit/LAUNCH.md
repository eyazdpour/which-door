# Launching the show

This page is spoiler-free. It covers starting the game, choosing the language, connecting the phones, rehearsing, and what to have on the table. (فارسی: [`LAUNCH.fa.md`](LAUNCH.fa.md)) The host's playbook is `AGENTS.md`; if you are playing tonight, leave that one closed.

The labels on this page are the ones an English screen shows. The Persian guide uses the Persian ones; every control is in the same place in both.

## What is in this folder

| File | What it is |
| --- | --- |
| `index.html` | The game. One file, works offline. |
| `server.mjs` | A small launcher that serves the game on this laptop and on the home Wi-Fi. |
| `start.cmd` | Double-click to run the launcher on Windows. |
| `start.sh` | Runs the launcher on macOS and Linux. |
| `host.mjs` | The AI host's way into the game: status as text, actions as short commands. |
| `START-HERE.md` | From this folder to an AI host that talks, step by step. Spoiler-free. In Persian: `START-HERE.fa.md`. |
| `HOST-PROMPT.md` | The words that start the host. Spoiler-free. |
| `AGENTS.md` | The host's playbook, for a person or an AI voice host. Contains spoilers. |
| `HOST-NOTES.md` | The host's notes on every card. Contains spoilers. |
| `LAUNCH.md` | This page. |
| `LAUNCH.fa.md` | This page in Persian. |
| `NOTICES.txt` | Licences of the fonts and the QR code library built into the game. |

## Start the game

1. Double-click **`start.cmd`**. A black window opens and your browser opens the game. Keep the window open all evening. It needs Node.js on this laptop; if Node.js is missing the window says so, and you can still open `index.html` directly.
   - On macOS or Linux, run `./start.sh` in a terminal in this folder.
   - Or, anywhere: `node server.mjs`
2. The window prints two addresses:
   - **On this laptop**: `http://localhost:8000/`. This is the screen you mirror to the TV.
   - **On the phones**: something like `http://192.168.1.23:8000/#join`. Nobody needs to type it; the game shows a QR code.
3. The first time, Windows may ask whether Node.js may use the network. Choose **Allow**. If the box has tick marks for *Private* and *Public* networks, tick the one your home Wi-Fi is set to. Windows often files a home Wi-Fi under *Public*; you can see which under Settings, Network & internet, Wi-Fi, your network's properties.
   - If Windows does not ask and the phone cannot open the page, Node.js was probably refused once in the past. Open Windows Security, Firewall & network protection, *Allow an app through firewall*, find *Node.js JavaScript Runtime* and tick the box for your network type.

Nothing here uses the internet. There is no public address, no router setting and no account.

If port 8000 is busy the launcher moves to the next free port and prints it. Use the address it prints.

**Without the launcher.** You can open `index.html` directly. Everything works except the phone link; roles can still be dealt by hand on any phone that has the page.

## Choose the language

The game plays in English, left to right, and in Persian, right to left. The switch is at the top of the first screen: **“English”** and **«فارسی»**.

- A laptop that has never played opens in the language its browser speaks: Persian for a Persian browser, English for every other. A laptop that played the Persian version before keeps Persian.
- Your choice is remembered on this laptop. Names and settings you have typed stay when you switch; the content pack changes, because a pack is written in one language.
- Choose before you start. A show keeps the language it was started in until it is over, whatever is chosen or opened in the meantime, and the board has no switch.
- Phones follow the TV: a guest who scans the code gets the page in the language of the show.
- An address can ask for a language without changing what the laptop remembers: `http://localhost:8000/?lang=fa` or `?lang=en`.

## Connect the phones

Phones are optional. Two games use them for secret roles and for drawing, and there are three ways to play those: everyone on their own phone, one phone passed round, or no phone at all. You choose when the game gets there, and you can change your mind.

**Everyone's own phone (best).** Do it while people are arriving:

1. Phones and laptop on the **same home Wi-Fi**. Not a guest network: many routers keep guests apart from each other.
2. Type the names on the first screen, then **“Connect phones”** (also under **“Tools”** during the show). A QR code appears.
3. Each guest scans it with their own camera and taps their own name. The phone greets them by name and the name gets a tick on the laptop.
4. A phone that sleeps, reloads or loses the Wi-Fi for a moment keeps its seat. If someone took the wrong name or changed phones, tap the ticked name on the laptop to free the seat.

During those games each phone shows its owner's role and nobody else's, and in the drawing game each player draws on their own screen while the TV shows the picture. The answer appears nowhere until you press **“Release the answer”** on the laptop, after the vote.

**One phone, passed round.** In the same window choose **“We only have one phone”**, scan the code with that phone, and it says **“Connected”**. It is the only phone that can deal; to use another, choose **“Disconnect this phone”**. After the last role this phone locks itself: the answer opens only from the laptop.

**No phone.** Skip all of this. The game explains what to do when it gets there.

What the laptop keeps about phones lives in memory only, and is gone when you close the black window: who took which seat, and, for a round on everyone's phones, who holds which role and what the word is. Nothing is written to disk and nothing leaves the house.

If a phone does not connect:

| What you see | Likely cause | What to do |
| --- | --- | --- |
| The page does not open on the phone | Different Wi-Fi, guest network, or the firewall is holding Node.js back | Join the same Wi-Fi; allow Node.js in Windows Firewall for your network type (step 3 above) |
| Still nothing, and the black window lists more than one phone address | The laptop has several network adapters and the game picked the wrong one | Type the next address from the black window into the phone, then enter the four-digit code the game shows |
| It worked earlier, not now | The laptop got a new address | Open **“Connect phones”** and scan the fresh code |
| The phone says the code is no longer valid | The code was already used | Scan the code that is on screen now |
| The phone says another phone has already been connected | Another phone is paired | **“Disconnect this phone”** on the laptop, then scan again |

If it still fails, skip it. When the game reaches that point, choose **“No phone”**, or **“One phone, hand to hand”** if at least one phone can open the page.

A phone that locks or switches apps hides whatever was on its screen.

## Connect an AI host (optional)

An AI voice host follows the game through `host.mjs`: it reads a few lines of text for every step and answers with short commands. It does not look at the page, so the room does not wait for it. It speaks the language of the screen, and takes its manner from **“Who's here”**.

**[`START-HERE.md`](START-HERE.md) is the full walk-through**, with the permissions to expect and the words to start the host with. In short:

1. Start the game as above and leave the page open on this laptop.
2. Open **this folder** as the agent's project or working folder, so that it reads `AGENTS.md`.
3. Give the agent one of these, whichever it can use:
   - **A tool server.** `node host.mjs setup` prints its command and arguments with this laptop's own paths. The agent then has three tools: `game_status`, `game_do` and `game_wait`.
   - **Commands.** If the agent can run commands in this folder, it needs nothing else: the playbook tells it to use `node host.mjs status`.
   - **A browser only.** The playbook tells it to call `whichDoor.status()` in the page.
4. Check it before the guests arrive: in a terminal in this folder, `node host.mjs check` should end with a line that starts with `Ready.`

The host interface answers this laptop only. A phone on the Wi-Fi cannot use it. While a host is connected, the host's cue lines are not drawn on the TV.

## Rehearsal and the real show

On the first screen, **“This run”** has two settings.

- **“Rehearsal”**: for trying the controls. It plays only four plain sample rounds with placeholder words and names, skips the surprises, and keeps its own save. It will feel repetitive; that is on purpose, so the real show stays a surprise for you. A light blue ribbon marks every screen.
- **“The real show”**: the real show.

The two saves never mix. You can switch at any time from **“Tools”**: **“Go to the rehearsal”** or **“Go to the real show”**. Each comes back exactly where you left it.

To start again from zero: **“Tools”**, then **“New game from the first screen”**, then confirm. It is safe to press on the TV: it shows nothing that is coming. Every new show is shuffled, so no two runs are alike.

## The settings on the first screen

- **The occasion**: eight chips under the title: **“Christmas”**, **“New Year”**, **“Nowruz”**, **“Yalda”**, **“Canada Day”**, **“Thanksgiving”**, **“Northern Lights”** and **“Party”**. With nothing chosen the page goes by the date and marks its suggestion with ✦. **“Party”** lets you type a title of your own where the subtitle is, for a birthday or an anniversary. The choice is remembered for next time, and can be changed in the middle of a show under **“Tools”**.
  - Yalda and Nowruz are suggested by the date on a Persian screen. Canada Day, Thanksgiving and the northern lights are suggested, in either language, on a laptop whose clock is set to a Canadian time zone. Every theme can be chosen by hand anywhere.
- **“Who's here”**: **“Kids”**, **“Family”** or **“Friends”**. It sets the tone of the night: the forfeits, the clocks, the words the games use, which games come up, and the host's manner. **“Family”** is the game as it has always played. With **“Kids”** there is no hot sauce at all, the wheel gives small silly dares, clocks are longer, and the stakes and the forfeit are fixed: both are shown, dimmed, and cannot be changed. With **“Friends”** the dares and the questions are cheekier, clocks are shorter, and the stakes start at the top, where you can lower them. Choose it before the stakes, because choosing a room sets them. A show keeps its room to the end.
- **“Players”**: one name per line, in seating order. Tap a name's chip for anyone who does not eat hot sauce.
- **“Doors each player picks”**: two or three. Everyone always gets the same number.
- **“Wall”**: on **“Auto”** it sizes itself to the table, from 12 to 50 doors, so that every choice has a door and about a quarter stay shut. **“Less”** and **“More”** set it by hand; the page tells you if your wall is too small.
- **“Pace”**: **“Compact”** keeps the evening close to your time; **“Full”** lets the longer rounds run in full.
- **“Stakes”**: how much protection the night gives. **“Mild”** is the gentlest and suits a mixed-age family; **“Standard”** is the default; **“Ruthless”** takes the safety nets away. The page says in a sentence what the chosen level means. Hot sauce is voluntary at every level, and stars can go below zero at every level.
- **“Content”**: which pack of words the games use. An English screen offers **“Classic”**, in plain international English, and **“Canadian”**, which adds the weather, the cottage, the rink and the politeness; a laptop in Canada starts from the Canadian one. A Persian screen offers its own two. A show keeps the pack it started with.
- **“Wheel forfeit”**: **“Hot sauce”**, or **“Dares; no sauce”** when there is no hot sauce in the house. The wheel then gives dares, mild to wild, and the three games that are about the sauce itself are left out. Everything else is the same, including the right to say no.
- **“Minutes we have”**: how long you have. The page shows its own estimate for the table and the pace you chose. The estimate allows for explaining and laughing, and each real night makes the next one more accurate on this laptop.

## During the show

- **“Undo”** takes back the last finished step as a whole.
- **×** on a card cancels it: everything it changed goes back and the door is sealed again.
- If the browser closes, open the address again. The show returns to the last finished step.
- **Keys.** A button that prints a key answers to that key. Space is always the positive result of a timed round. S starts a clock after the question has been read out. P skips, and a skip never counts. While a clock runs, Enter and the number keys do nothing.
- **Stars** can go below zero. A penalty always counts, and a player below zero cannot spend stars until they are back above it.
- **If the picture stutters**: **“Tools”**, then **“Visual effects: on”** switches the scenery and motion off. The game itself does not change.
- **“Tools”** is safe to open on the TV. **“Backstage (private)”** is not.

## Stop and relaunch

Click the black window and press **Ctrl+C**, or close it. Start it again with `start.cmd` or `./start.sh`. The game's progress lives in the browser, not in the launcher, so it survives a relaunch as long as you use the same browser and the same address. The phones need to join again after a relaunch.

## On the table

- The wrapped gifts, numbered from 1 with stickers. The grand prize apart.
- The hot sauces in number order, toothpicks, bread, milk and yogurt (if you are playing with sauce).
- Sticky notes and a marker.
- Two red and two black playing cards.
- A small bead or coin.
- The phones, charged.

Hot sauce is always optional, and for children and teenagers their parents decide.
