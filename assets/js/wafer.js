// The wafer, its dies, the carrier of wafers and the film stack. Colors come from thin-film
// interference: each surface keeps a thickness per pixel, and tilting it slides the hue
(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;

  // What is on the dies, read from the lists of papers and patents further down the page
  const WORKS = $$('[data-draw]').map((el) => {
    const patent = el.matches('.pat'), line = el.querySelector(patent ? '.s' : '.v'), authors = patent ? null : el.querySelector('.s');
    const venue = (patent ? line.textContent.replace('granted', ', granted') : line.firstChild.textContent).replace(/\s+,/, ',').trim();
    const names = authors ? authors.textContent.replace(/, and /, ', ').split(', ') : [];
    const me = names.indexOf('Furkan Eris');
    const by = names.length > 6 ? `${names.slice(0, 2).join(', ')}${me > 1 ? ' … Furkan Eris' : ''} et al.` : names.join(', ');
    return {
      el, id: el.id, name: el.dataset.name, draw: el.dataset.draw, by, venue, title: el.querySelector('.t').textContent,
      kind: `${el.dataset.kind || (patent ? 'Patent' : 'Paper')}, ${el.dataset.level.toLowerCase()} level`, year: (venue.match(/20\d\d(?!.*20\d\d)/) || [''])[0],
    };
  });

  const { SPEC, LUT, LIFT, inks, raw, draw: drawZoom, view, lamp, ease, LIGHT } = window.stage;

  // Turns a drawing into pixels whose color slides with the light. X and Y run from -1 to 1
  const surface = (m, spread, ox, oy) => {
    const w = m.width, h = m.height, n = w * h, d = m.getContext('2d').getImageData(0, 0, w, h).data;
    const C = new Int16Array(n), A = new Int16Array(n), B = new Int16Array(n), S = new Uint16Array(n), V = new Uint8Array(n);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      if (!d[i * 4 + 3]) continue;
      const X = (x / w * 2 - 1) * spread + ox, Y = (y / h * 2 - 1) * spread + oy, hue = d[i * 4], bend = 0.65 + hue / 420;
      V[i] = 1; C[i] = hue * 0.62 + Math.hypot(X, Y) * 46; A[i] = (X * 150 + 30) * bend; B[i] = (Y * 150 - 20) * bend;
      S[i] = LIFT[Math.min(31, d[i * 4 + 1])] << 8;
    }
    const img = new ImageData(w, h), out = new Uint32Array(img.data.buffer); let p0, q0, on;
    return (g, lx, ly) => {
      const p = Math.round(lx * 128), q = Math.round(ly * 128);
      if (p === p0 && q === q0 && on === g) return;
      p0 = p; q0 = q; on = g;
      for (let i = 0; i < n; i++) if (V[i]) out[i] = LUT[S[i] | ((C[i] + ((A[i] * p + B[i] * q) >> 7)) & 255)];
      g.putImageData(img, 0, 0);
    };
  };
  const blank = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
  const art = (kind, w, h, u, seed = 7) => { const a = window.dieArt(Math.round(w), Math.round(h), u, seed); a.block(kind, 0, 0, a.canvas.width, a.canvas.height, 30); return a.canvas; };

  // Every canvas is a scene. Only those on screen are drawn, and all rest when nobody is there
  const mouse = { x: -9999, y: -9999, until: 0, touch: false };
  let raf = 0, last = 0, t = 0, woke = performance.now(); const scenes = [];
  const wake = () => { woke = performance.now(); if (!raf) raf = requestAnimationFrame(tick); };
  const scene = (cv, o) => {
    if (!cv) return null;
    const s = { cv, g: cv.getContext('2d'), W: 0, H: 0, seen: false, x: -9999, y: -9999, near: false, ...o };
    s.fit = () => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h || (w === s.W && h === s.H)) return;
      s.W = w; s.H = h; s.k = Math.min(2, window.devicePixelRatio || 1, Math.sqrt((o.px || 4e6) / (w * h)));
      cv.width = Math.round(w * s.k); cv.height = Math.round(h * s.k); s.g.setTransform(s.k, 0, 0, s.k, 0, 0);
      if (o.size) o.size(s);
      o.draw(s, 0); wake();
    };
    new ResizeObserver(s.fit).observe(cv);
    new IntersectionObserver((e) => { s.seen = e[0].isIntersecting; if (s.seen) wake(); }, { rootMargin: '80px' }).observe(cv);
    scenes.push(s); s.fit(); return s;
  };
  const locate = (s) => {
    const r = s.cv.getBoundingClientRect();
    s.x = mouse.x - r.left; s.y = mouse.y - r.top;
    s.near = performance.now() < mouse.until && s.x > 0 && s.y > 0 && s.x < s.W && s.y < s.H;
  };
  function tick(now) {
    raf = 0;
    if (now - last >= 28) {
      const dt = calm.matches ? 0 : Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      for (const s of scenes) if (s.seen && s.W) { locate(s); s.draw(s, dt); }
    }
    if (now - woke < (calm.matches ? 600 : 45000)) raf = requestAnimationFrame(tick);
  }
  const point = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.touch = e.pointerType === 'touch'; mouse.until = e.pointerType === 'touch' ? performance.now() + 15000 : Infinity; wake(); };
  addEventListener('pointermove', point, { passive: true });
  document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') mouse.until = 0; });
  addEventListener('scroll', wake, { passive: true }); addEventListener('focusin', wake);

  // A wafer. Whole dies carry a project and the places cut by its edge a plain pattern. `right`
  // and `below` count the columns and rows past the center that the page shows; beyond them
  // there is only film, so that no drawing is ever cut by the edge of the page. The four places
  // in the middle make one large window into the zoom page
  const STREET = 6;
  const wafer = (RES, dw, right = 99, below = 99) => {
    const c0 = RES / 2, dh = dw * 1.25, pw = dw + STREET, ph = dh + STREET, dies = [], disc = blank(RES), g = disc.getContext('2d', { willReadFrequently: true });
    const tiles = WORKS.map((w) => art(w.draw, dw, dh, 1)), plain = [3, 11, 29, 47, 71].map((n) => art('mosaic', dw, dh, 1, n * 911));
    g.fillStyle = 'rgb(20,2,0)'; g.fillRect(0, 0, RES, RES);
    const win = { x: c0, y: c0 - ph / 2, w: dw * 2 + STREET, h: dh * 2 + STREET };
    const rows = Math.ceil(c0 / ph), cols = Math.ceil(c0 / pw);
    for (let j = -rows, n = 0, m = 0; j <= Math.min(rows, below); j++) for (let i = -cols; i < Math.min(cols, right); i++) {
      if ((i === -1 || i === 0) && (j === -1 || j === 0)) continue;
      const x = c0 + i * pw + STREET / 2, y = c0 + (j - 0.5) * ph + STREET / 2, far = [[0, 0], [dw, 0], [0, dh], [dw, dh]].map(([a, b]) => Math.hypot(x + a - c0, y + b - c0));
      if (Math.max(...far) < c0 - 16) { const k = (n++ * 7 + (j + rows) * 8) % WORKS.length; dies.push({ x: x + dw / 2, y: y + dh / 2, k }); g.drawImage(tiles[k], Math.round(x), Math.round(y)); }
      else if (Math.min(...far) < c0) g.drawImage(plain[m++ % plain.length], Math.round(x), Math.round(y));
    }
    drawZoom(g, [win.x - win.w / 2, win.y - win.h / 2, win.w, win.h], win.x, win.y, win.h, 0.6, 0, raw);
    // Round edge with a bare rim, and the notch that tells which way up a wafer is
    g.strokeStyle = 'rgb(150,26,0)'; g.lineWidth = 6; g.beginPath(); g.arc(c0, c0, c0 - 12, 0, TAU); g.stroke();
    const id = g.getImageData(0, 0, RES, RES);
    for (let y = 0; y < RES; y++) for (let x = 0; x < RES; x++) if (Math.hypot(x - c0, y - c0) > c0 - 9 || (y > RES - 30 && Math.abs(x - c0) < (y - RES + 30) / 2)) id.data[(y * RES + x) * 4 + 3] = 0;
    g.putImageData(id, 0, 0);
    const lit = blank(RES), lg = lit.getContext('2d'), paint = surface(disc, 1, 0, 0);
    return { RES, dw, dh, dies, win, disc, lit, shine: (lx, ly) => paint(lg, lx, ly) };
  };
  const whole = wafer(900, 112);
  let [lx, ly] = LIGHT;
  const aim = (s, cx, cy, r, still) => {
    const k = calm.matches ? 1 : 0.07;
    const tx = s.near ? lim((s.x - cx) / r, -1.2, 1.2) : still ? lx : Math.sin(t * 0.4) * 0.95, ty = s.near ? lim((s.y - cy) / r, -1.2, 1.2) : still ? ly : Math.cos(t * 0.29) * 0.7;
    lx += (tx - lx) * k; ly += (ty - ly) * k;
  };
  const FANS = [[0, 0.8], [0.05, 0.22], [0.11, 0], [0.2, 0.26], [0.25, 0.5], [0.3, 0.18], [0.38, 0], [0.45, 0.24], [0.5, 0.7], [0.55, 0.2], [0.62, 0], [0.7, 0.24], [0.75, 0.5], [0.8, 0.18], [0.88, 0], [0.95, 0.24], [1, 0.8]];
  // Tilting squashes the disc toward the light and shows its edge
  const tilt = (lx, ly, flat = 0) => { const q = Math.min(1, Math.hypot(lx, ly)) * (1 - flat); return { a: Math.atan2(ly, lx), q, k: 1 - q * 0.06 }; };
  // `over` draws on the film, below the reflections; `flat` takes the tilt out as the page dives in
  const place = (g, wf, cx, cy, r, lx, ly, over, flat = 0) => {
    const { a, q, k } = tilt(lx, ly, flat);
    const rim = (d, color) => { g.save(); g.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.rotate(a); g.scale(k, 1); g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.984, 0, TAU); g.fill(); g.restore(); };
    g.save(); if (flat < 0.3) g.shadowColor = 'rgba(60,46,90,.34)'; g.shadowBlur = 46; g.shadowOffsetX = -Math.cos(a) * 20; g.shadowOffsetY = 34 - Math.sin(a) * 14; rim(0, '#8d899b'); g.restore();
    rim(-7 * q, '#6e6a7d'); rim(-3.5 * q, '#e9e7f0');
    g.save(); g.translate(cx, cy); g.rotate(a); g.scale(k, 1); g.rotate(-a); g.beginPath(); g.arc(0, 0, r * 0.979, 0, TAU); g.clip(); g.drawImage(wf.lit, -r, -r, r * 2, r * 2); if (over) over(g, r);
    // Bright fans where the pattern faces the light, and the reflection of the lamp
    const fan = g.createConicGradient(a, 0, 0); for (const [p, v] of FANS) fan.addColorStop(p, `rgba(255,255,255,${v * q})`);
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = fan; g.fillRect(-r, -r, r * 2, r * 2);
    const hx = lx * r * 0.62, hy = ly * r * 0.62, glow = g.createRadialGradient(hx, hy, 0, hx, hy, r * 0.62);
    glow.addColorStop(0, `rgba(255,250,240,${0.4 * (1 - flat)})`); glow.addColorStop(0.35, `rgba(255,240,250,${0.13 * (1 - flat)})`); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'screen'; g.fillStyle = glow; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  };

  // The window in the middle of the wafer. p runs from 0, a window, to 1, the zoom page
  const mix = (a, b, p) => a + (b - a) * p, peek = () => 0.6 - (calm.matches ? 0 : 0.35 * Math.cos(t * 0.6));
  const windowOn = (wf, zoom, p = 0, to = null) => (g, r) => {
    const z = r * 2 / wf.RES, x = wf.win.x * z - r, y = wf.win.y * z - r, h = wf.win.h * z, out = ease((p - 0.45) / 0.5), w = mix(wf.win.w * z, h, out), D = to ? Math.min(Math.hypot(w, h) / 2, to.D * 1.6) : Math.hypot(w, h) / 2;
    // The film turns from a part of the wafer's into that of the zoom page
    const film = { ox: x * p, oy: y * p, R: to ? Math.exp(mix(Math.log(r), Math.log(to.R), p)) : r, c: mix(Math.hypot(x, y) / r * 46, 10, p), ax: x, ay: y, D };
    g.fillStyle = 'rgb(20,18,30)'; g.fillRect(x - w / 2 - 2 * z, y - h / 2 - 2 * z, w + 4 * z, h + 4 * z);
    drawZoom(g, [x - w / 2, y - h / 2, w, h], x, y, h, zoom, t, inks(g, lx, ly, film));
  };

  // A single die up close
  const closeUp = (cv, work, i) => scene(cv, {
    work,
    size(s) {
      const z = Math.min(2, s.k), m = art(s.work.draw, s.W * z, s.H * z, z);
      s.paint = surface(m, 0.62, (i % 5 - 2) * 0.16, (i % 3 - 1) * 0.2); s.m = blank(m.width, m.height); s.a ??= 0.4; s.b ??= 0.3;
    },
    draw(s) {
      const f = calm.matches ? 1 : 0.08, tx = s.near ? (s.x / s.W * 2 - 1) * 1.1 : Math.sin(t * 0.45 + i * 0.7) * 0.8, ty = s.near ? (s.y / s.H * 2 - 1) * 1.1 : Math.cos(t * 0.33 + i) * 0.6;
      s.a += (tx - s.a) * f; s.b += (ty - s.b) * f; s.paint(s.m.getContext('2d'), s.a, s.b);
      const g = s.g, x = (s.a * 0.5 + 0.5) * s.W, y = (s.b * 0.5 + 0.5) * s.H, q = g.createRadialGradient(x, y, 0, x, y, s.W * 0.75);
      g.drawImage(s.m, 0, 0, s.W, s.H); q.addColorStop(0, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = q; g.fillRect(0, 0, s.W, s.H); g.globalCompositeOperation = 'source-over';
    },
  });
  WORKS.forEach((w, i) => closeUp(w.el.querySelector('canvas'), w, i));

  // The wafer at the top. The die under the cursor is framed, enlarged and described beside it
  const pick = $('.pick'), dive = $('.dive'), scope = $('.scope'), lens = closeUp(scope.querySelector('canvas'), WORKS[0], 2);
  let shown = -1, chosen = null, held = null;
  const fill = (k) => { const w = WORKS[k]; for (const [c, v] of [['kind', w.kind], ['year', w.year], ['ct', w.title], ['by', w.by], ['ve', w.venue]]) scope.querySelector('.' + c).textContent = v; };
  const show = (k) => {
    if (shown === k) return;
    shown = k; const w = WORKS[k]; fill(k);
    pick.href = '#' + w.id; pick.setAttribute('aria-label', w.name);
    lens.work = w; if (lens.W) { lens.size(lens); lens.draw(lens, 0); }
  };
  let flying = false;
  const hero = scene($('[data-wafer]'), {
    px: 1.9e6,
    size(s) {
      s.big = innerWidth > 820;
      if (!s.big) { s.wf = whole; return; }
      const r = scope.getBoundingClientRect(), c = getComputedStyle(scope).gridTemplateColumns.split(' ').map(parseFloat), room = s.W - (r.left + c[0] + c[1] + 36);
      // The page cuts the wafer below the row after the middle one, and after as many columns as fit
      const DW = 112, P = (DW + STREET) / 650, low = (DW * 1.25 + STREET) * 1.5 / 650, tall = (s.H - 54) / (1 + low);
      let n = 5; while (n > 2 && room / (1 + n * P) < tall * 0.93) n--;
      s.r = Math.min(tall, room / (1 + n * P)); s.n = n;
      if (s.cols !== n) { s.cols = n; s.wf = wafer(1300, DW, n, 1); chosen = null; }
      s.x0 = s.W - n * P * s.r; s.y0 = s.H - low * s.r;
    },
    frame(s) {
      s.q = tilt(lx, ly);
      if (!s.big) { s.r = Math.min(s.W * 0.47, s.H * 0.47); s.cx = s.W * 0.5; s.cy = s.H * 0.49; return; }
      s.cx = s.x0; s.cy = s.y0;
      // Tilting moves the dies a little: shift the wafer so the outermost ones still end at the page edge
      const { dw, dh, dies } = s.wf; let x = 0, y = 0;
      for (const d of dies) for (const i of [-1, 1]) for (const j of [-1, 1]) { const p = s.toPage(s, { x: d.x + i * dw / 2, y: d.y + j * dh / 2 }); x = Math.max(x, p[0]); y = Math.max(y, p[1]); }
      s.cx += s.W - 5 - x; s.cy += s.H - 5 - y;
    },
    toPage(s, d) {
      const z = s.r * 2 / s.wf.RES, u = d.x * z - s.r, v = d.y * z - s.r, c = Math.cos(s.q.a), n = Math.sin(s.q.a), m = (u * c + v * n) * s.q.k, o = -u * n + v * c;
      return [s.cx + m * c - o * n, s.cy + m * n + o * c];
    },
    overWindow(s) {
      const { win, RES } = s.wf, z = s.r * 2 / RES, p = s.toPage(s, win);
      return Math.abs(s.x - p[0]) < win.w * z / 2 && Math.abs(s.y - p[1]) < win.h * z / 2;
    },
    under(s) {
      if (s.overWindow(s)) return null;
      const z = s.r * 2 / s.wf.RES; let best = 0.54, hit = null;
      for (const d of s.wf.dies) { const p = s.toPage(s, d), e = Math.max(Math.abs(p[0] - s.x) / s.wf.dw, Math.abs(p[1] - s.y) / s.wf.dh) / z; if (e < best) { best = e; hit = d; } }
      return hit;
    },
    draw(s) {
      if (flying) return;
      if (!s.r) s.frame(s);
      const g = s.g, wf = s.wf; aim(s, s.big ? s.x0 : s.W / 2, s.big ? s.y0 : s.H / 2, s.r * 1.05); s.frame(s); wf.shine(lx, ly);
      g.clearRect(0, 0, s.W, s.H); s.zoom = peek(); place(g, wf, s.cx, s.cy, s.r, lx, ly, windowOn(wf, s.zoom));
      const z = s.r * 2 / wf.RES, w = wf.dw * z + 6, h = wf.dh * z + 6;
      const v = s.toPage(s, wf.win), vw = wf.win.w * z, vh = wf.win.h * z;
      dive.style.cssText = `left:${v[0] - vw / 2 + s.cv.offsetLeft}px;top:${v[1] - vh / 2 + s.cv.offsetTop}px;width:${vw}px;height:${vh}px`; dive.hidden = false;
      if (s.near && s.overWindow(s)) { pick.hidden = true; return; }
      const inside = (d) => { const p = s.toPage(s, d); return p[0] + w / 2 < s.W + 6 && p[1] + h / 2 + 34 < s.H; };
      // Nobody pointing: visit the dies in turn
      const tour = () => { const vis = wf.dies.filter(inside); return vis[(t / 4.5 | 0) * 7 % Math.max(1, vis.length)]; };
      if (document.activeElement === pick && pick.matches(':focus-visible')) chosen ||= tour();
      // A tapped die stays chosen while the page scrolls; a cursor always has the die below it
      else if (mouse.touch && performance.now() < mouse.until) chosen ||= tour();
      else if (s.near) chosen = s.under(s) || chosen;
      else if (!chosen || !calm.matches) chosen = tour();
      if (!chosen) return;
      show(chosen.k); const p = s.toPage(s, chosen), name = WORKS[chosen.k].name;
      pick.hidden = false; pick.style.cssText = `left:${p[0] - w / 2 + s.cv.offsetLeft}px;top:${p[1] - h / 2 + s.cv.offsetTop}px;width:${w}px;height:${h}px`;
      g.font = '600 14px Figtree, Arial, sans-serif';
      const tw = g.measureText(name).width + 20; let bx = lim(p[0] - w / 2, 4, s.W - tw - 4), below = p[1] + h / 2 + 32 < s.H;
      let by = below ? p[1] + h / 2 + 4 : p[1] - h / 2 - 32;
      // The name keeps clear of the window
      const hits = () => bx < v[0] + vw / 2 + 12 && bx + tw > v[0] - vw / 2 - 12 && by < v[1] + vh / 2 + 12 && by + 28 > v[1] - vh / 2 - 12;
      if (hits() && p[1] < v[1] - vh / 2) by = p[1] - h / 2 - 32;
      if (hits()) bx = lim(p[0] + w / 2 - tw, 4, s.W - tw - 4);
      g.fillStyle = '#17151c'; g.fillRect(bx, by, tw, 28); g.fillStyle = '#fff'; g.fillText(name, bx + 10, by + 19);
    },
  });
  // On a phone the canvas sits between the name and the description
  const settle = () => { $('.hero').style.setProperty('--wafer-top', `${$('.tag').offsetTop + $('.tag').offsetHeight + 8}px`); };
  // Keep room for the longest description so nothing moves as it changes
  const text = scope.querySelector('div'), room = () => { const k = shown < 0 ? 0 : shown; let most = 0; text.style.minHeight = 0; WORKS.forEach((w, i) => { fill(i); most = Math.max(most, text.scrollHeight); }); fill(k); text.style.minHeight = most + 'px'; };
  settle(); room(); addEventListener('resize', () => { settle(); room(); }); if (document.fonts) document.fonts.ready.then(() => { settle(); room(); if (hero.W) { hero.size(hero); hero.draw(hero, 0); } wake(); });
  // Touch: the first tap on a die shows it, the second opens it
  $('.hero').addEventListener('pointerdown', (e) => {
    point(e); locate(hero); const hit = hero.near && hero.under(hero);
    held = e.pointerType === 'touch' && hit && hit !== chosen; if (hit) { chosen = hit; hero.draw(hero, 0); }
  });
  pick.addEventListener('click', (e) => { if (held) e.preventDefault(); held = false; });

  // Diving into the window: the wafer grows until the window is the whole page, which is where the
  // zoom page starts. Coming back plays it in reverse
  const fly = (from, to, done) => {
    const cv = document.body.appendChild(document.createElement('canvas')), g = cv.getContext('2d'); cv.className = 'fly';
    const W = cv.clientWidth, H = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1, Math.sqrt(3e6 / (W * H))); cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
    if (!hero.cx) hero.frame(hero);
    const o = hero.cv.getBoundingClientRect(), wf = hero.wf, end = view(W, H), r0 = hero.r, l0 = [lx, ly], zoom = hero.zoom || 0, grow = end.B / (wf.win.h * r0 * 2 / wf.RES), c = hero.toPage(hero, wf.win), x0 = c[0] + o.left, y0 = c[1] + o.top;
    const frame = (p) => {
      const r = r0 * Math.pow(grow, p), x = mix(x0, end.cx, p), y = mix(y0, end.cy, p); lx = mix(l0[0], LIGHT[0], p); ly = mix(l0[1], LIGHT[1], p);
      // Where the middle of the wafer has to be for the window to be at x, y
      const q = tilt(lx, ly, p), z = r * 2 / wf.RES, u = wf.win.x * z - r, v = wf.win.y * z - r, co = Math.cos(q.a), si = Math.sin(q.a), m = (u * co + v * si) * q.k, n = -u * si + v * co;
      // The page cut the wafer at the bottom of the header; that cut moves out with it
      wf.shine(lx, ly); g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 0, W, mix(y + (o.bottom - y0) * r / r0, H * 1.1, ease((p - 0.7) / 0.3))); g.clip();
      place(g, wf, x - (m * co - n * si), y - (m * si + n * co), r, lx, ly, windowOn(wf, zoom * (1 - p), p, end.film), p); g.restore(); lamp(g, W, H, lx, ly, ease(p));
    };
    flying = true; pick.hidden = dive.hidden = true; const start = performance.now(), ms = from < to ? 1250 : 1000; let was = start;
    const step = (now) => {
      const f = lim((now - start) / ms, 0, 1); t += Math.min(0.05, Math.max(0, now - was) / 1000); was = now; frame(mix(from, to, ease(f)));
      if (f < 1) return requestAnimationFrame(step);
      if (to) return done(cv);
      cv.remove(); flying = false; hero.draw(hero, 0); wake();
    };
    frame(from); requestAnimationFrame(step); return cv;
  };
  const shownNow = () => { const r = hero.cv.getBoundingClientRect(); return r.bottom > 200 && r.top < innerHeight - 200; };
  for (const a of $$('[data-dive]')) a.addEventListener('click', (e) => {
    if (calm.matches || flying || e.metaKey || e.ctrlKey || e.shiftKey || !shownNow()) return;
    e.preventDefault();
    fly(0, 1, () => { try { sessionStorage.setItem('dive', String(t)); } catch { /* no storage: the zoom just starts fresh */ } location.href = a.href; });
  });
  const rise = () => { const old = $('.fly'); if (old) old.remove(); flying = false; if (shownNow() && !calm.matches) fly(1, 0); else { hero.draw(hero, 0); wake(); } };
  // The browser's Back button shows this page as it was left, so pull out from there
  addEventListener('pageshow', (e) => { if (e.persisted && flying) rise(); });
  try { const v = sessionStorage.getItem('rise'); sessionStorage.removeItem('rise'); if (v && !location.hash) { t = +v || 0; rise(); } } catch { /* no storage */ }

  // Twenty-five wafers in a carrier; the one under the cursor lifts out
  const SM = 380, NV = 9, sm = blank(SM), tint = Array.from({ length: NV }, () => blank(SM)), up = Array(25).fill(0);
  {
    const g = sm.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(whole.disc, 0, 0, SM, SM);
  }
  const shineS = surface(sm, 1, 0, 0);
  scene($('[data-rack]'), {
    px: 9e5,
    draw(s, dt) {
      const g = s.g, wide = s.W > 760, n = wide ? 25 : 13, r = Math.min(250, s.W * 0.42), sx = 0.34, pad = wide ? 24 : 4, step = (s.W - pad * 2 - r * sx * 2) / (n - 1), cy = s.H + r * 0.3;
      g.clearRect(0, 0, s.W, s.H);
      const at = s.near ? Math.round((s.x - pad - r * sx * 0.5) / step) : Math.round((Math.sin(t * 0.35) * 0.5 + 0.5) * (n - 1)), look = s.near ? s.x / s.W * 2 - 1 : Math.sin(t * 0.4);
      s.q = (s.q ?? 0) + (look - (s.q ?? 0)) * (calm.matches ? 1 : 0.08); s.turn = ((s.turn ?? 0) + 1) % 3;
      tint.forEach((c, v) => { if (!dt || v % 3 === s.turn) shineS(c.getContext('2d'), s.q * 0.9 + (v / NV - 0.5) * 1.5, 0.35 - v * 0.07); });
      for (let i = n - 1; i >= 0; i--) {
        up[i] += ([1, 0.45, 0.15][Math.abs(i - at)] || 0) * (calm.matches ? 1 : 0.13) - up[i] * (calm.matches ? 1 : 0.13);
        const face = (dx, dy, color) => { g.fillStyle = color; g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill(); };
        g.save(); g.translate(pad + r * sx + i * step, cy - up[i] * 52); g.scale(sx, 1);
        face(46, 6, 'rgba(40,28,66,.16)'); face(15, 0, '#6e6a7d'); face(7, 0, '#f1eff6');
        g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.drawImage(tint[Math.min(NV - 1, i * NV / n | 0)], -r * 1.03, -r * 1.03, r * 2.06, r * 2.06);
        const c = g.createLinearGradient(-r, -r, r, r), m = 0.5 + Math.sin(t * 0.4 + i * 0.22) * 0.34;
        for (const [p, v] of [[0, 0], [m - 0.14, 0], [m, 0.55], [m + 0.14, 0], [1, 0]]) c.addColorStop(lim(p, 0, 1), `rgba(255,255,255,${v})`);
        g.fillStyle = c; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
      }
      g.fillStyle = '#17151c'; g.fillRect(0, s.H - 16, s.W, 16); g.fillStyle = '#fff';
      for (let i = 0; i < n; i++) g.fillRect(pad + r * sx + i * step - 2, s.H - 16, 4, 8);
    },
  });

  // Film stack: one layer per job, as thick as the job was long, colored by interference
  const month = (v) => { const d = v ? v.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1]; return d[0] * 12 + d[1]; };
  const jobs = $$('.job').map((el) => ({ el, len: month(el.dataset.to) - month(el.dataset.from) + 1 })), total = jobs.reduce((a, j) => a + j.len, 0);
  scene($('[data-film]'), {
    draw(s) {
      const g = s.g, r0 = s.cv.getBoundingClientRect(), base = 36, w = s.W - 84, phase = s.near ? (s.x / s.W - 0.5) * 1.2 : Math.sin(t * 0.5) * 0.4; let y = 1;
      g.clearRect(0, 0, s.W, s.H);
      jobs.forEach((j, i) => {
        const h = j.len / total * (s.H - base - 1), c = g.createLinearGradient(0, y, w, y + h * 0.4);
        for (let q = 0; q <= 12; q++) { const p = (((j.len * 0.083 + q / 12 * 0.42 + phase * (0.6 + i * 0.12)) % 1) + 1) % 1 * 9, a = SPEC[p | 0], b = SPEC[((p | 0) + 1) % 9]; c.addColorStop(q / 12, `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * (p % 1)))})`); }
        g.fillStyle = c; g.fillRect(0, y, w, h - 2);
        const ty = j.el.getBoundingClientRect().top - r0.top + 23, my = y + h / 2;
        g.strokeStyle = '#17151c'; g.lineWidth = 1; g.beginPath(); g.moveTo(w, my); g.lineTo(w + 20, my); g.lineTo(w + 50, ty); g.lineTo(s.W - 12, ty); g.stroke(); y += h;
      });
      g.fillStyle = '#d9d6e1'; g.fillRect(0, y, w, base); g.fillStyle = '#17151c'; g.font = '500 13px Figtree, Arial, sans-serif'; g.fillText('Silicon', 12, y + 23);
    },
  });

  // The same wafer rising behind the footer
  scene($('[data-rise]'), {
    px: 7e5,
    draw(s) { const r = Math.max(s.W * 0.5, 300); s.g.clearRect(0, 0, s.W, s.H); aim(s, s.W / 2, s.H, s.W * 0.5); whole.shine(lx, ly); place(s.g, whole, s.W / 2, r + 20, r, lx, Math.abs(ly) * 0.3); },
  });
  calm.addEventListener('change', wake);
})();
