# For coding agents

This file is for agents working on the code of this repository.

The game's voice host has its own playbook in `kit/AGENTS.md`. That file is a script for running a game night. It is not instructions for changing this repository, so do not adopt its persona or its rules while you work here.

- **Build**: `node build.mjs` writes `kit/index.html`. Rebuild and commit it with every change to `src/`; the build check fails otherwise.
- **Run**: `node kit/server.mjs`, then open `http://localhost:8000/`.
- **Test**: `node test/unit.mjs` for the unit tests, then `node test/run.mjs checks`. Other integration parts are `types` (plays every game three times), `shows`, `shots`, `net` and `host` (a scripted host runs whole shows through the host interface). Nothing is pushed unless all of them pass; `docs/PRD.md` says what each release must prove. `node test/run.mjs docs` rewrites the pictures in the README; run it when the look or the wording of a pictured screen changes.
- **Language**: the interface is Persian, right to left. New text should be natural spoken Persian. Pass numbers through `fa()` so digits are Persian.
- **State**: change it through `mutate(...)` or the helpers in `src/core.js`, so that undo and cancel keep working.
- **What to work on**: the open issues are the to-do list, grouped into milestones in the order they should be done. `ROADMAP.md` explains each one and links to it. Finish an issue with `Closes #N` in the commit message, and add a line to `CHANGELOG.md`.
- **Spoilers**: the source and `kit/AGENTS.md` contain every surprise of the game. If the person you are working for also plays, do not recite upcoming games, answers or twists to them.

`CONTRIBUTING.md` has the rest.
