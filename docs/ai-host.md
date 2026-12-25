# Running the night with an AI host

The host is the voice of the show: it announces, explains and teases. A person can do it with the playbook in hand. An AI voice agent can do it too, and this page explains how.

Everything the host needs is in [`kit/AGENTS.md`](../kit/AGENTS.md): the rules of every card, what to say and when to stay silent, how to work out who is speaking, and a character, «زنگوله». That file contains every surprise, so if you are going to play, do not read it.

## What the agent has to be able to do

- **Read `AGENTS.md`** from the folder it is opened in, at the start of a conversation.
- **Hear and speak**, in Persian.
- **See a browser page**, and preferably click in it.

The first night's host was an OpenAI Codex agent with voice and its browser tool. Any agent with these three abilities should work. Products change quickly, so check what yours can do today.

## Set-up

1. Start the game so that it is open at `http://localhost:8000/` (see [`kit/LAUNCH.md`](../kit/LAUNCH.md)).
2. Open the **`kit` folder** as the agent's project or working folder. Not the repository root: the playbook has to be the `AGENTS.md` the agent finds.
3. Give the agent the browser and start it with one line:

   ```
   Open http://localhost:8000/ in the browser, full screen. You are the host: follow AGENTS.md and speak only Persian.
   ```

4. Tell it who the operator is. The playbook asks for the name.
5. Use a new conversation for every show, so the agent reads the playbook afresh.

Do a short rehearsal first: «این اجرا» on the first screen has a «تمرین» setting that plays four plain rounds with placeholder words.

## What to expect

- **The operator still matters.** Whenever a clock is running or order matters, the card shows a blue flag, the host goes silent and the person at the laptop presses the keys. This is by design: a person catches the moment of a right answer better than an agent does.
- **There will be pauses.** The agent has to look at the page before every move, and each look takes time. On the first night this was the main complaint. Until the host gets a direct interface (the first item on the [roadmap](../ROADMAP.md)), two things help: let the operator do the clicking while the host only talks, and keep the host's lines short.
- **It will sometimes get a name wrong.** The playbook tells it to hold a roll call at the start, to trust the screen over its ears, and to ask when it is unsure. Nothing is ever scored on a voice.

## A microphone in the room

The game sends nothing anywhere. An AI voice host is different: it is a microphone in your living room, run by whichever company makes the agent, under that company's terms. Tell your guests before you start.

## Without an AI

Give the `kit` folder to a friend who is not playing and ask them to read `AGENTS.md` beforehand. The cards carry the host's lines on screen, so a human host needs no script.
