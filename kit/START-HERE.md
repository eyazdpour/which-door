# Start here: a game night with an AI host

This page takes you from a downloaded folder to a host that talks to your living room. It is spoiler-free: read all of it, even if you are playing tonight. (فارسی: [`START-HERE.fa.md`](START-HERE.fa.md))

The worked example is **Codex in the ChatGPT desktop app**, with its voice mode, because that is what hosted the first night. Any agent that reads an `AGENTS.md` file from its working folder and can use a tool server or run a command will do; see "Another agent" near the end.

Allow twenty minutes the first time. After that it is three: start the game, open the project, start talking.

## What you need

- A laptop, and a TV to mirror it to.
- [Node.js](https://nodejs.org) 18 or newer on that laptop.
- The ChatGPT desktop app, on macOS or Windows, signed in to a plan that has ChatGPT Voice. OpenAI's page on [ChatGPT Voice](https://learn.chatgpt.com/docs/features/voice) says which plans those are, and that availability also depends on your workspace.
- A microphone that hears the whole room, and speakers the whole room can hear. A laptop on the coffee table is usually enough; a TV's own speakers are better.

## 1. Start the game

1. Unpack the folder you downloaded. This page is inside it.
2. Double-click `start.cmd` (Windows), or run `./start.sh` in a terminal in this folder (macOS, Linux). A window with text opens, and your browser opens the game at `http://localhost:8000/`. Leave both open all evening.
3. On the first screen choose the language with the switch at the top, and say who is at the table under **“Who's here”**: **“Kids”**, **“Family”** or **“Friends”**. The host takes its manner from that.
4. Mirror the laptop to the TV.

[`LAUNCH.md`](LAUNCH.md) has the rest of the first screen, the phones and the rehearsal mode.

## 2. Check that the game answers

Open a terminal in this folder and run:

```
node host.mjs check
```

It should end with a line that starts with `Ready.` If it does not, it says what is missing, in a sentence: usually that the game's window was closed, or that the page is not open in the browser.

## 3. Give the host its tools

The host does not look at your screen. It reads the game through three small tools and presses buttons through them, which is why it keeps up with the room. You connect them once per laptop.

Run this, and it prints everything below with your laptop's own paths filled in:

```
node host.mjs setup
```

Then do **one** of these:

- **In the app.** Open Settings, then MCP servers, and add a server of the STDIO kind. Give it a name, `which-door`, and the command and the two arguments that `setup` printed.
- **In a terminal.** Copy the line that starts with `codex mcp add` from what `setup` printed, and run it. This needs the Codex command-line tool; the app, the command line and the editor extension share the same list of servers.

Quit the app and open it again, so that it starts the tool server.

## 4. Open this folder as a project

In the ChatGPT desktop app, go to Codex and add a **local project**: choose this folder, the one that holds `AGENTS.md`. That file is the host's playbook, and Codex reads it by itself at the start of every chat in the project. You do not open it, and if you are playing you should not.

If you have the whole repository instead of a release (a clone, or the **Download ZIP** of all of it), choose the `kit` folder inside it, not the folder above it. The folder above has an `AGENTS.md` of its own, written for people changing the game's code, and a host that reads only that one will not know how to host.

## 5. What you will be asked to allow

| Who asks | What for | Answer |
| --- | --- | --- |
| Windows, the first time the game starts | Whether Node.js may use your network. It is what lets phones on your Wi-Fi join. | Allow, for the kind of network your home Wi-Fi is. |
| The app, when you add the project | Whether you trust this folder. | Yes. It lets Codex read the playbook in it. |
| The app, the first time the host uses a tool | Whether it may call `game_status`, `game_do` or `game_wait` from the server `which-door`. | Allow, for this chat or always. The three tools talk to the game on this laptop and to nothing else. |
| The app or your computer, when voice starts | The microphone. | Allow. |
| The app, only if you skipped step 3 | Whether it may run `node host.mjs …` outside its sandbox or with network access. | Allow for this chat. The command reaches the game on this laptop only, at the address 127.0.0.1. |

Under the message box is a permissions control. The app normally approves routine requests for you; choose the setting that asks you each time if you would rather see every one.

**What the host should never ask for:** to change a file, to open a website, to install anything, or to look at your screen. If it does, say no, and tell it: "Stay inside the game's tools." The playbook already tells it the same.

Turn screen sharing with the voice off, if your app has it (on a Mac it is called Screen context, in Settings, under Voice). The host does not need to see the screen, and the screen shows things the host is not supposed to know before the room does.

## 6. Start the host

1. In the project, open a **new** chat.
2. Before you type anything, choose **Start new voice chat**. A chat has to begin in voice mode to be a voice chat. (If your app offers **Start voice chat** inside a chat that already exists, that works too.)
3. Say the words under "To say" in [`HOST-PROMPT.md`](HOST-PROMPT.md). They are five sentences. If you would rather paste, the same file has a longer version.

The host reads the game, tells you it is ready, and asks your name.

## 7. The first two minutes

- It asks who the **operator** is. That is the person at the laptop, who presses the keys whenever a clock is running. It can be you, and you can play too: name someone to press for you when it is your own turn.
- If the names are not in yet, tell it the names in the order people are sitting, and it types them.
- Say "go". It draws the teams, starts the show, introduces itself, and asks everyone to say hello once, so that it can tell your voices apart.
- Then it walks the room through five short screens on how the night is won. If everyone has played before, say "the table knows the game".

Try it once before your guests arrive, with **“This run”** set to **“Rehearsal”** on the first screen. A rehearsal uses placeholder words and gives nothing away.

## 8. During the night

- **When a clock runs, the host goes quiet** and the operator presses the keys printed on the buttons. That is on purpose: a person catches the moment of a right answer better than any agent.
- **Say "stop"** and it stops speaking.
- **A voice conversation has a time limit.** OpenAI gave it as two hours when this was written, and a night can run longer than that. If the voice ends, open a new voice chat in the same project and say the same words. Nothing is lost: the game holds the whole night, and the host picks up at the same step.
- **If the host stalls,** keep playing. The laptop runs the whole show by itself, and the operator can click through it. Run `node host.mjs check` to see what the host is missing.

## If something does not work

| What you see | Likely cause | What to do |
| --- | --- | --- |
| `check` says the launcher is not running | The window from step 1 was closed | Start the game again. The night is kept in the browser, so nothing is lost. |
| `check` says the game page is not open | The browser tab was closed | Open `http://localhost:8000/` on this laptop. |
| The host says it has no game tools | The tool server was not added, or the app was not restarted after adding it | Step 3 again, then quit and reopen the app. It can also work without them: see the last row of the table in step 5. |
| The host describes the screen, or is slow before every step | It is looking at the page instead of using the tools | Say: "Do not look at the screen. Use game status." |
| The host speaks the wrong language | It has not read the status yet | Say: "Read the game's status and speak the language it names." |
| The host starts telling you what comes next | It has forgotten that you play too | Say: "No spoilers. I am playing." |
| There is no button to start a voice chat | Your plan, your workspace or your app version does not have it | Update the app and check OpenAI's page on ChatGPT Voice. You can still type to the host and have someone read its answers out, or host by hand. |
| The host misses half of the playbook | Another instruction file on your computer is using up Codex's limit for such files | Our playbook is about 15 KB and the limit is 32 KiB for all instruction files together. If you keep a long one of your own in your home folder's `.codex`, shorten it for the night. |

## Another agent

The host interface is not tied to one product. An agent needs to do three things: read `AGENTS.md` from the folder it is opened in, hear and speak, and either use a tool server (the Model Context Protocol) or run a command.

- With tools: the server is `node host.mjs mcp`, and `node host.mjs setup` prints the command with full paths.
- With commands: `node host.mjs status`, `node host.mjs do "door 12"` and `node host.mjs wait 20`.
- With a browser only: the playbook tells it what to call in the page. This is the slow way, and it is how the first night ran.

## Without an AI

Give this folder to a friend who is not playing and ask them to read `AGENTS.md` and `HOST-NOTES.md` beforehand. With no AI host connected, each card shows the host's line on the TV, so a person needs no script.

## What was checked, and what was not

Everything on the game's side is tested by the project's automated tests before each release: the tool server, each of the commands on this page run against the real launcher, and whole shows played through the host interface in both languages and in each kind of room.

The steps inside the ChatGPT desktop app (4 to 6, and the app's half of 3 and 5) were written from OpenAI's own documentation as it stood on 30 December 2026: the pages on [ChatGPT Voice](https://learn.chatgpt.com/docs/features/voice), [projects](https://learn.chatgpt.com/docs/projects), [tool servers](https://learn.chatgpt.com/docs/extend/mcp), [instruction files](https://learn.chatgpt.com/docs/agent-configuration/agents-md) and [permissions](https://learn.chatgpt.com/docs/sandboxing). They have not yet been followed from start to finish on a real machine with a microphone by the people who wrote this page. The names of buttons move; if one is not where this page says, the idea behind the step still holds. If you run a night this way, an issue on the project's page saying what you had to do differently would help the next person.

## A microphone in your living room

The game sends nothing anywhere. An AI voice host is different: it is a microphone in your home, run by the company that makes the agent, under that company's terms. Tell your guests before you start, and ask the parents of any children.
