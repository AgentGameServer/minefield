// Minefield. One field that everyone clears together, with three lives between them.

const SIZES = { small: [9, 9, 10], medium: [14, 14, 32], large: [18, 20, 62] };
const LIVES = 3;

function around(state, cell) {
  const x = cell % state.w, y = Math.floor(cell / state.w), cells = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = x + dx, cy = y + dy;
    if ((dx || dy) && cx >= 0 && cx < state.w && cy >= 0 && cy < state.h) cells.push(cy * state.w + cx);
  }
  return cells;
}

function newField(state, size) {
  const [w, h, count] = SIZES[size];
  Object.assign(state, {
    size, w, h, count, lives: LIVES, phase: "ready", mines: [], last: null, started: null, took: null,
    open: Array(w * h).fill(0), // 1 once opened
    flags: Array(w * h).fill(0),
  });
  for (const p of Object.values(state.people)) p.cleared = p.hits = 0;
}

/** Mines go down after the first tap, so that it always opens some space. */
function lay(state, first, ctx) {
  const clear = new Set([first, ...around(state, first)]);
  const free = state.open.map((_, i) => i).filter((i) => !clear.has(i));
  for (let i = 0; i < state.count; i++) state.mines.push(free.splice(Math.floor(ctx.random() * free.length), 1)[0]);
}

const near = (state, cell) => around(state, cell).filter((c) => state.mines.includes(c)).length;

function dig(state, first, person, ctx) {
  const mines = new Set(state.mines), todo = [first];
  while (todo.length) {
    const cell = todo.pop();
    if (state.open[cell] || state.flags[cell]) continue;
    state.open[cell] = 1;
    if (mines.has(cell)) {
      state.lives -= 1;
      person.hits += 1;
      if (state.lives <= 0) { state.phase = "lost"; state.took = ctx.now - state.started; return; }
      continue;
    }
    person.cleared += 1;
    const next = around(state, cell);
    if (!next.some((c) => mines.has(c))) todo.push(...next);
  }
  if (state.open.every((o, i) => o || mines.has(i))) { state.phase = "won"; state.took = ctx.now - state.started; }
}

export default {
  api: 1,
  players: { min: 1, max: 16 },
  tickRate: 0,

  setup() {
    const state = { people: {} };
    newField(state, "medium");
    return state;
  },

  onJoin(state, player) {
    if (state.people[player.id]) return;
    const used = Object.values(state.people).map((p) => p.colour);
    let colour = 0;
    while (used.includes(colour)) colour++;
    state.people[player.id] = { name: player.name, colour, cleared: 0, hits: 0 };
  },

  onLeave(state, player) {
    delete state.people[player.id];
  },

  onMessage(state, player, msg, ctx) {
    const person = state.people[player.id];
    if (!msg || typeof msg !== "object") ctx.reject("Unknown move");
    if (!person) ctx.reject("You are not in this game");

    if (msg.type === "new") {
      if (!Object.hasOwn(SIZES, msg.size)) ctx.reject("Unknown size");
      if (state.phase === "playing") ctx.reject("Finish this field first");
      return newField(state, msg.size);
    }

    const { cell } = msg;
    if (msg.type !== "dig" && msg.type !== "flag") ctx.reject("Unknown move");
    if (state.phase === "won" || state.phase === "lost") ctx.reject("This field is finished");
    if (!Number.isInteger(cell) || cell < 0 || cell >= state.w * state.h) ctx.reject("That is outside the field");
    state.last = { cell, by: player.id };

    if (msg.type === "flag") {
      if (state.open[cell]) ctx.reject("That square is already open");
      state.flags[cell] = state.flags[cell] ? 0 : 1;
      return;
    }
    if (state.flags[cell]) ctx.reject("Take the flag away first");
    if (state.phase === "ready") {
      state.phase = "playing";
      state.started = ctx.now;
      lay(state, cell, ctx);
    }
    if (!state.open[cell]) return dig(state, cell, person, ctx);

    // Tapping an open number with enough flags or exploded mines around it opens the rest.
    const next = around(state, cell), known = next.filter((c) => state.flags[c] || (state.open[c] && state.mines.includes(c))).length;
    if (state.mines.includes(cell) || known !== near(state, cell)) ctx.reject("Flag the mines around this number first");
    for (const c of next) if (state.phase === "playing") dig(state, c, person, ctx);
  },

  view(state) {
    const over = state.phase === "won" || state.phase === "lost", mines = new Set(state.mines);
    // One letter for each square: "." closed, "F" flag, "X" exploded, "M" a mine shown at the end, "W" a wrong flag, or a number.
    const field = state.open.map((open, i) =>
      open ? (mines.has(i) ? "X" : near(state, i))
        : over && mines.has(i) ? (state.flags[i] ? "F" : "M")
        : state.flags[i] ? (over ? "W" : "F") : ".").join("");
    return {
      size: state.size, w: state.w, h: state.h, field, phase: state.phase, lives: state.lives, took: state.took, last: state.last, people: state.people,
      left: state.count - state.flags.filter(Boolean).length - state.open.filter((o, i) => o && mines.has(i)).length,
    };
  },
};
