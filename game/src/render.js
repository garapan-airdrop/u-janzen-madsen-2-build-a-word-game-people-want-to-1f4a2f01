// render.js — draws the game state into the DOM. It never changes the
// rules; the engine owns the state, this file only shows it.

const Render = (() => {
  const PALETTE = [
    ["#ffe08a", "#7a5200"],
    ["#a8e6a1", "#1d4d1a"],
    ["#a8d8ff", "#123a5c"],
    ["#ffb3c1", "#6d1a2d"],
    ["#d9b8ff", "#3d1a6d"],
    ["#ffd0a8", "#6d3a00"],
  ];

  let els = null;
  let tileDivs = new Map();

  function $(id) {
    return document.getElementById(id);
  }

  function init() {
    els = {
      hudScore: $("hud-score"),
      hudRound: $("hud-round"),
      hudHearts: $("hud-hearts"),
      hudCombo: $("hud-combo"),
      slots: $("slots"),
      clue: $("clue"),
      field: $("field"),
      tower: $("tower"),
      toast: $("toast"),
      screenStart: $("screen-start"),
      screenPlay: $("screen-play"),
      screenOver: $("screen-over"),
      overTitle: $("over-title"),
      overStats: $("over-stats"),
      pauseOverlay: $("pause-overlay"),
      btnMute: $("btn-mute"),
    };
  }

  function tileColor(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return PALETTE[h % PALETTE.length];
  }

  function syncTiles(game) {
    const seen = new Set();
    for (const tile of game.tiles) {
      seen.add(tile.id);
      let div = tileDivs.get(tile.id);
      if (!div) {
        div = document.createElement("div");
        div.className = "tile";
        div.dataset.id = String(tile.id);
        const [bg, fg] = tileColor(tile.text);
        div.style.background = bg;
        div.style.color = fg;
        div.textContent = tile.text;
        els.field.appendChild(div);
        tileDivs.set(tile.id, div);
      }
      div.style.transform =
        "translate(" + tile.x + "px," + tile.y + "px) rotate(" + tile.rot + "deg)";
    }
    for (const [id, div] of tileDivs) {
      if (!seen.has(id)) {
        div.remove();
        tileDivs.delete(id);
      }
    }
  }

  function syncSlots(game) {
    const word = Engine.currentWord(game);
    if (!word) return;
    els.slots.innerHTML = "";
    word.parts.forEach((part, i) => {
      const slot = document.createElement("div");
      slot.className = "slot";
      if (i < game.slot) {
        slot.classList.add("filled");
        slot.textContent = part;
      } else if (i === game.slot) {
        slot.classList.add("next");
        slot.textContent = "?";
      } else {
        slot.textContent = "·";
      }
      els.slots.appendChild(slot);
    });
    els.clue.textContent = "Clue: " + word.clue;
  }

  function syncTower(game) {
    els.tower.innerHTML = "";
    for (const word of game.wordsDone) {
      const block = document.createElement("div");
      block.className = "tower-block";
      block.textContent = word;
      els.tower.appendChild(block);
    }
  }

  function syncHud(game) {
    els.hudScore.textContent = "Score " + game.score;
    els.hudRound.textContent = "Word " + Math.min(game.round + 1, Engine.ROUNDS) + " / " + Engine.ROUNDS;
    let hearts = "";
    for (let i = 0; i < Engine.MAX_HEARTS; i++) {
      hearts += i < game.hearts ? "♥" : "♡";
    }
    els.hudHearts.textContent = hearts;
    els.hudHearts.classList.toggle("low", game.hearts === 1);
    els.hudCombo.textContent = game.combo > 1 ? "Combo ×" + game.combo : "";
  }

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.remove("show");
    // Restart the CSS animation by re-adding the class next frame.
    requestAnimationFrame(() => els.toast.classList.add("show"));
  }

  function shakeField() {
    els.field.classList.remove("shake");
    requestAnimationFrame(() => els.field.classList.add("shake"));
  }

  function render(game) {
    if (!els) init();
    const playing = game.status === "play" || game.status === "paused" || game.status === "worddone";
    els.screenStart.classList.toggle("hidden", game.status !== "start");
    els.screenPlay.classList.toggle("hidden", !playing);
    els.screenOver.classList.toggle("hidden", game.status !== "over");
    els.pauseOverlay.classList.toggle("hidden", game.status !== "paused");
    if (game.status !== "start") syncHud(game);
    if (playing) {
      syncSlots(game);
      syncTower(game);
      syncTiles(game);
    }
    if (game.status === "over" && game.over) {
      els.overTitle.textContent = game.over.won
        ? "You stacked them all!"
        : "Out of hearts!";
      els.overStats.innerHTML =
        "Final score <b>" + game.over.score + "</b><br>" +
        "Words stacked <b>" + game.over.words + " / " + Engine.ROUNDS + "</b><br>" +
        "Catch accuracy <b>" + game.over.accuracy + "%</b><br>" +
        "Best combo <b>×" + game.over.bestCombo + "</b>";
    }
    els.btnMute.textContent = AudioFX.isMuted() ? "🔇 Muted" : "🔊 Sound";
  }

  return { init, render, showToast, shakeField };
})();
