// Interactive demos for L1 · Topic 1 — AI, ML, DL & LLMs in One Picture.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ===================================================================
// 1. Nested circles
// ===================================================================
const RINGS = {
  ai: {
    title: "Artificial Intelligence — the goal",
    color: "c-ai",
    body: `<p>Getting computers to do things that would need intelligence if a human did them.</p>
      <p><b>How:</b> any way that works — including hand-written rules.</p>
      <p><b>Examples:</b> Deep Blue chess (1997), rule-based fraud alerts, route planners, old-school "expert systems".</p>`,
  },
  ml: {
    title: "Machine Learning — learn the rules from examples",
    color: "c-ml",
    body: `<p>Instead of writing rules, show the computer lots of labelled examples and let it work out the patterns.</p>
      <p><b>Human still provides:</b> the <i>features</i> (which facts to measure).</p>
      <p><b>Examples:</b> spam filters, credit-card fraud detection, recommendations, sign-in risk scores.</p>`,
  },
  dl: {
    title: "Deep Learning — find the features too",
    color: "c-dl",
    body: `<p>ML using neural networks with <b>many layers</b>. Give it raw data (pixels, audio, text) and it learns its own features, layer by layer.</p>
      <p><b>Examples:</b> Face ID, voice assistants, self-driving perception, medical image analysis.</p>`,
  },
  llm: {
    title: "Large Language Models — DL for language, at huge scale",
    color: "c-llm",
    body: `<p>Deep learning models trained on huge amounts of text with one task: <b>predict the next word</b>. Billions of parameters.</p>
      <p><b>Examples:</b> ChatGPT, Claude, Gemini, Llama.</p>`,
  },
};

function showRing(key) {
  const info = RINGS[key];
  $("#circles").classList.add("dimmed");
  $$("#circles .ring").forEach((r) => r.classList.toggle("active", r.dataset.ring === key));
  $$("#ring-buttons .btn").forEach((b) => b.classList.toggle("on", b.dataset.ring === key));
  $("#ring-info").innerHTML = `<h3 class="${info.color}">${info.title}</h3>${info.body}`;
}

// Clicking anywhere inside a circle selects the innermost circle under the pointer,
// which SVG gives us for free since inner circles are drawn on top.
$$("#circles [data-ring], #ring-buttons [data-ring]").forEach((el) => {
  el.addEventListener("click", () => showRing(el.dataset.ring));
});

// ===================================================================
// 2. Rule-based spam filter
// ===================================================================
const RULES = ["free money", "click here now", "winner", "claim your prize"];

$("#rule-list").innerHTML = RULES.map((r) => `<li>if email contains "${r}" → SPAM</li>`).join("");

function runRules() {
  const text = $("#rule-input").value.toLowerCase();
  const hits = RULES.map((r) => text.includes(r));
  $$("#rule-list li").forEach((li, i) => li.classList.toggle("hit", hits[i]));
  const spam = hits.some(Boolean);
  const out = $("#rule-result");
  out.className = "verdict " + (spam ? "spam" : "ok");
  out.textContent = spam ? "🚫 SPAM — blocked" : "✅ Not spam — delivered to inbox";
}

$("#rule-input").addEventListener("input", runRules);
$$("[data-rule-example]").forEach((b) => b.addEventListener("click", () => {
  $("#rule-input").value = b.dataset.ruleExample;
  runRules();
}));
runRules();

// ===================================================================
// 3. Feature extractor + tiny "trained" model (logistic regression)
// ===================================================================
// Illustrative weights — what training might produce. Topic 2 shows how.
const WEIGHTS = { exclaims: 0.8, link: 1.5, contact: -3.0, money: 1.6 };
const BIAS = -1.5;

function extractFeatures(text, inContacts) {
  return {
    exclaims: Math.min((text.match(/!/g) || []).length, 5),
    link: /https?:\/\/|www\.|\.com\b/i.test(text) ? 1 : 0,
    contact: inContacts ? 1 : 0,
    money: /money|cash|prize|\$\d/i.test(text) ? 1 : 0,
  };
}

const FEATURE_LABELS = {
  exclaims: '# of "!"',
  link: "has a link?",
  contact: "sender in contacts?",
  money: 'mentions "money"?',
};

function runFeatures() {
  const f = extractFeatures($("#feat-input").value, $("#feat-contact").checked);
  $("#feat-row").innerHTML = Object.keys(FEATURE_LABELS)
    .map((k) => `<div class="feat-cell"><div class="v">${f[k]}</div><div class="k">${FEATURE_LABELS[k]}</div></div>`)
    .join("");

  const z = BIAS + Object.keys(WEIGHTS).reduce((sum, k) => sum + WEIGHTS[k] * f[k], 0);
  const p = 1 / (1 + Math.exp(-z));
  const pct = Math.round(p * 100);
  const spam = p >= 0.5;
  $("#feat-score").innerHTML = `${pct}% spam → <span class="${spam ? "c-bad" : "c-good"}">${spam ? "BLOCK" : "DELIVER"}</span>`;
  const meter = $("#feat-meter");
  meter.style.width = `${pct}%`;
  meter.style.background = spam ? "var(--bad)" : "var(--good)";

  $("#feat-weights").innerHTML =
    Object.keys(WEIGHTS)
      .map((k) => `${FEATURE_LABELS[k].padEnd(22)} × ${WEIGHTS[k] > 0 ? "+" : ""}${WEIGHTS[k]}`)
      .join("\n") + `\n${"starting point (bias)".padEnd(22)}   ${BIAS}`;
}

$("#feat-input").addEventListener("input", runFeatures);
$("#feat-contact").addEventListener("change", runFeatures);
$$("[data-feat-example]").forEach((b) => b.addEventListener("click", () => {
  $("#feat-input").value = b.dataset.featExample;
  $("#feat-contact").checked = b.dataset.contact === "1";
  runFeatures();
}));
runFeatures();

// ===================================================================
// 4. Pixel cat: what you see vs what the computer sees
// ===================================================================
const CAT_ART = [
  "................",
  "..#..........#..",
  "..##........##..",
  "..#p#......#p#..",
  "..#pp######pp#..",
  "..############..",
  ".##############.",
  ".###ee####ee###.",
  ".###ek####ek###.",
  ".##############.",
  ".######nn######.",
  ".#####mmmm#####.",
  "..############..",
  "...##########...",
  ".....######.....",
  "................",
];
// Brightness 0–255 for each symbol (what the computer stores)...
const BRIGHT = { ".": 30, "#": 165, p: 215, e: 95, k: 10, n: 240, m: 110 };
// ...and a friendly colour for "what you see".
const COLOR = { ".": "#1b2140", "#": "#e8953a", p: "#f6b7c6", e: "#4fd17a", k: "#0b0b0b", n: "#ff8fb1", m: "#9a4d1d" };

const N = 16;
const catGrid = CAT_ART.map((row) => [...row].map((ch) => BRIGHT[ch]));

function drawCat(mode) {
  const c = $("#cat-canvas");
  const ctx = c.getContext("2d");
  const s = c.width / N;
  ctx.clearRect(0, 0, c.width, c.height);
  CAT_ART.forEach((row, y) => [...row].forEach((ch, x) => {
    if (mode === "image") {
      ctx.fillStyle = COLOR[ch];
      ctx.fillRect(x * s, y * s, s, s);
    } else {
      const v = BRIGHT[ch];
      ctx.fillStyle = "#05070f";
      ctx.fillRect(x * s, y * s, s, s);
      ctx.fillStyle = `rgb(${80 + v * 0.7},${80 + v * 0.7},${80 + v * 0.7})`;
      ctx.font = `${s * 0.42}px ui-monospace, Menlo, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(v), x * s + s / 2, y * s + s / 2);
    }
  }));
}

$$("[data-cat-mode]").forEach((b) => b.addEventListener("click", () => {
  $$("[data-cat-mode]").forEach((o) => o.classList.toggle("on", o === b));
  drawCat(b.dataset.catMode);
}));
drawCat("image");

// ===================================================================
// 5. Layer-by-layer view
// ===================================================================
// Layer 1 is real: a Sobel edge filter run on an upscaled copy of the pixels.
// Layers 2–4 are illustrations of what deeper layers respond to.

const UP = 6; // upscale factor so edges come out as thin lines
const BIG = N * UP;

function upscaled() {
  const g = [];
  for (let y = 0; y < BIG; y++) {
    g.push([]);
    for (let x = 0; x < BIG; x++) g[y].push(catGrid[Math.floor(y / UP)][Math.floor(x / UP)]);
  }
  return g;
}

function sobel(g) {
  const out = g.map((r) => r.map(() => 0));
  let max = 1;
  for (let y = 1; y < BIG - 1; y++) {
    for (let x = 1; x < BIG - 1; x++) {
      const gx = -g[y - 1][x - 1] - 2 * g[y][x - 1] - g[y + 1][x - 1] + g[y - 1][x + 1] + 2 * g[y][x + 1] + g[y + 1][x + 1];
      const gy = -g[y - 1][x - 1] - 2 * g[y - 1][x] - g[y - 1][x + 1] + g[y + 1][x - 1] + 2 * g[y + 1][x] + g[y + 1][x + 1];
      out[y][x] = Math.hypot(gx, gy);
      max = Math.max(max, out[y][x]);
    }
  }
  return out.map((r) => r.map((v) => v / max));
}

const edges = sobel(upscaled());

function drawPixelsGray(ctx, s, alpha = 1) {
  catGrid.forEach((row, y) => row.forEach((v, x) => {
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(x * s, y * s, s, s);
  }));
}

function drawEdges(ctx, size, alpha = 1) {
  const s = size / BIG;
  for (let y = 0; y < BIG; y++) {
    for (let x = 0; x < BIG; x++) {
      const v = edges[y][x];
      if (v < 0.05) continue;
      ctx.fillStyle = `rgba(52,211,153,${v * alpha})`;
      ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5);
    }
  }
}

// Coordinates below are in cat-grid cells (0–16).
const PARTS = [
  { label: "ear", x: 1.6, y: 0.6, w: 3.8, h: 4.6 },
  { label: "ear", x: 10.6, y: 0.6, w: 3.8, h: 4.6 },
  { label: "eye", x: 3.6, y: 6.6, w: 2.8, h: 2.8 },
  { label: "eye", x: 9.6, y: 6.6, w: 2.8, h: 2.8 },
  { label: "nose", x: 6.6, y: 9.6, w: 2.8, h: 1.8 },
  { label: "mouth", x: 5.6, y: 10.9, w: 4.8, h: 1.6 },
];

function box(ctx, s, p, color, width = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(p.x * s, p.y * s, p.w * s, p.h * s);
}

function tag(ctx, s, text, x, y, color, size = 0.55) {
  ctx.font = `bold ${s * size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = color;
  ctx.fillRect(x * s, y * s - s * size - 6, w, s * size + 8);
  ctx.fillStyle = "#0b0e1c";
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText(text, x * s + 6, y * s);
}

const SHAPES = [
  // ear triangles
  { tri: [[2.5, 1], [2.5, 5], [5.5, 5]] },
  { tri: [[13.5, 1], [13.5, 5], [10.5, 5]] },
  // eye blobs
  { circle: [5, 8, 1.2] },
  { circle: [11, 8, 1.2] },
  // jaw curve
  { arc: [8, 9.5, 6.5, 0.15 * Math.PI, 0.85 * Math.PI] },
];

function drawShapes(ctx, s) {
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 4;
  SHAPES.forEach((sh) => {
    ctx.beginPath();
    if (sh.tri) {
      sh.tri.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
      ctx.closePath();
    } else if (sh.circle) {
      const [x, y, r] = sh.circle;
      ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
    } else {
      const [x, y, r, a, b] = sh.arc;
      ctx.arc(x * s, y * s, r * s, a, b);
    }
    ctx.stroke();
  });
  tag(ctx, s, "triangle", 1.4, 6.2, "#fbbf24", 0.45);
  tag(ctx, s, "circle", 5.8, 7.0, "#fbbf24", 0.45);
  tag(ctx, s, "curve", 6.8, 15.6, "#fbbf24", 0.45);
}

const LAYER_DRAW = [
  (ctx, s) => drawPixelsGray(ctx, s),
  (ctx, s, size) => drawEdges(ctx, size),
  (ctx, s, size) => { drawEdges(ctx, size, 0.35); drawShapes(ctx, s); },
  (ctx, s, size) => {
    drawEdges(ctx, size, 0.25);
    PARTS.forEach((p) => { box(ctx, s, p, "#38bdf8"); tag(ctx, s, p.label, p.x, p.y, "#38bdf8", 0.42); });
  },
  (ctx, s, size) => {
    drawEdges(ctx, size, 0.25);
    PARTS.forEach((p) => box(ctx, s, p, "rgba(56,189,248,0.45)", 2));
    box(ctx, s, { x: 1, y: 1.3, w: 14, h: 13.2 }, "#a78bfa", 6);
    tag(ctx, s, "cat face", 1, 1.3, "#a78bfa", 0.6);
  },
  (ctx, s) => {
    CAT_ART.forEach((row, y) => [...row].forEach((ch, x) => {
      ctx.fillStyle = COLOR[ch];
      ctx.fillRect(x * s, y * s, s, s);
    }));
    ctx.fillStyle = "rgba(11,14,28,0.78)";
    ctx.fillRect(0, 13.2 * s, 16 * s, 2.8 * s);
    ctx.fillStyle = "#fbbf24";
    ctx.font = `bold ${s * 1.3}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CAT — 97%", 8 * s, 14.6 * s);
  },
];

let layer = 0;

function drawLayer() {
  const c = $("#layer-canvas");
  const ctx = c.getContext("2d");
  const s = c.width / N;
  ctx.fillStyle = "#05070f";
  ctx.fillRect(0, 0, c.width, c.height);
  LAYER_DRAW[layer](ctx, s, c.width);
  $$("#layer-steps li").forEach((li) => {
    const k = Number(li.dataset.step);
    li.classList.toggle("current", k === layer);
    li.classList.toggle("done", k < layer);
  });
  $("#layer-next").textContent = layer === LAYER_DRAW.length - 1 ? "Start over ⟲" : "Next layer ▶";
}

$("#layer-next").addEventListener("click", () => {
  layer = layer === LAYER_DRAW.length - 1 ? 0 : layer + 1;
  drawLayer();
});
$("#layer-prev").addEventListener("click", () => {
  layer = Math.max(0, layer - 1);
  drawLayer();
});
$$("#layer-steps li").forEach((li) => li.addEventListener("click", () => {
  layer = Number(li.dataset.step);
  drawLayer();
}));
drawLayer();

// ===================================================================
// 6. Sorting game — which circle?
// ===================================================================
const SORT = [
  { text: "Bank flags any transfer over $10,000 to a new country", answer: "ai",
    why: "A human chose the $10,000 threshold and wrote it down — nothing was learned. Ask: <b>who came up with the rule?</b> A human → rule-based. To make it ML you'd train on a million labelled transactions and let the model find the threshold (maybe $7,350 — or maybe amount matters less than time of day)." },
  { text: "Deep Blue chess computer (1997)", answer: "ai",
    why: "Hand-tuned rules for judging positions + brute-force search. Famous, powerful — and no learning at all." },
  { text: "Spam filter trained on 100,000 labelled emails", answer: "ml",
    why: "Learns from labelled examples, using human-chosen features (links, \"!\", sender…). (Big providers like Gmail now also use deep learning — real systems often mix circles.)" },
  { text: "Sign-in risk score that learns what \"normal\" behaviour looks like", answer: "ml",
    why: "Table-style data with clear columns (location, device, time, IP reputation) → classic ML is a great fit." },
  { text: "Netflix \"because you watched…\" recommendations", answer: "ml",
    why: "Classic ML learning from viewing history. (Modern recommenders increasingly add deep learning on top.)" },
  { text: "Face ID unlocking your phone", answer: "dl",
    why: "Raw camera data, no way to hand-write \"face features\" → a neural network learns them layer by layer." },
  { text: "Deepfake-voice detector", answer: "dl",
    why: "The giveaways are in the sound wave, too subtle for humans to hear and changing with every new generator. Deep learning learns them straight from raw audio." },
  { text: "ChatGPT / Claude", answer: "llm",
    why: "Deep learning trained on huge amounts of text to predict the next word." },
];

const NAMES = { ai: "Rule-based AI", ml: "Classic ML", dl: "Deep Learning", llm: "LLM" };
let selected = null;
const results = {};

function renderSort() {
  $("#sort-items").innerHTML = SORT.map((it, i) => {
    const r = results[i];
    const cls = r === undefined ? "" : r ? "done-right" : "done-wrong";
    return `<button class="btn sort-item ${cls} ${selected === i ? "selected" : ""}" data-i="${i}">${it.text}</button>`;
  }).join("");
  $$("#sort-items .sort-item").forEach((b) => b.addEventListener("click", () => {
    selected = Number(b.dataset.i);
    $("#sort-feedback").innerHTML = `<b>${SORT[selected].text}</b><br><span class="muted">Which circle? Pick one below.</span>`;
    renderSort();
  }));
  const done = Object.keys(results).length;
  const right = Object.values(results).filter(Boolean).length;
  $("#sort-score").textContent = done ? `${right} / ${done} correct` : "";
}

$$("#sort-targets .target").forEach((b) => b.addEventListener("click", () => {
  if (selected === null) {
    $("#sort-feedback").textContent = "Pick an item first.";
    return;
  }
  const it = SORT[selected];
  const ok = b.dataset.target === it.answer;
  results[selected] = ok;
  $("#sort-feedback").innerHTML =
    `${ok ? '<b class="c-good">✅ Correct!</b>' : `<b class="c-bad">❌ Not quite — it's ${NAMES[it.answer]}.</b>`}<br>${it.why}`;
  selected = null;
  renderSort();
}));

$("#sort-reset").addEventListener("click", () => {
  Object.keys(results).forEach((k) => delete results[k]);
  selected = null;
  $("#sort-feedback").textContent = "Pick an item above.";
  renderSort();
});
renderSort();
