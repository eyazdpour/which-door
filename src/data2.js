/* ===== Version 3: ten more formats (their lists are in the packs), and the pools the running order is drawn from ===== */
Object.assign(MIN, { five: 1.8, who: 2.7, charades: 6.5, yesno: 2, poker: 1.5, twister: 1.5, lips: 2.5, taboo: 3, meld: 2, truths: 2.5, famil: 2, hoop: 2.5, hotbox: 2.5 });
delete MIN_SHORT.who; MIN_SHORT.charades = 5.5;

/* The running order is drawn fresh for every show. Each pass has its own pool, so the evening keeps its shape
   (easy first, team play and twists in the middle, choices with consequences last) while no two shows are alike. */
const POOL = {
  first: ['who', 'gold', 'five', 'deal', 'estimate', 'memory', 'fate', 'dare', 'twister', 'famil', 'meld', 'poker', 'hotbox', 'emoji', 'luck', 'truths', 'fragments', 'give'],
  middle: ['trap', 'auction', 'transfer', 'yesno', 'duel', 'order', 'clue', 'who', 'taste', 'minute', 'split', 'five', 'taboo', 'lips', 'hoop', 'queue', 'move', 'thief', 'hotbox', 'likely'],
  last: ['council', 'thief', 'split', 'luck', 'fragments', 'who', 'transfer', 'five', 'trap', 'duel', 'give', 'taste', 'memory', 'likely', 'yesno', 'poker', 'truths', 'meld', 'move', 'twister', 'gold']
};
/* Always present when the pass has room: they carry the gifts, the sauce and the reversals. */
const ANCHOR = { first: ['gold', 'who', 'five', 'deal'], middle: ['trap', 'auction', 'transfer', 'yesno'], last: ['council', 'thief', 'split', 'luck'] };
const EASY = ['who', 'gold', 'five', 'estimate', 'memory', 'fate', 'dare', 'twister', 'famil', 'meld', 'poker', 'emoji', 'fragments'];
const QUICK = ['gold', 'fate', 'luck', 'memory', 'twister', 'poker', 'fragments', 'five', 'give', 'meld'];
const CENTRE = ['charades', 'drawspy', 'forehead'];
