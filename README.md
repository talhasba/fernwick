# Fernwick

A small-town council website that looks completely normal at first, then gets weirder the longer you stay: every scroll, every page visit and every minute spent reading pushes it a little further, across 15 levels.

Plain HTML, CSS and JavaScript — no build step, no dependencies. Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8417
```

## How it works

- `assets/fernwick.js` keeps a score in `localStorage` (page loads, scrolling, time on page) and turns it into a level from 0 to 15. Text swaps (`data-v{N}`), hidden extras (`data-min` / `data-max`) and effects all key off that level. Text only changes while it is off-screen.
- `assets/scenes.js` draws the illustrations as inline SVG.
- `assets/sound.js` synthesises all sound with the Web Audio API (no audio files). Sound starts after your first click or key press on each page; there is a mute button in the bottom-left corner.
- `assets/style.css` and `assets/layers.css` hold the look of each level.

## Shortcuts

- `?level=7` — jump to a level (0–15) for this tab; `?level=off` to go back to your real progress
- `?reset` — start over; `?reset=all` also forgets that you ever left

The contact form, newsletter signup and chat assistant are demos: nothing typed is sent or stored.
