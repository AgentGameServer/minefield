"use strict";
const COLOURS = ["#e8442e", "#1f6fd1", "#f0a400", "#8a3fc0", "#0f8f86", "#d63b8f", "#6b4a2b", "#2f3e8f", "#c06014", "#3b7d1f", "#5b6b7a", "#b01e4a", "#0a86b5", "#7d6d00", "#a05fd6", "#333333"];
const FLAG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 22V3" stroke="#24331a" stroke-width="2.600" stroke-linecap="round"/><path d="M8 3l12 5-12 5z" fill="#e8442e"/></svg>`;
const MINE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" stroke="#24331a" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="12" r="6.500" fill="#24331a"/><circle cx="9.700" cy="9.700" r="1.700" fill="#fff"/></svg>`;
let cells = [], shape = "", tool = "dig";

function build({ w, h }) {
  shape = w + "x" + h;
  el("field").style.setProperty("--w", w);
  el("field").style.setProperty("--h", h);
  cells = Array.from({ length: w * h }, (_, cell) => {
    const button = make("button");
    button.type = "button";
    button.tabIndex = cell ? -1 : 0;
    let held = 0, done = false;
    const act = (type) => { if (Room.live) Room.move({ type, cell }); };
    button.onpointerdown = (e) => {
      done = false;
      if (e.pointerType !== "mouse") held = setTimeout(() => { done = true; act("flag"); }, 380);
    };
    button.onpointerup = button.onpointercancel = button.onpointerleave = () => clearTimeout(held);
    button.onclick = () => { if (!done) act(tool === "flag" && cells[cell].classList.contains("closed") ? "flag" : "dig"); done = false; };
    button.oncontextmenu = (e) => { e.preventDefault(); clearTimeout(held); if (!done) act("flag"); done = e.pointerType !== "mouse"; };
    button.onkeydown = (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -w, ArrowDown: w }[e.key];
      if (e.key.toLowerCase() === "f") return act("flag");
      if (!by || !cells[cell + by] || (Math.abs(by) === 1 && Math.floor((cell + by) / w) !== Math.floor(cell / w))) return;
      e.preventDefault();
      button.tabIndex = -1;
      cells[cell + by].tabIndex = 0;
      cells[cell + by].focus();
    };
    return button;
  });
  el("field").replaceChildren(...cells);
}

const time = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`; };

function render({ view }) {
  if (shape !== view.w + "x" + view.h) build(view);
  [...view.field].forEach((what, i) => {
    const button = cells[i], odd = (i % view.w + Math.floor(i / view.w)) % 2, closed = ".FW".includes(what);
    const name = (closed ? "closed" : /[1-8]/.test(what) ? "n" + what : what === "X" ? "boom" : "") + (odd ? " odd" : "") + (view.last?.cell === i ? " last" : "");
    if (button.className !== name) button.className = name;
    if (view.last?.cell === i) button.style.setProperty("--by", COLOURS[view.people[view.last.by]?.colour] ?? "transparent");
    if (button.dataset.what === what) return;
    button.dataset.what = what;
    if ("FW".includes(what)) button.innerHTML = FLAG;
    else if ("XM".includes(what)) button.innerHTML = MINE;
    else button.textContent = /[1-8]/.test(what) ? what : "";
    button.setAttribute("aria-label", `Row ${Math.floor(i / view.w) + 1}, column ${i % view.w + 1}: ${{ ".": "closed", F: "flag", W: "wrong flag", X: "exploded mine", M: "mine" }[what] ?? (what === "0" ? "empty" : what)}`);
  });

  const team = Object.entries(view.people).sort((a, b) => b[1].cleared - a[1].cleared);
  const most = team[0]?.[1].cleared && team.length > 1 ? ` ${Room.nameOf(team[0][0])} cleared the most: ${team[0][1].cleared} squares.` : "";
  el("headline").textContent = view.phase === "ready" ? "Tap anywhere. The first tap is always safe."
    : view.phase === "won" ? `Field cleared in ${time(view.took)}!${most}`
    : view.phase === "lost" ? `Three mines hit. The field wins this time.${most}`
    : `${view.lives} ${view.lives === 1 ? "life" : "lives"} left between you`;
  el("count").textContent = `Mines: ${Math.max(0, view.left)}`;
  const finished = view.phase === "won" || view.phase === "lost";
  el("tools").hidden = !Room.live || finished;
  el("sizes").hidden = !Room.live || view.phase === "playing";
}

for (const button of document.querySelectorAll("[data-tool]")) button.onclick = () => {
  tool = button.dataset.tool;
  for (const b of document.querySelectorAll("[data-tool]")) b.setAttribute("aria-pressed", String(b === button));
};
for (const button of document.querySelectorAll("[data-size]")) button.onclick = () => Room.move({ type: "new", size: button.dataset.size });
Room.start({ min: 1, render, colour: (id, m) => COLOURS[m.view.people[id]?.colour] });
