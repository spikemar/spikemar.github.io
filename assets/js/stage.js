// What the wafer on the home page and the zoom page share: the colors of a thin film, and the
// drawings that lead from a data center down to a transistor, each nested inside the one before
(() => {
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (f) => (f = lim(f, 0, 1), f * f * (3 - 2 * f));

  // Film colors, looked up by brightness (0 to 31) and thickness (0 to 255)
  const SPEC = [[86, 44, 186], [44, 88, 230], [30, 176, 222], [40, 206, 150], [168, 222, 70], [252, 222, 60], [255, 150, 48], [244, 64, 92], [206, 48, 160]];
  const LUT = new Uint32Array(32 * 256);
  for (let l = 0; l < 32; l++) for (let i = 0; i < 256; i++) {
    const p = i / 256 * SPEC.length, a = SPEC[p | 0], b = SPEC[((p | 0) + 1) % SPEC.length], f = p % 1, white = Math.max(0, l - 19) / 12 * 0.85;
    const c = [0, 1, 2].map((n) => { const v = (a[n] + (b[n] - a[n]) * f) * Math.min(1, l / 19); return v + (255 - v) * white; });
    LUT[l * 256 + i] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
  }
  // Drawings are made on black; on a white page the ground between shapes has to carry color too
  const LIFT = Uint8Array.from({ length: 32 }, (_, l) => (l < 4 ? l + 3 : Math.min(31, 11.5 + l * 0.6)));

  // A drawing color: thickness and brightness in one number
  const C = (hue, light) => (hue & 255) | (light << 8);
  const css = (light, i) => { const v = LUT[LIFT[light] << 8 | (i & 255)]; return `rgb(${v & 255},${v >> 8 & 255},${v >> 16 & 255})`; };
  // Turns drawing colors into what the film shows when light comes from lx, ly. `at` says where the
  // film lies: its center ox, oy, its radius R, and the area ax, ay, D that is going to be painted
  const inks = (g, lx, ly, at) => {
    const made = new Map(), m = Math.hypot(lx, ly) || 1e-6, dx = lx / m, dy = ly / m, mid = (at.ax - at.ox) * dx + (at.ay - at.oy) * dy, N = 12;
    const film = (c, d) => { const h = c & 255, bend = 0.65 + h / 420; return h * 0.62 + (at.c || 0) + bend * (30 * lx - 20 * ly + 150 * m * d / at.R); };
    const ink = (c) => {
      let s = made.get(c); if (s) return s;
      s = g.createLinearGradient(at.ax - dx * at.D, at.ay - dy * at.D, at.ax + dx * at.D, at.ay + dy * at.D);
      for (let i = 0; i <= N; i++) s.addColorStop(i / N, css(c >> 8, film(c, mid + (i / N * 2 - 1) * at.D)));
      made.set(c, s); return s;
    };
    ink.flat = (c, x, y) => css(c >> 8, film(c, (x - at.ox) * dx + (y - at.oy) * dy));
    return ink;
  };
  // For drawing into a film map instead, where red is the thickness and green the brightness
  const raw = (c) => `rgb(${c & 255},${c >> 8},0)`; raw.flat = raw;

  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const Q = 0.13, SC = [], MV = [];
  // A level is a list of [x, y, w, h, color, kind] in a unit square that leaves the middle open for the next one down.
  // Kinds: c circle, b light that blinks, f fan, g block that flashes when it works. MV holds packets: [x1, y1, x2, y2, size, color, speed, phase]
  const open = (x, y, w, h, m = 0.01) => x + w < 0.5 - Q / 2 - m || x > 0.5 + Q / 2 + m || y + h < 0.5 - Q / 2 - m || y > 0.5 + Q / 2 + m;
  { // Data center
    const r = rng(5), a = [[0, 0, 1, 1, C(30, 5)]], m = []; for (let i = 0; i < 24; i++) { a.push([i / 24, 0, 0.0012, 1, C(30, 8)]); a.push([0, i / 24, 1, 0.0012, C(30, 8)]); }
    for (let j = 0; j < 9; j++) { const y = 0.022 + j * 0.1095; for (let i = 0; i < 22; i++) { const x = 0.012 + i * 0.0446; if (!open(x, y, 0.04, 0.07)) continue; a.push([x, y, 0.04, 0.07, C(34, 1)]); for (let k = 0; k < 7; k++) { a.push([x + 0.004, y + 0.005 + k * 0.0088, 0.032, 0.0062, r() < 0.16 ? C(112, 14) : C(44, 7)]); for (let q = 0; q < 4; q++) a.push([x + 0.006 + q * 0.0042, y + 0.0068 + k * 0.0088, 0.0026, 0.0026, r() < 0.5 ? C(120, 26) : r() < 0.6 ? C(64, 29) : C(20, 22), 'b', r() * 9]); } }
      const ty = y + 0.082; a.push([0, ty, 1, 0.005, C(76, 15)]); a.push([0, ty + 0.0075, 1, 0.0022, C(64, 29)]); for (let k = 0; k < 7; k++) m.push([k % 2 ? 1 : 0, ty + 0.0025, k % 2 ? 0 : 1, ty + 0.0025, 0.0062, k % 3 ? C(150, 30) : C(34, 1), 0.05 + r() * 0.05, r()]); }
    for (const i of [3, 9, 15]) { a.push([i * 0.0446 + 0.0095, 0, 0.005, 1, C(76, 15)]); for (let k = 0; k < 4; k++) m.push([i * 0.0446 + 0.012, k % 2, i * 0.0446 + 0.012, 1 - k % 2, 0.0062, C(150, 30), 0.06 + r() * 0.04, r()]); }
    SC.push(a); MV.push(m); }
  { // Accelerator board
    const a = [[0, 0, 1, 1, C(95, 5)]], m = [], c = 0.5, e = Q / 2; for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) if (open(x / 34, y / 34, 0.01, 0.01, 0.1)) a.push([x / 34 + 0.01, y / 34 + 0.01, 0.005, 0.005, C(95, 9), 'c']);
    for (let k = 0; k < 13; k++) { const d = (k - 6) * 0.0215; for (const s of [-1, 1]) { a.push([c + d - 0.0028, s < 0 ? 0.14 : c + e + 0.04, 0.0056, c - e - 0.18, C(112, 16)]); m.push([c + d, s < 0 ? 0.15 : 0.85, c + d, s < 0 ? c - e - 0.04 : c + e + 0.04, 0.008, k % 2 ? C(120, 31) : C(150, 24), 0.3 + (k % 4) * 0.07, k * 0.31]); a.push([s < 0 ? 0.14 : c + e + 0.04, c + d - 0.0028, c - e - 0.18, 0.0056, C(112, 16)]); m.push([s < 0 ? c - e - 0.04 : c + e + 0.04, c + d, s < 0 ? 0.15 : 0.85, c + d, 0.008, k % 2 ? C(200, 22) : C(120, 31), 0.3 + (k % 5) * 0.06, k * 0.23]); } }
    a.push([c - e - 0.045, c - e - 0.045, Q + 0.09, Q + 0.09, C(95, 1)]); a.push([c - e - 0.026, c - e - 0.026, Q + 0.052, Q + 0.052, C(104, 8)]); for (let k = 0; k < 9; k++) for (const s of [c - e - 0.04, c + e + 0.032]) { a.push([c - e - 0.02 + k * 0.02, s, 0.009, 0.007, C(150, 24)]); a.push([s, c - e - 0.02 + k * 0.02, 0.007, 0.009, C(150, 24)]); }
    for (let i = 0; i < 9; i++) for (const y of [0.03, 0.885]) { const x = 0.045 + i * 0.103; a.push([x, y, 0.08, 0.085, C(95, 1)]); a.push([x + 0.008, y + 0.01, 0.064, 0.05, C(104, 6)]); a.push([x + 0.012, y + 0.068, 0.02, 0.006, C(112, 16)]); for (let q = 0; q < 6; q++) a.push([x + 0.006 + q * 0.0125, y < 0.5 ? y + 0.085 : y - 0.008, 0.006, 0.008, C(150, 24)]); }
    for (let i = 0; i < 6; i++) for (const x of [0.03, 0.885]) { const y = 0.17 + i * 0.113; a.push([x, y, 0.085, 0.085, C(122, 12)]); a.push([x + 0.0125, y + 0.0125, 0.06, 0.06, C(95, 1), 'c']); a.push([x + 0.0125, y + 0.0125, 0.06, 0.06, C(120, 31), 'f', i * 0.7]); }
    for (const [x, y] of [[0.17, 0.17], [0.27, 0.17], [0.69, 0.17], [0.79, 0.17], [0.17, 0.8], [0.27, 0.8], [0.69, 0.8], [0.79, 0.8]]) for (let q = 0; q < 2; q++) { a.push([x + q * 0.02, y, 0.03, 0.03, C(150, 24), 'c']); a.push([x + q * 0.02 + 0.007, y + 0.007, 0.016, 0.016, C(95, 5), 'c']); }
    SC.push(a); MV.push(m); }
  { // Package: chiplets on an interposer
    const a = [[0, 0, 1, 1, C(168, 5)]], m = [], p = 0.1775; for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) a.push([x / 46 + 0.008, y / 46 + 0.008, 0.0055, 0.0055, C(168, 9), 'c']);
    for (let i = -2; i < 2; i++) for (let j = -2; j <= 2; j++) for (let k = 0; k < 9; k++) { const d = 0.5 + i * p + Q / 2, e = 0.5 + j * p - 0.052 + k * 0.013; a.push([d, e, p - Q, 0.0042, C(186, 17)]); a.push([e, d, 0.0042, p - Q, C(186, 17)]); if (k % 2) { m.push([d, e + 0.0021, d + p - Q, e + 0.0021, 0.0085, C(230, 28), 0.9 + (k % 3) * 0.3, k * 0.21 + j * 0.3]); m.push([e + 0.0021, d + p - Q, e + 0.0021, d, 0.0085, C(120, 28), 0.8 + (k % 3) * 0.3, k * 0.17 + i * 0.4]); } }
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if (!i && !j) continue; const x = 0.5 + i * p - Q / 2, y = 0.5 + j * p - Q / 2, hb = Math.abs(i) === 2; a.push([x, y, Q, Q, hb ? C(226, 8) : C(168, 1)]); if (hb) { for (let k = 0; k < 8; k++) a.push([x + 0.007, y + 0.007 + k * 0.0148, Q - 0.014, 0.0115, k % 2 ? C(236, 16) : C(236, 12), 'g', k * 0.7 + j * 2 + i, C(240, 29)]); } else { for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) { a.push([x + 0.008 + k * 0.0295, y + 0.008 + l * 0.0295, 0.0255, 0.0255, C(182, 7), 'g', k * 1.7 + l * 2.3 + i * 3 + j, C(204, 24)]); a.push([x + 0.012 + k * 0.0295, y + 0.012 + l * 0.0295, 0.009, 0.009, C(192, 15)]); } } }
    SC.push(a); MV.push(m); }
  { // Core floorplan
    const a = [[0, 0, 1, 1, C(20, 1)]], m = [], r = rng(77), pal = [0, 44, 92, 140, 204];
    const fill = (x, y, w, h) => { const u = pal[r() * 5 | 0], c = C(u, 9), d = C(u + 12, 15), k = r(), e = 0.0024; x += e; y += e; w -= e * 2; h -= e * 2; a.push([x, y, w, h, c, 'g', r() * 30, C(u, 23)]); if (w < 0.02 || h < 0.02) return; if (k < 0.4) { const nx = Math.max(2, Math.round(w / 0.022)), ny = Math.max(2, Math.round(h / 0.016)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) a.push([x + (i + 0.12) * w / nx, y + (j + 0.16) * h / ny, w / nx * 0.76, h / ny * 0.68, d]); } else if (k < 0.75) { const n = Math.round(h / 0.0085); for (let i = 1; i < n; i += 2) a.push([x + 0.003, y + i * h / n, w - 0.006, h / n * 0.7, d]); } else for (let i = 0; i < w * h * 5200; i++) a.push([x + 0.003 + r() * (w - 0.011), y + 0.003 + r() * (h - 0.011), 0.005, 0.005, r() < 0.3 ? C(70, 30) : d, r() < 0.2 ? 'b' : '', r() * 9]); };
    const cut = (x, y, w, h, d) => { if (!open(x, y, w, h, 0.004)) { if (w < 0.012 || h < 0.012) return; if (d < 2 || (x >= 0.3 && w < 0.3)) { const u = w > h; cut(x, y, u ? w / 2 : w, u ? h : h / 2, d); cut(u ? x + w / 2 : x, u ? y : y + h / 2, u ? w / 2 : w, u ? h : h / 2, d); return; } } else if (d <= 0 || (d < 3 && r() < 0.2)) { fill(x, y, w, h); return; } const f = 0.32 + r() * 0.36; if (w > h) { cut(x, y, w * f, h, d - 1); cut(x + w * f, y, w * (1 - f), h, d - 1); } else { cut(x, y, w, h * f, d - 1); cut(x, y + h * f, w, h * (1 - f), d - 1); } }; cut(0, 0, 1, 1, 7); SC.push(a); MV.push(m); }
  { // Standard cells
    const a = [[0, 0, 1, 1, C(250, 5)]], m = [], r = rng(13); for (let j = 0; j < 10; j++) { const y = j * 0.1; a.push([0, y, 1, 0.011, C(20, 18)]); m.push([0, y + 0.0055, 1, y + 0.0055, 0.008, C(40, 31), 0.12 + r() * 0.1, r()]); let x = 0; while (x < 0.985) { const w = Math.min(1 - x, 0.036 + (r() * 4 | 0) * 0.018); for (const [q, c] of [[0.021, C(92, 11)], [0.058, C(40, 11)]]) if (open(x + 0.003, y + q, w - 0.006, 0.029)) a.push([x + 0.003, y + q, w - 0.006, 0.029, c]); for (let k = 0.011; k < w - 0.005; k += 0.018) if (open(x + k, y + 0.016, 0.005, 0.077)) a.push([x + k, y + 0.016, 0.005, 0.077, C(150, 16)]); for (let k = 0.0045; k < w - 0.004; k += 0.018) for (const q of [0.03, 0.068]) if (open(x + k, y + q, 0.005, 0.005)) a.push([x + k, y + q, 0.0048, 0.0048, C(250, 1)]); if (r() < 0.7 && open(x + 0.006, y + 0.0515, w - 0.01, 0.005)) { a.push([x + 0.006, y + 0.051, w - 0.01, 0.005, C(20, 18), 'g', r() * 30, C(204, 20)]); } x += w; } }
    for (let k = 0; k < 15; k++) { const x = 0.03 + k * 0.066; if (open(x, 0, 0.006, 1)) { a.push([x, 0, 0.0055, 1, C(204, 20)]); for (let q = 0; q < 3; q++) m.push([x + 0.0027, q % 2, x + 0.0027, 1 - q % 2, 0.0085, C(250, 1), 0.1 + r() * 0.1, r()]); } else for (const [y, h] of [[0, 0.42], [0.58, 0.42]]) { a.push([x, y, 0.0055, h, C(204, 20)]); m.push([x + 0.0027, y, x + 0.0027, y + h, 0.0085, C(250, 1), 0.2, r()]); } } SC.push(a); MV.push(m); }
  { // Transistor in cross-section; the gate switches and electrons cross only while it is on
    const a = [[0, 0, 1, 1, C(150, 5)]], m = []; for (let k = 0; k < 9; k++) a.push([0, 0.04 + k * 0.05, 1, 0.003, C(150, 9)]); a.push([0, 0.52, 1, 0.48, C(26, 5)], [0, 0.5, 1, 0.02, C(100, 29)]); for (let j = 0; j < 9; j++) for (let k = 0; k < 24; k++) a.push([(k + (j % 2) * 0.5) * 0.0415 + 0.005, 0.635 + j * 0.04, 0.007, 0.007, C(40, 12), 'c']);
    a.push([0.325, 0.5, 0.135, 0.115, C(112, 14)], [0.58, 0.5, 0.135, 0.115, C(112, 14)], [0.35, 0.52, 0.085, 0.07, C(128, 18)], [0.605, 0.52, 0.085, 0.07, C(128, 18)], [0.43, 0.38, 0.018, 0.12, C(60, 23)], [0.592, 0.38, 0.018, 0.12, C(60, 23)], [0.445, 0.487, 0.15, 0.014, C(100, 29)], [0.45, 0.37, 0.14, 0.117, C(214, 8), 'G', 0, C(226, 19)], [0.45, 0.35, 0.14, 0.022, C(236, 25)], [0.365, 0.3, 0.05, 0.2, C(30, 1)], [0.625, 0.3, 0.05, 0.2, C(30, 1)], [0.495, 0.2, 0.05, 0.15, C(30, 1)], [0.28, 0.275, 0.15, 0.035, C(30, 1)], [0.61, 0.275, 0.15, 0.035, C(30, 1)], [0.4, 0.17, 0.24, 0.035, C(30, 1)]); SC.push(a); MV.push(m); }
  const spark = Array.from({ length: 44 }, (_, i) => [(i * 0.618) % 1, (i * 0.377) % 1]), DARK = C(30, 0);

  // Draws the levels around zoom z inside the box [X0, Y0, w, h]. cx, cy is the point everything
  // zooms into and B the size of level 0 before zooming
  const draw = (g, [X0, Y0, w, h], cx, cy, B, z, t, ink) => {
    const on = (t * 0.45) % 1 < 0.62, far = Math.max(cx - X0, X0 + w - cx, cy - Y0, Y0 + h - cy) * 2;
    g.save(); g.beginPath(); g.rect(X0, Y0, w, h); g.clip();
    for (let k = 0; k < SC.length; k++) {
      const s = B * Math.pow(1 / Q, z - k); if (s < 5 || s * Q > far * 1.6) continue;
      const x0 = cx - s / 2, y0 = cy - s / 2, min = s < 260 ? 1.1 : 0.55;
      for (const q of SC[k]) {
        const W = q[2] * s, H = q[3] * s; if (W < min && H < min) continue;
        const x = x0 + q[0] * s, y = y0 + q[1] * s; if (x > X0 + w || y > Y0 + h || x + W < X0 || y + H < Y0) continue;
        let c = q[4]; const kind = q[5];
        if (kind === 'b') { if (Math.sin(t * (2 + q[6] % 3) + q[6] * 7) < -0.25) continue; }
        else if (kind === 'g') { if (Math.sin(t * 0.9 + q[6] * 2.1) > 0.93) c = q[7]; }
        else if (kind === 'G' && on) c = q[7];
        if (kind === 'f') {
          if (W < 6) continue;
          g.save(); g.fillStyle = ink.flat(c, x + W / 2, y + H / 2); g.translate(x + W / 2, y + H / 2); g.rotate(t * 5 + q[6]);
          for (let b = 0; b < 7; b++) { g.rotate(Math.PI * 2 / 7); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(W * 0.24, -W * 0.2, W * 0.44, 0); g.quadraticCurveTo(W * 0.24, -W * 0.05, 0, 0); g.fill(); }
          g.fillStyle = ink.flat(DARK, x, y); g.beginPath(); g.arc(0, 0, W * 0.1, 0, 7); g.fill(); g.restore(); continue;
        }
        g.fillStyle = W < 40 && H < 40 ? ink.flat(c, x, y) : ink(c);
        if (kind === 'c' && W >= 2) { g.beginPath(); g.arc(x + W / 2, y + H / 2, W / 2, 0, 7); g.fill(); continue; }
        const X = Math.max(X0 - 2, x), Y = Math.max(Y0 - 2, y); g.fillRect(X, Y, Math.min(X0 + w + 2, x + W) - X, Math.min(Y0 + h + 2, y + H) - Y);
      }
      for (const m of MV[k]) {
        const f = (t * m[6] + m[7]) % 1, e = m[4] * s, u = m[0] + (m[2] - m[0]) * f, v = m[1] + (m[3] - m[1]) * f; if (e < 1.4) continue;
        const x = x0 + u * s, y = y0 + v * s; if (x < X0 - e || y < Y0 - e || x > X0 + w + e || y > Y0 + h + e || !open(u - m[4] / 2, v - m[4] / 2, m[4], m[4], 0)) continue;
        const [a, b] = m[0] === m[2] ? [1, 2.4] : [2.4, 1]; g.fillStyle = ink.flat(m[5], x, y); g.fillRect(x - e / 2 * a, y - e / 2 * b, e * a, e * b);
      }
      if (k === 5 && s > 120) for (const q of spark) {
        const f = (q[0] + t * 0.16) % 1; if (f > 0.34 && f < 0.66 && !on) continue;
        const x = x0 + (0.345 + f * 0.35) * s, y = y0 + (0.507 + q[1] * 0.012 + q[1] * 0.075 * ease(f < 0.5 ? (0.34 - f) / 0.16 : (f - 0.66) / 0.16)) * s;
        g.fillStyle = ink.flat(DARK, x, y); g.beginPath(); g.arc(x, y, s * 0.0046, 0, 7); g.fill();
      }
    }
    g.restore();
  };

  // How the zoom fills a window of W by H: the point it zooms into, the size of level 0, and how the
  // film lies. The dive on the home page ends on exactly this view
  const view = (W, H, z = 0) => {
    // On a phone the first level has a card above it, and the others only one below
    const big = innerWidth > 820, cx = W * (big ? 0.64 : 0.5), cy = H * (big ? 0.5 : 0.27 + 0.17 * ease(1 - z)), most = Math.max(cx, W - cx, cy, H - cy);
    return { cx, cy, B: most * 2.05, film: { ox: cx, oy: cy, R: Math.max(W, H) * 1.05, c: 10, ax: W / 2, ay: H / 2, D: Math.hypot(W, H) / 2 } };
  };
  // The reflection of the lamp
  const lamp = (g, W, H, lx, ly, a) => {
    const x = W * (0.5 + lx * 0.42), y = H * (0.5 + ly * 0.42), r = Math.max(W, H) * 0.62, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(255,250,240,${0.34 * a})`); q.addColorStop(0.35, `rgba(255,240,250,${0.11 * a})`); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'screen'; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  };
  window.stage = { SPEC, LUT, LIFT, inks, raw, draw, view, lamp, ease, Q, LIGHT: [0.5, -0.35] };
})();
