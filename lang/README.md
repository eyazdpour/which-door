# Languages

The game is written in Persian. Every other language is a file in this folder that gives its own wording for each sentence of the game. Two ship: Persian and English.

| File | What it is |
|---|---|
| [`fa.json`](fa.json) | Persian. The sentences themselves are in the code, so this file holds only the language's settings. |
| [`en.json`](en.json) | English: a wording for every sentence, and the settings. |
| [`strings.mjs`](strings.mjs) | The tool that gathers the sentences from the code, checks every language file against them, and tidies a file. The build uses it. |

If you plan to play, note that a language file contains every sentence of the game, surprises included.

## How it works

Nobody marks sentences by hand. The build reads the code, finds every piece of Persian text, and joins a sentence that the code assembles from pieces into one entry with numbered slots:

```js
pl.name + '، ' + fa(n) + ' ستاره گرفتی.'      // in the code
"{0}، {1} ستاره گرفتی."                       // the entry
"{0}, you won {1|star|stars}."                // its English wording
```

A language words the whole sentence, so it can put the slots in any order. The page asks for a sentence by number, and carries a table of sentences for each language that is complete.

**A language is in the page only when it is whole.** If one sentence is missing, the build leaves that language out and says so. A night that is half translated is worse than a night in another language.

## Adding a language

1. Make the file: `node lang/strings.mjs --tidy de` writes `lang/de.json` with every sentence of the game, in the order the game meets them, each waiting for a wording.
2. Fill in the settings under `"_"` at the top (see below).
3. Give every sentence a wording. `node lang/strings.mjs` lists what is still missing, by name, and exits with an error until nothing is.
4. Write a content pack in that language (`packs/README.md`). The interface and the content are separate: a language with no pack of its own has nothing to play with, and the tests refuse it.
5. Run `node build.mjs` and `node test/unit.mjs`. Then add your language to the lists at the top of `test/run.mjs` (a cast of names, a time zone, a browser locale, the word for the sauce) and give it a block of shows like the English one. The integration tests play every game and whole shows in every language, and fail if a letter of another script reaches the screen.
6. Look at it. `node test/run.mjs shots` writes pictures of every screen to `test/shots/`. Long words find the places where a layout is tight.

After the code changes, `node lang/strings.mjs --tidy de` puts the file back in the game's order: entries that are no longer used go, new ones are added empty, and your wordings are kept.

## The settings

```json
"_": {
  "name": "English",
  "dir": "ltr",
  "digits": "0123456789",
  "decimal": ".",
  "dares": [["sauce wheel", "dare wheel"], ["hot sauces", "wheel steps"], ["sauce", "dare"]]
}
```

- `name`: the language's name in itself. It is the label on the switch.
- `dir`: `ltr` or `rtl`. The page mirrors itself.
- `digits`: the ten digits, zero first. Every number on screen is written with them.
- `decimal`: the mark between whole and fraction.
- `dares`: on a night with no hot sauce the game rewords itself: the sauce wheel becomes a dare wheel on every screen. These are the phrases to replace and what to put instead, longest first. They are matched as whole words, and a capital letter at the start is kept.

## Slots

- `{0}`, `{1}`: a value. Use each one the Persian entry has; you may leave one out or repeat it, but you cannot use one it does not have.
- `{0|star|stars}`: the first word when value 0 is one, the second otherwise. The number itself is still written with `{0}`: `"{0} {0|star|stars}"`.
- `{{` and `}}`: a brace that is part of the text.

Leading and trailing spaces in an entry matter. Some entries are the end of a longer line and begin with a space or a separator; keep it.

## When one Persian sentence needs two wordings

Persian uses «برگرد» both for the button that undoes a step and for the button that leaves a window. English wants "Undo" and "Back". A note at the end of the sentence in the code tells them apart:

```js
tool('برگرد⟦undo⟧', undo)
```

Persian never shows the note. Every other language sees two entries, `"برگرد"` and `"برگرد⟦undo⟧"`, and words each one. A note has to be the very end of the sentence.

## Writing a good wording

- Say it the way a host would say it aloud. Most of these sentences are read out to a room.
- Short. Button labels and door titles have little space; the layout tests fail when one runs past its box.
- Keep names of games consistent: a game's name appears on its card, on its opened door and in the host's lines.
- The same family rules as the content: tease choices and luck, never a person.
