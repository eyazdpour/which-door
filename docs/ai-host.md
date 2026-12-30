# Running the night with an AI host

The host is the voice of the show: it announces, explains and teases. A person can do it with the playbook in hand. An AI voice agent can do it too, and this page explains how.

Everything the host needs is in [`kit/AGENTS.md`](../kit/AGENTS.md): the rules of every card, what to say and when to stay silent, how to work out who is speaking, and a character, called «زنگوله» in Persian and Jingle in English. That file contains every surprise, so if you are going to play, do not read it.

The host speaks the language of the screen. The game plays in Persian and in English, and the host's status says which one tonight is.

## How the host follows the game

The game describes itself. After every step it writes a few lines of text: the phase, whose turn it is, the card on screen, the line for the host to say, the rules to explain and the controls on offer. The host answers with a short command such as `door 12` or `press 1`, and the reply to that command is the next status. One step is one call. The host never looks at the page and never moves the mouse.

```
Which Door? status #41
phase: card · talk: yours to explain and press
turn: Nima (🦌 …)
progress: round 2 of 3 · 14 of 30 choices made
on screen: door 12 · «…»
say: «…»
rules:
  - …
controls (use: press <number>):
  1 «…»
```

Three things are built in:

- **Timed rounds stay with the operator.** When the status says `LIVE`, the game refuses the host's presses. The host waits, and is woken the moment the operator records the result.
- **Nothing secret is in the status.** A word that one player must not hear is left out, and so are cards that have not been opened and the private director's window. The host cannot give away what it was never told.
- **This laptop only.** The interface refuses every other device on the network.

Before the first door the status also carries the occasion and a greeting that fits it, for example `occasion: The Canada Day game show · greeting: «Happy Canada Day!»`, and the language of the screen, `language: English (en): the screen is in this language; speak it to the room`. The host opens the night in the right key, in the right language, whichever theme is on.

On the first night the host had no interface. It looked at the page before every move, and the room waited each time. That was the main complaint of the evening, and it is why this exists.

## What the agent has to be able to do

- **Read `AGENTS.md`** from the folder it is opened in, at the start of a conversation.
- **Hear and speak**, in the language you play in: Persian or English.
- **One of:** take a tool server (the Model Context Protocol), run commands, or drive a browser.

The first night's host was an OpenAI Codex agent with voice and its browser tool. Products change quickly, so check what yours can do today.

## Set-up

1. Start the game so that it is open at `http://localhost:8000/` (see [`kit/LAUNCH.md`](../kit/LAUNCH.md)).
2. Open the **`kit` folder** as the agent's project or working folder. Not the repository root: the playbook has to be the `AGENTS.md` the agent finds.
3. Connect the interface, in whichever way the agent supports:

   | The agent can | Give it |
   | --- | --- |
   | take a tool server | command `node`, arguments `host.mjs mcp`. It gets the tools `game_status`, `game_do` and `game_wait`. |
   | run commands | nothing more. It calls `node host.mjs status`, `node host.mjs do "door 12"` and `node host.mjs wait 20`. |
   | only drive a browser | the page. It calls `whichDoor.status()`, `whichDoor.act('door 12')` and `whichDoor.wait(20)` there. |

4. Start it with one line:

   ```
   You are the host of tonight's game: follow AGENTS.md and speak to the room only in the language the game's status names. Begin by asking the game for its status.
   ```

5. Tell it who the operator is. The playbook asks for the name.
6. Use a new conversation for every show, so the agent reads the playbook afresh.

Do a short rehearsal first: **“This run”** on the first screen has a **“Rehearsal”** setting that plays four plain rounds with placeholder words.

## For programs

The launcher answers on the laptop's own address:

| Call | Answer |
| --- | --- |
| `GET /api/host/status` | the status text. With `?format=json`, the same as data. |
| `POST /api/host/act` with `{"cmd": "door 12"}` | what happened, then the new status. |
| `GET /api/host/wait?timeout=20` | the status, as soon as it changes or after the timeout. |

`test/run.mjs host` plays whole shows through this interface and nothing else. It is the best worked example.

## What to expect

- **The operator still matters.** Whenever a clock is running or order matters, the card shows a blue flag, the host goes silent and the person at the laptop presses the keys. This is by design: a person catches the moment of a right answer better than an agent does.
- **The remaining pauses are the agent thinking and speaking.** The game answers in a fraction of a second.
- **It will sometimes get a name wrong.** The playbook tells it to hold a roll call at the start, to trust the status over its ears, and to ask when it is unsure. Nothing is ever scored on a voice.

## A microphone in the room

The game sends nothing anywhere. An AI voice host is different: it is a microphone in your living room, run by whichever company makes the agent, under that company's terms. Tell your guests before you start.

## Without an AI

Give the `kit` folder to a friend who is not playing and ask them to read `AGENTS.md` beforehand. With no AI host connected, the cards carry the host's lines on screen, so a human host needs no script.
