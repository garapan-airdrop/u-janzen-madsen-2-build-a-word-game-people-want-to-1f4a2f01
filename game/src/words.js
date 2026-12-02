// words.js — the word list for Syllable Stack.
// Every word is split into its spoken syllables, with a one-line clue.
// Rounds 1-3 use 2-syllable words, rounds 4-6 use 3-syllable words,
// rounds 7-8 use 4-syllable words. One word per round, never repeated
// inside a single game.

const WORDS = [
  // 2 syllables
  { word: "apple", parts: ["ap", "ple"], clue: "Keeps the doctor away, so they say." },
  { word: "tiger", parts: ["ti", "ger"], clue: "Striped big cat of the jungle." },
  { word: "robot", parts: ["ro", "bot"], clue: "It beeps, it walks, it does your chores." },
  { word: "cabin", parts: ["ca", "bin"], clue: "A small wooden house in the woods." },
  { word: "guitar", parts: ["gui", "tar"], clue: "Six strings and a whole lot of rock." },
  { word: "dragon", parts: ["dra", "gon"], clue: "It breathes fire and hoards gold." },
  { word: "pilot", parts: ["pi", "lot"], clue: "Flies the plane, wears the cap." },
  { word: "window", parts: ["win", "dow"], clue: "Glass you can see through, but not walk through." },
  // 3 syllables
  { word: "banana", parts: ["ba", "na", "na"], clue: "Yellow, curved, and monkeys love it." },
  { word: "elephant", parts: ["el", "e", "phant"], clue: "The biggest land animal, with a trunk." },
  { word: "tomato", parts: ["to", "ma", "to"], clue: "Red fruit that pretends to be a vegetable." },
  { word: "computer", parts: ["com", "pu", "ter"], clue: "It runs your games and your homework." },
  { word: "butterfly", parts: ["but", "ter", "fly"], clue: "A caterpillar, all dressed up." },
  { word: "cinema", parts: ["cin", "e", "ma"], clue: "Big screen, popcorn, dark room." },
  { word: "telephone", parts: ["tel", "e", "phone"], clue: "Ring ring — someone wants to talk." },
  { word: "volcano", parts: ["vol", "ca", "no"], clue: "A mountain that sometimes explodes." },
  // 4 syllables
  { word: "alligator", parts: ["al", "li", "ga", "tor"], clue: "Armored jaws in the swamp." },
  { word: "caterpillar", parts: ["ca", "ter", "pil", "lar"], clue: "A future butterfly, still crawling." },
  { word: "helicopter", parts: ["hel", "i", "cop", "ter"], clue: "It flies straight up, blades spinning." },
  { word: "elevator", parts: ["el", "e", "va", "tor"], clue: "A little room that climbs a building." },
  { word: "information", parts: ["in", "for", "ma", "tion"], clue: "Facts, data, everything you need to know." },
  { word: "celebration", parts: ["ce", "le", "bra", "tion"], clue: "Cake, music, and a very good reason." },
  { word: "television", parts: ["te", "le", "vi", "sion"], clue: "The box that shows you the world." },
  { word: "america", parts: ["a", "mer", "i", "ca"], clue: "From sea to shining sea." },
];

// Extra fragments that never belong to any word above: pure decoys.
const DECOY_PARTS = [
  "zib", "qu", "vex", "zor", "plip", "snor", "tru", "bel",
  "fim", "gax", "lo", "mi", "ka", "do", "su", "re", "fa", "nok",
];

// All real syllables, for decoys that look plausible.
const ALL_PARTS = (() => {
  const set = new Set(DECOY_PARTS);
  for (const w of WORDS) for (const p of w.parts) set.add(p);
  return [...set];
})();

// Pick one word per round: rounds 1-3 from the 2-syllable group,
// rounds 4-6 from the 3-syllable group, rounds 7-8 from the 4-syllable
// group. `pick` is Math.random by default; pass a seeded function to
// get a fixed game (used by the ?shot= play screenshot hook).
function pickWords(count, pick) {
  const rand = pick || Math.random;
  const groups = [
    WORDS.filter((w) => w.parts.length === 2),
    WORDS.filter((w) => w.parts.length === 3),
    WORDS.filter((w) => w.parts.length === 4),
  ];
  const plan = [0, 0, 0, 1, 1, 1, 2, 2];
  const chosen = [];
  for (let i = 0; i < count; i++) {
    const group = groups[plan[i]];
    let word;
    do {
      word = group[Math.floor(rand() * group.length)];
    } while (chosen.includes(word));
    chosen.push(word);
  }
  return chosen;
}
