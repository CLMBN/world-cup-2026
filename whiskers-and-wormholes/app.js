/* ════════════════════════════════════════════════
   Whiskers and Wormholes — a silly space adventure
   Collect stardust on 3 planets, then fix the broom
   and fly home. 🐱‍🚀✨
   ════════════════════════════════════════════════ */

/* Block iOS double-tap-to-zoom (fires even over disabled buttons & gaps) */
(function () {
  let lastTap = 0;
  document.addEventListener("touchend", (e) => {
    const now = Date.now();
    if (now - lastTap <= 320) e.preventDefault();
    lastTap = now;
  }, { passive: false });
})();

const SAVE_KEY = "whiskersSave_v1";

// ---- game state ----
let state = {
  catName: "",
  stardust: 0,
  planetsDone: { baking: false, maze: false, memory: false },
};

function save() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ---------- screen switching ----------
const screens = ["start", "hub", "baking", "maze", "memory", "win"];
function show(name) {
  screens.forEach((s) => document.getElementById(`screen-${s}`).classList.toggle("active", s === name));
  document.getElementById("hud").classList.toggle("hidden", name === "start");
  if (name !== "hub") hideHamster();
  if (name === "hub") { renderHub(); scheduleHamster(); }
  if (name === "baking") initBaking();
  if (name === "maze") initMaze();
  if (name === "memory") initMemory();
  if (name === "win") {
    document.getElementById("win-line").textContent =
      `${state.catName} collected enough stardust and is flying home!`;
  }
}

function renderHud() {
  document.getElementById("hud-count").textContent = state.stardust;
}
function addStardust(n) {
  state.stardust += n;
  save();
  renderHud();
}

// ---------- fx helpers ----------
function spawnFx(emoji, x, y) {
  const layer = document.getElementById("fx-layer");
  const el = document.createElement("div");
  el.className = "fx";
  el.textContent = emoji;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
function burstFx(emojis, centerX, centerY, count = 8) {
  for (let i = 0; i < count; i++) {
    const dx = (Math.random() - 0.5) * 140;
    setTimeout(() => spawnFx(pick(emojis), centerX + dx, centerY), i * 40);
  }
}
function shakeScreen(name) {
  const el = document.getElementById(`screen-${name}`);
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

// ══════════════════════════════════════════════
// START SCREEN
// ══════════════════════════════════════════════
document.getElementById("btn-start").addEventListener("click", () => {
  const name = document.getElementById("name-input").value.trim();
  state.catName = name || "Whiskers";
  save();
  document.getElementById("hub-cat-name").textContent = state.catName;
  show("hub");
});

// ══════════════════════════════════════════════
// HUB / SPACE MAP
// ══════════════════════════════════════════════
function renderHub() {
  document.getElementById("hub-cat-name").textContent = state.catName;
  for (const key of ["baking", "maze", "memory"]) {
    const btn = document.getElementById(`planet-${key}`);
    const status = document.getElementById(`status-${key}`);
    const done = state.planetsDone[key];
    btn.classList.toggle("done", done);
    status.textContent = done ? "Completed! ✓" : "Not visited";
  }
  const allDone = Object.values(state.planetsDone).every(Boolean);
  document.getElementById("btn-fix-broom").classList.toggle("hidden", !allDone);
  document.getElementById("hub-msg").textContent = "";
}

document.querySelectorAll(".planet-btn").forEach((btn) => {
  btn.addEventListener("click", () => show(btn.dataset.planet));
});
document.getElementById("btn-fix-broom").addEventListener("click", () => {
  clearTimeout(hamsterTimer);
  show("win");
});
document.getElementById("btn-play-again").addEventListener("click", () => {
  state = { catName: state.catName, stardust: 0, planetsDone: { baking: false, maze: false, memory: false } };
  save();
  renderHud();
  document.getElementById("name-input").value = state.catName;
  show("start");
});
document.querySelectorAll("[data-back]").forEach((btn) => btn.addEventListener("click", () => show("hub")));

// ---- hamster sidekick minigame ----
let hamsterTimer = null;
function scheduleHamster() {
  clearTimeout(hamsterTimer);
  hamsterTimer = setTimeout(spawnHamster, 3000 + Math.random() * 4000);
}
function spawnHamster() {
  const hubScreen = document.getElementById("screen-hub");
  if (!hubScreen.classList.contains("active")) return;
  const el = document.getElementById("hamster");
  const maxX = hubScreen.clientWidth - 60;
  const maxY = Math.max(hubScreen.clientHeight - 400, 120);
  el.style.left = `${20 + Math.random() * Math.max(maxX - 20, 40)}px`;
  el.style.top = `${240 + Math.random() * maxY}px`;
  el.classList.remove("hidden");
  const missTimer = setTimeout(() => {
    hideHamster();
    document.getElementById("hub-msg").textContent = "The hamster floated away... 🐹💨";
    scheduleHamster();
  }, 2600);
  el.onclick = (e) => {
    clearTimeout(missTimer);
    const rect = el.getBoundingClientRect();
    burstFx(["✨", "⭐", "💫"], rect.left, rect.top);
    hideHamster();
    addStardust(3);
    document.getElementById("hub-msg").textContent = "Gotcha! The hamster gives you +3 stardust! 🐹";
    scheduleHamster();
  };
}
function hideHamster() {
  const el = document.getElementById("hamster");
  el.classList.add("hidden");
  el.onclick = null;
}

// ══════════════════════════════════════════════
// PLANET 1 — THE BAKING KINGDOM
// ══════════════════════════════════════════════
const STEP_INFO = {
  mix: { emoji: "🥣", label: "Mix" },
  pour: { emoji: "🫗", label: "Pour" },
  bake: { emoji: "🔥", label: "Bake" },
  decorate: { emoji: "🎂", label: "Decorate" },
};
const STEP_ORDER = ["mix", "pour", "bake", "decorate"];
let bakingProgress = 0;

function initBaking() {
  bakingProgress = 0;
  document.getElementById("baking-recipe-line").textContent =
    STEP_ORDER.map((s) => STEP_INFO[s].label).join(" → ");
  document.getElementById("baking-msg").textContent = "";
  document.getElementById("baking-oven").textContent = "🥣";
  const grid = document.getElementById("step-grid");
  grid.innerHTML = "";
  shuffle(STEP_ORDER).forEach((step) => {
    const btn = document.createElement("button");
    btn.className = "step-btn";
    btn.dataset.step = step;
    btn.innerHTML = `<span class="step-emoji">${STEP_INFO[step].emoji}</span>${STEP_INFO[step].label}`;
    btn.addEventListener("click", () => handleStepClick(step, btn));
    grid.appendChild(btn);
  });
}

function handleStepClick(step, btn) {
  const msg = document.getElementById("baking-msg");
  const oven = document.getElementById("baking-oven");
  if (step === STEP_ORDER[bakingProgress]) {
    btn.classList.add("correct");
    btn.disabled = true;
    bakingProgress++;
    oven.classList.remove("wobble");
    void oven.offsetWidth;
    oven.classList.add("wobble");

    if (bakingProgress === 2 && Math.random() < 0.5) {
      msg.textContent = "🤧 Sneezy magic turns the flour into glitter! ...still tastes fine?";
      oven.textContent = "✨🥣";
    } else if (bakingProgress < STEP_ORDER.length) {
      const next = STEP_INFO[STEP_ORDER[bakingProgress]].label;
      msg.textContent = `Nice! Next up: ${next}`;
    }

    if (bakingProgress === STEP_ORDER.length) {
      oven.textContent = "🎂";
      msg.textContent = "🎉 The King & Queen loved it! +10 stardust";
      addStardust(10);
      state.planetsDone.baking = true;
      save();
      const rect = oven.getBoundingClientRect();
      burstFx(["✨", "🎉", "⭐"], rect.left, rect.top);
    }
  } else {
    btn.classList.add("wrong");
    setTimeout(() => btn.classList.remove("wrong"), 350);
    shakeScreen("baking");
    const needed = STEP_INFO[STEP_ORDER[bakingProgress]].label;
    msg.textContent = `Oops, not yet! Try "${needed}" first.`;
  }
}

// ══════════════════════════════════════════════
// PLANET 2 — THE UNDERWATER MAZE
// ══════════════════════════════════════════════
// # wall, . open, S start, T treasure, M monster (blocks until calmed)
const MAZE_ROWS = [
  "#######",
  "#S....#",
  "#.###.#",
  "#.#.#.#",
  "#.#.#.#",
  "#...#M#",
  "#####T#",
];
let maze = { grid: [], player: { r: 0, c: 0 }, treasure: { r: 0, c: 0 }, monster: { r: 0, c: 0 }, monsterCalmed: false, won: false };

function initMaze() {
  maze.grid = MAZE_ROWS.map((row) => row.split(""));
  maze.monsterCalmed = false;
  maze.won = false;
  for (let r = 0; r < maze.grid.length; r++) {
    for (let c = 0; c < maze.grid[r].length; c++) {
      const ch = maze.grid[r][c];
      if (ch === "S") maze.player = { r, c };
      if (ch === "T") maze.treasure = { r, c };
      if (ch === "M") maze.monster = { r, c };
    }
  }
  document.getElementById("maze-msg").textContent = "";
  renderMaze();
}

function cellAt(r, c) {
  if (r < 0 || c < 0 || r >= maze.grid.length || c >= maze.grid[0].length) return "#";
  return maze.grid[r][c];
}

function renderMaze() {
  const gridEl = document.getElementById("maze-grid");
  gridEl.style.gridTemplateColumns = `repeat(${maze.grid[0].length}, 36px)`;
  gridEl.innerHTML = "";
  for (let r = 0; r < maze.grid.length; r++) {
    for (let c = 0; c < maze.grid[r].length; c++) {
      const ch = maze.grid[r][c];
      const div = document.createElement("div");
      div.className = "maze-cell" + (ch === "#" ? " wall" : "");
      if (r === maze.player.r && c === maze.player.c) {
        div.textContent = "🐱";
      } else if (r === maze.treasure.r && c === maze.treasure.c) {
        div.textContent = "💎";
      } else if (r === maze.monster.r && c === maze.monster.c && ch !== "#") {
        div.textContent = maze.monsterCalmed ? "😴" : "👹";
      }
      gridEl.appendChild(div);
    }
  }
}

function tryMove(dir) {
  if (maze.won) return;
  const { r, c } = maze.player;
  let nr = r, nc = c;
  if (dir === "up") nr--;
  if (dir === "down") nr++;
  if (dir === "left") nc--;
  if (dir === "right") nc++;
  const target = cellAt(nr, nc);
  const msg = document.getElementById("maze-msg");

  if (target === "#") return;
  if (nr === maze.monster.r && nc === maze.monster.c && !maze.monsterCalmed) {
    msg.textContent = "A grumpy guardian blocks the way! Try casting a spell nearby. ✨";
    shakeScreen("maze");
    return;
  }
  maze.player = { r: nr, c: nc };
  renderMaze();
  if (nr === maze.treasure.r && nc === maze.treasure.c) {
    maze.won = true;
    msg.textContent = "🎉 Treasure found! +15 stardust";
    addStardust(15);
    state.planetsDone.maze = true;
    save();
    const gridEl = document.getElementById("maze-grid");
    const rect = gridEl.getBoundingClientRect();
    burstFx(["💎", "✨", "🫧"], rect.left + rect.width / 2, rect.top);
  } else {
    msg.textContent = "";
  }
}

document.querySelectorAll(".dpad-btn").forEach((btn) => {
  btn.addEventListener("click", () => tryMove(btn.dataset.dir));
});
document.addEventListener("keydown", (e) => {
  if (!document.getElementById("screen-maze").classList.contains("active")) return;
  const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  if (map[e.key]) { e.preventDefault(); tryMove(map[e.key]); }
});

const MONSTER_OUTCOMES = [
  "😴 The monster yawns hugely and falls fast asleep!",
  "😵‍💫 The monster gets so confused it forgets to guard!",
  "🥰 The monster suddenly loves you and waves you through!",
  "🫧 The spell turns into bubbles — the monster giggles and steps aside!",
];
document.getElementById("maze-spell-btn").addEventListener("click", () => {
  const msg = document.getElementById("maze-msg");
  const btn = document.getElementById("maze-spell-btn");
  const gridEl = document.getElementById("maze-grid");
  const rect = gridEl.getBoundingClientRect();
  burstFx(["✨", "🌟"], rect.left + rect.width / 2, rect.top + rect.height / 2, 5);

  if (maze.monsterCalmed || maze.won) {
    msg.textContent = "✨ Sparkles fizzle out into the water. Nothing left to calm!";
    return;
  }
  const { r, c } = maze.player;
  const adjacent =
    (Math.abs(r - maze.monster.r) === 1 && c === maze.monster.c) ||
    (Math.abs(c - maze.monster.c) === 1 && r === maze.monster.r);

  if (!adjacent) {
    msg.textContent = "💧 The spell fizzles out into the water — get closer to the guardian first!";
    return;
  }
  maze.monsterCalmed = true;
  msg.textContent = pick(MONSTER_OUTCOMES);
  renderMaze();
  btn.disabled = true;
  setTimeout(() => (btn.disabled = false), 600);
});

// ══════════════════════════════════════════════
// PLANET 3 — MEMORY PLANET (Simon Says)
// ══════════════════════════════════════════════
const LEVEL_LENGTHS = [4, 5, 6, 7];
const LEVEL_SPEEDS = [700, 600, 480, 380];
let memoryLevel = 0; // 0-indexed, 0..3
let memorySeq = [];
let memoryPlayerIdx = 0;
let memoryToken = 0; // guards against stale timeouts after navigating away
let memoryAccepting = false;

function initMemory() {
  memoryLevel = 0;
  memoryToken++;
  memoryAccepting = false;
  document.getElementById("memory-msg").textContent = "";
  document.getElementById("memory-start-btn").textContent = "Watch the Sequence 👀";
  document.getElementById("memory-start-btn").disabled = false;
  updateMemoryLevelLabel();
}
function updateMemoryLevelLabel() {
  document.getElementById("memory-level").textContent = `Level ${memoryLevel + 1} of 4`;
}

function playSimonSequence(token) {
  const btns = document.querySelectorAll(".simon-btn");
  const speed = LEVEL_SPEEDS[memoryLevel];
  let i = 0;
  const msg = document.getElementById("memory-msg");

  function step() {
    if (token !== memoryToken) return;
    if (i > 0) btns[memorySeq[i - 1]].classList.remove("lit");
    if (i >= memorySeq.length) {
      if (memoryLevel === 2) {
        msg.textContent = "🤧 Sneezy magic scrambles the sequence for a second... phew, back to normal!";
      } else {
        msg.textContent = "Your turn! Repeat the sequence.";
      }
      memoryPlayerIdx = 0;
      memoryAccepting = true;
      return;
    }
    btns[memorySeq[i]].classList.add("lit");
    i++;
    setTimeout(step, speed);
  }
  step();
}

document.getElementById("memory-start-btn").addEventListener("click", () => {
  const btn = document.getElementById("memory-start-btn");
  const msg = document.getElementById("memory-msg");
  memoryToken++;
  const token = memoryToken;
  memoryAccepting = false;
  btn.disabled = true;
  memorySeq = Array.from({ length: LEVEL_LENGTHS[memoryLevel] }, () => Math.floor(Math.random() * 4));
  memoryPlayerIdx = 0;
  updateMemoryLevelLabel();
  msg.textContent = memoryLevel === 2 ? "🤧 Uh oh, a sneeze is coming... watch closely!" : "Watch closely...";
  setTimeout(() => playSimonSequence(token), 500);
});

document.querySelectorAll(".simon-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!memoryAccepting) return;
    const idx = Number(btn.dataset.idx);
    btn.classList.add("lit");
    setTimeout(() => btn.classList.remove("lit"), 200);

    const msg = document.getElementById("memory-msg");
    if (idx !== memorySeq[memoryPlayerIdx]) {
      memoryAccepting = false;
      msg.textContent = "Oops! That wasn't quite right — let's watch again.";
      shakeScreen("memory");
      document.getElementById("memory-start-btn").disabled = false;
      document.getElementById("memory-start-btn").textContent = "Watch Again 👀";
      return;
    }
    memoryPlayerIdx++;
    if (memoryPlayerIdx === memorySeq.length) {
      memoryAccepting = false;
      const rect = btn.getBoundingClientRect();
      if (memoryLevel === LEVEL_LENGTHS.length - 1) {
        msg.textContent = "🏆 Level 4 complete! +15 stardust — Memory Planet mastered!";
        addStardust(15);
        state.planetsDone.memory = true;
        save();
        burstFx(["🏆", "✨", "🌟"], rect.left, rect.top, 10);
        document.getElementById("memory-start-btn").textContent = "Play Again";
        document.getElementById("memory-start-btn").disabled = false;
        memoryLevel = 0;
        updateMemoryLevelLabel();
      } else {
        msg.textContent = `✅ Level ${memoryLevel + 1} clear! +5 stardust`;
        addStardust(5);
        burstFx(["✨", "⭐"], rect.left, rect.top, 6);
        memoryLevel++;
        updateMemoryLevelLabel();
        document.getElementById("memory-start-btn").textContent = "Next Level ▶";
        document.getElementById("memory-start-btn").disabled = false;
      }
    }
  });
});

// ══════════════════════════════════════════════
// BOOT
// ══════════════════════════════════════════════
(function boot() {
  const saved = load();
  if (saved && saved.catName) {
    state = Object.assign(state, saved);
    document.getElementById("name-input").value = state.catName;
    document.getElementById("hub-cat-name").textContent = state.catName;
    renderHud();
    show("hub");
  } else {
    show("start");
  }
})();
