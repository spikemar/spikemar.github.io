// Draws the die shot and the picture beside each paper and patent. Every block is
// drawn at the scale its project works at: transistors, gates, a core, a package
// of chiplets, or a data centre
(() => {
  const root = document;
  // Blocks of the die in percent: x, y, w, h, drawing
  const B = [[0, 7, 22, 32, 'cluster'], [48, 7, 14, 54, 'photonics'], [22, 7, 26, 38, 'hierarchy'], [22, 45, 26, 20, 'trees'], [62, 7, 20, 30, 'gates'],
    [62, 37, 20, 32, 'placement'], [62, 69, 20, 24, 'mesh'], [82, 41, 18, 22, 'dark'], [82, 63, 18, 13, 'dark'], [0, 65, 22, 28, 'racks'],
    [22, 65, 26, 28, 'counters'], [82, 7, 18, 34, 'switched'], [82, 76, 18, 17, 'knobs'], [48, 61, 14, 32, 'trees'], [0, 39, 22, 26, 'transistors']];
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
  // A drawing surface where red holds the film thickness (hue) and green the brightness
  const surface = (w, h, u, first) => {
    const m = document.createElement('canvas'); m.width = w; m.height = h;
    const g = m.getContext('2d', { willReadFrequently: true });
    let seed = first; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 4; i++) R();
    const px = (x, y, w, h, t, l) => { g.fillStyle = 'rgb(' + (((t % 256) + 256) % 256 | 0) + ',' + Math.max(0, Math.min(31, l | 0)) + ',0)'; g.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)); };
    const q = Math.max(1, Math.round(u));
    const line = (x0, y0, x1, y1, w, t, l) => {
      if (Math.abs(y1 - y0) < 1) return px(Math.min(x0, x1), y0 - w / 2, Math.abs(x1 - x0), w, t, l);
      if (Math.abs(x1 - x0) < 1) return px(x0 - w / 2, Math.min(y0, y1), w, Math.abs(y1 - y0), t, l);
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
      for (let i = 0; i <= n; i++) px(x0 + (x1 - x0) * i / n - w / 2, y0 + (y1 - y0) * i / n - w / 2, w, w, t, l);
    };
    const ring = (cx, cy, r, w, t, l) => { const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) px(cx + Math.cos(i / n * 6.2832) * r - w / 2, cy + Math.sin(i / n * 6.2832) * r - w / 2, w, w, t, l); };
    const disc = (cx, cy, r, t, l) => { for (let y = -r; y <= r; y++) { const a = Math.sqrt(r * r - y * y); px(cx - a, cy + y, 2 * a, 1, t, l); } };
    // Memory: a regular grid of bit cells. Logic: a noisy sea of gates
    const sram = (x, y, w, h, t) => {
      px(x, y, w, h, t, 11);
      const a = Math.round(5 * u), b = Math.round(7 * u);
      for (let i = x + q; i < x + w - 2 * q; i += a) for (let j = y + q; j < y + h - 2 * q; j += b) px(i, j, Math.min(a - q, x + w - q - i), Math.min(b - q, y + h - q - j), t + R() * 6, 17 + R() * 3);
      px(x + w / 2, y, q, h, t + 40, 25);
    };
    const logic = (x, y, w, h, t) => {
      const n = Math.max(2, Math.round(1.7 * u)), cx = R(), cy = R();
      for (let i = x; i < x + w; i += n) for (let j = y; j < y + h; j += n) {
        const d = Math.hypot((i - x) / w - cx, (j - y) / h - cy), z = R();
        px(i, j, Math.min(n, x + w - i), Math.min(n, y + h - j), t + d * 40 + z * 22, 8 + z * 11 + (z > 0.97 ? 9 : 0));
      }
    };
    // A chiplet: a grid of cores, some of which may be powered off
    const chiplet = (x, y, w, h, t, off) => {
      px(x, y, w, h, t, 9); px(x, y, w, q, t + 30, 22); px(x, y + h - q, w, q, t + 30, 22); px(x, y, q, h, t + 30, 22); px(x + w - q, y, q, h, t + 30, 22);
      const nx = Math.max(2, Math.round(w / (11 * u))), ny = Math.max(2, Math.round(h / (11 * u))), a = (w - 4 * q) / nx, b = (h - 4 * q) / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const on = R() >= off, X = x + 2 * q + i * a + q / 2, Y = y + 2 * q + j * b + q / 2;
        px(X, Y, a - q, b - q, on ? t + R() * 14 : 20, on ? 17 + R() * 3 : 3);
        if (on) { px(X + q, Y + q, (a - q) * 0.45, (b - q) * 0.4, t + 46, 23); px(X + q, Y + (b - q) * 0.65, a - 4 * q, q, t + 22, 24); }
      }
    };
    // The interposer under a package, with its field of microbumps
    const interposer = (x, y, w, h, t) => {
      px(x, y, w, h, t, 5); const p = Math.round(6 * u);
      for (let i = x + p / 2; i < x + w - q; i += p) for (let j = y + p / 2; j < y + h - q; j += p) px(i, j, q, q, t + 24, 13);
    };
    const bus = (x0, y0, x1, y1, n, t) => { const flat = Math.abs(y1 - y0) < 1; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 3 * q; line(x0 + (flat ? 0 : o), y0 + (flat ? o : 0), x1 + (flat ? 0 : o), y1 + (flat ? o : 0), q, t, 25); } };
    // An accelerator board: one large chip between its memory stacks
    const board = (x, y, w, h, t) => {
      px(x, y, w, h, t, 10); px(x, y, w, q, t + 20, 19);
      const c = Math.min(w * 0.46, h - 6 * q), cx = x + (w - c) / 2, cy = y + (h - c) / 2, mw = Math.max(2 * q, (w - c) / 2 - 5 * q);
      px(cx, cy, c, c, t + 34, 22); px(cx + 2 * q, cy + 2 * q, c - 4 * q, c - 4 * q, t + 44, 17); px(cx + c * 0.35, cy + c * 0.35, c * 0.3, c * 0.3, t + 60, 28);
      for (const X of [x + 2 * q, x + w - 2 * q - mw]) for (let k = 0; k < 3; k++) px(X, cy + k * c / 3, mw, c / 3 - q, t + 12, 20);
    };
    const draw = {
      // Rows of standard cells: supply rails, diffusion, poly gates, contacts, and the
      // small bright crosses of nanoantennas
      transistors(x, y, w, h) {
        const rows = Math.max(2, Math.round(h / (36 * u))), rh = h / rows, pitch = Math.max(5, Math.round(7 * u));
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
      },
      // Logic gates and flip-flops, with the path under test lit up
      gates(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const gw = 15 * u, gh = 11 * u, nx = Math.max(3, Math.floor(w / (31 * u))), ny = Math.max(2, Math.floor(h / (20 * u))), sx = w / nx, sy = h / ny;
        const at = (i, j) => [x + i * sx + (sx - gw) / 2, y + j * sy + (sy - gh) / 2];
        const path = [ny >> 1]; for (let i = 1; i < nx; i++) path.push(Math.max(0, Math.min(ny - 1, path[i - 1] + (R() * 3 | 0) - 1)));
        const wire = (i, j, k, hot) => {
          const a = at(i, j), b = at(i + 1, k), ya = a[1] + gh / 2, yb = b[1] + gh * (hot ? 0.5 : j > k ? 0.75 : 0.25), xm = (a[0] + gw + b[0]) / 2 + (hot ? 0 : (j % 3 - 1) * 2.5 * q), c = hot ? [96, 29, 2 * q] : [t + 30, 16, q];
          line(a[0] + gw, ya, xm, ya, c[2], c[0], c[1]); line(xm, ya, xm, yb, c[2], c[0], c[1]); line(xm, yb, b[0], yb, c[2], c[0], c[1]);
        };
        for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny; j++) { wire(i, j, j, 0); if (R() > 0.45) wire(i, j, Math.max(0, Math.min(ny - 1, j + (R() > 0.5 ? 1 : -1))), 0); }
        for (let i = 0; i < nx - 1; i++) wire(i, path[i], path[i + 1], 1);
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const [X, Y] = at(i, j), hot = path[i] === j, c = hot ? 92 : t + 46, l = hot ? 25 : 18, kind = R();
          if (kind < 0.3) { px(X, Y - q, gw, gh + 2 * q, c, l); px(X + 2 * q, Y + q, gw - 4 * q, gh - 2 * q, t, 8); for (let k = 0; k < 3; k++) px(X + 2 * q, Y + gh - (3 + k) * q, (3 - k) * q, q, c, l); }
          else { px(X, Y, gw - gh / 2, gh, c, l); disc(X + gw - gh / 2, Y + gh / 2, gh / 2, c, l); px(X + 2 * q, Y + 2 * q, gw - gh / 2 - 2 * q, gh - 4 * q, t, 8); if (kind > 0.65) disc(X + gw + q, Y + gh / 2, 2 * q, c, l + 3); }
        }
      },
      // Waveguides carrying light past ring resonators, lasers left, detectors right
      photonics(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const n = Math.max(2, Math.round(h / (25 * u))), sy = h / n, nx = Math.max(1, Math.round((w - 30 * u) / (27 * u))), x0 = x + 15 * u, sx = (w - 30 * u) / nx, r = Math.min(7.5 * u, sy * 0.27, sx * 0.36);
        for (let j = 0; j < n; j++) {
          const Y = y + j * sy + sy * 0.82, hue = t + 20 + j * 19;
          px(x0 - 3 * q, Y - 2 * q, w - 24 * u, 4 * q, hue, 10); line(x0 - 3 * q, Y, x + w - 11 * u, Y, 2 * q, hue, 25);
          px(x + 4 * q, Y - 4 * q, 8 * u, 8 * q, t + 70, 19); px(x + 6 * q, Y - q, 6 * u, 2 * q, 96, 31);
          px(x + w - 12 * u, Y - 4 * q, 8 * u, 8 * q, t + 110, 17); for (let k = 0; k < 3; k++) px(x + w - 11 * u + k * 2.5 * u, Y - 3 * q, q, 6 * q, t + 120, 26);
          for (let i = 0; i < nx; i++) {
            const X = x0 + (i + 0.5) * sx, cy = Y - r - 2.5 * q, on = R() > 0.6;
            ring(X, cy, r, 2 * q, on ? 92 : hue, on ? 30 : 21); ring(X, cy, r * 0.5, q, t + 100, on ? 26 : 13);
            px(X - q, cy - r - 4 * q, 2 * q, 3 * q, 206, 20);
          }
        }
      },
      // A core beside its caches, each larger than the last, with a prefetcher at each step
      hierarchy(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const gap = Math.min(15 * u, w * 0.055), e = 4 * q, free = w - 3 * gap - 2 * e, mid = y + h / 2; let X = x + e;
        [[0.22, 0.78], [0.12, 0.46], [0.22, 0.62], [0.44, 0.94]].forEach(([fw, fh], k) => {
          const bw = free * fw, bh = h * fh - e, Y = mid - bh / 2;
          if (k) { bus(X - gap, mid, X, mid, 3, 96); px(X - gap * 0.72, mid - 7 * q, gap * 0.44, 14 * q, 92, 26); px(X - gap * 0.72 + 2 * q, mid - 5 * q, gap * 0.44 - 4 * q, 10 * q, t + 70, 14); }
          if (!k) { logic(X, Y, bw, bh * 0.44, t + 20); sram(X, Y + bh * 0.47, bw * 0.47, bh * 0.25, t + 60); logic(X + bw * 0.52, Y + bh * 0.47, bw * 0.48, bh * 0.25, t + 90); logic(X, Y + bh * 0.75, bw, bh * 0.25, t + 40); }
          else { const c = k === 3 ? 3 : 1, v = k === 3 ? 2 : 1; for (let i = 0; i < c; i++) for (let j = 0; j < v; j++) sram(X + i * bw / c, Y + j * bh / v, bw / c - (c > 1 ? 2 * q : 0), bh / v - (v > 1 ? 2 * q : 0), t + k * 26); }
          X += bw + gap;
        });
      },
      // Decision trees, with the path each one takes lit up
      trees(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const n = Math.max(1, Math.round(w / (h * 1.35))), tw = w / n, deep = h > 105 * u ? 5 : h > 58 * u ? 4 : 3, top = h * 0.14, step = (h - top - 9 * u) / (deep - 1);
        for (let k = 0; k < n; k++) {
          const at = (d, i) => [x + k * tw + tw * (i + 0.5) / (1 << d), y + top + d * step], leaf = R() * (1 << (deep - 1)) | 0, hot = (d, i) => leaf >> (deep - 1 - d) === i, c = t + 30 + k * 34;
          for (const on of [false, true]) for (let d = 1; d < deep; d++) for (let i = 0; i < 1 << d; i++) if (hot(d, i) === on) { const a = at(d - 1, i >> 1), b = at(d, i); line(a[0], a[1], b[0], b[1], on ? 2 * q : q, on ? 94 : c, on ? 28 : 15); }
          for (let d = 0; d < deep; d++) for (let i = 0; i < 1 << d; i++) {
            const [X, Y] = at(d, i), on = hot(d, i), s = Math.min(d === deep - 1 ? 3 * u : 4 * u, tw / (1 << d) * 0.36);
            if (d === deep - 1) px(X - s, Y - s, 2 * s, 2 * s, on ? 92 : c + i * 9, on ? 30 : 18);
            else { px(X - s - q, Y - s - q, 2 * s + 2 * q, 2 * s + 2 * q, t, 5); px(X - s, Y - s, 2 * s, 2 * s, on ? 92 : c, on ? 27 : 20); px(X - s + 2 * q, Y - s + 2 * q, 2 * s - 4 * q, 2 * s - 4 * q, c + 60, 12); }
          }
        }
      },
      // The units of a core, over the counters that watch them
      counters(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const top = h * 0.56, rows = top > 50 * u ? 2 : 1;
        for (let r = 0; r < rows; r++) for (let X = x + 2 * q; X < x + w - 12 * u;) {
          const bw = Math.min((26 + R() * 44) * u, x + w - 2 * q - X), Y = y + 2 * q + r * top / rows;
          (R() > 0.5 ? sram : logic)(X, Y, bw - 3 * q, top / rows - 3 * q, t + R() * 90); X += bw;
        }
        const y0 = y + top + 3 * q, hh = h - top - 7 * q, p = Math.round(5 * u), flat = 0.62;
        for (let X = x + 3 * q, i = 0; X < x + w - p; X += p, i++) {
          // Bars that hardly move are the invariant statistics
          const still = (i >> 3) % 3 === 1, v = still ? flat : 0.2 + R() * 0.75;
          px(X, y0, p - 2 * q, hh, t + 20, 8); px(X, y0 + hh * (1 - v), p - 2 * q, hh * v, still ? 94 : t + 50, still ? 26 : 18);
        }
        line(x + 2 * q, y0 + hh * (1 - flat), x + w - 2 * q, y0 + hh * (1 - flat), q, 100, 24);
      },
      // Identical cores, each with its own settings chosen on a row of sliders
      knobs(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const n = Math.max(2, Math.round(w / (h * 0.8))), tw = w / n;
        for (let k = 0; k < n; k++) {
          const X = x + k * tw + 2 * q, bw = tw - 4 * q, a = h * 0.5;
          logic(X, y + 2 * q, bw * 0.56, a - 3 * q, t + 30 + k * 16); sram(X + bw * 0.6, y + 2 * q, bw * 0.4, a - 3 * q, t + 70 + k * 16);
          for (let j = 0, s = (h - a - 2 * q) / 3; j < 3; j++) { const Y = y + a + (j + 0.5) * s, v = [0.15, 0.5, 0.85][R() * 3 | 0]; line(X + 2 * q, Y, X + bw - 2 * q, Y, q, t + 40, 15); for (const f of [0.15, 0.5, 0.85]) px(X + bw * f - q, Y - 2 * q, q, 4 * q, t + 40, 15); px(X + bw * v - 3 * q, Y - s * 0.32, 6 * q, s * 0.64, 92, 27); }
        }
      },
      // Chiplets of different sizes placed across an interposer and wired together
      placement(x, y, w, h, t) {
        interposer(x, y, w, h, t);
        const n = Math.max(1, Math.round(w / (h * 2))), tw = w / n;
        for (let k = 0; k < n; k++) {
          const P = [[0.04, 0.2, 0.25, 0.56], [0.4, 0.06, 0.2, 0.36], [0.4, 0.58, 0.2, 0.36], [0.72, 0.1, 0.23, 0.44], [0.75, 0.68, 0.18, 0.26]].map(([a, b, c, d]) => [x + (k + a) * tw, y + b * h, c * tw, d * h]);
          const right = (c) => c[0] + c[2], low = (c) => c[1] + c[3];
          bus(right(P[0]), y + 0.32 * h, P[1][0], y + 0.32 * h, 4, 94); bus(right(P[0]), y + 0.66 * h, P[2][0], y + 0.66 * h, 4, 94);
          bus(right(P[1]), y + 0.24 * h, P[3][0], y + 0.24 * h, 4, 94); bus(right(P[2]), y + 0.81 * h, P[4][0], y + 0.81 * h, 3, 94);
          bus(x + (k + 0.5) * tw, low(P[1]), x + (k + 0.5) * tw, P[2][1], 5, 94); bus(x + (k + 0.84) * tw, low(P[3]), x + (k + 0.84) * tw, P[4][1], 4, 94);
          P.forEach((c, i) => chiplet(...c, t + 24 + i * 18, 0));
        }
      },
      // The same chiplets in a regular mesh, with a router at every link
      mesh(x, y, w, h, t) {
        interposer(x, y, w, h, t);
        const ny = h > 46 * u ? 2 : 1, nx = Math.max(2, Math.round(w / (h / ny * 1.15))), sx = w / nx, sy = h / ny, cw = sx * 0.6, ch = sy * 0.58;
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const X = x + (i + 0.5) * sx, Y = y + (j + 0.5) * sy;
          if (i < nx - 1) { bus(X, Y, X + sx, Y, 3, 96); px(X + sx / 2 - 3 * q, Y - 5 * q, 6 * q, 10 * q, 92, 28); }
          if (j < ny - 1) { bus(X, Y, X, Y + sy, 3, 96); px(X - 5 * q, Y + sy / 2 - 3 * q, 10 * q, 6 * q, 92, 28); }
        }
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) chiplet(x + (i + 0.5) * sx - cw / 2, y + (j + 0.5) * sy - ch / 2, cw, ch, t + 20 + (i + j) * 15, 0);
      },
      // Chiplets spread apart for cooling, with the cores that must stay dark
      dark(x, y, w, h, t) {
        interposer(x, y, w, h, t);
        const ny = h > 70 * u ? 2 : 1, nx = Math.max(2, Math.round(w / (h / ny * 1.5))), sx = w / nx, sy = h / ny;
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) chiplet(x + i * sx + sx * 0.11, y + j * sy + sy * 0.11, sx * 0.78, sy * 0.78, t + 20 + i * 12, 0.42);
      },
      // Accelerator boards joined in a torus, with traffic on the links
      cluster(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const ny = Math.max(1, Math.round(h / (36 * u))), nx = Math.max(2, Math.round(w / (h / ny * 1.6))), sx = w / nx, sy = h / ny, bw = sx * 0.72, bh = sy * 0.64;
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const X = x + (i + 0.5) * sx, Y = y + (j + 0.5) * sy;
          line(X - sx / 2, Y - 2 * q, X + sx / 2, Y - 2 * q, q, t + 60, 20); line(X - sx / 2, Y + 2 * q, X + sx / 2, Y + 2 * q, q, t + 60, 20);
          line(X - 2 * q, Y - sy / 2, X - 2 * q, Y + sy / 2, q, t + 60, 20); line(X + 2 * q, Y - sy / 2, X + 2 * q, Y + sy / 2, q, t + 60, 20);
          if (R() > 0.3) px(X + sx / 2 - 3 * q, Y - 3 * q, 5 * q, 3 * q, 96, 31); if (R() > 0.4) px(X - 3 * q, Y + sy / 2 - 3 * q, 3 * q, 5 * q, 96, 31);
        }
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) board(x + (i + 0.5) * sx - bw / 2, y + (j + 0.5) * sy - bh / 2, bw, bh, t + 10 + (i * 3 + j * 5) % 7 * 8);
      },
      // Racks of servers under the fabric that joins them
      racks(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const n = Math.max(3, Math.round(w / (29 * u))), sx = w / n, top = y + h * 0.3, rh = h * 0.66;
        for (const [f, hue] of [[0.09, 94], [0.17, t + 90]]) line(x + 3 * q, y + h * f, x + w - 3 * q, y + h * f, 2 * q, hue, 25);
        for (let i = 0; i < n; i++) {
          const X = x + i * sx + sx * 0.1, bw = sx * 0.8, c = t + 20 + i % 4 * 12, unit = Math.max(4 * q, Math.round(6 * u));
          line(X + bw * 0.35, y + h * 0.09, X + bw * 0.35, top, q, 94, 22); line(X + bw * 0.65, y + h * 0.17, X + bw * 0.65, top, q, t + 90, 22);
          px(X + bw * 0.35 - 2 * q, y + h * 0.09 - 2 * q, 4 * q, 4 * q, 96, 30); px(X + bw * 0.65 - 2 * q, y + h * 0.17 - 2 * q, 4 * q, 4 * q, t + 90, 29);
          px(X, top, bw, rh, c, 17); px(X + q, top + q, bw - 2 * q, rh - 2 * q, c, 7);
          for (let Y = top + 2 * q; Y < top + rh - unit; Y += unit) {
            if (R() < 0.1) continue;
            px(X + 2 * q, Y, bw - 4 * q, unit - q, c + 24, 13 + R() * 4);
            for (let k = 0; k < 3; k++) if (R() > 0.35) px(X + 3 * q + k * 2 * q, Y + (unit - q) / 2 - q / 2, q, q, [96, 170, 60][k], 29);
            px(X + bw * 0.55, Y + q, bw * 0.3, unit - 3 * q, c + 40, 19);
          }
        }
      },
      // One switch in the middle gathering results from every accelerator around it
      switched(x, y, w, h, t) {
        px(x, y, w, h, t, 5);
        const n = Math.max(3, Math.round(w / (46 * u))), sx = w / n, bh = h * 0.24, sw = Math.min(w * 0.4, h * 0.95), sh = h * 0.24, cx = x + w / 2, cy = y + h / 2;
        for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
          const bx = x + (i + 0.5) * sx, by = cy + side * (h / 2 - bh - 2 * q), px0 = cx + ((i + 0.5) / n - 0.5) * sw * 0.86, py = cy + side * sh / 2;
          for (const o of [-2, 2]) line(bx + o * q, by, px0 + o * q, py, q, o < 0 ? 94 : t + 80, o < 0 ? 26 : 19);
          const f = 0.25 + R() * 0.5; px(bx + (px0 - bx) * f - 3 * q, by + (py - by) * f - 2 * q, 5 * q, 4 * q, 96, 31);
        }
        for (const Y of [y + 2 * q, y + h - bh - 2 * q]) for (let i = 0; i < n; i++) board(x + i * sx + sx * 0.1, Y, sx * 0.8, bh, t + 20 + i * 11);
        px(cx - sw / 2, cy - sh / 2, sw, sh, t + 70, 22); px(cx - sw / 2 + 2 * q, cy - sh / 2 + 2 * q, sw - 4 * q, sh - 4 * q, t + 80, 9);
        for (let X = cx - sw / 2 + 4 * q; X < cx + sw / 2 - 5 * q; X += 5 * q) { px(X, cy - sh / 2 + 3 * q, 3 * q, 3 * q, 92, 26); px(X, cy + sh / 2 - 6 * q, 3 * q, 3 * q, 92, 26); }
        logic(cx - sw * 0.3, cy - sh * 0.2, sw * 0.6, sh * 0.4, t + 110);
      },
    };
    const read = () => { const d = g.getImageData(0, 0, w, h).data, T = new Uint8Array(w * h), L = new Uint16Array(w * h); for (let i = 0; i < w * h; i++) { T[i] = d[i * 4]; L[i] = d[i * 4 + 1] << 8; } return { T, L }; };
    // Draw one block, kept inside its own edges
    const block = (kind, x, y, w, h, t) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw[kind](x, y, w, h, t); g.restore(); };
    return { px, block, read };
  };
  let W = 0, H = 0, T, L, img, out, raf = 0, seen = true, last = 0, light = 0.35, want = 0.35, lx = 0.6, ly = 0.4, touched = 0;
  const build = () => {
    const cw = die.clientWidth, ch = die.clientHeight;
    if (!cw || !ch) return false;
    const s = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    W = Math.round(cw * s); H = Math.round(ch * s);
    die.width = W; die.height = H;
    const u = s, { px, block, read } = surface(W, H, u, 7);
    px(0, 0, W, H, 20, 3);
    // I/O ring: bond pads along both long edges
    const io = H * 0.07, pad = Math.round(15 * u);
    for (const y0 of [0, H - io]) {
      for (let x = 4 * u; x < W; x += pad) { px(x, y0 + io * 0.2, pad - 5 * u, io * 0.36, 96, 23); px(x + 2 * u, y0 + io * 0.66, 2 * u, io * 0.2, 150, 18); px(x + 6 * u, y0 + io * 0.66, 2 * u, io * 0.2, 180, 14); }
    }
    B.forEach((b, i) => {
      const e = Math.round(3 * u), x = Math.round(b[0] / 100 * W) + e, y = Math.round(b[1] / 100 * H) + e;
      const w = Math.round((b[0] + b[2]) / 100 * W) - x - e, h = Math.round((b[1] + b[3]) / 100 * H) - y - e;
      block(b[4], x, y, w, h, i * 71 + 30);
    });
    ({ T, L } = read());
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
  // Each entry's picture is its block drawn again at the picture's own shape
  const pictures = () => {
    for (const c of root.querySelectorAll('canvas[data-b]')) {
      const i = +c.dataset.b, s = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), w = Math.round(c.clientWidth * s), h = Math.round(c.clientHeight * s);
      if (!w || !h) continue;
      const { block, read } = surface(w, h, s, 7 + i);
      block(B[i][4], 0, 0, w, h, i * 71 + 30);
      const p = read(), q = c.getContext('2d'), im = q.createImageData(w, h), o = new Uint32Array(im.data.buffer);
      c.width = w; c.height = h;
      for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) o[k] = lut[p.L[k] | ((p.T[k] + x / w * 40 | 0) & 255)];
      q.putImageData(im, 0, 0);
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
  const all = () => { if (build()) { draw(); pictures(); wake(); } };
  let size = 0;
  const ro = new ResizeObserver(() => { if (die.clientWidth !== size) { size = die.clientWidth; all(); } });
  ro.observe(die);
  const io = new IntersectionObserver((es) => { seen = es[0].isIntersecting; wake(); });
  io.observe(die);
  die.parentElement.addEventListener('pointermove', move);
  calm.addEventListener('change', wake);
})();
