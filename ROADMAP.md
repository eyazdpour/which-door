# Roadmap

Version 1.0 is the build that ran its first real night on 24 December 2026, with ten players, an operator who also played, and an AI voice host. Version 1.1 gave it a name and a wall that sizes itself. The night worked and people had a great time. It also showed plainly what to fix. This list is that night's notes turned into work, in the order it will be done.

The to-do list is the [issue tracker](https://github.com/eyazdpour/which-door/issues): each numbered heading below is a [milestone](https://github.com/eyazdpour/which-door/milestones) there, and each item links to its issue. If you have run a night of your own, your notes belong here too.

## 1.2 A host that keeps up (shipped in 1.2.0)

**The main problem on the first night was silence.** The AI host had to look at the page, think, move the mouse and look again before every step, and the room waited each time.

- **A direct interface for the host.** The game already knows exactly where it is. It will publish that as a few lines of text after every change: whose turn it is, which card and stage are showing, the buttons on offer, the line the host should say. The host fires named actions (open door 12, press this button, pick this player) and each action returns the new status. No reading of the page, no mouse. It will ship as a small addition to the launcher, with a wrapper for agents that take tools. ([#1](https://github.com/eyazdpour/which-door/issues/1))
- **Host lines move off the TV.** The cue lines on each card were written for the host and shown to everyone. They become data for the host, and the TV shows only what the players need. ([#2](https://github.com/eyazdpour/which-door/issues/2))
- **Timed rounds stay with the operator.** A person at the laptop is faster and fairer than any agent at catching the moment of a right answer. The interface tells the host when a live round starts and ends. ([#3](https://github.com/eyazdpour/which-door/issues/3))

## 1.3 Clearer (shipped in 1.3.0)

- **An opening briefing.** The first night went straight to the first door, and nobody knew how the evening would unfold. Before the first door, the TV and the host will explain the goal, how stars lead to the final, what tribes are for when stars are personal, and what gifts and sauce mean. The surprises stay surprises; the rules do not. ([#4](https://github.com/eyazdpour/which-door/issues/4))
- **Fuller rules and a worked example on every card.** One or two sentences were not enough for a room hearing a game for the first time. Every card gets a short demonstration the host walks through before play starts. ([#5](https://github.com/eyazdpour/which-door/issues/5))
- **A standings spotlight after every round.** The scoreboard at the side is too small to follow from the sofa. After each round the whole screen will show every tribe and player, and the host will read the table. ([#6](https://github.com/eyazdpour/which-door/issues/6))
- **Honest time estimates.** The estimate counts play and nothing else. It will count setting up, explaining and laughing, and the game will record how long each card really took so the defaults can be tuned from real nights. ([#7](https://github.com/eyazdpour/which-door/issues/7))

## 1.4 Fairer, with more bite (shipped in 1.4.0)

- **Stars can go below zero.** A penalty on a player with no stars cost nothing, which let someone who should have finished well under zero finish near the top. Penalties will always count. A player in debt cannot spend stars at an auction until they are back above zero. ([#8](https://github.com/eyazdpour/which-door/issues/8))
- **Whole-room cards give the chooser a stake.** Some doors started a game for everyone, with the same small reward for all, so the choice of door changed nothing and tribes did not matter. These cards will put something extra on the chooser or their tribe. ([#9](https://github.com/eyazdpour/which-door/issues/9))
- **A stakes setting.** The first night was too safe: too many shields, opt-outs and guarantees. One setting on the first screen, from gentle to ruthless, will control how much protection the game gives. Sauce stays voluntary at every level. ([#10](https://github.com/eyazdpour/which-door/issues/10))

## 1.5 Themes for the next occasions (shipped in 1.5.0)

The look is a theme chosen beside the title on the first screen: palette, scenery, door style, what drifts across the screen, tribe names and the occasion's words ([#11](https://github.com/eyazdpour/which-door/issues/11)). Five ship: Christmas, New Year's Eve, Nowruz, Yalda, and a celebration that takes a title of your own for birthdays and everything else ([#12](https://github.com/eyazdpour/which-door/issues/12)). `CONTRIBUTING.md` says what a sixth needs.

## 1.6 Everyone's phone (shipped in 1.6.0)

The drawing game asked a whole table to share one laptop and one mouse, and that did not work. The secret-role games asked them to share one phone, and the last person to hold it could tap on to the answer.

- **Join from your own phone.** Scan one code on the TV, choose your name, and your phone becomes your seat. It shows your secret role or word to you and to nobody else. ([#13](https://github.com/eyazdpour/which-door/issues/13))
- **Draw on your own screen.** In the drawing game everyone draws on their phone, and the TV and every other phone show the picture as it grows. ([#14](https://github.com/eyazdpour/which-door/issues/14))
- **Or pass one phone round.** For tables that prefer it, a single phone goes from hand to hand while the TV shows the drawing. In this mode the phone locks after the last role is dealt, and only the operator's laptop can release the answer, after the vote. ([#15](https://github.com/eyazdpour/which-door/issues/15))
- **More to come on the same link**: votes, buzzers and private prompts.

## 2.0 Packs, languages and a Canadian edition (shipped in 1.7.0 and 2.0.0)

The game began as one language and one culture, wired into the code. It was written for one Persian-speaking family, and friends in Canada who do not read Persian could not play it.

- **Content packs (shipped in 1.7.0).** The words, prompts, tongue twisters, proverbs and names live in pack files in `packs/` that anyone can edit without programming. The build checks every pack and says in plain words what is missing. A second pack, «بهاری», builds on the reference pack to show that a new one takes no code. ([#16](https://github.com/eyazdpour/which-door/issues/16))
- **Forfeit packs (shipped in 1.7.0).** Hot sauce is one kind of forfeit. For a house with no sauce in it, the wheel hands out dares from the pack instead, and the three games that are about the sauce itself step aside. ([#18](https://github.com/eyazdpour/which-door/issues/18))
- **Languages (shipped in 2.0.0).** The code stays written in Persian; the build gathers its 1,371 sentences, and a language is a file that words each one. English is the second language: left to right, with its own digits and plurals. A language reaches the page only when it is whole. The switch is on the first screen, the choice belongs to the device, phones follow the TV, and a show keeps the language it started in. `lang/README.md` says how to add a third. ([#17](https://github.com/eyazdpour/which-door/issues/17))
- **English content and a Canadian edition (shipped in 2.0.0).** A complete pack in plain international English, a Canadian pack that builds on it, and three Canadian themes: Canada Day, Thanksgiving, and a winter night under the northern lights. Every theme is available in every language. A laptop in a Canadian time zone starts from the Canadian pack and is offered the Canadian holidays by the calendar; nothing is looked up. ([#22](https://github.com/eyazdpour/which-door/issues/22))

## 2.1 The room sets the tone (shipped in 2.1.0)

- **Who's here.** One setting on the first screen: children at the table, a family of all ages, or friends. It changes the forfeits, the clocks, which games come up, the content and the host's manner. Family is where a night starts and is how the game has always behaved. The limits are the same in every room, and a test reads every list for them. ([#23](https://github.com/eyazdpour/which-door/issues/23))
- **Start here, with an AI host.** `kit/START-HERE.md` takes someone from the download to a host that talks: what to install, how to open the folder as a project, which permissions to expect, and the words to say. The host's playbook was cut to a size an agent reads whole, with its notes on every card in a file beside it. ([#24](https://github.com/eyazdpour/which-door/issues/24))

What a machine cannot check about these two is on the list for real rooms ([#26](https://github.com/eyazdpour/which-door/issues/26)): a night with real children, a night with friends, and someone who has never seen the project following the start-here page with a microphone.

## Later

- **A Persian version of the host's playbook.** The launch guide has one; the playbook is still written in English with its lines in Persian. A person who hosts from the playbook and reads only Persian needs it. ([#25](https://github.com/eyazdpour/which-door/issues/25))
- **A third language.** French is the obvious next one for a Canadian edition. It needs a native speaker: a language file, a content pack, and someone to read a whole night.

## Always open

- **More games.** Six joined in 1.5.0, which makes forty-seven. A table that plays twice should meet games it has not seen. `CONTRIBUTING.md` shows how to add one, and ideas are welcome without code. ([#21](https://github.com/eyazdpour/which-door/issues/21))

## Getting it to people

Both are prepared as workflows that are started by hand under Actions: `release` builds, tests, zips the kit, checks that the zip runs on a clean machine and publishes it; `hosted copy` publishes the page to GitHub Pages and needs the repository to be public.

- A release with a ready-made zip of the `kit` folder, for people who do not use Git. ([#19](https://github.com/eyazdpour/which-door/issues/19))
- A hosted copy to try in the browser, without the phone link. ([#20](https://github.com/eyazdpour/which-door/issues/20))

## Not planned

- Accounts, online play or a server on the internet. The game is for people in one room.
- Collecting anything about the people who play.
