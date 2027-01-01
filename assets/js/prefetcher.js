// A small stride prefetcher over the die: it follows the pointer, guesses the
// next cells, and keeps score of how often it was right
(() => {
  const cv = document.querySelector('[data-fetch]'), g = cv.getContext('2d');
  const die = cv.parentElement, rate = document.querySelector('[data-rate]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const FETCHED = 1, HIT = 2, MISS = 3;
  const COLOR = { [FETCHED]: '#ffb3d6', [HIT]: '#ff5fae', [MISS]: '#ffdf4f' };
  const DEMO = 3600; // one pass across the die on load, to show what it does
  let W = 0, H = 0, cols = 0, rows = 0, cw, ch, state, born;
  let raf = 0, last = null, vx = 1, vy = 0, log = [], demo = 0;

  const size = () => {
    W = die.clientWidth; H = die.clientHeight;
    if (!W || !H) return;
    const s = Math.min(2, window.devicePixelRatio || 1), c = W > 700 ? 22 : 16;
    cols = Math.round(W / c); rows = Math.round(H / c); cw = W / cols; ch = H / rows;
    cv.width = Math.round(W * s); cv.height = Math.round(H * s);
    g.setTransform(s, 0, 0, s, 0, 0);
    state = new Uint8Array(cols * rows); born = new Float64Array(cols * rows);
    last = null;
  };

  const visit = (x, y, now) => {
    const i = y * cols + x, hit = state[i] === FETCHED;
    if (last) { vx = vx * 0.55 + (x - last[0]) * 0.45; vy = vy * 0.55 + (y - last[1]) * 0.45; }
    last = [x, y]; state[i] = hit ? HIT : MISS; born[i] = now;
    log.push(hit ? 1 : 0); if (log.length > 80) log.shift();
    // Fetch seven cells ahead along the current stride, widening after the first
    const m = Math.max(Math.abs(vx), Math.abs(vy)) || 1, sx = vx / m, sy = vy / m;
    const tall = Math.abs(sy) > Math.abs(sx);
    for (let k = 1; k <= 7; k++) {
      const w = k > 1 ? 1 : 0;
      for (let o = -w; o <= w; o++) {
        const px = Math.round(x + sx * k + (tall ? o : 0)), py = Math.round(y + sy * k + (tall ? 0 : o));
        if (px < 0 || py < 0 || px >= cols || py >= rows) continue;
        const j = py * cols + px;
        if (state[j] !== HIT && state[j] !== MISS) { state[j] = FETCHED; born[j] = now + k * 12; }
      }
    }
  };

  // Pointer events skip cells, so walk every cell between the last one and here
  const go = (x, y, now) => {
    if (!last) { visit(x, y, now); return; }
    let [a, b] = last;
    while (a !== x || b !== y) {
      const dx = x - a, dy = y - b;
      if (Math.abs(dx) >= Math.abs(dy)) a += Math.sign(dx);
      if (Math.abs(dy) >= Math.abs(dx)) b += Math.sign(dy);
      visit(a, b, now);
    }
  };

  // Returns whether any cell is still lit
  const draw = (now) => {
    let lit = false;
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < state.length; i++) {
      const s = state[i];
      if (!s) continue;
      const age = now - born[i], life = s === FETCHED ? 800 : 1500;
      if (age > life) { state[i] = 0; continue; }
      lit = true;
      if (age < 0) continue;
      const f = age < life * 0.55 ? 1 : 1 - (age - life * 0.55) / (life * 0.45);
      const w = (cw - 4) * f, h = (ch - 4) * f, x = (i % cols + 0.5) * cw - w / 2, y = ((i / cols | 0) + 0.5) * ch - h / 2;
      // Dark edge keeps the cell readable on any colour of the die
      g.fillStyle = '#000'; g.fillRect(x - 2 * f, y - 2 * f, w + 4 * f, h + 4 * f);
      g.fillStyle = COLOR[s]; g.fillRect(x, y, w, h);
    }
    return lit;
  };

  const tick = (now) => {
    raf = 0;
    if (!cols) return;
    if (demo) {
      const p = (now - demo) / DEMO;
      if (p >= 1) { demo = 0; last = null; }
      else if (p >= 0) go(Math.round((0.04 + 0.92 * p) * (cols - 1)), Math.round((0.5 + 0.34 * Math.sin(p * 9)) * (rows - 1)), now);
    }
    const lit = draw(now);
    if (log.length) rate.textContent = Math.round(log.reduce((a, b) => a + b, 0) / log.length * 100) + '%';
    if (lit || demo) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  die.addEventListener('pointermove', (e) => {
    if (!cols) return;
    if (demo) { demo = 0; last = null; log = []; }
    const r = die.getBoundingClientRect();
    const x = Math.max(0, Math.min(cols - 1, Math.floor((e.clientX - r.left) / r.width * cols)));
    const y = Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - r.top) / r.height * rows)));
    if (!last || x !== last[0] || y !== last[1]) { go(x, y, performance.now()); wake(); }
  });
  die.addEventListener('pointerleave', () => { last = null; });
  new ResizeObserver(() => { if (die.clientWidth !== W || die.clientHeight !== H) size(); }).observe(die);
  size();
  if (!calm.matches) { demo = performance.now() + 600; wake(); }
})();
