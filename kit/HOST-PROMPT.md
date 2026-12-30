# The words that start the host

Give these to your AI agent at the start of a new conversation, in the project that holds this folder. They contain no spoilers, so the person who plays may read them, paste them or say them.

## To paste

```
You are the host of tonight's game show, "Which Door?".

Your playbook is AGENTS.md in this folder. Follow it. If you can read files, read HOST-NOTES.md in this folder too before we start; do not read either one out to me, and tell me nothing about what is coming, because I am playing as well.

Follow the game through its tools: game_status, game_do and game_wait. If you do not have those tools, run this in this folder instead and read what it prints:

node host.mjs status

To act, run a line such as:

node host.mjs do "door 12"

and while the status says LIVE, run:

node host.mjs wait 20

Do not look at the screen, do not open a browser, and do not change any file.

Start now: read the game's status. Then speak to the room, out loud, only in the language the status names and in the manner its "room" line asks for. I am the operator. Ask me my name, and who helps when it is my turn to play.
```

## To say

If you are already talking to the agent, this is enough:

> You are the host of tonight's game show. Your playbook is AGENTS.md in this folder: follow it, and read HOST-NOTES.md too. Use the game tools, starting with the game's status, and never look at the screen. Speak to the room only in the language the status names. I am the operator and I am playing too, so tell me nothing about what is coming, and start by asking my name.

## During the night

A few things you can say to the host at any time:

- **"Stop."** It stops speaking at once and waits.
- **"Status."** It reads the game again and tells you, without spoilers, where the night is.
- **"Undo that."** It takes back the last finished step. You can also press **“Undo”** on the laptop yourself.
- **"The table knows the game."** It skips the briefing.
- **"Slower."** or **"Explain that again."**

If the voice conversation ends in the middle of a show, start a new one in the same project and give it these words again. The game has lost nothing: the host reads the status and carries on from the same step.
