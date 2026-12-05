// Interactive demos for L1 · Topic 3 — Transformers & Attention.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Softmax: turn a list of scores into shares that add up to 1.
function softmax(scores) {
  const ex = scores.map((s) => Math.exp(s));
  const total = ex.reduce((a, b) => a + b, 0);
  return ex.map((e) => e / total);
}
const pct = (x) => `${Math.round(x * 100)}%`;

// Toggle a group of buttons so only the clicked one is "on".
function radio(group, onPick) {
  $$(`${group} [data-end], ${group} [data-mode], ${group} [data-head]`).forEach((b) => b.addEventListener("click", () => {
    $$(`${group} .btn`).forEach((o) => o.classList.toggle("on", o === b));
    onPick(b);
  }));
}

// ===================================================================
// 1. The old way: reading through a straw
// ===================================================================
const STRAW = "The animal didn't cross the street because it was too tired".split(" ");
let strawAt = 0;

function renderStraw() {
  $("#straw").innerHTML = STRAW.map((w, i) => {
    if (i > strawAt) return `<span style="opacity:0">${w}</span>`;
    // older words fade, like a running summary blurring them
    const age = strawAt - i;
    const op = i === strawAt ? 1 : Math.max(0.12, 1 - age * 0.11);
    return `<span class="${i === strawAt ? "now" : ""}" style="opacity:${op}">${w}</span>`;
  }).join("");
  const word = STRAW[strawAt];
  const done = strawAt === STRAW.length - 1;
  $("#straw-status").textContent = done
    ? `Reached "tired". But "animal" was ${strawAt - 1} words ago, and it's faded in the summary.`
    : `Reading word ${strawAt + 1} of ${STRAW.length}: "${word}". Earlier words fade as the summary moves on.`;
  $("#straw-next").disabled = done;
}

$("#straw-next").addEventListener("click", () => { strawAt = Math.min(STRAW.length - 1, strawAt + 1); renderStraw(); });
$("#straw-reset").addEventListener("click", () => { strawAt = 0; renderStraw(); });
renderStraw();

// ===================================================================
// 2. Attention heatmap: where "it" looks (illustrative shares)
// ===================================================================
const HEAT_WORDS = ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "END"];
const HEAT = {
  tired: { animal: 0.62, tired: 0.18, street: 0.08, cross: 0.05, other: 0.07 },
  wide: { street: 0.6, wide: 0.2, animal: 0.08, cross: 0.05, other: 0.07 },
};

function renderHeat(end) {
  const shares = HEAT[end];
  const words = HEAT_WORDS.map((w) => (w === "END" ? end : w));
  const others = words.filter((w) => w !== "it" && !(w.toLowerCase() in shares) && !(w in shares));
  const each = shares.other / others.length;
  const shareOf = (w) => shares[w] ?? shares[w.toLowerCase()] ?? each;

  $("#heat").innerHTML = words.map((w) => {
    if (w === "it") return `<span class="it">it</span>`;
    const s = shareOf(w);
    // a floor of 0.06 so even the least-noticed words show they get a little attention
    return `<span style="background:rgba(52,211,153,${Math.max(0.06, s * 1.4).toFixed(2)})">${w}</span>`;
  }).join(" ");

  const named = Object.entries(shares).filter(([k]) => k !== "other").sort((a, b) => b[1] - a[1]);
  $("#heat-bars").innerHTML =
    named.map(([k, v]) => `<div class="bar-row"><b>${k}</b><div class="track"><div style="width:${v * 100}%"></div></div><span class="pct">${pct(v)}</span></div>`).join("") +
    `<div class="bar-row"><b class="muted">everything else</b><div class="track"><div style="width:${shares.other * 100}%;background:var(--muted)"></div></div><span class="pct">${pct(shares.other)}</span></div>`;
}

radio("#heat-end", (b) => renderHeat(b.dataset.end));
renderHeat("tired");

// ===================================================================
// 3. Name tags and "wanted" notes: the five steps, worked with numbers
// ===================================================================
// Each word's name tag (key) has three scores, so both sentences can be compared on one table.
const WORDS = [
  { w: "animal", tag: { thing: 1, tired: 1, wide: 0 }, meaning: "a living creature" },
  { w: "street", tag: { thing: 1, tired: 0, wide: 1 }, meaning: "a road" },
  { w: "cross", tag: { thing: 0, tired: 0, wide: 0 }, meaning: "an action" },
  { w: "the", tag: { thing: 0, tired: 0, wide: 0 }, meaning: "a pointer word" },
];
const FEATURES = [
  { k: "thing", label: "Is it a thing?" },
  { k: "tired", label: "Can it be tired?" },
  { k: "wide", label: "Can it be wide?" },
];
const qkv = { end: "tired", step: 0 };
const noteFor = (end) => ({ thing: 1, tired: end === "tired" ? 1 : 0, wide: end === "wide" ? 1 : 0 });

const STEPS = [
  {
    title: "Every word wears a name tag",
    text: (end) => `<p>Each word's <b>name tag</b> describes itself with a few scores, here from 0 to 1. This is the word's <b>key</b>: "this is what I am".</p>
      <p class="small muted">Real models use hundreds of numbers per tag, and nobody chooses what they mean: training works them out. We're using three with clear meanings so we can follow along.</p>`,
  },
  {
    title: `"it" writes a "wanted" note`,
    text: (end) => `<p>"It" writes a note describing <b>what it's looking for</b>, using the same scores: <b>a thing that can be ${end}</b>. This is the <b>query</b>: "this is what I'm looking for".</p>`,
  },
  {
    title: "Compare the note with every name tag",
    text: (end) => `<p>For each word, <b>multiply the matching scores and add them up</b>. A bigger total means a better match.</p>
      <p>"${end === "tired" ? "Animal" : "Street"}" matches on both things "it" wants. "${end === "tired" ? "Street" : "Animal"}" is a thing, but can't be ${end}, so it only half-matches.</p>`,
  },
  {
    title: "Share out 100% of attention",
    text: () => `<p>"It" has <b>100% of its attention</b> to share out. Better matches get a bigger share, but every word gets a little. The shares always add up to 100%.</p>
      <p class="small muted">The squash that does this is called <b>softmax</b>. It works like Topic 2's squash, but shares out a whole set of scores at once.</p>`,
  },
  {
    title: "Borrow meaning from the words it paid attention to",
    text: () => `<p>Each word also carries its actual <b>meaning</b>, separate from its name tag. This is the <b>value</b>: "here's what I can tell you".</p>
      <p>"It" builds its new meaning by <b>mixing everyone's meaning, using the attention shares</b>.</p>`,
  },
];

function renderQKV() {
  const { end, step } = qkv;
  const note = noteFor(end);
  const feats = FEATURES.filter((f) => f.k === "thing" || f.k === end);
  const scores = WORDS.map((d) => feats.reduce((s, f) => s + d.tag[f.k] * note[f.k], 0));
  const shares = softmax(scores);
  const best = scores.indexOf(Math.max(...scores));

  const show = (n) => (step >= n ? "" : "hidden");
  let html = `<tr><th>Word</th>${feats.map((f) => `<th>${f.label}</th>`).join("")}<th class="${show(2)}">Match score</th><th class="share ${show(3)}">Share of attention</th></tr>`;
  html += WORDS.map((d, i) => `<tr class="${step >= 2 && i === best ? "win" : ""}"><td><b>${d.w}</b></td>${
    feats.map((f) => `<td>${d.tag[f.k].toFixed(1)}${step >= 2 ? `<div class="calc">${d.tag[f.k]} × ${note[f.k]} = ${d.tag[f.k] * note[f.k]}</div>` : ""}</td>`).join("")
  }<td class="${show(2)}"><b>${scores[i]}</b>${step >= 2 && i === best ? " ✓" : ""}</td><td class="share ${show(3)}"><div class="share-bar"><div class="track"><div style="width:${shares[i] * 100}%"></div></div><span>${pct(shares[i])}</span></div></td></tr>`).join("");
  html += `<tr class="note-row ${show(1)}"><td><b class="it">"it" wants →</b></td>${feats.map((f) => `<td><b>${note[f.k].toFixed(1)}</b></td>`).join("")}<td></td><td class="share"></td></tr>`;
  $("#qkv-table").innerHTML = html;

  const mix = WORDS.map((d, i) => ({ d, s: shares[i] })).sort((a, b) => b.s - a.s);
  $("#qkv-result").innerHTML = step >= 4
    ? `<b>New meaning of "it"</b> = ${mix.map(({ d, s }) => `${pct(s)} of ${d.w}`).join(" + ")}<br>So "it" now means mostly <b class="c-dl">"${WORDS[best].w}"</b> ✓`
    : "";

  const s = STEPS[step];
  $("#qkv-stepno").textContent = `Step ${step + 1} of ${STEPS.length}`;
  $("#qkv-title").textContent = s.title;
  $("#qkv-text").innerHTML = s.text(end);
  $("#qkv-prev").disabled = step === 0;
  $("#qkv-next").textContent = step === STEPS.length - 1 ? "Start again ⟲" : "Next step ▶";
}

$("#qkv-next").addEventListener("click", () => { qkv.step = qkv.step === STEPS.length - 1 ? 0 : qkv.step + 1; renderQKV(); });
$("#qkv-prev").addEventListener("click", () => { qkv.step = Math.max(0, qkv.step - 1); renderQKV(); });
radio("#qkv-end", (b) => { qkv.end = b.dataset.end; renderQKV(); });
renderQKV();

// ===================================================================
// 4. Attention heads: different links over the same sentence
// ===================================================================
const ARC_WORDS = "The animal didn't cross the street because it was too tired".split(" ");
const HEADS = [
  { color: "--llm", links: [[7, 1]] },            // it → animal
  { color: "--ml", links: [[10, 1], [9, 10]] },   // tired → animal, too → tired
  { color: "--dl", links: [[3, 1], [2, 3]] },     // cross → animal, didn't → cross
];
let headSel = "0";

function renderArcs() {
  $("#arcs-words").innerHTML = ARC_WORDS.map((w, i) => `<span data-i="${i}">${w}</span>`).join(" ");
  const box = $("#arcs").getBoundingClientRect();
  const spans = $$("#arcs-words span");
  const mid = (i) => {
    const r = spans[i].getBoundingClientRect();
    return { x: r.left - box.left + r.width / 2, y: r.top - box.top };
  };
  const heads = headSel === "all" ? HEADS : [HEADS[Number(headSel)]];
  let svg = "";
  heads.forEach((h) => h.links.forEach(([from, to]) => {
    const a = mid(from), b = mid(to);
    const lift = Math.min(130, 30 + Math.abs(a.x - b.x) * 0.35);
    const c = css(h.color);
    svg += `<path d="M ${a.x} ${a.y - 4} C ${a.x} ${a.y - lift}, ${b.x} ${b.y - lift}, ${b.x} ${b.y - 4}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    svg += `<circle cx="${b.x}" cy="${b.y - 4}" r="6" fill="${c}"/>`;
  }));
  $("#arcs-svg").innerHTML = svg;
}

radio("#arcs-heads", (b) => { headSel = b.dataset.head; renderArcs(); });
// Lay out once the page has rendered, and again when it becomes visible or resizes.
window.addEventListener("load", renderArcs);
window.addEventListener("resize", renderArcs);
new IntersectionObserver((e) => e[0].isIntersecting && renderArcs()).observe($("#arcs"));
renderArcs();

// ===================================================================
// 5. Positional encoding: a bag of words vs words with seat numbers
// ===================================================================
function renderPositions(mode) {
  const a = ["dog", "bites", "man"], b = ["man", "bites", "dog"];
  const chips = (ws) => (mode === "seat"
    ? ws.map((w, i) => `<span class="chip">${w}<sup>${i + 1}</sup></span>`)
    : [...ws].sort().map((w) => `<span class="chip">${w}</span>`)).join("");
  $("#pos-a").innerHTML = chips(a);
  $("#pos-b").innerHTML = chips(b);
  const v = $("#pos-verdict");
  if (mode === "seat") {
    v.className = "verdict ok";
    v.textContent = "With seat numbers they look different: dog¹ bites² man³ vs man¹ bites² dog³.";
  } else {
    v.className = "verdict bad";
    v.textContent = "Without positions, attention sees the same three words in both: it can't tell who bit whom.";
  }
}

radio("#pos-mode", (b) => renderPositions(b.dataset.mode));
renderPositions("bag");

// ===================================================================
// 6. No peeking: which words each word may look at
// ===================================================================
const MASK_WORDS = ["The", "animal", "didn't", "cross", "the", "street"];
const mask = { mode: "llm", sel: 3 };

function renderMask() {
  const n = MASK_WORDS.length;
  let html = `<tr><th></th>${MASK_WORDS.map((w) => `<th class="col">${w}</th>`).join("")}</tr>`;
  for (let r = 0; r < n; r++) {
    const cls = r === mask.sel ? "sel" : "dim";
    html += `<tr class="${cls}"><th class="row ${r === mask.sel ? "sel" : ""}" data-r="${r}">${MASK_WORDS[r]}</th>`;
    for (let c = 0; c < n; c++) {
      const ok = mask.mode === "full" || c <= r;
      html += `<td class="${ok ? "ok" : "no"}">${ok ? "" : "✗"}</td>`;
    }
    html += "</tr>";
  }
  $("#mask").innerHTML = html;
  $$("#mask th.row").forEach((th) => th.addEventListener("click", () => { mask.sel = Number(th.dataset.r); renderMask(); }));

  const w = MASK_WORDS[mask.sel];
  const before = MASK_WORDS.slice(0, mask.sel + 1).map((x) => `"${x}"`).join(", ");
  const after = MASK_WORDS.slice(mask.sel + 1).map((x) => `"${x}"`).join(", ");
  $("#mask-text").innerHTML = mask.mode === "full"
    ? `A <b>translator</b> reads the whole sentence first, so "${w}" can look at <b>every word</b>, before and after.`
    : `In an LLM, "${w}" can look at ${before}.${after ? ` It <b class="c-bad">can't</b> look at ${after}: those come later.` : " It's the last word, so it can see them all."}`;
}

radio("#mask-mode", (b) => { mask.mode = b.dataset.mode; renderMask(); });
renderMask();

// ===================================================================
// 7. The cost: comparisons grow with the square of the length
// ===================================================================
function fillGrid(el, n) {
  el.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  el.style.width = `${Math.min(240, n * 12)}px`;
  el.innerHTML = "<div></div>".repeat(n * n);
}
fillGrid($("#grid-10"), 10);
fillGrid($("#grid-20"), 20);

const COST_STEPS = [10, 100, 1000, 2000, 10000, 100000, 1000000];
const fmt = (n) => n.toLocaleString("en-GB");

function renderCost() {
  const n = COST_STEPS[Number($("#cost-n").value)];
  $("#cost-words").textContent = `${fmt(n)} words`;
  $("#cost-comp").innerHTML = `→ <b>${fmt(n * n)}</b> comparisons`;
  const base = 1000;
  const ratio = (n * n) / (base * base);
  $("#cost-ratio").textContent = n === base
    ? "Every word compares itself with every word (per attention head, per layer)."
    : `That's ${ratio >= 1 ? `${fmt(ratio)} times` : `${fmt(Math.round(1 / ratio))} times less than`} the work for 1,000 words.`;
}

$("#cost-n").addEventListener("input", renderCost);
renderCost();
