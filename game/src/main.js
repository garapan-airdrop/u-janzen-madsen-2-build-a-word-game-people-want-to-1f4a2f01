// main.js — boots Syllable Stack, runs the frame loop and wires input.
// The ?shot= hook stages a screenshot: ?shot=play starts a round and
// catches its first syllable through the real code path, ?shot=end shows
// the game-over screen with sample stats. With no hook the game starts
// on its title screen as a player would see it.

(() => {
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  // A fixed seed keeps the ?shot=play layout identical every render.
  const rand = shot ? Engine.mulberry32(20261203) : Math.random;
  const game = Engine.createGame(rand);

  Render.init();
  Render.render(game);

  let last = performance.now();

  function loop(now) {
    const dt = Math.min(100, now - last);
    last = now;
    Engine.update(game, dt, rand, now);
    Render.render(game);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function start() {
    Engine.startGame(game);
    Render.render(game);
  }

  function togglePause() {
    if (game.status === "play") {
      game.status = "paused";
    } else if (game.status === "paused") {
      game.status = "play";
    }
    Render.render(game);
  }

  // Tile clicks: the field delegates to the tile under the pointer.
  document.getElementById("field").addEventListener("click", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile) return;
    const result = Engine.hitTile(game, Number(tile.dataset.id));
    if (result === "good") {
      AudioFX.good(game.combo);
    } else if (result === "win") {
      AudioFX.win();
      Render.showToast("Word complete! +" + (200 + 50 * game.hearts));
    } else if (result === "bad") {
      AudioFX.bad();
      Render.shakeField();
      if (game.status === "over") AudioFX.over();
    } else {
      AudioFX.tick();
    }
    Render.render(game);
  });

  document.getElementById("btn-start").addEventListener("click", () => {
    AudioFX.good(0);
    start();
  });
  document.getElementById("btn-again").addEventListener("click", () => {
    AudioFX.good(0);
    start();
  });
  document.getElementById("btn-pause").addEventListener("click", togglePause);
  document.getElementById("btn-resume").addEventListener("click", togglePause);
  document.getElementById("btn-mute").addEventListener("click", () => {
    AudioFX.toggleMute();
    Render.render(game);
  });

  document.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
      event.preventDefault();
      togglePause();
    } else if (event.key === "r" || event.key === "R") {
      if (game.status !== "start") start();
    } else if (event.key === "m" || event.key === "M") {
      AudioFX.toggleMute();
      Render.render(game);
    }
  });

  // Screenshot staging, through the real game code only.
  if (shot === "play") {
    start();
    // Run the sim until the needed syllable is on screen (at most ~6 s),
    // then catch it for real, so one slot is filled.
    let guard = 0;
    let tile = null;
    while (guard++ < 400) {
      Engine.update(game, 16, rand, performance.now());
      const needed = Engine.neededText(game);
      tile = game.tiles.find((t) => t.text === needed);
      if (tile) break;
    }
    if (tile) Engine.hitTile(game, tile.id);
    for (let i = 0; i < 40; i++) Engine.update(game, 16, rand, performance.now());
    Render.render(game);
  } else if (shot === "end") {
    start();
    game.score = 2450;
    game.round = 5;
    game.wordsDone = ["apple", "tiger", "robot", "banana", "computer", "volcano"];
    game.caught = 14;
    game.missed = 3;
    game.bestCombo = 4;
    game.status = "over";
    game.over = { won: true, score: 2450, words: 6, accuracy: 82, bestCombo: 4 };
    Render.render(game);
  }
})();
