// engine.js — the rules of Syllable Stack, with no DOM in it.
// A word is broken into syllables. Syllable tiles rain down the field;
// the player must click the NEXT syllable of the word before it hits the
// floor. A wrong tile, or a needed syllable that hits the floor, costs a
// heart. Stack all eight words to win.

const Engine = (() => {
  const FIELD_W = 760;
  const FIELD_H = 420;
  const ROUNDS = 8;
  const MAX_HEARTS = 3;
  const MAX_TILES = 7;
  const WORD_DONE_PAUSE_MS = 1100;

  // Small seeded RNG (mulberry32) so the ?shot=play screenshot is stable.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function currentWord(game) {
    return game.words[game.round];
  }

  function neededText(game) {
    const word = currentWord(game);
    if (!word || game.slot >= word.parts.length) return null;
    return word.parts[game.slot];
  }

  function fallSpeed(game) {
    return 55 + game.round * 9;
  }

  function spawnInterval(game) {
    return Math.max(560, 950 - game.round * 55);
  }

  function createGame(pick) {
    return {
      status: "start", // start | play | paused | worddone | over
      words: pickWords(ROUNDS, pick),
      round: 0,
      slot: 0,
      hearts: MAX_HEARTS,
      score: 0,
      combo: 0,
      bestCombo: 0,
      caught: 0,
      missed: 0,
      tiles: [],
      nextId: 1,
      spawnIn: 350,
      spawnCount: 0,
      wordsDone: [],
      wordDoneAt: 0,
      clock: 0, // ms of simulated play time; the word-done pause reads it
      over: null,
    };
  }

  function startGame(game) {
    game.status = "play";
    game.round = 0;
    game.slot = 0;
    game.hearts = MAX_HEARTS;
    game.score = 0;
    game.combo = 0;
    game.bestCombo = 0;
    game.caught = 0;
    game.missed = 0;
    game.tiles = [];
    game.wordsDone = [];
    game.over = null;
    game.spawnIn = 350;
    game.spawnCount = 0;
  }

  function spawnTile(game, rand) {
    if (game.tiles.length >= MAX_TILES) return;
    const needed = neededText(game);
    // Every third spawn is guaranteed to be the syllable the player
    // needs next, so the game can always be finished.
    const giveNeeded = needed && game.spawnCount % 3 === 2;
    let text;
    if (giveNeeded) {
      text = needed;
    } else {
      do {
        text = ALL_PARTS[Math.floor(rand() * ALL_PARTS.length)];
      } while (text === needed);
    }
    game.spawnCount++;
    game.tiles.push({
      id: game.nextId++,
      text,
      needed: text === needed,
      x: 8 + rand() * (FIELD_W - 78),
      y: -52,
      vy: fallSpeed(game) + rand() * 26,
      rot: (rand() * 12 - 6).toFixed(1),
    });
  }

  function loseHeart(game, why) {
    game.hearts--;
    game.combo = 0;
    game.missed++;
    if (game.hearts <= 0) endGame(game, false);
  }

  function endGame(game, won) {
    game.status = "over";
    const total = game.caught + game.missed;
    game.over = {
      won,
      score: game.score,
      words: game.wordsDone.length,
      accuracy: total === 0 ? 100 : Math.round((game.caught / total) * 100),
      bestCombo: game.bestCombo,
    };
  }

  // The player clicked tile `id`. Returns "good", "bad" or "none".
  function hitTile(game, id) {
    if (game.status !== "play") return "none";
    const idx = game.tiles.findIndex((t) => t.id === id);
    if (idx < 0) return "none";
    const tile = game.tiles[idx];
    game.tiles.splice(idx, 1);
    if (tile.text === neededText(game)) {
      game.caught++;
      game.combo++;
      if (game.combo > game.bestCombo) game.bestCombo = game.combo;
      game.score += 100 + Math.min(game.combo - 1, 5) * 10;
      game.slot++;
      if (game.slot >= currentWord(game).parts.length) {
        // Word complete: bonus scales with hearts still held.
        game.score += 200 + 50 * game.hearts;
        game.wordsDone.push(currentWord(game).word);
        game.tiles = [];
        game.status = "worddone";
        game.wordDoneAt = game.clock;
        return "win";
      }
      return "good";
    }
    loseHeart(game, "wrong");
    return "bad";
  }

  // Advance the simulation by dt milliseconds. Returns nothing; the
  // render layer reads the state after each call.
  function update(game, dtMs, rand, nowMs) {
    game.clock += dtMs;
    if (game.status === "worddone") {
      if (game.clock - game.wordDoneAt >= WORD_DONE_PAUSE_MS) {
        if (game.round + 1 >= ROUNDS) {
          endGame(game, true);
        } else {
          game.round++;
          game.slot = 0;
          game.spawnIn = 400;
          game.spawnCount = 0;
          game.status = "play";
        }
      }
      return;
    }
    if (game.status !== "play") return;
    const dt = dtMs / 1000;
    game.spawnIn -= dtMs;
    if (game.spawnIn <= 0) {
      spawnTile(game, rand);
      game.spawnIn = spawnInterval(game);
    }
    const floor = FIELD_H;
    for (let i = game.tiles.length - 1; i >= 0; i--) {
      const tile = game.tiles[i];
      tile.y += tile.vy * dt;
      if (tile.y > floor) {
        game.tiles.splice(i, 1);
        if (tile.needed) loseHeart(game, "missed");
        if (game.status !== "play") return;
      }
    }
  }

  return {
    FIELD_W,
    FIELD_H,
    ROUNDS,
    MAX_HEARTS,
    mulberry32,
    createGame,
    startGame,
    currentWord,
    neededText,
    hitTile,
    update,
  };
})();
