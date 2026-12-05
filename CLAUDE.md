# AI Workshop: how to work on this project

An interactive, slide-free workshop teaching AI to a mixed technical and non-technical audience. Plain HTML/CSS/JS with no build step, desktop only. L1 (Topics 1–3) is built; L2 (Topics 4–8) is next. Topic list: `index.html`.

## Workflow for each topic

1. **Teach it in chat first.** Explain from scratch with analogies and worked numbers, then ask check questions. Build nothing yet. The user learns before presenting.
2. **Answer their questions.** Re-explain any part they find unclear, more simply. Give feedback on their answers, including what's wrong and why.
3. **Build the page only when asked.** It must **closely follow what was taught in chat**: same examples, numbers, analogies and wording. Don't swap examples, change numbers or invent new scenarios.
4. If the page needs something new, or you find a mistake from the chat, tell the user in chat so the two stay in step.

## Page rules

- **Every question on the page has an answer on the page.** Use a blurred answer that reveals on click.
- **Explain every term before it's used,** and on the page itself, not only in an "Under the hood" panel.
- **Examples build on what the audience has already seen.** Link back to earlier topics, for example "the knobs from Topic 2".
- **Concepts appear in the same order as the topic's own overview,** for example the guess → measure → blame → nudge loop.
- **No Zoom, chat, voting or "the audience" wording.** Write questions neutrally: "Which numbers count as AI?", never "type it in chat". Chatting *with an LLM* is lesson content and is fine.
- **No presenter notes, no keyboard shortcuts except ← →, no mobile styles.**
- **End with "Check your understanding":** every question asked in chat, word for word, with answers that include the corrections from reviewing the user's answers. Common mistakes the user made also become myth cards.
- **Topic titles:** short and plain, with no filler such as "Just Enough to Follow Along".

## Files

```
index.html                 home page: topic list (mark built topics "ready")
assets/workshop.css        shared styles and colour variables (--ai --ml --dl --llm --good --bad)
assets/workshop.js         shared: ← → navigation, quizzes, .reveal blur, .flip myth cards
l1/0N-name.{html,css,js}   one topic = three files
l2/                        L2 topics go here: l2/04-inside-an-llm.html etc.
```

**Copy the structure from `l1/03-transformers-attention.html`.** Read that one topic only, not all of L1. For pages inside `l2/`, the paths to the shared files stay `../assets/…`. Each topic's last scene links to the next topic. Topic 3 already links to `../l2/04-inside-an-llm.html`.

## Building blocks

```html
<section class="scene" data-title="Short scene name">        <!-- one full-screen scene -->
<p class="kicker c-llm">Part 2 · Name</p>                     <!-- small label above the heading -->
<p class="prompt">Question? <span class="answer reveal">Answer.</span></p>
<details class="deep"><summary>Under the hood: …</summary>…</details>
<div class="quiz-q"><p class="q">1. …</p><button class="btn opt">…</button>
  <button class="btn opt" data-correct>…</button><p class="explain">…</p></div>
<div class="qa-list"><div class="qa"><p class="q">1. …</p><p class="a reveal">…</p></div></div>
<div class="card flip"><div class="myth">❌ "…"</div><div class="fact">✅ …</div><div class="hint">click to bust</div></div>
```

Also available: `.callout` (with `.warn` or `.good`), `.takeaway`, `.card`, `.flow` (monospace diagram), `.grid2/3/4`, `.split`, `.btn-row`, `.t` (table), and colour classes `.c-ai .c-ml .c-dl .c-llm .c-good .c-bad`.

## Checking a page

- **Stay inside `ai-workshop/`.** Put test scripts, Chrome profiles and screenshots in `ai-workshop/.scratch/`, never `/tmp`. Delete `.scratch/` when done.
- Write scripts to a file with the file tools and run them with one short `node` command. Long inline shell commands trigger permission prompts.
- **Automated checks** in headless Chrome (`/Applications/Google Chrome.app`, driven with `--remote-debugging-port`): no JS errors after clicking every control, no unanswered `.prompt`, key terms not used before the scene that explains them.
- **Screenshots:** only of new or changed scenes, at 1440×900. Images are expensive.
- Run `node --check` on any edited `.js` file.
- Simulate any demo with numbers (training steps, softmax and so on) before trusting it, and keep numbers consistent across scenes.
