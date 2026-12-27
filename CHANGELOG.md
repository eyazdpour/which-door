# Changelog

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
