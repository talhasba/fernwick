/* Fernwick — sound.
 *
 * Everything is synthesised with the Web Audio API; there are no audio files.
 * Browsers only allow sound after the visitor clicks, taps or presses a key,
 * so nothing plays until then (on every page).
 *
 * It follows <html data-level="N"> set by fernwick.js, and plays one-off
 * effects when fernwick.js dispatches `fernwick:sfx` events.
 *
 *   0–1  only a soft "pop" when the chat assistant speaks
 *   2–4  birdsong, the mill stream
 *   4+   a low drone creeps in
 *   5+   wind, a distant church bell
 *   7+   the birds stop; whispers, left and right
 *   8+   a music box, slowly going out of tune
 *   9+   a heartbeat
 *   10+  drips from the lake, the bell goes flat
 *   11+  reversed swells
 *   12+  everything goes underwater; a choir
 *   13+  knocking
 *   14+  the choir and drone grow
 *   15   silence, one bell
 */
(function () {
  'use strict';

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  const KEY = 'fernwick.sound';
  const root = document.documentElement;
  const level = () => +root.dataset.level || 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  let muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) { /* ignore */ }

  let ctx = null, master, under, wet, noiseBuf, ended = false, stayed = false;
  const layers = {};

  /* ---------- graph ---------- */
  function build() {
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    under = ctx.createBiquadFilter();
    under.type = 'lowpass';
    under.frequency.value = 18000;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(under); under.connect(comp); comp.connect(ctx.destination);

    const conv = ctx.createConvolver();
    conv.buffer = impulse(3.2, 2.6);
    wet = ctx.createGain();
    wet.gain.value = 0.5;
    wet.connect(conv); conv.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    buildLayers();
  }

  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  // route a node to the mix, optionally panned and with some reverb
  function out(node, pan = 0, verb = 0) {
    let n = node;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
    n.connect(master);
    if (verb) { const g = ctx.createGain(); g.gain.value = verb; n.connect(g); g.connect(wet); }
  }
  function noise(loop = true) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = loop;
    return s;
  }
  function filt(type, freq, q = 1) {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    return f;
  }
  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function tone(freq, t, dur, peak, type = 'sine', pan = 0, verb = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    env(g, t, peak, 0.005, dur);
    o.connect(g); out(g, pan, verb);
    o.start(t); o.stop(t + dur + 0.1);
    return o;
  }

  /* ---------- continuous layers ---------- */
  function buildLayers() {
    const t = ctx.currentTime;

    // the mill stream / the lake
    { const s = noise(), bp = filt('bandpass', 900, 0.8), lp = filt('lowpass', 1600), g = ctx.createGain();
      g.gain.value = 0; s.connect(bp); bp.connect(lp); lp.connect(g); out(g, -0.3); s.start(t, rnd(0, 3));
      layers.water = { g, target: (L) => (L >= 10 ? 0.05 : L >= 3 && L <= 6 ? 0.03 : 0) }; }

    // wind, with a slow sweep
    { const s = noise(), lp = filt('lowpass', 420, 2), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.07; lg.gain.value = 280; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      g.gain.value = 0; s.connect(lp); lp.connect(g); out(g, 0.2); s.start(t, rnd(0, 3));
      layers.wind = { g, target: (L) => (L >= 5 ? Math.min(0.09, 0.035 + (L - 5) * 0.007) : 0) }; }

    // the drone: two low saws beating against each other, later a third a tritone up
    { const lp = filt('lowpass', 190, 1), g = ctx.createGain();
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator(), g3 = ctx.createGain();
      o1.type = o2.type = o3.type = 'sawtooth';
      o1.frequency.value = 55; o2.frequency.value = 55.7; o3.frequency.value = 77.8;
      g3.gain.value = 0;
      o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g); g.gain.value = 0; out(g);
      [o1, o2, o3].forEach((o) => o.start());
      layers.drone = { g, o2, g3, target: (L) => (L >= 4 ? Math.min(0.13, 0.02 + (L - 4) * 0.011) : 0) }; }

    // the choir: an "ahh" made of detuned saws through vowel formants
    { const g = ctx.createGain(), f1 = filt('bandpass', 730, 6), f2 = filt('bandpass', 1090, 7), mix = ctx.createGain();
      mix.gain.value = 1;
      [110, 130.81, 164.81, 220].forEach((f) => {
        [-7, 7].forEach((c) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(f1); o.connect(f2); o.start(); });
      });
      f1.connect(mix); f2.connect(mix); mix.connect(g);
      const trem = ctx.createOscillator(), tg = ctx.createGain(); trem.frequency.value = 0.18; tg.gain.value = 0.3; trem.connect(tg); tg.connect(mix.gain); trem.start();
      g.gain.value = 0; out(g, 0, 0.6);
      layers.choir = { g, target: (L) => (L >= 14 ? 0.14 : L >= 12 ? 0.08 : 0) }; }
  }

  function applyLevel() {
    if (!ctx) return;
    const L = level(), t = ctx.currentTime;
    for (const k in layers) {
      let v = ended && !stayed ? 0 : layers[k].target(L);
      if (stayed && k === 'choir') v = 0.16;
      layers[k].g.gain.setTargetAtTime(v, t, 2.5);
    }
    layers.drone.o2.frequency.setTargetAtTime(L >= 9 ? 58.3 : 55.7, t, 4);
    layers.drone.g3.gain.setTargetAtTime(L >= 14 ? 0.7 : 0, t, 4);
    under.frequency.setTargetAtTime(L >= 12 ? 850 : 18000, t, 1.5);
    wet.gain.setTargetAtTime(0.5 + Math.max(0, L - 6) * 0.08, t, 2);
  }

  /* ---------- recurring events ---------- */
  const live = () => ctx && ctx.state === 'running' && !muted && !(ended && !stayed);
  function every(minS, maxS, fn) {
    (function loop() {
      setTimeout(() => { if (live() && !document.hidden) fn(level()); loop(); }, rnd(minS, maxS) * 1000);
    })();
  }

  function chirp(L) {
    if (L < 2 || L > 6) return;
    if (Math.random() > [0, 0, 0.85, 0.85, 0.7, 0.45, 0.2][L]) return;
    const t = ctx.currentTime, pan = rnd(-0.8, 0.8), n = 2 + Math.floor(Math.random() * 3), base = rnd(2600, 3400);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.11;
      o.frequency.setValueAtTime(base, s);
      o.frequency.exponentialRampToValueAtTime(base * 1.45, s + 0.07);
      env(g, s, 0.035, 0.01, 0.08);
      o.connect(g); out(g, pan, 0.15); o.start(s); o.stop(s + 0.15);
    }
  }

  function bell(L, force) {
    if (!force && L < 5) return;
    const t = ctx.currentTime, flat = L >= 10;
    const f = flat ? 174 : 262;
    const ratios = flat ? [0.5, 1, 1.13, 1.52, 2.05, 2.61, 3.3] : [0.5, 1, 1.19, 1.5, 2, 2.5, 3];
    ratios.forEach((r, i) => tone(f * r, t, 5 - i * 0.4, 0.05 / (i + 1), 'sine', -0.4, 0.7));
  }

  function whisper(L) {
    if (L < 7) return;
    const t = ctx.currentTime, dur = rnd(1.1, 2.2), pan = Math.random() < 0.5 ? -0.9 : 0.9;
    const s = noise(false), bp = filt('bandpass', rnd(1700, 2300), 7), g = ctx.createGain(), am = ctx.createGain();
    bp.frequency.linearRampToValueAtTime(rnd(2400, 3000), t + dur);
    // syllables
    am.gain.value = 0;
    let at = t;
    while (at < t + dur) {
      const syl = rnd(0.07, 0.16);
      am.gain.setValueAtTime(0, at); am.gain.linearRampToValueAtTime(1, at + syl * 0.3); am.gain.linearRampToValueAtTime(0, at + syl);
      at += syl + rnd(0.02, 0.08);
    }
    g.gain.value = 0.09 + Math.min(0.06, (L - 7) * 0.01);
    s.connect(bp); bp.connect(am); am.connect(g); out(g, pan, 0.35);
    s.start(t, rnd(0, 3)); s.stop(t + dur + 0.1);
  }

  // an original little tune for the music box
  const TUNE = [0, 4, 7, 12, 11, 7, 4, 5, 4, 0, -1, 0];
  function musicBox(L) {
    if (L < 8) return;
    const pitch = L >= 14 ? 0.8 : L >= 12 ? 0.88 : L >= 10 ? 0.96 : 1;
    const step = 0.42 * (1 + (L - 8) * 0.09);
    const notes = L >= 11 && Math.random() < 0.5 ? [...TUNE].reverse() : TUNE;
    const t0 = ctx.currentTime + 0.1;
    notes.forEach((n, i) => {
      const wobble = Math.pow(2, (rnd(-1, 1) * (L - 7) * 7) / 1200);
      const f = 523.25 * pitch * Math.pow(2, n / 12) * wobble;
      const t = t0 + i * step * rnd(0.95, 1.08 + (L - 8) * 0.03);
      tone(f, t, 1.4, 0.05, 'sine', 0.25, 0.5);
      tone(f * 3, t, 0.6, 0.012, 'sine', 0.25, 0.5);
      tone(f * 4.2, t, 0.3, 0.006, 'sine', 0.25, 0.5);
    });
  }

  function heartbeat() {
    (function beat() {
      const L = level();
      const gap = L >= 13 ? 0.72 : L >= 11 ? 0.85 : 1.05;
      setTimeout(beat, gap * 1000);
      if (!live() || L < 9 || document.hidden) return;
      const t = ctx.currentTime, vol = Math.min(1, (L - 8) * 0.3);
      [[0, 0.2], [0.21, 0.13]].forEach(([dt, peak]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(62, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.12);
        env(g, t + dt, peak * vol, 0.01, 0.16);
        o.connect(g); out(g); o.start(t + dt); o.stop(t + dt + 0.3);
      });
    })();
  }

  function drip(L) {
    if (L < 10) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = rnd(1100, 1700);
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.35, t + 0.06);
    env(g, t, 0.05, 0.002, 0.09);
    o.connect(g); out(g, rnd(-0.7, 0.7), 0.8); o.start(t); o.stop(t + 0.2);
  }

  function swell(L) {
    if (L < 11) return;
    const t = ctx.currentTime, dur = rnd(2, 3.2);
    const s = noise(false), bp = filt('bandpass', 500, 0.9), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + dur); g.gain.setValueAtTime(0, t + dur + 0.01);
    s.connect(bp); bp.connect(g); out(g, 0, 0.2); s.start(t, rnd(0, 2)); s.stop(t + dur + 0.05);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.value = 41; og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.18, t + dur); og.gain.setValueAtTime(0, t + dur + 0.01);
    o.connect(og); out(og); o.start(t); o.stop(t + dur + 0.05);
  }

  function knock(L, force) {
    if (!force && L < 13) return;
    const t = ctx.currentTime, pan = Math.random() < 0.5 ? -0.75 : 0.75;
    [0, 0.3, 0.6].forEach((dt) => {
      const s = noise(false), bp = filt('bandpass', 320, 2.5), g = ctx.createGain();
      env(g, t + dt, 0.5, 0.002, 0.07);
      s.connect(bp); bp.connect(g); out(g, pan, 0.3); s.start(t + dt, rnd(0, 3)); s.stop(t + dt + 0.12);
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.setValueAtTime(110, t + dt); o.frequency.exponentialRampToValueAtTime(60, t + dt + 0.08);
      env(og, t + dt, 0.25, 0.002, 0.1);
      o.connect(og); out(og, pan, 0.3); o.start(t + dt); o.stop(t + dt + 0.2);
    });
  }

  function startLoops() {
    every(0.6, 2.6, chirp);
    every(35, 65, (L) => bell(L));
    every(12, 26, whisper);
    every(40, 75, musicBox);
    every(2, 7, drip);
    every(22, 40, swell);
    every(24, 42, (L) => knock(L));
    heartbeat();
  }

  /* ---------- one-off effects ---------- */
  const SFX = {
    chat() {
      const L = level(), t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      const [a, b] = L >= 10 ? [240, 170] : L >= 6 ? [420, 520] : [560, 840];
      o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + 0.08);
      env(g, t, 0.07, 0.005, 0.12);
      o.connect(g); out(g, 0.5, L >= 10 ? 0.6 : 0.05); o.start(t); o.stop(t + 0.25);
    },
    glitch() {
      const t = ctx.currentTime, s = noise(false), hp = filt('highpass', 2800), g = ctx.createGain();
      g.gain.setValueAtTime(0.05, t); g.gain.setValueAtTime(0, t + 0.045);
      s.connect(hp); hp.connect(g); out(g, rnd(-0.5, 0.5)); s.start(t, rnd(0, 3)); s.stop(t + 0.06);
    },
    fall() {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(rnd(700, 1000), t); o.frequency.exponentialRampToValueAtTime(220, t + 0.05);
      env(g, t, 0.04, 0.002, 0.07);
      o.connect(g); out(g, rnd(-0.6, 0.6), 0.2); o.start(t); o.stop(t + 0.15);
    },
    tug() {
      const t = ctx.currentTime, s = noise(false), lp = filt('lowpass', 1400, 3), g = ctx.createGain();
      lp.frequency.exponentialRampToValueAtTime(160, t + 1.1);
      env(g, t, 0.12, 0.15, 1);
      s.connect(lp); lp.connect(g); out(g, 0, 0.3); s.start(t, rnd(0, 2)); s.stop(t + 1.3);
    },
    toast() {
      const t = ctx.currentTime, L = level();
      tone(L >= 7 ? 466 : 880, t, 0.5, 0.03, 'sine', 0, 0.3);
      tone(L >= 7 ? 440 : 1320, t + 0.09, 0.6, 0.025, 'sine', 0, 0.3);
    },
    peek() {
      const t = ctx.currentTime, s = noise(false), bp = filt('bandpass', 520, 0.7), g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      s.connect(bp); bp.connect(g); out(g, 0.85, 0.2); s.start(t, rnd(0, 2)); s.stop(t + 1.9);
    },
    levelup() {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(85, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.6);
      env(g, t, 0.22, 0.03, 1.8);
      o.connect(g); out(g, 0, 0.4); o.start(t); o.stop(t + 2);
    },
    ending() {
      ended = true; applyLevel();
      setTimeout(() => { if (ctx && !muted) bell(10, true); }, 3200);
    },
    stay() { stayed = true; applyLevel(); },
    leave() {
      if (!ctx) return;
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
    },
  };

  document.addEventListener('fernwick:sfx', (e) => {
    const name = e.detail;
    if (name === 'ending' || name === 'stay' || name === 'leave') { if (ctx) SFX[name](); else if (name === 'ending') ended = true; return; }
    if (live() && SFX[name]) SFX[name]();
  });

  /* ---------- level changes ---------- */
  let lastL = level();
  new MutationObserver(() => {
    const L = level();
    if (L > lastL && L >= 6 && live()) SFX.levelup();
    lastL = L;
    applyLevel();
    updateButton();
  }).observe(root, { attributes: true, attributeFilter: ['data-level'] });

  /* ---------- mute button ---------- */
  const btn = document.createElement('button');
  btn.className = 'sound-toggle';
  btn.type = 'button';
  document.body.append(btn);
  function updateButton() {
    const L = level();
    btn.setAttribute('aria-pressed', String(!muted));
    const label = muted ? 'Sound off' : L >= 12 ? 'Mute (we will still be here)' : L >= 8 ? 'Mute (it won’t help)' : 'Sound on';
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' +
      (muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/>') + '</svg>';
  }
  btn.addEventListener('click', () => {
    muted = !muted;
    try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) { /* ignore */ }
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.6, ctx.currentTime, 0.3);
    updateButton();
  });
  updateButton();

  /* ---------- start on the first gesture ---------- */
  let started = false;
  function unlock() {
    if (started) return;
    started = true;
    if (!ctx) build();
    ctx.resume().then(() => { applyLevel(); startLoops(); root.classList.add('sound-ready'); });
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.removeEventListener(ev, unlock, true));
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
})();
