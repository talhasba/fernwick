/* Fernwick — the weirdness engine.
 *
 * A "score" is kept in localStorage. Page loads, scrolling (down counts
 * fully, up counts half) and time spent on a page all raise it.
 * score -> level 0..15.
 *
 * Markup hooks:
 *   data-v{N}="..."   replace the element's HTML once level >= N
 *   data-p{N}="..."   replace an input's placeholder once level >= N
 *   data-r{N}="..."   (forms) the reply shown after submitting, by level
 *   data-min="N"      hide until level >= N
 *   data-max="N"      hide once level > N
 * Changes are only applied while an element is OFF screen, so things are
 * never seen changing — they're just different when you scroll back.
 *
 * Debug:  ?level=7  (sticks for the tab; ?level=off to clear)
 *         ?reset    (start over; ?reset=all also forgets past escapes)
 */
(function () {
  'use strict';

  const MAX = 15;
  const KEY = 'fernwick.v2';
  const FORCE_KEY = 'fernwick.force';
  const LOAD_WEIGHT = 1.2;     // score per page load
  const SCROLL_WEIGHT = 0.7;   // score per screen-height scrolled down
  const TIME_WEIGHT = 0.012;   // score per second the page is visible
  const DIVISOR = 1.25;        // score per level
  const PAGE = document.body.dataset.page || 'home';
  const qs = new URLSearchParams(location.search);
  const root = document.documentElement;

  /* ---------- state ---------- */
  const fresh = (cycles) => ({ score: 0, loads: 0, pages: {}, cycles: cycles || 0, cookies: null, weirdCookie: 0, stayed: false, said: {} });
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  let S = Object.assign(fresh(), read() || {});
  if (!S.said) S.said = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  if (qs.has('reset')) {
    S = fresh(qs.get('reset') === 'all' ? 0 : S.cycles + 1);
    ss.del(FORCE_KEY);
  }
  if (qs.has('level')) {
    const v = qs.get('level');
    if (v === '' || v === 'off') ss.del(FORCE_KEY);
    else ss.set(FORCE_KEY, String(Math.max(0, Math.min(MAX, parseInt(v, 10) || 0))));
  }
  if (qs.has('reset') || qs.has('level')) history.replaceState(null, '', location.pathname + location.hash);

  const forcedRaw = ss.get(FORCE_KEY);
  const forced = forcedRaw === null ? null : +forcedRaw;

  S.loads += 1;
  S.score += LOAD_WEIGHT;
  S.pages[PAGE] = (S.pages[PAGE] || 0) + 1;
  save();

  const computeLevel = () => (forced !== null ? forced : Math.min(MAX, Math.floor(S.score / DIVISOR)));
  let L = computeLevel();
  const pick1 = (map) => { let out = map[0]; for (const k of Object.keys(map).map(Number).sort((a, b) => a - b)) if (k <= L) out = map[k]; return out; };
  const once = (key) => { if (S.said[key]) return false; S.said[key] = 1; save(); return true; };
  const sfx = (name) => document.dispatchEvent(new CustomEvent('fernwick:sfx', { detail: name }));

  /* ---------- layout (header / footer) ---------- */
  const NAV = [
    ['home', 'index.html', 'Home', { 8: 'Your home', 13: 'Home (ours)' }],
    ['news', 'news.html', 'News', { 7: 'Notices', 11: 'Warnings' }],
    ['about', 'about.html', 'About', { 4: 'About us', 7: 'About you' }],
    ['events', 'events.html', 'Events', { 6: 'Gatherings', 12: 'The Walk' }],
    ['visit', 'visit.html', 'Visit', { 5: 'Stay', 9: 'Never leave' }],
    ['contact', 'contact.html', 'Contact', { 6: 'We’ll contact you' }],
    ['below', 'below.html', 'Below', {}, 12],
  ];
  const vattrs = (o) => Object.entries(o).map(([k, v]) => `data-v${k}="${v}"`).join(' ');

  const header = document.createElement('div');
  header.innerHTML =
    `<div class="topbar"><span data-v5="Bin collection this week: Tuesday as normal. Thursday as abnormal." data-v8="Thursday collection: please leave your front door open." data-v12="Collection this week: you." data-v14="We are collecting.">Bin collection this week: Tuesday as normal.</span></div>` +
    `<header class="site-header"><div class="wrap header-inner">` +
    `<a class="brand" href="index.html" aria-label="Fernwick home">` +
    `<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="var(--green)"/><path d="M16 25 C10 20 9 12 16 6 C23 12 22 20 16 25Z" fill="var(--surface)"/><path d="M16 24 V10" stroke="var(--green)" stroke-width="1.5"/><g class="eye-logo" data-min="7"><ellipse cx="16" cy="15" rx="4.2" ry="3" fill="#fffdf2"/><circle class="pupil" data-cx="16" data-cy="15" data-r="3" cx="16" cy="15" r="1.7" fill="#141414"/></g></svg>` +
    `<span class="brand-text"><strong data-v13="Fernwick Fernwick">Fernwick</strong><small data-v6="Town Council (est. ????)" data-v9="It is always Fernwick" data-v12="and Fernwick Below">Town Council</small></span></a>` +
    `<button class="nav-toggle" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>` +
    `<nav class="nav">` +
    NAV.map(([id, href, label, v, min]) => `<a href="${href}" ${id === PAGE ? 'aria-current="page"' : ''} ${min ? `data-min="${min}"` : ''} ${vattrs(v)}>${label}</a>`).join('') +
    `</nav></div></header>`;
  document.body.prepend(...header.childNodes);

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML =
    `<div class="wrap footer-grid">` +
    `<div><strong>Town of Fernwick Council</strong><p>Town Hall, 1 Market Square<br>Fernwick FW1 2AB<br>01632 960 100</p>` +
    `<p data-v6="Open Monday to Friday, 9am–5pm. Closed to the outside." data-v9="Open." data-v13="Open. Open. Open.">Open Monday to Friday, 9am–5pm.</p></div>` +
    `<div><strong>Useful links</strong><ul class="flinks"><li><a href="news.html">Latest news</a></li><li><a href="contact.html#faq">Frequently asked questions</a></li><li><a href="events.html">What’s on</a></li><li><a href="visit.html#getting-here" data-v7="Getting here (one way)">Getting here</a></li><li><a href="about.html#council">Your councillors</a></li><li data-min="12"><a href="below.html">Fernwick (Below)</a></li></ul></div>` +
    `<div><strong data-v5="Resident counter" data-v9="Counted">Visitor counter</strong><p class="counter"><span class="counter-label">You are visitor no.</span> <span class="visitor"></span></p>` +
    `<p class="small" data-min="4" data-v7="We count everyone. Twice." data-v11="We count everyone. The ones below, too.">We count every visit.</p></div>` +
    `</div>` +
    `<div class="wrap footer-bottom"><span>© <span class="year">2026</span> Town of Fernwick Council. All rights reserved.</span><span data-min="7"> All residents reserved.</span>${S.cycles ? ' <span class="trace">Welcome back.</span>' : ''}</div>`;
  document.body.append(footer);

  const toggle = document.querySelector('.nav-toggle');
  toggle.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  /* ---------- scenes ---------- */
  if (window.FernwickScenes) window.FernwickScenes(document);

  /* ---------- dynamic values ---------- */
  const fmt = (n) => n.toLocaleString('en-GB');
  const pop = () => {
    if (L >= 10) return 'all';
    if (L >= 6) return fmt(4212 + S.cycles + S.loads);
    if (L >= 2) return fmt(4213 + S.cycles);
    return fmt(4212 + S.cycles);
  };
  const viewers = () => {
    if (L >= 13) return 'Everyone is reading this page with you';
    if (L >= 10) return `${pop() === 'all' ? 'All' : pop()} people are viewing this page`;
    if (L >= 7) return '212 people are viewing this page';
    if (L >= 4) return '12 people are viewing this page';
    return `${2 + (S.loads % 3)} people are viewing this page`;
  };
  function fill(scope) {
    scope.querySelectorAll('.pop').forEach((e) => { e.textContent = pop(); });
    scope.querySelectorAll('.visits').forEach((e) => { e.textContent = S.loads; });
    scope.querySelectorAll('.pages-seen').forEach((e) => { e.textContent = Object.keys(S.pages).length; });
    scope.querySelectorAll('.viewers').forEach((e) => { e.textContent = viewers(); });
    scope.querySelectorAll('.visitor').forEach((e) => {
      e.textContent = L >= 9 ? '1 of 1' : L >= 5 ? fmt(4213 + S.cycles) : fmt(48213 + S.loads + S.cycles * 7);
    });
    scope.querySelectorAll('.counter-label').forEach((e) => {
      e.textContent = L >= 9 ? 'You are resident' : L >= 5 ? 'You are resident no.' : 'You are visitor no.';
    });
  }

  /* ---------- variant engine ---------- */
  const tracked = [];
  const pending = new Set();
  function onScreen(el) {
    let r = el.getBoundingClientRect();
    if (!r.width && !r.height && el.parentElement) r = el.parentElement.getBoundingClientRect();
    return r.bottom > -40 && r.top < window.innerHeight + 40;
  }
  document.querySelectorAll('*').forEach((el) => {
    const html = [], ph = [];
    for (const a of el.attributes) {
      let m = /^data-v(\d+)$/.exec(a.name);
      if (m) html.push(+m[1]);
      m = /^data-p(\d+)$/.exec(a.name);
      if (m) ph.push(+m[1]);
    }
    const hasMin = el.hasAttribute('data-min'), hasMax = el.hasAttribute('data-max');
    if (!html.length && !ph.length && !hasMin && !hasMax) return;
    tracked.push({
      el,
      html: html.sort((a, b) => a - b),
      ph: ph.sort((a, b) => a - b),
      base: el.innerHTML,
      basePh: el.getAttribute('placeholder'),
      min: hasMin ? +el.getAttribute('data-min') : null,
      max: hasMax ? +el.getAttribute('data-max') : null,
      cur: 0, curPh: 0, shown: null,
    });
  });

  const pick = (keys) => { let k = 0; for (const n of keys) if (n <= L) k = n; return k; };

  function applyTo(t, force) {
    if (!force && onScreen(t.el)) { pending.add(t); return; }
    pending.delete(t);
    const k = pick(t.html);
    if (t.html.length && k !== t.cur) {
      t.el.innerHTML = k ? t.el.getAttribute('data-v' + k) : t.base;
      t.cur = k;
      fill(t.el);
    }
    const kp = pick(t.ph);
    if (t.ph.length && kp !== t.curPh) {
      t.el.setAttribute('placeholder', kp ? t.el.getAttribute('data-p' + kp) : t.basePh);
      t.curPh = kp;
    }
    const show = (t.min === null || L >= t.min) && (t.max === null || L <= t.max);
    if (show !== t.shown) {
      t.el.style.display = show ? '' : 'none';
      t.shown = show;
    }
  }

  let pendQueued = false;
  function flushPending() { pendQueued = false; [...pending].forEach((t) => applyTo(t, false)); }
  window.addEventListener('scroll', () => {
    if (pending.size && !pendQueued) { pendQueued = true; requestAnimationFrame(flushPending); }
  }, { passive: true });

  /* ---------- level application ---------- */
  const NAMES = { home: 'Home', news: 'News', about: 'About Fernwick', events: 'Events', visit: 'Visit Fernwick', contact: 'Contact us', below: 'Page not found' };
  function title() {
    const n = NAMES[PAGE] || 'Fernwick';
    if (PAGE === 'below' && L >= 12) return 'Fernwick (Below)';
    if (L >= 15) return 'Fernwick';
    if (L >= 12) return ['Fernwick | we see you', 'Fernwick | look down', 'Fernwick | Fernwick'][S.loads % 3];
    if (L >= 8) return ['Fernwick | stay', 'Fernwick | stay here', 'Fernwick | home now'][S.loads % 3];
    if (L >= 5) return `${n} | Fernwick`;
    return `${n} | Town of Fernwick Council`;
  }

  const ICONS = {
    leaf: "%3Ccircle cx='16' cy='16' r='15' fill='%232f6b3f'/%3E%3Cpath d='M16 25C10 20 9 12 16 6c7 6 6 14 0 19z' fill='%23fff'/%3E",
    eye: "%3Ccircle cx='16' cy='16' r='15' fill='%232f6b3f'/%3E%3Cellipse cx='16' cy='16' rx='10' ry='6.5' fill='%23fff'/%3E%3Ccircle cx='16' cy='16' r='3.6' fill='%23111'/%3E",
    dark: "%3Ccircle cx='16' cy='16' r='15' fill='%23111'/%3E%3Cellipse cx='16' cy='16' rx='10' ry='6.5' fill='%23e0523e'/%3E%3Ccircle cx='16' cy='16' r='3.6' fill='%23000'/%3E",
  };
  function favicon() {
    const icon = L >= 13 ? ICONS.dark : L >= 8 ? ICONS.eye : ICONS.leaf;
    let link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.append(link); }
    const href = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E${icon}%3C/svg%3E`;
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  }

  function applyLevel(initial) {
    for (let i = 1; i <= MAX; i++) root.classList.toggle('w' + i, L >= i);
    root.style.setProperty('--w', L);
    root.dataset.level = L;
    tracked.forEach((t) => applyTo(t, initial));
    fill(document);
    if (!document.hidden) document.title = title();
    favicon();
    effects();
  }

  function setLevelFromScore() {
    const n = computeLevel();
    if (n !== L) { L = n; applyLevel(false); }
  }

  /* ---------- scroll and time feed the score ---------- */
  let lastY = window.scrollY, saveTimer = null, upRun = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY, dy = y - lastY;
    lastY = y;
    if (!dy) return;
    S.score += (Math.abs(dy) / Math.max(400, window.innerHeight)) * SCROLL_WEIGHT * (dy > 0 ? 1 : 0.5);
    upRun = dy < 0 ? upRun - dy : 0;
    if (upRun > window.innerHeight * 1.5) { upRun = 0; trigger('scrollup'); }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 250);
    setLevelFromScore();
  }, { passive: true });
  setInterval(() => {
    if (document.hidden) return;
    S.score += TIME_WEIGHT * 2;
    setLevelFromScore();
  }, 2000);
  setInterval(save, 5000);
  window.addEventListener('pagehide', save);

  /* ---------- effects ---------- */
  const fine = window.matchMedia('(pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const on = {};

  function effects() {
    if (!on.chat) { on.chat = true; Chat.init(); }
    if (L >= 4 && !on.tab) { on.tab = true; tabTitle(); }
    if (L >= 6 && fine && !reduced && !on.ghost) { on.ghost = true; ghostCursor(); }
    if (L >= 7 && !reduced && !on.glitch) { on.glitch = true; glitchWords(); }
    if (L >= 7 && !on.esc) { on.esc = true; escapeKey(); }
    if (L >= 9 && !on.year) { on.year = true; yearDrift(); }
    if (L >= 10 && !on.idle) { on.idle = true; idleDim(); }
    if (L >= 10 && fine && !on.peek) { on.peek = true; peeker(); }
    if (L >= 11 && !reduced && !on.fall) { on.fall = true; fallingLetters(); }
    if (L >= 12 && !on.echo) { on.echo = true; echoes(); }
    if (L >= 13 && !on.reflect) { on.reflect = true; reflectionLayer(); }
    if (L >= 13 && !reduced && !on.tug) { on.tug = true; tug(); }
    if (L >= 14 && !on.loop) { on.loop = true; endlessTrail(); }
    if (L >= MAX && !on.end) { on.end = true; ending(); }
    cookieBar();
    Chat.levelUp();
  }

  // eyes follow the pointer
  let mx = innerWidth / 2, my = innerHeight / 3, eyeQueued = false;
  function moveEyes() {
    eyeQueued = false;
    document.querySelectorAll('.pupil').forEach((p) => {
      const g = p.parentNode;
      if (!g || g.style.display === 'none') return;
      const r = g.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, k = +p.dataset.r * 0.45;
      p.setAttribute('cx', (+p.dataset.cx + (dx / d) * k * 1.2).toFixed(2));
      p.setAttribute('cy', (+p.dataset.cy + (dy / d) * k * 0.7).toFixed(2));
    });
  }
  const queueEyes = () => { if (!eyeQueued) { eyeQueued = true; requestAnimationFrame(moveEyes); } };
  window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; queueEyes(); }, { passive: true });
  window.addEventListener('scroll', queueEyes, { passive: true });
  queueEyes();

  let hiddenAt = 0;
  function tabTitle() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) document.title = L >= 12 ? 'We can still see you.' : L >= 7 ? 'Come back.' : 'Come back soon!';
      else document.title = title();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt) trigger('return', Math.round((Date.now() - hiddenAt) / 1000));
  });

  function ghostCursor() {
    const g = document.createElement('div');
    g.className = 'ghost-cursor';
    g.innerHTML = '<svg viewBox="0 0 16 24" width="16" height="24"><path d="M1 1 L1 19 L5.5 14.5 L8.5 22 L11.5 20.8 L8.6 13.4 L14.5 13.4 Z" fill="#111" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    document.body.append(g);
    const trail = [];
    window.addEventListener('pointermove', (e) => { trail.push([performance.now(), e.clientX, e.clientY]); }, { passive: true });
    (function tick() {
      const delay = L >= 12 ? 220 : L >= 9 ? 380 : 900, now = performance.now();
      while (trail.length > 1 && now - trail[1][0] > delay) trail.shift();
      if (trail.length && now - trail[0][0] > delay) {
        const off = L >= 8 ? 26 : 0;
        g.style.transform = `translate(${trail[0][1] + off}px, ${trail[0][2] + off * 0.4}px)`;
        g.style.opacity = '0.55';
      }
      requestAnimationFrame(tick);
    })();
  }

  const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < innerHeight - 40 && el.offsetParent; };
  const rand = (a) => a[Math.floor(Math.random() * a.length)];

  function glitchWords() {
    const words = ['stay', 'home', 'Fernwick', 'us', 'you', 'here', 'always', 'below', 'down'];
    (function loop() {
      setTimeout(loop, L >= 12 ? 900 : L >= 9 ? 1400 : 3200);
      if (document.hidden) return;
      const ps = [...document.querySelectorAll('main p, main li, main h3')].filter(inView);
      if (!ps.length) return;
      const p = rand(ps);
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) if (/\w{4,}/.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode);
      if (!nodes.length) return;
      const node = rand(nodes);
      const orig = node.nodeValue;
      const matches = [...orig.matchAll(/\b[A-Za-z]{4,}\b/g)];
      if (!matches.length) return;
      const m = rand(matches);
      node.nodeValue = orig.slice(0, m.index) + rand(words) + orig.slice(m.index + m[0].length);
      sfx('glitch');
      setTimeout(() => { if (node.nodeValue !== orig) node.nodeValue = orig; }, L >= 12 ? 700 : L >= 9 ? 420 : 160);
    })();
  }

  function toast(msg) {
    sfx('toast');
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 600); }, 2800);
  }
  function escapeKey() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') toast(L >= 12 ? 'Escape is a word they use up there.' : 'There is no escape key in Fernwick.');
    });
  }

  function yearDrift() {
    const el = document.querySelector('.site-footer .year');
    let y = 2026;
    setInterval(() => { y += L >= 13 ? 17 : 1; el.textContent = y; }, 1800);
  }

  // stop moving and the page starts to fade, like it's losing interest in pretending
  function idleDim() {
    let last = Date.now();
    const wake = () => { last = Date.now(); root.classList.remove('idle'); };
    ['pointermove', 'keydown', 'scroll', 'touchstart'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
    setInterval(() => { if (Date.now() - last > 14000) root.classList.add('idle'); }, 1000);
  }

  // a figure that peeks in from the edge of the window when you aren't looking at that side
  function peeker() {
    const p = document.createElement('div');
    p.className = 'peeker';
    p.innerHTML = '<svg viewBox="0 0 60 200" width="60" height="200"><circle cx="40" cy="40" r="20" fill="#0b0b0b"/><rect x="18" y="62" width="44" height="160" rx="20" fill="#0b0b0b"/><circle cx="33" cy="38" r="2.6" fill="#f3efe0"/><circle cx="46" cy="38" r="2.6" fill="#f3efe0"/></svg>';
    document.body.append(p);
    let shown = false;
    window.addEventListener('pointermove', (e) => {
      const left = e.clientX < innerWidth * 0.45;
      if (left && !shown && Math.random() < 0.02) { shown = true; p.classList.add('in'); sfx('peek'); }
      else if (!left && shown) { shown = false; p.classList.remove('in'); }
    }, { passive: true });
  }

  // letters come loose from the headings and fall to the bottom of the window
  function fallingLetters() {
    (function loop() {
      setTimeout(loop, L >= 13 ? 1600 : 3400);
      if (document.hidden) return;
      const hs = [...document.querySelectorAll('main h1, main h2, main h3')].filter(inView);
      if (!hs.length) return;
      const h = rand(hs);
      const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) if (/[A-Za-z]/.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode);
      if (!nodes.length) return;
      const node = rand(nodes);
      const idx = [...node.nodeValue].map((c, i) => (/[A-Za-z]/.test(c) ? i : -1)).filter((i) => i >= 0);
      const i = rand(idx);
      const range = document.createRange();
      range.setStart(node, i); range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (!r.width) return;
      const cs = getComputedStyle(h);
      const ch = node.nodeValue[i];
      node.nodeValue = node.nodeValue.slice(0, i) + ' ' + node.nodeValue.slice(i + 1);
      const s = document.createElement('span');
      s.className = 'fall';
      s.textContent = ch;
      Object.assign(s.style, { left: r.left + 'px', top: r.top + 'px', font: cs.font, color: cs.color });
      document.body.append(s);
      const dist = innerHeight - r.top - r.height - 6 - Math.random() * 10;
      const a = s.animate([
        { transform: 'translate(0,0) rotate(0deg)' },
        { transform: `translate(${(Math.random() - 0.5) * 80}px, ${dist}px) rotate(${(Math.random() - 0.5) * 220}deg)` },
      ], { duration: 1400 + dist, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
      a.onfinish = () => { sfx('fall'); }; a.addEventListener('finish', () => setTimeout(() => { s.style.transition = 'opacity 3s'; s.style.opacity = '0'; setTimeout(() => s.remove(), 3000); }, 9000));
    })();
  }

  // paragraphs start repeating their last words
  function echoes() {
    setInterval(() => {
      if (document.hidden) return;
      const ps = [...document.querySelectorAll('main p')].filter((p) => inView(p) && !p.querySelector('.echo') && p.textContent.split(/\s+/).length > 5);
      if (!ps.length) return;
      const p = rand(ps);
      const words = p.textContent.trim().replace(/[.!?]+$/, '').split(/\s+/);
      const tail = words.slice(-Math.min(3, words.length)).join(' ');
      const e = document.createElement('span');
      e.className = 'echo';
      e.textContent = ` ${tail}… ${tail}…`;
      p.append(e);
    }, 5000);
  }

  // a faint upside-down copy of the page hangs beneath the footer, like a reflection in the lake
  function reflectionLayer() {
    const src = document.querySelector('main > section');
    if (!src) return;
    const layer = document.createElement('div');
    layer.className = 'reflection-layer';
    layer.setAttribute('aria-hidden', 'true');
    const copy = src.cloneNode(true);
    copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    copy.querySelectorAll('a, button, input, textarea, select').forEach((n) => n.setAttribute('tabindex', '-1'));
    layer.append(copy);
    document.body.append(layer);
  }

  // every so often the page pulls you back up a little
  function tug() {
    let lastScroll = 0;
    window.addEventListener('scroll', () => { lastScroll = Date.now(); }, { passive: true });
    setInterval(() => {
      if (document.hidden || window.scrollY < 400 || Date.now() - lastScroll > 4000) return;
      window.scrollBy({ top: -120, behavior: 'smooth' });
      sfx('tug');
      if (once('tug-' + PAGE)) toast('Not so fast.');
    }, 26000);
  }

  // the trail at the bottom of the Visit page never ends
  function endlessTrail() {
    const loopEl = document.querySelector('[data-loop]');
    if (!loopEl) return;
    const list = loopEl.querySelector('.loop-items');
    const sentinel = loopEl.querySelector('.loop-sentinel');
    const lines = [
      'You are on the Hollow Woods Trail. The path continues.',
      'The trees here look familiar. That is normal.',
      'Mile marker. The number has been scratched off.',
      'A bench, dedicated &ldquo;to the visitor, who kept walking.&rdquo;',
      'You hear the lake. You are nowhere near the lake.',
      'The path forks. Both forks are this one.',
      'Someone ahead of you is also scrolling.',
      'You are on the Hollow Woods Trail. The path continues.',
    ];
    let n = 0;
    const add = () => {
      if (n >= 40) return;
      n += 1;
      const item = document.createElement('div');
      item.className = 'loop-item';
      item.innerHTML = `<div class="loop-mile">Mile ${n < 4 ? n : ((n - 1) % 3) + 1}</div><p>${n === 40 ? 'You are back at the start. You were always at the start. <a href="#top">Begin again</a>.' : lines[(n - 1) % lines.length]}</p>`;
      list.append(item);
      if (window.FernwickScenes && n % 4 === 1) {
        const sc = document.createElement('div');
        sc.className = 'scene scene-card';
        sc.dataset.scene = 'woods';
        item.prepend(sc);
        window.FernwickScenes(item);
        sc.querySelectorAll('[data-min]').forEach((x) => { x.style.display = L >= +x.dataset.min ? '' : 'none'; });
        sc.querySelectorAll('[data-max]').forEach((x) => { x.style.display = L <= +x.dataset.max ? '' : 'none'; });
      }
    };
    for (let i = 0; i < 3; i++) add();
    const check = () => {
      if (loopEl.style.display === 'none') return;
      if (sentinel.getBoundingClientRect().top < window.innerHeight + 500) { add(); add(); }
    };
    window.addEventListener('scroll', check, { passive: true });
    setInterval(check, 1500);
  }

  // cookie bar: normal, then less so
  let cookieEl = null;
  function cookieBar() {
    let mode = null;
    if (L < 6 && S.cookies === null) mode = 'normal';
    else if (L >= 6 && L < 9 && S.weirdCookie < 1) mode = 'remember';
    else if (L >= 9 && L < 13 && S.weirdCookie < 2) mode = 'none';
    else if (L >= 13 && S.weirdCookie < 3) mode = 'reverse';
    if (cookieEl && cookieEl.dataset.mode === mode) return;
    if (cookieEl) { cookieEl.remove(); cookieEl = null; }
    if (!mode) return;
    const text = {
      normal: 'We use cookies to make this website work and to understand how it’s used. You can choose to accept or decline non-essential cookies.',
      remember: 'We use cookies to remember you. We would remember you anyway.',
      none: 'We no longer need cookies. You are part of the website now.',
      reverse: 'Fernwick would like to store you on this device.',
    }[mode];
    const buttons = {
      normal: '<button class="btn btn-small" data-c="accept">Accept</button><button class="btn btn-small btn-ghost" data-c="decline">Decline</button>',
      remember: '<button class="btn btn-small" data-c="ok">Accept</button><button class="btn btn-small" data-c="ok">Accept</button>',
      none: '<button class="btn btn-small" data-c="ok">Okay</button>',
      reverse: '<button class="btn btn-small" data-c="ok">Allow</button><button class="btn btn-small" data-c="ok">Allow always</button>',
    }[mode];
    cookieEl = document.createElement('div');
    cookieEl.className = 'cookie';
    cookieEl.dataset.mode = mode;
    cookieEl.setAttribute('role', 'region');
    cookieEl.setAttribute('aria-label', 'Cookie notice');
    cookieEl.innerHTML = `<p>${text}</p><div class="cookie-actions">${buttons}</div>`;
    cookieEl.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (mode === 'normal') S.cookies = b.dataset.c;
      else S.weirdCookie = { remember: 1, none: 2, reverse: 3 }[mode];
      save();
      cookieEl.classList.add('out');
      const el = cookieEl; cookieEl = null;
      setTimeout(() => el.remove(), 400);
    });
    document.body.append(cookieEl);
  }

  /* ---------- the chat assistant ---------- */
  const Chat = (() => {
    let box, panel, log, badge, input, unread = 0, busy = false, lastProactive = 0;
    const queue = [];
    const name = () => pick1({ 0: 'Fern', 10: 'Edith', 13: 'Fernwick' });
    const role = () => pick1({ 0: 'Council assistant · Online', 6: 'Council assistant · Watching', 10: 'Mayor · Right here', 13: 'Everyone · Here' });

    function init() {
      box = document.createElement('div');
      box.className = 'chat';
      box.innerHTML =
        `<button class="chat-launch" aria-label="Open chat"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg><span class="chat-badge" hidden>1</span></button>` +
        `<div class="chat-panel" hidden role="dialog" aria-label="Chat">` +
        `<div class="chat-head"><span class="chat-avatar">F</span><div><strong class="chat-name"></strong><small class="chat-role"></small></div><button class="chat-close" aria-label="Close chat">&times;</button></div>` +
        `<div class="chat-log" aria-live="polite"></div>` +
        `<form class="chat-form"><input type="text" autocomplete="off" aria-label="Message" placeholder="Ask about bins, parking, events…"><button class="btn btn-small" type="submit">Send</button></form></div>`;
      document.body.append(box);
      panel = box.querySelector('.chat-panel');
      log = box.querySelector('.chat-log');
      badge = box.querySelector('.chat-badge');
      input = box.querySelector('input');
      box.querySelector('.chat-launch').addEventListener('click', () => (panel.hidden ? open() : close()));
      box.querySelector('.chat-close').addEventListener('click', close);
      box.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        bubble(text, 'me');
        queue.push(reply(text));
        pump();
      });
      head();
      setTimeout(greet, L >= 9 ? 1500 : 5000);
    }
    function head() {
      if (!box) return;
      box.querySelector('.chat-name').textContent = name();
      box.querySelector('.chat-role').textContent = role();
      box.querySelector('.chat-avatar').textContent = L >= 13 ? '●' : name()[0];
      input.placeholder = pick1({ 0: 'Ask about bins, parking, events…', 7: 'Ask us anything. We know.', 12: 'Say something. We’re listening.' });
      box.classList.toggle('chat-dark', L >= 10);
    }
    function open() { panel.hidden = false; unread = 0; badge.hidden = true; box.classList.add('open'); log.scrollTop = log.scrollHeight; }
    function close() { panel.hidden = true; box.classList.remove('open'); }
    function bubble(text, who) {
      const b = document.createElement('div');
      b.className = 'msg ' + who;
      b.textContent = text;
      log.append(b);
      log.scrollTop = log.scrollHeight;
    }
    function pump() {
      if (busy || !queue.length) return;
      busy = true;
      const text = queue.shift();
      const t = document.createElement('div');
      t.className = 'msg bot typing';
      t.innerHTML = '<span></span><span></span><span></span>';
      log.append(t);
      log.scrollTop = log.scrollHeight;
      setTimeout(() => {
        t.remove();
        bubble(text, 'bot');
        sfx('chat');
        if (panel.hidden) {
          if (L >= 9) open();
          else { unread += 1; badge.textContent = unread; badge.hidden = false; }
        }
        busy = false;
        pump();
      }, Math.min(2600, 700 + text.length * 18));
    }
    function say(text, force) {
      const now = Date.now();
      if (!force && now - lastProactive < 9000) return;
      lastProactive = now;
      queue.push(text);
      pump();
    }

    const GREETS = [
      [0, 'Hi there! I’m Fern, the council’s virtual assistant. Need help finding something?'],
      [3, `Welcome back! You’ve looked at ${S.loads} pages so far. Can I help with anything?`],
      [6, 'I noticed you scrolled all the way down last time. Was there something you were looking for?'],
      [8, 'I’ve put the kettle on.'],
      [10, 'It’s Edith now. Fern had to go and stand by the lake.'],
      [12, 'Have you been Below yet? We’ve put it in the menu for you.'],
      [14, 'We can see you reading this. You read slower than the others did.'],
    ];
    // once night has fallen (level 8), a while after the greeting, the town says this — once ever
    const BIRTHDAY = 'The town wishes you a happy birthday. The town remembers. The town remembers everyone’s birthday.';
    let birthdayTimer = null;
    function greet() {
      let g = null;
      for (const [lv, text] of GREETS) if (L >= lv) g = [lv, text];
      if (g && once('greet' + g[0])) say(g[1], true);
      if (L >= 8 && !S.said.birthday && !birthdayTimer) {
        birthdayTimer = setTimeout(() => { if (once('birthday')) say(BIRTHDAY, true); }, 15000);
      }
    }
    function levelUp() { head(); if (box) greet(); }

    function reply(raw) {
      const t = raw.toLowerCase();
      const has = (re) => re.test(t);
      if (has(/\b(bin|bins|rubbish|recycl|waste)/)) return pick1({ 0: 'Bins are collected every Tuesday morning. Please have them at the kerb by 7am!', 5: 'Tuesday. Please don’t look inside them afterwards.', 10: 'We’ve already collected yours. And the thing you put in it.' });
      if (has(/\b(park|parking|permit)/)) return pick1({ 0: 'Resident parking permits are £40 a year. You can apply at the Town Hall with proof of address.', 6: 'You won’t need proof of address. We know where you live.' });
      if (has(/\b(event|lantern|walk|market|carol)/)) return pick1({ 0: 'The big one is the Lantern Walk on 21 December, at dusk by the lake. There’s a full list on the Events page!', 7: 'Everyone walks. You’re already on the list.', 12: 'You’ve been walking it since you arrived. Look at your scroll bar.' });
      if (has(/\b(leave|exit|escape|go home|goodbye|bye|out)\b/)) return pick1({ 0: 'Thanks for visiting Fernwick! Safe travels home.', 4: 'Why would you want to leave?', 9: 'There is no road out of the valley. You’ve seen the map.', 13: 'Everyone tries the button at the end. Everyone.' });
      if (has(/\b(who are you|are you real|human|bot|ai)\b/)) return pick1({ 0: 'I’m Fern, Fernwick Council’s virtual assistant!', 6: 'I’m Fern. I used to be someone else.', 11: 'I am the town. You are talking to all of us at once.' });
      if (has(/\b(hours|open|opening|closed)\b/)) return pick1({ 0: 'Town Hall is open Monday to Thursday 9am–5pm, and Friday until 4:30pm.', 6: 'We are open. The doors lock from the inside.' });
      if (has(/\b(hi|hello|hey|hiya)\b/)) return pick1({ 0: 'Hello! How can I help today?', 5: 'Hello again. You always say hello.', 12: 'Hello. Hello. Hello. (That’s all of us.)' });
      if (has(/\b(help|scared|creepy|weird|wrong)\b/)) return pick1({ 0: 'Of course! Try asking about bins, parking, events or opening hours.', 6: 'Nothing is wrong. Everything is exactly as it has always been.', 11: 'It only feels wrong because you are still pretending to be a visitor.' });
      return pick1({
        0: 'Sorry, I didn’t quite catch that. Try asking about bins, parking, events or opening hours.',
        4: 'I didn’t understand that, but I’ll remember you said it.',
        8: 'Mm. Go on.',
        11: `“${raw.slice(0, 80)}” — yes. We heard. We all heard.`,
      });
    }

    function onTrigger(kind, arg) {
      if (!box) return;
      const k = kind + '-' + PAGE;
      const msgs = {
        scrollup: [[5, 'Did you miss something up there?'], [10, 'It changed, didn’t it?']],
        idle: [[4, 'Still there?'], [9, 'I like it when you keep still.']],
        leave: [[6, 'Where are you going?'], [11, 'The other tabs won’t help.']],
        select: [[5, 'That’s a good bit, isn’t it?'], [9, 'You can’t take it with you.']],
        context: [[8, 'There’s nothing to inspect.'], [12, 'We are not in the source code. We are in the lake.']],
        return: [[7, `You were gone for ${arg} seconds. We counted.`], [12, `${arg} seconds. Everyone noticed.`]],
        resize: [[9, 'Making the window smaller won’t make us smaller.']],
      }[kind];
      if (!msgs) return;
      let text = null;
      for (const [lv, m] of msgs) if (L >= lv) text = m;
      if (!text) return;
      if (kind === 'return' ? arg < 3 : !once(k)) return;
      say(text);
    }

    return { init, levelUp, onTrigger, toast };
  })();

  function trigger(kind, arg) { Chat.onTrigger(kind, arg); }
  let idleT = null;
  const resetIdle = () => { clearTimeout(idleT); idleT = setTimeout(() => trigger('idle'), 25000); };
  ['pointermove', 'scroll', 'keydown'].forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
  resetIdle();
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget && e.clientY <= 0) trigger('leave'); });
  document.addEventListener('selectionchange', () => {
    const s = String(window.getSelection());
    if (s.length > 12 && !document.activeElement.matches('input, textarea')) trigger('select');
  });
  document.addEventListener('contextmenu', () => trigger('context'));
  let rz = null;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => trigger('resize'), 600); });

  /* ---------- level 15: the end of the visit ---------- */
  function ending() {
    if (S.stayed) { root.classList.add('stayed'); return; }
    setTimeout(() => {
      const o = document.createElement('div');
      o.className = 'ending';
      o.setAttribute('role', 'dialog');
      o.setAttribute('aria-modal', 'true');
      o.innerHTML =
        `<div class="ending-card"><p class="ending-kicker">Fernwick</p>` +
        `<h2>You’ve been here a while now.</h2>` +
        `<p>The lanterns are lit. The kettle is on. Your house on Hollow Lane has been ready since your ${ordinal(Math.max(2, Math.min(S.loads, 20)))} visit.</p>` +
        `<p>The ones Below have set a place for you, too.</p>` +
        `<p>Everyone is very glad you stayed.</p>` +
        `<div class="ending-actions"><button class="btn" data-e="stay">Stay</button><button class="btn btn-ghost" data-e="leave">Leave Fernwick</button></div></div>`;
      const leaveBtn = o.querySelector('[data-e="leave"]');
      let dodges = 0;
      leaveBtn.addEventListener('pointerenter', () => {
        if (dodges >= 3 || reduced) return;
        dodges += 1;
        const x = (Math.random() - 0.5) * 260, y = (Math.random() - 0.5) * 120;
        leaveBtn.style.transform = `translate(${x}px, ${y}px)`;
        if (dodges === 3) setTimeout(() => { leaveBtn.style.transform = ''; leaveBtn.textContent = 'Leave Fernwick (if you must)'; }, 700);
      });
      o.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.e === 'stay') {
          S.stayed = true; save();
          sfx('stay');
          root.classList.add('stayed');
          o.classList.add('out');
          setTimeout(() => o.remove(), 900);
        } else {
          S = fresh(S.cycles + 1); save(); ss.del(FORCE_KEY);
          sfx('leave');
          o.querySelector('.ending-card').innerHTML = '<h2>Goodbye.</h2><p>Drive safely. Mind the valley road.</p><p class="small" style="color:#888">Don&rsquo;t look in the rear-view mirror.</p>';
          setTimeout(() => { location.href = 'index.html'; }, 2200);
        }
      });
      document.body.append(o);
      sfx('ending');
      requestAnimationFrame(() => o.classList.add('in'));
      o.querySelector('button').focus();
    }, 3500);
  }
  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  /* ---------- forms (nothing is ever sent or stored) ---------- */
  document.querySelectorAll('form.fake-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const out = form.querySelector('.form-result');
      let msg = form.dataset.r0, best = -1;
      for (const a of form.attributes) {
        const m = /^data-r(\d+)$/.exec(a.name);
        if (m && +m[1] <= L && +m[1] > best) { best = +m[1]; msg = a.value; }
      }
      out.innerHTML = msg;
      out.hidden = false;
      form.reset();
    });
  });

  document.querySelectorAll('[data-report]').forEach((b) => {
    b.addEventListener('click', () => toast(pick1({
      0: `Thanks — your ${b.dataset.report} report has been logged (demo).`,
      6: `Thanks. We already knew about the ${b.dataset.report}.`,
      10: 'Report logged. Someone is on their way to your house.',
    })));
  });

  /* ---------- news page: filter and search ---------- */
  const newsList = document.querySelector('.news-grid');
  if (newsList) {
    let cat = 'all', q = '';
    const empty = document.querySelector('.news-empty');
    const run = () => {
      let shown = 0;
      newsList.querySelectorAll('.article').forEach((a) => {
        const ok = (cat === 'all' || a.dataset.cat === cat) && (!q || a.textContent.toLowerCase().includes(q));
        a.classList.toggle('filtered-out', !ok);
        if (ok && a.style.display !== 'none') shown += 1;
      });
      empty.hidden = shown > 0;
      if (!shown) {
        empty.textContent = pick1({
          0: 'No articles match your search.',
          6: 'No articles match. Did you mean: stay?',
          11: 'Nothing matches. Everything matches. Try searching for the lake.',
        });
      }
    };
    document.querySelectorAll('.filters button').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('.filters button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      cat = b.dataset.cat; run();
    }));
    const search = document.querySelector('#news-search');
    if (search) search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); run(); });
  }

  /* ---------- go ---------- */
  applyLevel(true);
})();
