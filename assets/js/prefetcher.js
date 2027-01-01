// A small stride prefetcher, drawn as wiring on the die: it follows the pointer,
// routes faint traces where it expects you next, and keeps score
(() => {
  const cv = document.querySelector('[data-fetch]'), g = cv.getContext('2d');
  const die = cv.parentElement, rate = document.querySelector('[data-rate]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const GOLD = '255,217,160', RED = '255,104,84';
  const AHEAD = 7, FETCH_LIFE = 700, WIRE_LIFE = 1900;
  // On load a signal runs once through the streets between the blocks (percent)
  const ROUTE = [[0, 57], [22, 57], [22, 45], [48, 45], [48, 61], [62, 61], [62, 37], [82, 37], [82, 63], [100, 63]];
  const DEMO = 3800;
  let W = 0, H = 0, c = 20, cols = 0, rows = 0, fetched = new Map(), wires = [];
  let raf = 0, last = null, vx = 1, vy = 0, log = [], demo = 0;

  const size = () => {
    W = die.clientWidth; H = die.clientHeight;
    if (!W || !H) return;
    const s = Math.min(2, window.devicePixelRatio || 1);
    c = W > 700 ? 16 : 12; cols = Math.ceil(W / c); rows = Math.ceil(H / c);
    cv.width = Math.round(W * s); cv.height = Math.round(H * s);
    g.setTransform(s, 0, 0, s, 0, 0);
    fetched.clear(); wires = []; last = null;
  };

  const visit = (x, y, now) => {
    const hit = fetched.has(y * cols + x);
    if (last) {
      wires.push({ a: last, b: [x, y], hit, born: now });
      vx = vx * 0.55 + (x - last[0]) * 0.45; vy = vy * 0.55 + (y - last[1]) * 0.45;
      log.push(hit ? 1 : 0); if (log.length > 80) log.shift();
    }
    last = [x, y];
    fetched.delete(y * cols + x);
    // Route three lanes ahead along the nearest of the eight wiring directions
    const t = Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) * Math.PI / 4;
    const dx = Math.round(Math.cos(t)), dy = Math.round(Math.sin(t));
    for (let lane = -1; lane <= 1; lane++) {
      const end = AHEAD - Math.abs(lane) * 2;
      for (let k = lane ? 2 : 1; k <= end; k++) {
        // Diagonal lanes step sideways on one axis so they stay on the grid
        const px = x + dx * k + (dy ? lane : 0), py = y + dy * k + (dy ? 0 : lane);
        if (px < 0 || py < 0 || px >= cols || py >= rows) break;
        fetched.set(py * cols + px, { x: px, y: py, dx, dy, via: k === end, born: now });
      }
    }
  };

  // Pointer events skip cells, so walk every cell between the last one and here
  const go = (x, y, now) => {
    if (!last) { visit(x, y, now); return; }
    let [a, b] = last;
    while (a !== x || b !== y) { a += Math.sign(x - a); b += Math.sign(y - b); visit(a, b, now); }
  };

  const mid = (v) => (v + 0.5) * c;
  const line = (x1, y1, x2, y2, w, style) => {
    g.lineWidth = w; g.strokeStyle = style;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  const fade = (age, life) => Math.max(0, Math.min(1, (1 - age / life) * 1.8));

  // Returns whether anything is still lit
  const draw = (now) => {
    g.clearRect(0, 0, W, H); g.lineCap = 'round';
    for (const [key, f] of fetched) {
      const age = now - f.born;
      if (age > FETCH_LIFE) { fetched.delete(key); continue; }
      const k = fade(age, FETCH_LIFE), x = mid(f.x), y = mid(f.y), hx = f.dx * c / 2, hy = f.dy * c / 2;
      line(x - hx, y - hy, f.via ? x : x + hx, f.via ? y : y + hy, 4, `rgba(8,4,18,${0.7 * k})`);
      line(x - hx, y - hy, f.via ? x : x + hx, f.via ? y : y + hy, 1.4, `rgba(${GOLD},${0.8 * k})`);
      if (f.via) {
        g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fillStyle = `rgba(8,4,18,${k})`; g.fill();
        g.lineWidth = 1.4; g.strokeStyle = `rgba(${GOLD},${k})`; g.stroke();
      }
    }
    wires = wires.filter((w) => now - w.born < WIRE_LIFE);
    // Casing, glow, then metal, each over the whole wire so joints stay clean
    for (const [w, color, a] of [[8, '8,4,18', 0.8], [13, null, 0.2], [3, null, 1]]) {
      for (const s of wires) line(mid(s.a[0]), mid(s.a[1]), mid(s.b[0]), mid(s.b[1]), w, `rgba(${color || (s.hit ? GOLD : RED)},${a * fade(now - s.born, WIRE_LIFE)})`);
    }
    const tip = wires[wires.length - 1];
    if (tip) {
      const x = mid(tip.b[0]), y = mid(tip.b[1]), k = fade(now - tip.born, WIRE_LIFE), r = g.createRadialGradient(x, y, 0, x, y, 26);
      r.addColorStop(0, `rgba(255,244,226,${0.75 * k})`); r.addColorStop(1, 'rgba(255,217,160,0)');
      g.fillStyle = r; g.fillRect(x - 26, y - 26, 52, 52);
      g.fillStyle = `rgba(255,255,255,${k})`; g.fillRect(x - 3.5, y - 3.5, 7, 7);
    }
    return fetched.size > 0 || wires.length > 0;
  };

  const cell = (fx, fy) => [Math.max(0, Math.min(cols - 1, Math.floor(fx * cols))), Math.max(0, Math.min(rows - 1, Math.floor(fy * rows)))];
  // Point at fraction p of the route, measured in pixels so the speed is even
  const along = (p) => {
    const pts = ROUTE.map(([x, y]) => [x / 100 * W, y / 100 * H]);
    const len = pts.slice(1).map((q, i) => Math.abs(q[0] - pts[i][0]) + Math.abs(q[1] - pts[i][1]));
    let d = p * len.reduce((a, b) => a + b, 0), i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const f = Math.min(1, d / len[i]), a = pts[i], b = pts[i + 1];
    return cell((a[0] + (b[0] - a[0]) * f) / W, (a[1] + (b[1] - a[1]) * f) / H);
  };

  const tick = (now) => {
    raf = 0;
    if (!cols) return;
    if (demo) {
      const p = (now - demo) / DEMO;
      if (p >= 1) { demo = 0; last = null; }
      else if (p >= 0) go(...along(p), now);
    }
    const lit = draw(now);
    if (log.length) rate.textContent = Math.round(log.reduce((a, b) => a + b, 0) / log.length * 100) + '%';
    if (lit || demo) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  die.addEventListener('pointermove', (e) => {
    if (!cols) return;
    if (demo) { demo = 0; last = null; log = []; }
    const r = die.getBoundingClientRect(), [x, y] = cell((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    if (!last || x !== last[0] || y !== last[1]) { go(x, y, performance.now()); wake(); }
  });
  die.addEventListener('pointerleave', () => { last = null; });
  new ResizeObserver(() => { if (die.clientWidth !== W || die.clientHeight !== H) size(); }).observe(die);
  size();
  if (!calm.matches) { demo = performance.now() + 600; wake(); }
})();
