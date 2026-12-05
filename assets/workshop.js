// Shared behaviour for every topic page:
// scene navigation and generic
// interactive pieces (quizzes, reveal-on-click, myth/fact cards).

(() => {
  const scenes = [...document.querySelectorAll(".scene")];
  if (!scenes.length) return;

  const counter = document.querySelector("[data-counter]");
  const bar = document.querySelector(".progress");
  let current = -1;
  let scrollLockUntil = 0;

  // ---------- Navigation ----------
  function update(i) {
    current = i;
    if (counter) counter.textContent = `${i + 1} / ${scenes.length}`;
    if (bar) bar.style.width = `${((i + 1) / scenes.length) * 100}%`;
  }

  function goTo(i) {
    i = Math.max(0, Math.min(scenes.length - 1, i));
    scrollLockUntil = Date.now() + 800; // ignore scroll events during smooth scroll
    scenes[i].scrollIntoView({ behavior: "smooth", block: "start" });
    update(i);
  }

  function sceneFromScroll() {
    if (Date.now() < scrollLockUntil) return;
    const line = window.innerHeight * 0.35;
    let idx = 0;
    scenes.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) idx = k; });
    if (idx !== current) update(idx);
  }

  // ---------- Keyboard ----------
  function isTyping(e) {
    return e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  }

  document.addEventListener("keydown", (e) => {
    if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1); }
  });

  window.addEventListener("scroll", sceneFromScroll, { passive: true });
  sceneFromScroll();

  // ---------- Generic interactive pieces ----------

  // Quiz: a .quiz-q holds .opt buttons; the right one has data-correct.
  document.querySelectorAll(".quiz-q").forEach((q) => {
    q.querySelectorAll(".opt").forEach((opt) => {
      opt.addEventListener("click", () => {
        q.querySelectorAll(".opt").forEach((o) => o.classList.remove("right", "wrong"));
        opt.classList.add(opt.hasAttribute("data-correct") ? "right" : "wrong");
        q.querySelector(".opt[data-correct]").classList.add("right");
        q.classList.add("answered");
      });
    });
  });

  // Blurred text that un-blurs on click (ask the audience first, then reveal).
  document.querySelectorAll(".reveal").forEach((el) => {
    el.addEventListener("click", () => el.classList.toggle("revealed"));
  });

  // Myth/fact cards.
  document.querySelectorAll(".flip").forEach((el) => {
    el.addEventListener("click", () => el.classList.toggle("flipped"));
  });
})();
