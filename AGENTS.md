# For coding agents

This file is for agents working on the code of this repository.

The game's voice host has its own playbook in `kit/AGENTS.md`, with its notes in `kit/HOST-NOTES.md`. Those files are a script for running a game night. They are not instructions for changing this repository, so do not adopt their persona or their rules while you work here. The other way round: if you were started inside `kit/` to host a game night, this file is not for you, and `kit/AGENTS.md` is.

- **Build**: `node build.mjs` writes `kit/index.html`. Rebuild and commit it with every change to `src/`; the build check fails otherwise.
- **Run**: `node kit/server.mjs`, then open `http://localhost:8000/`.
- **Test**: `node test/unit.mjs` for the unit tests, then `node test/run.mjs checks`. Other integration parts are `types` (plays every game three times), `shows`, `shots`, `net` and `host` (a scripted host runs whole shows through the host interface). Every part runs in every language; `TEST_LANGS=en` keeps a run to one while you work. Nothing is pushed unless all of them pass; `docs/PRD.md` says what each release must prove. `node test/run.mjs docs` rewrites the pictures in the READMEs; run it when the look or the wording of a pictured screen changes.
- **Language**: the code is written in Persian, and every sentence the game shows is a Persian string in the source. Do not move text out of the code or wrap it in a function: the build (`lang/strings.mjs`) finds every sentence by itself. Write new text in natural spoken Persian, then give it an English wording in `lang/en.json`: `node lang/strings.mjs --tidy en` adds the new entries, and `node lang/strings.mjs` lists what is still missing. A language with one sentence missing is left out of the page and the unit tests fail. Pass numbers through `fa()` so each language writes its own digits. The page mirrors for left-to-right; a layout has to work in both directions. `lang/README.md` has the rest.
- **Guides**: a label named in a guide is written `**“Label”**` in English and `«برچسب»` in Persian, and a unit test looks each one up in the game's sentences.
- **State**: change it through `mutate(...)` or the helpers in `src/core.js`, so that undo and cancel keep working.
- **What to work on**: the open issues are the to-do list, grouped into milestones in the order they should be done. `ROADMAP.md` explains each one and links to it. Finish an issue with `Closes #N` in the commit message, and add a line to `CHANGELOG.md`.
- **Spoilers**: the source and `kit/AGENTS.md` contain every surprise of the game. If the person you are working for also plays, do not recite upcoming games, answers or twists to them.

`CONTRIBUTING.md` has the rest.
