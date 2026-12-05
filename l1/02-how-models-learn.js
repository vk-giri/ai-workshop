// Interactive demos for L1 · Topic 2 — How Models Learn.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

function setMeter(el, pct, color) {
  el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  el.style.background = color;
}

// Canvases are drawn at device resolution so lines stay sharp on retina screens.
function setupCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.width, h = canvas.height;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  return { ctx, w, h };
}

// ===================================================================
// 1. The learning loop, walked through one step at a time
// ===================================================================
// Each round: guess → measure → blame → nudge. Confidence climbs each round.
const LOOP_ROUNDS = [0.3, 0.55, 0.78, 0.92];
const loopState = { round: 0, step: -1 };

function loopText(round, step) {
  const p = LOOP_ROUNDS[round];
  const pct = Math.round(p * 100);
  switch (step) {
    case 0: return `<b>Guess:</b> the model looks at the photo and says <b>"${pct}% cat"</b>.`;
    case 1: return `<b>Measure:</b> it <i>is</i> a cat, so the model is wrong by <b>${100 - pct} points</b>. That gap is the loss.`;
    case 2: return `<b>Blame:</b> work backwards through the network to find which weights pushed the answer away from "cat", and by how much.`;
    case 3: return round < LOOP_ROUNDS.length - 1
      ? `<b>Nudge:</b> move each of those weights a tiny bit in the direction that would have helped. Next time it should be a little more sure.`
      : `<b>Nudge:</b> after enough rounds the model is confident and right. Real training does this millions of times, over millions of examples.`;
    default: return `Press <b>Next step</b> to start.`;
  }
}

function renderLoop() {
  const { round, step } = loopState;
  $$("#loop-steps .loop-step").forEach((el) => el.classList.toggle("active", Number(el.dataset.step) === step));
  $("#loop-text").innerHTML = loopText(round, step);
  const p = step >= 0 ? LOOP_ROUNDS[round] : 0;
  setMeter($("#loop-meter"), p * 100, p >= 0.9 ? css("--good") : css("--llm"));
  $("#loop-round").textContent = step >= 0 ? `Round ${round + 1}` : "";
  const finished = round === LOOP_ROUNDS.length - 1 && step === 3;
  $("#loop-next").disabled = finished;
}

$("#loop-next").addEventListener("click", () => {
  if (loopState.step < 3) loopState.step++;
  else if (loopState.round < LOOP_ROUNDS.length - 1) { loopState.round++; loopState.step = 0; }
  renderLoop();
});
$("#loop-reset").addEventListener("click", () => {
  loopState.round = 0;
  loopState.step = -1;
  renderLoop();
});
renderLoop();

// ===================================================================
// 2. The spam neuron: inputs × weights → add up → squash
// ===================================================================
const NEURON = [
  { label: "has a link?", kind: "check", value: 1, weight: 1.5 },
  { label: "sender in contacts?", kind: "check", value: 0, weight: -3 },
  { label: "number of \"!\"", kind: "num", value: 3, weight: 0.8 },
];

function renderNeuronInputs() {
  $("#neuron").innerHTML = NEURON.map((n, i) => `
    <div class="n-row">
      <div class="n-in">
        ${n.kind === "check"
          ? `<input type="checkbox" data-n="${i}" ${n.value ? "checked" : ""} aria-label="${n.label}">`
          : `<input type="range" data-n="${i}" min="0" max="5" value="${n.value}" style="width:70px" aria-label="${n.label}">`}
        <span>${n.label}</span>
      </div>
      <span class="v" data-v="${i}"></span>
      <span class="muted">×</span>
      <div class="n-w"><input type="range" data-w="${i}" min="-4" max="4" step="0.1" value="${n.weight}" aria-label="weight for ${n.label}"><span class="v" data-wv="${i}"></span></div>
      <span class="muted">=</span>
      <span class="n-prod" data-p="${i}"></span>
    </div>`).join("");

  $$("#neuron [data-n]").forEach((el) => el.addEventListener("input", () => {
    const n = NEURON[el.dataset.n];
    n.value = n.kind === "check" ? (el.checked ? 1 : 0) : Number(el.value);
    renderNeuron();
  }));
  $$("#neuron [data-w]").forEach((el) => el.addEventListener("input", () => {
    NEURON[el.dataset.w].weight = Number(el.value);
    renderNeuron();
  }));
}

function renderNeuron() {
  let total = 0;
  NEURON.forEach((n, i) => {
    const prod = n.value * n.weight;
    total += prod;
    $(`[data-v="${i}"]`).textContent = n.value;
    const wv = $(`[data-wv="${i}"]`);
    wv.textContent = (n.weight > 0 ? "+" : "") + n.weight.toFixed(1);
    wv.style.color = n.weight > 0.05 ? css("--good") : n.weight < -0.05 ? css("--bad") : css("--muted");
    $(`[data-p="${i}"]`).textContent = prod.toFixed(1);
  });
  const p = sigmoid(total);
  const pct = Math.round(p * 100);
  $("#neuron-total").textContent = `total = ${total.toFixed(1)}  →  squash (next scene)  →`;
  const spam = p >= 0.5;
  $("#neuron-out").innerHTML = `${pct}% spam`;
  $("#neuron-out").style.color = spam ? css("--bad") : css("--good");
  setMeter($("#neuron-meter"), pct, spam ? css("--bad") : css("--good"));
}

renderNeuronInputs();
renderNeuron();

// ===================================================================
// 2b. The squash (sigmoid): total → percentage
// ===================================================================
const squashCanvas = setupCanvas($("#squash"));

function drawSquash() {
  const t = Number($("#squash-t").value);
  const { ctx, w, h } = squashCanvas;
  const pad = 44;
  const X = (x) => pad + ((x + 6) / 12) * (w - pad * 1.5);
  const Y = (p) => h - pad - p * (h - pad * 1.6);
  ctx.clearRect(0, 0, w, h);

  // grid: 0%, 50%, 100% and the total axis
  ctx.strokeStyle = "rgba(169,176,214,0.15)";
  ctx.lineWidth = 1;
  ctx.fillStyle = css("--muted");
  ctx.font = "13px system-ui, sans-serif";
  [0, 0.5, 1].forEach((p) => {
    ctx.beginPath(); ctx.moveTo(pad, Y(p)); ctx.lineTo(w - pad / 2, Y(p)); ctx.stroke();
    ctx.textAlign = "right"; ctx.fillText(`${p * 100}%`, pad - 6, Y(p) + 4);
  });
  for (let x = -6; x <= 6; x += 2) {
    ctx.textAlign = "center"; ctx.fillText(String(x), X(x), h - pad + 20);
  }
  ctx.textAlign = "right";
  ctx.fillText("total →", w - 8, h - 8);

  // the S-curve
  ctx.strokeStyle = css("--dl");
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const x = -6 + (i / 200) * 12;
    const fn = i ? "lineTo" : "moveTo";
    ctx[fn](X(x), Y(sigmoid(x)));
  }
  ctx.stroke();

  // the current total: guide lines and dot
  const p = sigmoid(t);
  ctx.strokeStyle = css("--llm");
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(X(t), h - pad); ctx.lineTo(X(t), Y(p)); ctx.lineTo(pad, Y(p)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = css("--llm");
  ctx.beginPath(); ctx.arc(X(t), Y(p), 9, 0, Math.PI * 2); ctx.fill();

  $("#squash-out").innerHTML = `total ${t.toFixed(1)} → <span style="color:${css("--llm")}">${Math.round(p * 100)}%</span>`;
}

$("#squash-t").addEventListener("input", drawSquash);
drawSquash();

// ===================================================================
// 3. A small network diagram (4 → 5 → 5 → 1)
// ===================================================================
const LAYERS = [4, 5, 5, 1];
const LAYER_NAMES = ["Input", "Hidden", "Hidden", "Output"];

function drawNetwork() {
  const svg = $("#net");
  const W = 560, H = 380, top = 40, bottom = 30;
  const xs = LAYERS.map((_, i) => 60 + i * ((W - 120) / (LAYERS.length - 1)));
  const pos = LAYERS.map((n, li) =>
    Array.from({ length: n }, (_, k) => ({ x: xs[li], y: top + ((k + 1) * (H - top - bottom)) / (n + 1) })));

  let lines = "";
  let count = 0;
  for (let li = 0; li < LAYERS.length - 1; li++) {
    for (const a of pos[li]) {
      for (const b of pos[li + 1]) {
        const w = Math.random() * 2 - 1;
        const color = w >= 0 ? css("--good") : css("--bad");
        lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${color}" stroke-opacity="${0.25 + Math.abs(w) * 0.6}" stroke-width="${0.5 + Math.abs(w) * 3.5}"/>`;
        count++;
      }
    }
  }
  const dots = pos.flat().map((p) =>
    `<circle cx="${p.x}" cy="${p.y}" r="13" fill="${css("--panel2")}" stroke="${css("--muted")}" stroke-width="2"/>`).join("");
  const labels = xs.map((x, i) =>
    `<text x="${x}" y="22" text-anchor="middle" fill="${css("--muted")}" font-size="15" font-weight="700">${LAYER_NAMES[i]}</text>`).join("");

  svg.innerHTML = lines + dots + labels;
  $("#net-count").textContent = count;
}

$("#net-random").addEventListener("click", drawNetwork);
drawNetwork();

// ===================================================================
// 4. The loss: how wrong is "p% cat" when it really is a cat?
// ===================================================================
const MAX_LOSS = -Math.log(0.01); // loss at 1%

function renderLoss() {
  const p = Number($("#loss-p").value) / 100;
  const loss = -Math.log(p);
  $("#loss-say").textContent = `"${Math.round(p * 100)}% cat"`;
  const frac = loss / MAX_LOSS;
  const color = frac < 0.25 ? css("--good") : frac < 0.55 ? css("--llm") : css("--bad");
  setMeter($("#loss-meter"), frac * 100, color);
  const word = frac < 0.25 ? "small loss" : frac < 0.55 ? "medium loss" : "big loss";
  $("#loss-val").innerHTML = `loss = ${loss.toFixed(2)} · <span style="color:${color}">${word}</span>`;
}

$("#loss-p").addEventListener("input", renderLoss);
renderLoss();

// ===================================================================
// 5a. Where the loss curve comes from: one knob, loss per setting
// ===================================================================
// Same model as the Celsius demo later: °F = w × °C, scored on five examples.
const LC_DATA = [0, 10, 20, 30, 40].map((c) => ({ c, f: 1.8 * c + 32 }));
// mean squared error, scaled to hundreds of °F² so the numbers stay readable
const knobLoss = (w) => LC_DATA.reduce((s, d) => s + (w * d.c - d.f) ** 2, 0) / LC_DATA.length / 100;
const knobSlope = (w) => (knobLoss(w + 0.001) - knobLoss(w - 0.001)) / 0.002;
const LC = { wMin: 0, wMax: 5, lMax: 50 };
const lcCanvas = setupCanvas($("#lc"));
const lcPlotted = new Set();

function drawLossCurve() {
  const wNow = Number($("#lc-w").value);
  const { ctx, w, h } = lcCanvas;
  const pad = 46;
  const X = (k) => pad + ((k - LC.wMin) / (LC.wMax - LC.wMin)) * (w - pad * 1.5);
  const Y = (l) => h - pad - (Math.min(l, LC.lMax) / LC.lMax) * (h - pad * 1.6);
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = css("--muted");
  ctx.font = "13px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (let k = 0; k <= 5; k++) ctx.fillText(`w = ${k}`, X(k), h - pad + 20);
  ctx.textAlign = "left";
  ctx.fillText("↑ loss (how wrong)", 8, 18);
  ctx.textAlign = "right";
  ctx.fillText("knob setting →", w - 8, h - 8);

  // every setting tried so far, joined into a curve
  const pts = [...lcPlotted].sort((a, b) => a - b);
  if (pts.length > 1) {
    ctx.strokeStyle = css("--ml");
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach((k, i) => (i ? ctx.lineTo(X(k), Y(knobLoss(k))) : ctx.moveTo(X(k), Y(knobLoss(k)))));
    ctx.stroke();
  }
  pts.forEach((k) => {
    ctx.fillStyle = css("--ml");
    ctx.beginPath(); ctx.arc(X(k), Y(knobLoss(k)), 4, 0, Math.PI * 2); ctx.fill();
  });

  // the current setting
  ctx.strokeStyle = css("--llm");
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(X(wNow), h - pad); ctx.lineTo(X(wNow), Y(knobLoss(wNow))); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = css("--llm");
  ctx.beginPath(); ctx.arc(X(wNow), Y(knobLoss(wNow)), 9, 0, Math.PI * 2); ctx.fill();
}

function renderLossCurve() {
  const wNow = Number($("#lc-w").value);
  $("#lc-wv").textContent = wNow.toFixed(1);
  $("#lc-table").innerHTML = `<tr><th>°C</th><th>Guess</th><th>Right</th><th>Wrong by</th></tr>` +
    LC_DATA.map((d) => {
      const g = wNow * d.c, e = g - d.f;
      return `<tr><td class="num">${d.c}</td><td class="num">${g.toFixed(0)}°F</td><td class="num">${d.f.toFixed(0)}°F</td><td class="num ${Math.abs(e) > 5 ? "c-bad" : "c-good"}">${e > 0 ? "+" : ""}${e.toFixed(0)}</td></tr>`;
    }).join("");
  $("#lc-loss").innerHTML = `Loss: <b class="c-llm">${knobLoss(wNow).toFixed(1)}</b> <span class="muted small">(one number for "how wrong, on average")</span>`;
  drawLossCurve();
}

$("#lc-w").addEventListener("input", renderLossCurve);
$("#lc-plot").addEventListener("click", () => { lcPlotted.add(Number($("#lc-w").value)); drawLossCurve(); });
$("#lc-all").addEventListener("click", () => {
  for (let k = 0; k <= 50; k++) lcPlotted.add(k / 10);
  drawLossCurve();
});
$("#lc-clear").addEventListener("click", () => { lcPlotted.clear(); drawLossCurve(); });
renderLossCurve();

// ===================================================================
// 5. Gradient descent on a foggy mountain
// ===================================================================
// The same valley as above: loss for each setting of the one knob, w.
const mtn = { x: 0.2, lr: 0.6, steps: 0, timer: null };
const MTN = { xMin: 0, xMax: 5, lMax: 50 };
MTN.best = (() => { let b = 0; for (let k = 0; k <= 5; k += 0.001) if (knobLoss(k) < knobLoss(b)) b = k; return b; })();
const lossAt = knobLoss;
// scaled so "too small" (0.08) creeps, "just right" (0.6) settles in ~6 steps and "too big" (2) bounces forever
const slopeAt = (x) => knobSlope(x) / 6;
const mtnCanvas = setupCanvas($("#mtn"));

function drawMountain() {
  const { ctx, w, h } = mtnCanvas;
  const pad = 30;
  const X = (x) => pad + ((x - MTN.xMin) / (MTN.xMax - MTN.xMin)) * (w - pad * 2);
  const Y = (l) => h - pad - (l / MTN.lMax) * (h - pad * 2);
  ctx.clearRect(0, 0, w, h);

  // the curve (the whole mountain), faded out where the fog hides it
  const fog = $("#mtn-fog").checked;
  ctx.lineWidth = 4;
  for (let i = 0; i < 300; i++) {
    const x1 = MTN.xMin + (i / 300) * (MTN.xMax - MTN.xMin);
    const x2 = MTN.xMin + ((i + 1) / 300) * (MTN.xMax - MTN.xMin);
    const near = Math.abs(x1 - mtn.x) < 0.6;
    ctx.strokeStyle = fog && !near ? "rgba(169,176,214,0.06)" : css("--ml");
    ctx.beginPath();
    ctx.moveTo(X(x1), Y(Math.min(lossAt(x1), MTN.lMax)));
    ctx.lineTo(X(x2), Y(Math.min(lossAt(x2), MTN.lMax)));
    ctx.stroke();
  }

  // axis labels
  ctx.fillStyle = css("--muted");
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("↑ loss (how wrong)", 8, 18);
  ctx.textAlign = "right";
  ctx.fillText("knob setting (w) →", w - 8, h - 8);
  ctx.textAlign = "left";

  // the walker
  const bx = X(mtn.x), by = Y(Math.min(lossAt(mtn.x), MTN.lMax));
  ctx.fillStyle = css("--llm");
  ctx.beginPath();
  ctx.arc(bx, by - 11, 11, 0, Math.PI * 2);
  ctx.fill();

  const l = lossAt(mtn.x);
  const atBottom = Math.abs(mtn.x - MTN.best) < 0.05;
  const off = mtn.x < MTN.xMin || mtn.x > MTN.xMax || l > MTN.lMax * 3;
  let msg = `step ${mtn.steps} · knob w = ${mtn.x.toFixed(2)} · loss = ${l.toFixed(1)}`;
  if (off) msg += " · overshot right off the mountain!";
  else if (atBottom) msg += " · reached the bottom ✓";
  $("#mtn-status").textContent = msg;
}

function mtnStep() {
  mtn.x = mtn.x - mtn.lr * slopeAt(mtn.x) * 0.5;
  // keep the walker visible even when it overshoots wildly
  mtn.x = Math.max(MTN.xMin - 0.3, Math.min(MTN.xMax + 0.3, mtn.x));
  mtn.steps++;
  drawMountain();
}

function mtnStop() {
  clearInterval(mtn.timer);
  mtn.timer = null;
}

$("#mtn-step").addEventListener("click", () => { mtnStop(); mtnStep(); });
$("#mtn-run").addEventListener("click", () => {
  mtnStop();
  let n = 0;
  mtn.timer = setInterval(() => { mtnStep(); if (++n >= 20) mtnStop(); }, 220);
});
$("#mtn-reset").addEventListener("click", () => {
  mtnStop();
  mtn.x = 0.2;
  mtn.steps = 0;
  drawMountain();
});
$("#mtn-fog").addEventListener("change", drawMountain);
$$("#mtn-rates [data-lr]").forEach((b) => b.addEventListener("click", () => {
  $$("#mtn-rates [data-lr]").forEach((o) => o.classList.toggle("on", o === b));
  mtnStop();
  mtn.lr = Number(b.dataset.lr);
  mtn.x = 0.2;
  mtn.steps = 0;
  drawMountain();
}));
drawMountain();

// ===================================================================
// 6. Backpropagation: the restaurant review
// ===================================================================
$("#rest-go").addEventListener("click", () => {
  const blame = $("#rest-blame");
  const shown = blame.classList.toggle("shown");
  $("#rest-review").innerHTML = shown
    ? `★☆☆☆☆ <span class="c-bad">"The soup was too salty."</span>`
    : "A review has just come in…";
  $("#rest-go").textContent = shown ? "Hide the blame" : "Read the review";
});

// ===================================================================
// 7. Learning Celsius → Fahrenheit
// ===================================================================
const CF_DATA = [0, 10, 20, 30, 40].map((c) => ({ c, f: 1.8 * c + 32 }));
const cf = { knobs: 1, w: 0.5, b: 0, rounds: 0, log: [] };
// w's step is small enough that the one-knob model settles near the bottom of the valley (w ≈ 2.9) instead of wobbling
const CF_LR = { w: 0.0002, b: 0.15 };
const cfCanvas = setupCanvas($("#cf-plot"));

function cfPredict(c) { return cf.w * c + (cf.knobs === 2 ? cf.b : 0); }

function cfAvgError() {
  return CF_DATA.reduce((s, d) => s + Math.abs(cfPredict(d.c) - d.f), 0) / CF_DATA.length;
}

// One round = look at one example, measure the error, nudge each knob in proportion to its blame.
function cfRound() {
  const d = CF_DATA[cf.rounds % CF_DATA.length];
  const guess = cfPredict(d.c);
  const err = guess - d.f;
  const wBefore = cf.w, bBefore = cf.b;
  cf.w -= CF_LR.w * err * d.c;
  if (cf.knobs === 2) cf.b -= CF_LR.b * err;
  cf.rounds++;
  cf.log.unshift({ round: cf.rounds, c: d.c, guess, right: d.f, err, wBefore, wAfter: cf.w, bBefore, bAfter: cf.b });
  cf.log.length = Math.min(cf.log.length, 3);
}

function drawCF() {
  const { ctx, w, h } = cfCanvas;
  const pad = 46;
  const X = (c) => pad + (c / 45) * (w - pad * 1.5);
  const Y = (f) => h - pad - (f / 120) * (h - pad * 1.5);
  ctx.clearRect(0, 0, w, h);

  // grid and axis labels
  ctx.strokeStyle = "rgba(169,176,214,0.12)";
  ctx.lineWidth = 1;
  ctx.fillStyle = css("--muted");
  ctx.font = "13px system-ui, sans-serif";
  for (let f = 0; f <= 120; f += 20) {
    ctx.beginPath(); ctx.moveTo(pad, Y(f)); ctx.lineTo(w - pad / 2, Y(f)); ctx.stroke();
    ctx.textAlign = "right"; ctx.fillText(`${f}°F`, pad - 6, Y(f) + 4);
  }
  for (let c = 0; c <= 40; c += 10) {
    ctx.textAlign = "center"; ctx.fillText(`${c}°C`, X(c), h - pad + 20);
  }

  // the model's current line
  ctx.strokeStyle = css("--ml");
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(X(0), Y(cfPredict(0)));
  ctx.lineTo(X(45), Y(cfPredict(45)));
  ctx.stroke();

  // error gaps and the real examples
  CF_DATA.forEach((d) => {
    ctx.strokeStyle = "rgba(248,113,113,0.7)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(X(d.c), Y(d.f)); ctx.lineTo(X(d.c), Y(cfPredict(d.c))); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = css("--llm");
    ctx.beginPath(); ctx.arc(X(d.c), Y(d.f), 7, 0, Math.PI * 2); ctx.fill();
  });

  ctx.textAlign = "left";
  ctx.fillStyle = css("--llm");
  ctx.fillText("● real examples", pad + 8, pad - 14);
  ctx.fillStyle = css("--ml");
  ctx.fillText("— the model's guesses", pad + 130, pad - 14);
  ctx.fillStyle = css("--bad");
  ctx.fillText("┆ how wrong", pad + 300, pad - 14);
}

function renderCF() {
  $("#cf-formula").textContent = cf.knobs === 2
    ? `F = ${cf.w.toFixed(2)} × C + ${cf.b.toFixed(1)}`
    : `F = ${cf.w.toFixed(2)} × C`;
  $("#cf-err").innerHTML = `After <b>${cf.rounds}</b> rounds, it's wrong by <b>${cfAvgError().toFixed(1)}°F</b> on average.`;

  const knobChange = (before, after, name) => {
    if (Math.abs(after - before) < 0.005) return `${name} stays ${after.toFixed(2)}`;
    const dir = after > before ? "↑" : "↓";
    return `${name} ${before.toFixed(2)} ${dir} <b>${after.toFixed(2)}</b>`;
  };
  $("#cf-log").innerHTML = cf.log.length
    ? `<tr><th>Round</th><th>Guess</th><th>Right</th><th>Wrong by</th><th>Nudge</th></tr>` +
      cf.log.map((r) => `<tr><td class="num">${r.round}</td><td class="num">${r.c}°C → ${r.guess.toFixed(0)}°F</td><td class="num">${r.right.toFixed(0)}°F</td><td class="num ${Math.abs(r.err) > 5 ? "c-bad" : "c-good"}">${r.err > 0 ? "+" : ""}${r.err.toFixed(0)}</td><td class="mono">${
        knobChange(r.wBefore, r.wAfter, "w")}${cf.knobs === 2 ? `<br>${knobChange(r.bBefore, r.bAfter, "b")}` : ""}</td></tr>`).join("")
    : `<tr><td class="muted">Press "One round" to start.</td></tr>`;

  // explain the most recent nudge in plain words
  const last = cf.log[0];
  let why = "";
  if (last) {
    const low = last.err < 0;
    if (Math.abs(last.err) < 0.5) why = `It guessed ${last.c}°C almost exactly right, so the knobs barely move.`;
    else if (last.c === 0 && cf.knobs === 1) why = `At 0°C, w × 0 is always 0, so w gets <b>no blame</b> and doesn't move, even though the guess is 32°F out.`;
    else why = `It guessed ${last.guess.toFixed(0)}°F for ${last.c}°C, but the right answer is ${last.right.toFixed(0)}°F. That's <b>too ${low ? "low" : "high"}</b>, so it nudges ${cf.knobs === 2 ? "the knobs" : "w"} <b>${low ? "up" : "down"}</b>.`;
  }
  $("#cf-why").innerHTML = why;

  const err = cfAvgError();
  let note;
  if (cf.knobs === 1) {
    note = cf.rounds < 50
      ? `<b>Starting point:</b> a random knob, w = 0.5. The real formula is F = 1.8 × C + 32, but the model doesn't know that.`
      : `<b>Stuck.</b> The one-knob model has found the bottom of its valley (w ≈ ${MTN.best.toFixed(1)}, the same valley as earlier), but it's still about ${err.toFixed(0)}°F wrong on average, and it gets 0°C badly wrong. It has <b>no knob for the +32</b>, so more training can't fix it. That's <b>underfitting</b>: its structure limits what it can learn. Try the two-knob model.`;
  } else {
    note = err > 3
      ? `<b>Two knobs:</b> one for the slope (w) and one for the starting point (b). Keep training…`
      : `<b>Nearly perfect.</b> With a second knob it finds F ≈ ${cf.w.toFixed(2)} × C + ${cf.b.toFixed(0)}, close to the real F = 1.8 × C + 32, without ever being told the formula.`;
  }
  $("#cf-note").innerHTML = note;
  drawCF();
}

function cfReset() {
  cf.w = 0.5;
  cf.b = 0;
  cf.rounds = 0;
  cf.log = [];
  renderCF();
}

$("#cf-step").addEventListener("click", () => { cfRound(); renderCF(); });
$("#cf-100").addEventListener("click", () => {
  // the two-knob model needs many more rounds for the +32 to catch up
  const n = cf.knobs === 2 ? 1000 : 100;
  for (let i = 0; i < n; i++) cfRound();
  renderCF();
});
$("#cf-reset").addEventListener("click", cfReset);
$$("#cf-models [data-knobs]").forEach((b) => b.addEventListener("click", () => {
  $$("#cf-models [data-knobs]").forEach((o) => o.classList.toggle("on", o === b));
  cf.knobs = Number(b.dataset.knobs);
  $("#cf-100").textContent = cf.knobs === 2 ? "1,000 rounds" : "100 rounds";
  cfReset();
}));
cfReset();

// Underfitting table: the best possible one-knob model (the bottom of the same valley) vs the real formula.
(() => {
  const cs = [0, 10, 20, 30, 40];
  const bestW = MTN.best;
  $("#uf-table").innerHTML =
    `<tr><th>Celsius</th><th>Real °F</th><th>Best one-knob guess (w ≈ ${bestW.toFixed(1)})</th><th>Error</th></tr>` +
    cs.map((c) => {
      const real = 1.8 * c + 32, guess = bestW * c, e = guess - real;
      return `<tr><td class="num">${c}</td><td class="num">${real.toFixed(0)}</td><td class="num">${guess.toFixed(0)}</td><td class="num ${Math.abs(e) > 5 ? "c-bad" : "c-good"}">${Math.round(e) > 0 ? "+" : ""}${Math.round(e)}</td></tr>`;
    }).join("");
})();

// ===================================================================
// 8. Overfitting: practice score vs hidden-exam score over training
// ===================================================================
// Illustrative curves: practice keeps rising; the hidden exam peaks, then falls.
function practiceScore(t) { return 50 + 49 * (1 - Math.exp(-t / 22)); }
function examScore(t) {
  const rise = 50 + 36 * (1 - Math.exp(-t / 16));
  const fall = t > 45 ? (t - 45) * 0.55 : 0;
  return rise - fall;
}

function renderFit() {
  const t = Number($("#fit-t").value);
  const pr = practiceScore(t), ex = examScore(t);
  const before = examScore(Math.max(0, t - 4));
  $("#fit-t-val").textContent = `${t}%`;
  $("#fit-train").textContent = `${pr.toFixed(0)}%`;
  $("#fit-val").textContent = `${ex.toFixed(0)}%`;
  setMeter($("#fit-train-bar"), pr, css("--ml"));

  const status = $("#fit-status");
  if (t >= 40 && t <= 50) {
    setMeter($("#fit-val-bar"), ex, css("--llm"));
    status.className = "verdict best";
    status.textContent = "⭐ The hidden-exam score has peaked. This is the best moment to stop.";
  } else if (ex < before - 0.5) {
    setMeter($("#fit-val-bar"), ex, css("--bad"));
    status.className = "verdict bad";
    status.textContent = "⚠️ Practice still going up, hidden exam going down: it's memorising. Stop training.";
  } else {
    setMeter($("#fit-val-bar"), ex, css("--good"));
    status.className = "verdict ok";
    status.textContent = "✅ Both scores are improving. It's learning, so keep going.";
  }
}

$("#fit-t").addEventListener("input", renderFit);
renderFit();
