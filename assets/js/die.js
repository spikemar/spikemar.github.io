// Draws the die shot and the crops of it beside each paper and patent
(() => {
  const root = document;
  // Blocks of the die in percent: x, y, w, h, texture mix
  const B = [[0,7,22,32,'d'],[48,7,14,54,'s'],[22,7,26,38,'l'],[22,45,26,20,'s'],[62,7,20,30,'l'],[62,37,20,32,'d'],[62,69,20,24,'s'],[82,41,18,22,'l'],[82,63,18,13,'s'],[0,65,22,28,'l'],[22,65,26,28,'d'],[82,7,18,34,'s'],[82,76,18,17,'d'],[48,61,14,32,'l'],[0,39,22,26,'t']];
  const die = root.querySelector('[data-die]'), ctx = die.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // Thin-film palette, a closed loop so the colour can slide with the light
  const stops = [[38,18,92],[128,38,130],[226,84,110],[250,176,92],[214,206,130],[70,186,160],[34,120,190],[40,54,160]];
  const lut = new Uint32Array(32 * 256);
  for (let l = 0; l < 32; l++) for (let i = 0; i < 256; i++) {
    const p = i / 256 * stops.length, a = stops[p | 0], b = stops[((p | 0) + 1) % stops.length], f = p % 1, k = l / 20;
    const c = [0, 1, 2].map((n) => Math.min(255, (a[n] + (b[n] - a[n]) * f) * k + Math.max(0, l - 20) * 6));
    lut[l * 256 + i] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
  }
  let W = 0, H = 0, T, L, img, out, raf = 0, seen = true, last = 0, light = 0.35, want = 0.35, lx = 0.6, ly = 0.4, touched = 0;
  const build = () => {
    const cw = die.clientWidth, ch = die.clientHeight;
    if (!cw || !ch) return false;
    const s = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    W = Math.round(cw * s); H = Math.round(ch * s);
    die.width = W; die.height = H;
    const m = document.createElement('canvas'); m.width = W; m.height = H;
    const g = m.getContext('2d', { willReadFrequently: true });
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const px = (x, y, w, h, t, l) => { g.fillStyle = 'rgb(' + (((t % 256) + 256) % 256 | 0) + ',' + Math.max(0, Math.min(31, l | 0)) + ',0)'; g.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)); };
    const u = s;
    const cell = (x, y, w, h, t, k) => {
      if (k === 's') {
        px(x, y, w, h, t, 13);
        const aw = Math.round((9 + R() * 12) * u), ah = Math.round((14 + R() * 26) * u), gap = Math.max(1, Math.round(u));
        for (let i = x; i < x + w - 2; i += aw + gap) for (let j = y; j < y + h - 2; j += ah + gap) {
          const bw = Math.min(aw, x + w - i), bh = Math.min(ah, y + h - j), v = 18 + R() * 3;
          px(i, j, bw, bh, t + R() * 8, v);
          for (let q = 2; q < bh; q += 3) px(i, j + q, bw, 1, t + 14, v - 4);
          px(i, j + (bh >> 1), bw, gap, t + 40, 25);
        }
      } else if (k === 'l') {
        const n = Math.max(2, Math.round(1.7 * u)), cx = x + w * R(), cy = y + h * R();
        for (let i = x; i < x + w; i += n) for (let j = y; j < y + h; j += n) {
          const d = Math.hypot((i - cx) / w, (j - cy) / h), z = R();
          px(i, j, Math.min(n, x + w - i), Math.min(n, y + h - j), t + d * 46 + z * 22, 9 + z * 12 + (z > 0.97 ? 8 : 0));
        }
      } else {
        const n = Math.max(2, Math.round((2 + R() * 2) * u)), up = R() > 0.5;
        const e = up ? w : h;
        for (let i = 0; i < e; i += n) {
          const v = 12 + ((i / n) % 4 | 0) * 3 + R() * 3, q = t + i / e * 44;
          if (up) px(x + i, y, Math.min(n - 1, e - i), h, q, v); else px(x, y + i, w, Math.min(n - 1, e - i), q, v);
        }
        for (let i = 0; i < w * h / (900 * u * u); i++) px(x + R() * (w - 6), y + R() * (h - 4), (3 + R() * 9) * u, 2 * u, t + 90, 24);
      }
    };
    const split = (x, y, w, h, t, k, d) => {
      const big = Math.max(w, h);
      if (d <= 0 || big < 46 * u || (d < 3 && R() < 0.18)) { cell(x, y, w, h, t + (R() - 0.5) * 50, R() < 0.62 ? k : 'sld'[R() * 3 | 0]); return; }
      const f = [0.5, 0.36, 0.64, 0.5, 0.28][R() * 5 | 0], q = Math.max(1, Math.round((d > 2 ? 2 : 1) * u));
      if (w * (0.8 + R() * 0.5) > h) { const a = (w * f) | 0; split(x, y, a - q, h, t, k, d - 1); split(x + a, y, w - a, h, t, k, d - 1); }
      else { const a = (h * f) | 0; split(x, y, w, a - q, t, k, d - 1); split(x, y + a, w, h - a, t, k, d - 1); }
    };
    // Rows of standard cells drawn as layout: supply rails, diffusion, poly gates,
    // contacts, and the small bright crosses of nanoantennas
    const transistors = (x, y, w, h) => {
      const rows = Math.max(2, Math.round(h / (36 * u))), rh = h / rows, pitch = Math.max(5, Math.round(7 * u)), q = Math.max(1, Math.round(u));
      px(x, y, w, h, 232, 7);
      for (let r = 0; r < rows; r++) {
        const y0 = y + r * rh, p = y0 + rh * 0.2, n = y0 + rh * 0.58, dh = rh * 0.24;
        for (let i = x + 2 * q; i < x + w - pitch * 2;) {
          // One cell: a few gates wide, then a gap in the diffusion
          const gates = 2 + (R() * 5 | 0), cw = Math.min((gates + 1) * pitch, x + w - i - 2 * q);
          px(i, p, cw - 2 * q, dh, 92, 17); px(i, n, cw - 2 * q, dh, 176, 19);
          for (let k = 1; k * pitch < cw - 2 * q; k++) {
            const gx = i + k * pitch - q;
            px(gx, p - 3 * q, 2 * q, n + dh - p + 6 * q, 52, 21);
            for (const [cy, on] of [[p + dh / 2, R()], [n + dh / 2, R()]]) if (on > 0.25) px(gx - pitch / 2, cy - q, 2 * q, 2 * q, 110, 30);
          }
          if (R() > 0.35) px(i + pitch * 0.5, p + dh + 3 * q, cw * (0.3 + R() * 0.5), 2 * q, 206, 23);
          if (R() > 0.5) {
            const ax = i + cw * (0.25 + R() * 0.5), ay = (p + dh + n) / 2, a = 3 * q;
            px(ax - a, ay - q / 2, 2 * a + q, q, 104, 31); px(ax, ay - a, q, 2 * a + q, 104, 31);
          }
          i += cw + q;
        }
        px(x, y0, w, 3 * q, 200, 22);
      }
      px(x, y + h - 3 * q, w, 3 * q, 200, 22);
    };
    px(0, 0, W, H, 20, 3);
    // I/O ring: bond pads along both long edges
    const io = H * 0.07, pad = Math.round(15 * u);
    for (const y0 of [0, H - io]) {
      for (let x = 4 * u; x < W; x += pad) { px(x, y0 + io * 0.2, pad - 5 * u, io * 0.36, 96, 23); px(x + 2 * u, y0 + io * 0.66, 2 * u, io * 0.2, 150, 18); px(x + 6 * u, y0 + io * 0.66, 2 * u, io * 0.2, 180, 14); }
    }
    B.forEach((b, i) => {
      const e = Math.round(3 * u), x = Math.round(b[0] / 100 * W) + e, y = Math.round(b[1] / 100 * H) + e;
      const w = Math.round((b[0] + b[2]) / 100 * W) - x - e, h = Math.round((b[1] + b[3]) / 100 * H) - y - e;
      if (b[4] === 't') transistors(x, y, w, h); else split(x, y, w, h, i * 71 + 30, b[4], 5);
    });
    const d = g.getImageData(0, 0, W, H).data;
    T = new Uint8Array(W * H); L = new Uint16Array(W * H);
    for (let i = 0; i < W * H; i++) { T[i] = d[i * 4]; L[i] = d[i * 4 + 1] << 8; }
    img = ctx.createImageData(W, H); out = new Uint32Array(img.data.buffer);
    return true;
  };
  const draw = () => {
    if (!W) return;
    const cx = new Int16Array(W);
    for (let x = 0; x < W; x++) cx[x] = (x / W - light) * 120 + 2048;
    for (let y = 0, i = 0; y < H; y++) { const py = (y / H) * 46 | 0; for (let x = 0; x < W; x++, i++) out[i] = lut[L[i] | ((T[i] + cx[x] + py) & 255)]; }
    ctx.putImageData(img, 0, 0);
    const r = W * 0.42, gr = ctx.createRadialGradient(lx * W, ly * H, 0, lx * W, ly * H, r);
    gr.addColorStop(0, 'rgba(255,240,220,.34)'); gr.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  };
  const crops = () => {
    for (const c of root.querySelectorAll('canvas[data-b]')) {
      const b = B[+c.dataset.b], w = c.clientWidth, h = c.clientHeight, s = 2;
      if (!w || !h) continue;
      c.width = w * s; c.height = h * s;
      const bx = b[0] / 100 * W + 5, by = b[1] / 100 * H + 5, bw = b[2] / 100 * W - 10, bh = b[3] / 100 * H - 10;
      const k = Math.min(bw / w, bh / h), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.imageSmoothingEnabled = k > 1.6;
      q.drawImage(die, bx + (bw - w * k) / 2, by + (bh - h * k) / 2, w * k, h * k, 0, 0, c.width, c.height);
    }
    const f = root.querySelector('[data-strip]'); f.width = W; f.height = Math.round(48 * W / Math.max(1, f.clientWidth));
    f.getContext('2d').drawImage(die, 0, H * 0.3, W, f.height, 0, 0, W, f.height);
  };
  const tick = (now) => {
    raf = 0;
    if (!seen || calm.matches) return;
    if (now - last > 40) {
      last = now;
      if (now - touched > 2500) want = 0.5 + Math.sin(now / 5200) * 0.5;
      const d = want - light;
      light += d * 0.07;
      if (now - touched > 2500) { lx += (want - lx) * 0.05; ly += (0.45 - ly) * 0.05; }
      draw();
    }
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && seen && !calm.matches) raf = requestAnimationFrame(tick); };
  const move = (e) => {
    const r = die.getBoundingClientRect();
    want = (e.clientX - r.left) / r.width; lx = want; ly = (e.clientY - r.top) / r.height; touched = performance.now();
    if (calm.matches) return;
    wake();
  };
  const all = () => { if (build()) { draw(); crops(); wake(); } };
  let size = 0;
  const ro = new ResizeObserver(() => { if (die.clientWidth !== size) { size = die.clientWidth; all(); } });
  ro.observe(die);
  const io = new IntersectionObserver((es) => { seen = es[0].isIntersecting; wake(); });
  io.observe(die);
  die.parentElement.addEventListener('pointermove', move);
  calm.addEventListener('change', wake);
})();
