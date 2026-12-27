# Content packs

Every word the games draw from lives in this folder, one pack per file. You can change a night's content, or write a whole new one, without touching the code.

- [`fa-family.json`](fa-family.json) is the reference pack: the content the game was first played with. It holds every list.
- [`fa-bahar.json`](fa-bahar.json) is a second pack for Nowruz and spring. It **builds on** the reference pack and replaces five of its lists.

The first screen offers every pack in this folder under «محتوا». A show keeps the pack it was started with.

## Make your own

1. Copy `fa-bahar.json` to a new file, for example `fa-mehmooni.json`.
2. Inside, set `"id"` to the same name as the file (without `.json`), and `"name"` to what the first screen should show.
3. Keep `"base": "fa-family"` and put in `"lists"` only the lists you want to replace. A pack without a base stands alone and has to hold every list.
4. Run `node packs/check.mjs`. It tells you, in plain words, what is missing or malformed. When it says the packs are complete, run `node build.mjs`.

The build runs the same check and refuses to write a page from a pack that fails it.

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

A pack carries words, not rules or interface text. A pack in another language still plays under a Persian interface for now; see the roadmap.
