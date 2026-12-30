# Content packs

Every word the games draw from lives in this folder, one pack per file. You can change a night's content, or write a whole new one, without touching the code.

| Pack | Language | What it is |
|---|---|---|
| [`fa-family.json`](fa-family.json) | Persian | The reference pack: the content the game was first played with. It holds every list. |
| [`fa-bahar.json`](fa-bahar.json) | Persian | For Nowruz and spring. It **builds on** the reference pack and replaces five of its lists. |
| [`en-family.json`](en-family.json) | English | Plain international English: words a table anywhere can play with. It holds every list. |
| [`en-canada.json`](en-canada.json) | English | For a table in Canada. It builds on the English pack and replaces most of its lists. |

A pack is written in one language, and the first screen offers the packs written in the language on screen, under «محتوا» ("Content" in English). A show keeps the pack it was started with.

If you plan to play, note that the packs hold the answers.

## Make your own

1. Copy a small pack to a new file: `fa-bahar.json` for a Persian pack (for example `fa-mehmooni.json`), `en-canada.json` for an English one.
2. Inside, set `"id"` to the same name as the file (without `.json`), and `"name"` to what the first screen should show.
3. Keep `"base"` and put in `"lists"` only the lists you want to replace. A pack without a base stands alone and has to hold every list. A pack and its base have to be in the same language.
4. Run `node packs/check.mjs`. It tells you, in plain words, what is missing or malformed. When it says the packs are complete, run `node build.mjs`.

The build runs the same check and refuses to write a page from a pack that fails it.

## The top of a pack

```json
{
  "id": "en-canada",
  "name": "Canadian",
  "about": "For a table in Canada, on top of the Family pack.",
  "lang": "en",
  "home": "CA",
  "base": "en-family",
  "lists": { … }
}
```

- `id`: the file's name without `.json`.
- `name`: what the first screen shows. A word or two.
- `about`: one line for people reading the folder.
- `lang`: the language the pack is written in. Persian when left out.
- `home`: optional, the country the pack is written for. A laptop whose clock is set to that country starts from this pack; everywhere else the screen starts from the language's first pack that names no country. The game knows a country by its time zones and looks nothing up. `CA` is the only one so far; the checker says how to add another.
- `base`: optional, the pack this one builds on.

## The lists

| List | Fewest entries | What it holds |
|---|---|---|
| `whoFamous`, `whoChars`, `whoThings` | 20 each | People, characters and things a player has to guess they are |
| `spyPlaces` | 20 | Places for the spy game |
| `drawWords` | 3 groups of 10 | Words to draw, in named groups: `{ "حیوانات": ["اسب", …], … }` |
| `charades` | 24 | Words to act out |
| `five` | 16 | Prompts that ask for three answers in ten seconds |
| `dares` | 8 | Small dares for the dare card |
| `likely` | 8 | "Who here is most likely to…" |
| `duels` | 5 | `{ "t": "title", "d": "what the two players do" }` |
| `proverbs` | 12 | Proverbs told in pictures: `{ "e": "🐫 😴 🌱", "a": "the proverb" }` |
| `estimate` | 6 | Things in the room to count or guess |
| `shelf` | 12 | Objects for the memory shelf |
| `pictures` | 12 | Emoji pictures uncovered piece by piece |
| `clueWords` | 16 | Words for the one-word clue relay |
| `orders` | 4 | Orders to line up in without speaking |
| `twisters` | 10 | Tongue twisters |
| `lips` | 16 | Short sentences to lip-read |
| `taboo` | 16 | `{ "w": "the word", "x": ["three", "forbidden", "words"] }` |
| `meld` | 12 | Categories for the say-the-same-thing game |
| `truthTopics` | 6 | Topics for two truths and a lie |
| `letters` | 10 | Letters to start a word with |
| `familCats` | 6 | Categories for name-place-animal |
| `hoops` | 3 | Counting rules |
| `yesno` | 10 | Questions for the game where yes and no are forbidden |
| `flies` | 24 | `{ "w": "the thing", "f": true }`: true if it flies; at least ten of each |
| `whispers` | 16 | Sentences to whisper down a line, 64 characters at most |
| `tunes` | 20 | Tunes everyone can hum, by title |
| `proverbHalves` | 24 | The first half of proverbs the room can finish |
| `songwords` | 20 | Single words to find in a song |
| `forfeits` | 12 | Dares for the wheel on a night without hot sauce, from the mildest to the wildest |

No entry may appear twice in a list.

## What belongs in a pack

- Family-friendly. A grandmother and a twelve-year-old are in the room.
- Tease choices and luck, never a person. Nothing about looks, age, weight, accent, money, health, religion or politics.
- No song lyrics, poems or other copyrighted text. Titles, traditional proverbs and tongue twisters are fine, and so is anything you wrote yourself.

A pack carries words, not rules or interface text. The interface has its own files, in [`lang/`](../lang/); a new language needs both.

A pack for one country teases the weather and the habits, never a group of people. It leaves out politicians, uses a plain word where a brand would be the lazy choice, and does not use anyone's culture as a prop.
