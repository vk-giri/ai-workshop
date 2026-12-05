# AI Workshop

An interactive, slide-free workshop site. Plain HTML/CSS/JS with no build step and no dependencies.

## Run it

Open `index.html` in a browser (double-click it), or serve the folder:

```sh
cd ai-workshop
npx serve .        # or: python3 -m http.server 8000
```

## Presenting on Zoom

In Zoom, share the browser window and make it full-screen. Questions for the audience appear in dashed yellow boxes on the scenes.

Use the **→ / ←** arrow keys to move between scenes.

Each scene has a main layer that anyone can follow, plus collapsible **"Under the hood"** panels for technical people.

## Layout

```
index.html               agenda (L1 + L2)
assets/workshop.css      shared styles (big type, high contrast for screen share)
assets/workshop.js       shared: navigation, quiz/reveal/flip widgets
l1/01-one-picture.*      Topic 1: AI / ML / DL / LLMs in one picture
l1/02-how-models-learn.* Topic 2: How models learn
l1/03-transformers-attention.* Topic 3: Transformers & attention
```

To add a topic, copy the structure of `l1/01-one-picture.html`: a set of `<section class="scene" data-title="…">` blocks, each with optional `<p class="prompt">` audience prompts and `<details class="deep">` panels.
