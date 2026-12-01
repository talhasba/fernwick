/* Fernwick — illustrations.
   Every scene is plain SVG drawn from a few helpers. Anything with
   data-min="N" only appears once the visitor reaches weirdness level N
   (handled by fernwick.js). Colours come from CSS variables so the
   palette can drift with the level. */
(function () {
  'use strict';

  const eye = (cx, cy, r, min = 3) =>
    `<g class="eye" data-min="${min}">` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${(r * 1.35).toFixed(1)}" ry="${r}" fill="#fffdf2"/>` +
    `<circle class="pupil" data-cx="${cx}" data-cy="${cy}" data-r="${r}" cx="${cx}" cy="${cy}" r="${(r * 0.55).toFixed(1)}" fill="#141414"/>` +
    `</g>`;

  const windowBox = (x, y, w, h, min = 3) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="var(--window)"/>` +
    eye(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, min);

  const house = (x, y, w, h, body, roof, min = 3) => {
    const ww = w * 0.22, wh = h * 0.28;
    return `<g class="house">` +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${body}"/>` +
      `<polygon points="${x - 4},${y} ${x + w / 2},${y - h * 0.62} ${x + w + 4},${y}" fill="${roof}"/>` +
      `<rect x="${x + w * 0.4}" y="${y + h * 0.5}" width="${w * 0.2}" height="${h * 0.5}" fill="var(--door)"/>` +
      windowBox(x + w * 0.1, y + h * 0.2, ww, wh, min) +
      windowBox(x + w * 0.68, y + h * 0.2, ww, wh, min + 1) +
      `</g>`;
  };

  const tree = (x, y, s) =>
    `<g class="tree"><rect x="${x - s * 0.12}" y="${y - s * 0.9}" width="${s * 0.24}" height="${s * 0.9}" fill="var(--trunk)"/>` +
    `<circle cx="${x}" cy="${y - s * 1.25}" r="${s * 0.62}" fill="var(--tree)"/>` +
    `<circle cx="${x - s * 0.35}" cy="${y - s * 0.95}" r="${s * 0.42}" fill="var(--tree)"/>` +
    `<circle cx="${x + s * 0.35}" cy="${y - s * 0.95}" r="${s * 0.42}" fill="var(--tree)"/></g>`;

  const pine = (x, y, s) =>
    `<g class="tree"><rect x="${x - s * 0.08}" y="${y - s * 0.4}" width="${s * 0.16}" height="${s * 0.4}" fill="var(--trunk)"/>` +
    `<polygon points="${x - s * 0.55},${y - s * 0.35} ${x},${y - s * 1.9} ${x + s * 0.55},${y - s * 0.35}" fill="var(--pine)"/></g>`;

  const figure = (x, y, s, min) =>
    `<g class="figure" data-min="${min}">` +
    `<circle cx="${x}" cy="${y - s * 2.45}" r="${s * 0.42}" fill="var(--figure)"/>` +
    `<rect x="${x - s * 0.42}" y="${y - s * 2.0}" width="${s * 0.84}" height="${s * 2.0}" rx="${s * 0.38}" fill="var(--figure)"/>` +
    `</g>`;

  const mill = (x, y, s = 1) => {
    const w = 90 * s, h = 80 * s, wx = x - 8 * s, wy = y + h * 0.55, wr = 34 * s;
    let spokes = '';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      spokes += `<line x1="${wx}" y1="${wy}" x2="${(wx + Math.cos(a) * wr).toFixed(1)}" y2="${(wy + Math.sin(a) * wr).toFixed(1)}" stroke="var(--wood)" stroke-width="${3 * s}"/>`;
    }
    return `<g class="mill">` +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--stone)"/>` +
      `<polygon points="${x - 6 * s},${y} ${x + w / 2},${y - 42 * s} ${x + w + 6 * s},${y}" fill="var(--roof2)"/>` +
      windowBox(x + 52 * s, y + 16 * s, 18 * s, 20 * s, 3) +
      `<rect x="${x + 50 * s}" y="${y + 48 * s}" width="${20 * s}" height="${32 * s}" fill="var(--door)"/>` +
      figure(x + 60 * s, y + 80 * s, 8 * s, 6) +
      `<g class="wheel"><circle cx="${wx}" cy="${wy}" r="${wr}" fill="none" stroke="var(--wood)" stroke-width="${5 * s}"/>${spokes}` +
      `<circle cx="${wx}" cy="${wy}" r="${5 * s}" fill="var(--wood)"/></g>` +
      `</g>`;
  };

  const sun = (cx, cy, r) =>
    `<g class="sun"><circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sun)"/>${eye(cx, cy, r * 0.42, 8)}</g>`;

  const birds = (x, y) =>
    `<g class="birds" data-max="5" fill="none" stroke="var(--ink-soft)" stroke-width="2" stroke-linecap="round">` +
    `<path d="M${x} ${y} q6 -6 12 0 q6 -6 12 0"/><path d="M${x + 40} ${y - 14} q5 -5 10 0 q5 -5 10 0"/></g>` +
    `<g class="birds-still" data-min="6" fill="none" stroke="var(--ink-soft)" stroke-width="2" stroke-linecap="round">` +
    `<path d="M${x} ${y} q6 -6 12 0 q6 -6 12 0"/><path d="M${x + 40} ${y - 14} q5 -5 10 0 q5 -5 10 0"/></g>`;

  const frame = (w, h, inner) =>
    `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">` +
    `<rect width="${w}" height="${h}" fill="var(--sky)"/>${inner}</svg>`;

  const SCENES = {
    hero() {
      return frame(800, 440,
        sun(650, 95, 40) + birds(230, 90) +
        `<path d="M0 250 Q160 170 330 230 T640 210 T800 220 V440 H0Z" fill="var(--hill2)"/>` +
        `<path d="M0 300 Q200 250 400 290 T800 280 V440 H0Z" fill="var(--hill1)"/>` +
        `<ellipse cx="590" cy="375" rx="230" ry="42" fill="var(--water)"/>` +
        `<g class="reflection" data-min="7" transform="translate(0 750) scale(1 -1)">` +
        house(500, 366, 46, 38, 'var(--house2)', 'var(--roof2)', 99) + house(580, 368, 40, 34, 'var(--house1)', 'var(--roof1)', 99) +
        `<rect x="510" y="374" width="10" height="10" fill="#ffd56b"/><rect x="535" y="374" width="10" height="10" fill="#ffd56b"/>` +
        `<rect x="588" y="376" width="9" height="9" fill="#ffd56b"/><rect x="612" y="376" width="9" height="9" fill="#ffd56b"/></g>` +
        mill(95, 255, 1) +
        house(300, 285, 58, 46, 'var(--house1)', 'var(--roof1)', 3) +
        house(380, 278, 52, 44, 'var(--house2)', 'var(--roof2)', 4) +
        house(455, 292, 56, 42, 'var(--house3)', 'var(--roof1)', 5) +
        tree(270, 335, 30) + tree(530, 320, 26) + pine(735, 330, 46) + pine(770, 345, 40) + tree(40, 380, 34) +
        `<g class="sign"><rect x="210" y="360" width="6" height="40" fill="var(--wood)"/><rect x="180" y="342" width="68" height="24" rx="3" fill="var(--surface)" stroke="var(--wood)" stroke-width="2"/>` +
        `<text x="214" y="359" text-anchor="middle" font-size="11" font-family="Inter, sans-serif" font-weight="700" fill="var(--green)" data-v9="STAY">FERNWICK</text></g>` +
        figure(690, 335, 9, 5) + figure(250, 410, 9, 7) + figure(520, 318, 8, 7) +
        figure(612, 330, 8, 9) + figure(420, 400, 10, 9) + figure(355, 395, 9, 10) + figure(145, 412, 9, 10)
      );
    },
    mill() {
      return frame(400, 230,
        birds(250, 45) +
        `<path d="M0 150 Q120 110 230 140 T400 130 V230 H0Z" fill="var(--hill2)"/>` +
        `<path d="M0 205 Q200 185 400 200 V230 H0Z" fill="var(--water)"/>` +
        mill(150, 95, 1.05) + tree(320, 190, 30) + tree(50, 190, 26)
      );
    },
    lake() {
      return frame(400, 230,
        sun(320, 55, 24) +
        `<path d="M0 130 Q100 80 210 120 T400 110 V230 H0Z" fill="var(--hill2)"/>` +
        `<ellipse cx="200" cy="175" rx="210" ry="48" fill="var(--water)"/>` +
        `<g class="boat" data-max="7"><path d="M150 168 h42 l-8 10 h-26z" fill="var(--wood)"/><line x1="171" y1="168" x2="171" y2="140" stroke="var(--wood)" stroke-width="2"/><polygon points="172,142 172,165 190,165" fill="var(--surface)"/></g>` +
        `<g data-min="8" fill="var(--figure)"><circle cx="90" cy="170" r="6"/><circle cx="130" cy="185" r="6"/><circle cx="240" cy="178" r="6"/><circle cx="290" cy="190" r="6"/><circle cx="330" cy="170" r="6"/></g>` +
        pine(30, 140, 40) + pine(370, 135, 36)
      );
    },
    street() {
      return frame(400, 230,
        `<rect x="0" y="190" width="400" height="40" fill="var(--road)"/>` +
        `<rect x="0" y="186" width="400" height="6" fill="var(--stone)"/>` +
        house(20, 120, 80, 66, 'var(--house1)', 'var(--roof1)', 4) +
        `<g><rect x="120" y="100" width="110" height="86" fill="var(--house2)"/><rect x="120" y="92" width="110" height="12" fill="var(--roof2)"/>` +
        `<path d="M118 132 h114 l-8 14 h-98z" fill="var(--accent)"/>` +
        `<text x="175" y="125" text-anchor="middle" font-size="10" font-family="Inter, sans-serif" font-weight="700" fill="var(--surface)" data-v8="WE KNOW">CRUMB &amp; KETTLE</text>` +
        windowBox(130, 150, 36, 26, 5) + windowBox(184, 150, 36, 26, 6) + `</g>` +
        house(250, 125, 70, 61, 'var(--house3)', 'var(--roof1)', 4) + house(335, 118, 56, 68, 'var(--house1)', 'var(--roof2)', 5) +
        `<g><rect x="236" y="130" width="3" height="58" fill="var(--ink-soft)"/><circle cx="237.5" cy="128" r="6" fill="#ffd56b"/></g>` +
        figure(105, 200, 9, 6) + figure(300, 208, 9, 8) + figure(330, 212, 9, 9)
      );
    },
    woods() {
      let trees = '';
      const xs = [20, 55, 95, 140, 185, 230, 270, 315, 355, 390];
      xs.forEach((x, i) => { trees += pine(x, 170 + (i % 3) * 14, 70 + (i % 4) * 10); });
      let glints = '';
      [[75, 120], [205, 105], [292, 132], [160, 140], [340, 112]].forEach(([x, y], i) => {
        glints += `<g data-min="${4 + i}" fill="#ffe27a"><circle cx="${x}" cy="${y}" r="2.2"/><circle cx="${x + 9}" cy="${y}" r="2.2"/></g>`;
      });
      return frame(400, 230,
        `<rect y="140" width="400" height="90" fill="var(--hill1)"/>` + trees +
        `<path data-max="5" d="M200 230 C190 200 230 185 215 160" stroke="var(--path)" stroke-width="16" fill="none" stroke-linecap="round"/>` +
        `<path data-min="6" d="M200 230 C150 200 120 170 200 160 C280 150 260 205 200 215 C150 225 160 180 200 180" stroke="var(--path)" stroke-width="12" fill="none" stroke-linecap="round"/>` +
        glints + figure(205, 172, 7, 9)
      );
    },
    museum() {
      let cols = '';
      for (let i = 0; i < 5; i++) cols += `<rect x="${118 + i * 38}" y="105" width="14" height="78" fill="var(--surface)"/>`;
      return frame(400, 230,
        `<rect y="195" width="400" height="35" fill="var(--hill1)"/>` +
        `<polygon points="100,100 200,55 300,100" fill="var(--stone)"/>` +
        `<rect x="100" y="98" width="200" height="10" fill="var(--stone)"/>` +
        `<rect x="104" y="108" width="192" height="78" fill="var(--house2)"/>` + cols +
        `<rect x="92" y="183" width="216" height="14" fill="var(--stone)"/>` +
        `<text x="200" y="91" text-anchor="middle" font-size="9" font-family="Inter, sans-serif" font-weight="700" fill="var(--ink-soft)" data-v8="NOW SHOWING: YOU">MUSEUM</text>` +
        eye(200, 78, 7, 7) +
        tree(50, 200, 34) + tree(355, 200, 30)
      );
    },
    townhall() {
      return frame(400, 230,
        `<rect y="195" width="400" height="35" fill="var(--road)"/>` +
        `<rect x="160" y="40" width="80" height="70" fill="var(--stone)"/>` +
        `<polygon points="152,42 200,8 248,42" fill="var(--roof2)"/>` +
        `<circle cx="200" cy="72" r="22" fill="var(--surface)" stroke="var(--wood)" stroke-width="3"/>` +
        `<g class="hands" data-max="5" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"><line x1="200" y1="72" x2="200" y2="57"/><line x1="200" y1="72" x2="211" y2="76"/></g>` +
        `<g data-min="6" data-max="8" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"><line class="spin" x1="200" y1="72" x2="200" y2="54"/></g>` +
        eye(200, 72, 12, 9) +
        `<rect x="90" y="108" width="220" height="88" fill="var(--house2)"/>` +
        `<rect x="84" y="102" width="232" height="10" fill="var(--roof1)"/>` +
        windowBox(105, 125, 28, 34, 4) + windowBox(150, 125, 28, 34, 5) + windowBox(222, 125, 28, 34, 6) + windowBox(267, 125, 28, 34, 7) +
        `<rect x="186" y="150" width="28" height="46" fill="var(--door)"/>` +
        tree(40, 205, 32) + tree(365, 205, 28) + figure(200, 205, 8, 8)
      );
    },
    lanterns() {
      let l = '';
      const pts = [[60, 150], [110, 120], [150, 160], [200, 110], [245, 145], [290, 115], [335, 155], [80, 90], [180, 75], [260, 70], [320, 95], [370, 120], [30, 115], [225, 185], [130, 190]];
      pts.forEach(([x, y], i) => {
        const min = i < 5 ? 0 : i - 2;
        l += `<g ${min ? `data-min="${min}"` : ''} class="lantern" style="animation-delay:${(i * 0.37).toFixed(2)}s"><circle cx="${x}" cy="${y}" r="9" fill="#ffd56b" opacity=".25"/><rect x="${x - 4}" y="${y - 5}" width="8" height="10" rx="2" fill="#ffcf5a"/></g>`;
      });
      return frame(400, 230,
        `<rect width="400" height="230" fill="var(--dusk)"/>` +
        `<path d="M0 160 Q120 120 230 150 T400 140 V230 H0Z" fill="var(--hill-dusk)"/>` +
        `<ellipse cx="200" cy="205" rx="230" ry="38" fill="var(--water-dusk)"/>` + l +
        figure(70, 200, 8, 0) + figure(110, 205, 8, 0) + figure(320, 202, 8, 4) + figure(350, 206, 8, 6) + figure(200, 214, 8, 8)
      );
    },
    map() {
      const label = (x, y, t, extra = '') => `<text x="${x}" y="${y}" class="map-label" ${extra}>${t}</text>`;
      let blocks = '';
      [[330, 170], [352, 170], [374, 170], [330, 214], [352, 214], [396, 214], [300, 250], [322, 250], [430, 160], [452, 160], [470, 250], [492, 250], [250, 190], [250, 212]]
        .forEach(([x, y]) => { blocks += `<rect x="${x}" y="${y}" width="16" height="13" rx="2" fill="var(--house2)" stroke="var(--roof2)" stroke-width="1"/>`; });
      let woods = '';
      for (let i = 0; i < 22; i++) woods += `<circle cx="${70 + (i % 6) * 22 + (i % 2) * 8}" cy="${300 + Math.floor(i / 6) * 22}" r="13" fill="var(--tree)"/>`;
      return `<svg viewBox="0 0 800 460" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Map of Fernwick" preserveAspectRatio="xMidYMid meet">` +
        `<rect width="800" height="460" fill="var(--map-land)"/>` +
        `<ellipse cx="400" cy="230" rx="385" ry="215" fill="none" stroke="var(--roof2)" stroke-width="2" stroke-dasharray="8 8" opacity=".5"/>` +
        label(400, 34, 'Valley rim', 'text-anchor="middle" data-v9="Valley rim (do not cross)" data-v14="THERE IS NO EDGE"') +
        `<path d="M560 330 C610 280 700 290 720 340 C740 395 660 420 600 405 C545 392 530 360 560 330Z" fill="var(--water)"/>` +
        label(632, 360, 'Lake Fernwick', 'text-anchor="middle" data-v12="Fernwick (Below)"') +
        `<path d="M120 40 C180 120 200 150 260 160 S420 300 560 345" stroke="var(--water)" stroke-width="7" fill="none"/>` +
        label(150, 92, 'River Fern') +
        woods + label(130, 380, 'Hollow Woods', 'text-anchor="middle"') +
        `<g fill="none" stroke-linecap="round"><path id="mainst" d="M60 232 H740" stroke="var(--line)" stroke-width="12"/><path d="M60 232 H740" stroke="var(--surface)" stroke-width="8"/>` +
        `<path d="M400 60 V420" stroke="var(--line)" stroke-width="10"/><path d="M400 60 V420" stroke="var(--surface)" stroke-width="6"/>` +
        `<path d="M230 232 C230 180 200 150 175 130" stroke="var(--surface)" stroke-width="6"/>` +
        `<path d="M400 300 C470 300 520 330 560 345" stroke="var(--surface)" stroke-width="6"/></g>` +
        `<path data-min="6" d="M470 120 C540 90 600 130 560 170 C520 210 450 190 470 150 C480 130 520 130 520 150" stroke="var(--accent)" stroke-width="4" fill="none" stroke-dasharray="2 7" stroke-linecap="round"/>` +
        label(560, 110, 'Hollow Lane', 'data-min="6" data-v10="Hollow Lane (yours)"') +
        blocks +
        `<rect x="372" y="200" width="56" height="20" rx="3" fill="var(--roof1)"/>` + label(400, 195, 'Market Square', 'text-anchor="middle"') +
        `<rect x="160" y="112" width="28" height="22" fill="var(--stone)" stroke="var(--roof2)"/>` + label(174, 106, 'The Old Mill', 'text-anchor="middle"') +
        `<rect x="430" y="270" width="30" height="20" fill="var(--stone)" stroke="var(--roof2)"/>` + label(445, 305, 'Museum', 'text-anchor="middle"') +
        label(700, 225, 'Main Street', 'text-anchor="end" data-v9="Main Street (continues)"') + label(410, 80, 'Church Lane') + label(48, 222, 'to Ashby →', 'data-v7="from Ashby →"') +
        `<g class="pin"><path d="M400 158 c-9 0 -15 7 -15 15 c0 11 15 25 15 25 s15 -14 15 -25 c0 -8 -6 -15 -15 -15z" fill="var(--accent)"/><circle cx="400" cy="173" r="5" fill="#fff"/></g>` +
        label(420, 160, 'You are here', 'data-v11="We are here"') +
        `<g data-min="8"><path d="M640 300 c-9 0 -15 7 -15 15 c0 11 15 25 15 25 s15 -14 15 -25 c0 -8 -6 -15 -15 -15z" fill="#111"/><circle cx="640" cy="315" r="5" fill="#ffd56b"/>` +
        label(660, 300, 'You are also here') + `</g>` +
        figure(190, 70, 6, 10) + figure(720, 120, 6, 11) + figure(90, 420, 6, 12) +
        `</svg>`;
    },
    below() {
      let houses = '';
      [[90, 60, 70, 56], [190, 60, 60, 50], [290, 60, 74, 58], [400, 60, 64, 50], [500, 60, 70, 60], [610, 60, 60, 52]].forEach(([x, y, w, h], i) => {
        houses += `<g class="house-below"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1f3a45"/>` +
          `<polygon points="${x - 4},${y + h} ${x + w / 2},${y + h + h * 0.6} ${x + w + 4},${y + h}" fill="#17303a"/>` +
          `<rect x="${x + w * 0.15}" y="${y + h * 0.25}" width="${w * 0.22}" height="${h * 0.28}" fill="#ffd56b" opacity="${0.6 + (i % 3) * 0.13}"/>` +
          `<rect x="${x + w * 0.62}" y="${y + h * 0.25}" width="${w * 0.22}" height="${h * 0.28}" fill="#ffd56b"/></g>`;
      });
      let bubbles = '';
      for (let i = 0; i < 14; i++) bubbles += `<circle class="bubble" style="animation-delay:${(i * 0.6).toFixed(1)}s" cx="${40 + i * 52}" cy="${380 - (i % 4) * 30}" r="${2 + (i % 3)}" fill="none" stroke="#9fd3db" stroke-width="1"/>`;
      let people = '';
      [130, 230, 330, 440, 540, 650].forEach((x, i) => { people += `<g transform="translate(${x} ${160 + (i % 2) * 8}) scale(1 -1)">${figure(0, 0, 9, 0)}</g>`; });
      return `<svg viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid slice">` +
        `<rect width="760" height="420" fill="#0d2229"/>` +
        `<rect width="760" height="40" fill="#18414b"/><path d="M0 40 Q95 30 190 40 T380 40 T570 40 T760 40" stroke="#9fd3db" stroke-width="2" fill="none" opacity=".5"/>` +
        `<rect y="40" width="760" height="20" fill="#14323b"/>` + houses + people + bubbles +
        `<g opacity=".35"><path d="M0 420 Q190 340 380 380 T760 360 V420Z" fill="#0a1a1f"/></g>` +
        `</svg>`;
    },
  };

  window.FernwickScenes = function render(root) {
    (root || document).querySelectorAll('[data-scene]').forEach((el) => {
      const fn = SCENES[el.dataset.scene];
      if (fn) el.innerHTML = fn();
    });
  };
})();
