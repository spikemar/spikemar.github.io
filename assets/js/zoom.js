// One continuous zoom from a data center down to a transistor, driven by scrolling
(() => {
  const cv = document.querySelector('.pin canvas'), g = cv.getContext('2d');
  const levels = [...document.querySelectorAll('.lev')], dots = [...document.querySelectorAll('.gauge a')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (f) => (f = lim(f, 0, 1), f * f * (3 - 2 * f));
  const hex = (a) => [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16));
  const mix = (a, b, f) => { const u = hex(a), v = hex(b); return '#' + u.map((p, i) => lim(Math.round(p + (v[i] - p) * f), 0, 255).toString(16).padStart(2, '0')).join(''); };
  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  let t = 0;

  const Q = 0.13, K = '#0a0a0c', SC = [], MV = [];
  // A level is a list of [x, y, w, h, color, kind] in a unit square that leaves the middle open for the next one down.
  // Kinds: c circle, b light that blinks, f fan, g block that flashes when it works. MV holds packets: [x1, y1, x2, y2, size, color, speed, phase]
  const open = (x, y, w, h, m = 0.01) => x + w < 0.5 - Q / 2 - m || x > 0.5 + Q / 2 + m || y + h < 0.5 - Q / 2 - m || y > 0.5 + Q / 2 + m;
  { // Data center
    const r = rng(5), a = [[0, 0, 1, 1, '#ff9fc4']], m = []; for (let i = 0; i < 24; i++) { a.push([i / 24, 0, 0.0012, 1, '#f58ab4']); a.push([0, i / 24, 1, 0.0012, '#f58ab4']); }
    for (let j = 0; j < 9; j++) { const y = 0.022 + j * 0.1095; for (let i = 0; i < 22; i++) { const x = 0.012 + i * 0.0446; if (!open(x, y, 0.04, 0.07)) continue; a.push([x, y, 0.04, 0.07, K]); for (let k = 0; k < 7; k++) { a.push([x + 0.004, y + 0.005 + k * 0.0088, 0.032, 0.0062, r() < 0.16 ? '#ff4f7b' : '#37343f']); for (let q = 0; q < 4; q++) a.push([x + 0.006 + q * 0.0042, y + 0.0068 + k * 0.0088, 0.0026, 0.0026, r() < 0.5 ? '#ffe27a' : r() < 0.6 ? '#ffffff' : '#5fe0c8', 'b', r() * 9]); } }
      const ty = y + 0.082; a.push([0, ty, 1, 0.005, '#ffd23e']); a.push([0, ty + 0.0075, 1, 0.0022, '#ffffff']); for (let k = 0; k < 7; k++) m.push([k % 2 ? 1 : 0, ty + 0.0025, k % 2 ? 0 : 1, ty + 0.0025, 0.0062, k % 3 ? '#1e49ff' : K, 0.05 + r() * 0.05, r()]); }
    for (const i of [3, 9, 15]) { a.push([i * 0.0446 + 0.0095, 0, 0.005, 1, '#ffd23e']); for (let k = 0; k < 4; k++) m.push([i * 0.0446 + 0.012, k % 2, i * 0.0446 + 0.012, 1 - k % 2, 0.0062, '#1e49ff', 0.06 + r() * 0.04, r()]); }
    SC.push(a); MV.push(m); }
  { // Accelerator board
    const a = [[0, 0, 1, 1, '#1e49ff']], m = [], c = 0.5, e = Q / 2; for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) if (open(x / 34, y / 34, 0.01, 0.01, 0.1)) a.push([x / 34 + 0.01, y / 34 + 0.01, 0.005, 0.005, '#1a3fe0', 'c']);
    for (let k = 0; k < 13; k++) { const d = (k - 6) * 0.0215; for (const s of [-1, 1]) { a.push([c + d - 0.0028, s < 0 ? 0.14 : c + e + 0.04, 0.0056, c - e - 0.18, '#8fb0ff']); m.push([c + d, s < 0 ? 0.15 : 0.85, c + d, s < 0 ? c - e - 0.04 : c + e + 0.04, 0.008, k % 2 ? '#ffffff' : '#ffe27a', 0.3 + (k % 4) * 0.07, k * 0.31]); a.push([s < 0 ? 0.14 : c + e + 0.04, c + d - 0.0028, c - e - 0.18, 0.0056, '#8fb0ff']); m.push([s < 0 ? c - e - 0.04 : c + e + 0.04, c + d, s < 0 ? 0.15 : 0.85, c + d, 0.008, k % 2 ? '#ff9fc4' : '#ffffff', 0.3 + (k % 5) * 0.06, k * 0.23]); } }
    a.push([c - e - 0.045, c - e - 0.045, Q + 0.09, Q + 0.09, K]); a.push([c - e - 0.026, c - e - 0.026, Q + 0.052, Q + 0.052, '#3b3944']); for (let k = 0; k < 9; k++) for (const s of [c - e - 0.04, c + e + 0.032]) { a.push([c - e - 0.02 + k * 0.02, s, 0.009, 0.007, '#ffe27a']); a.push([s, c - e - 0.02 + k * 0.02, 0.007, 0.009, '#ffe27a']); }
    for (let i = 0; i < 9; i++) for (const y of [0.03, 0.885]) { const x = 0.045 + i * 0.103; a.push([x, y, 0.08, 0.085, K]); a.push([x + 0.008, y + 0.01, 0.064, 0.05, '#2b2933']); a.push([x + 0.012, y + 0.068, 0.02, 0.006, '#8fb0ff']); for (let q = 0; q < 6; q++) a.push([x + 0.006 + q * 0.0125, y < 0.5 ? y + 0.085 : y - 0.008, 0.006, 0.008, '#ffe27a']); }
    for (let i = 0; i < 6; i++) for (const x of [0.03, 0.885]) { const y = 0.17 + i * 0.113; a.push([x, y, 0.085, 0.085, '#c9d6ff']); a.push([x + 0.0125, y + 0.0125, 0.06, 0.06, '#0a0a0c', 'c']); a.push([x + 0.0125, y + 0.0125, 0.06, 0.06, '#ffffff', 'f', i * 0.7]); }
    for (const [x, y] of [[0.17, 0.17], [0.27, 0.17], [0.69, 0.17], [0.79, 0.17], [0.17, 0.8], [0.27, 0.8], [0.69, 0.8], [0.79, 0.8]]) for (let q = 0; q < 2; q++) { a.push([x + q * 0.02, y, 0.03, 0.03, '#ffe27a', 'c']); a.push([x + q * 0.02 + 0.007, y + 0.007, 0.016, 0.016, '#1e49ff', 'c']); }
    SC.push(a); MV.push(m); }
  { // Package: chiplets on an interposer
    const a = [[0, 0, 1, 1, '#ffd23e']], m = [], p = 0.1775; for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) a.push([x / 46 + 0.008, y / 46 + 0.008, 0.0055, 0.0055, '#f2bd1d', 'c']);
    for (let i = -2; i < 2; i++) for (let j = -2; j <= 2; j++) for (let k = 0; k < 9; k++) { const d = 0.5 + i * p + Q / 2, e = 0.5 + j * p - 0.052 + k * 0.013; a.push([d, e, p - Q, 0.0042, K]); a.push([e, d, 0.0042, p - Q, K]); if (k % 2) { m.push([d, e + 0.0021, d + p - Q, e + 0.0021, 0.0085, '#ff4f7b', 0.9 + (k % 3) * 0.3, k * 0.21 + j * 0.3]); m.push([e + 0.0021, d + p - Q, e + 0.0021, d, 0.0085, '#1e49ff', 0.8 + (k % 3) * 0.3, k * 0.17 + i * 0.4]); } }
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if (!i && !j) continue; const x = 0.5 + i * p - Q / 2, y = 0.5 + j * p - Q / 2, hb = Math.abs(i) === 2; a.push([x, y, Q, Q, hb ? '#ff7350' : K]); if (hb) { for (let k = 0; k < 8; k++) a.push([x + 0.007, y + 0.007 + k * 0.0148, Q - 0.014, 0.0115, k % 2 ? '#ffb29c' : '#ff9076', 'g', k * 0.7 + j * 2 + i, '#ffffff']); } else { for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) { a.push([x + 0.008 + k * 0.0295, y + 0.008 + l * 0.0295, 0.0255, 0.0255, '#33303c', 'g', k * 1.7 + l * 2.3 + i * 3 + j, '#ffd23e']); a.push([x + 0.012 + k * 0.0295, y + 0.012 + l * 0.0295, 0.009, 0.009, '#6a6578']); } } }
    SC.push(a); MV.push(m); }
  { // Core floorplan
    const a = [[0, 0, 1, 1, '#15121f']], m = [], r = rng(77), pal = ['#8d5bff', '#21c7b6', '#ff5f8f', '#ffb03a', '#3f8cff'];
    const fill = (x, y, w, h) => { const c = pal[r() * 5 | 0], d = mix(c, '#15121f', 0.38), k = r(), e = 0.0024; x += e; y += e; w -= e * 2; h -= e * 2; a.push([x, y, w, h, c, 'g', r() * 30, mix(c, '#ffffff', 0.45)]); if (w < 0.02 || h < 0.02) return; if (k < 0.4) { const nx = Math.max(2, Math.round(w / 0.022)), ny = Math.max(2, Math.round(h / 0.016)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) a.push([x + (i + 0.12) * w / nx, y + (j + 0.16) * h / ny, w / nx * 0.76, h / ny * 0.68, d]); } else if (k < 0.75) { const n = Math.round(h / 0.0085); for (let i = 1; i < n; i += 2) a.push([x + 0.003, y + i * h / n, w - 0.006, h / n * 0.7, d]); } else for (let i = 0; i < w * h * 5200; i++) a.push([x + 0.003 + r() * (w - 0.011), y + 0.003 + r() * (h - 0.011), 0.005, 0.005, r() < 0.3 ? '#ffffff' : d, r() < 0.2 ? 'b' : '', r() * 9]); };
    const cut = (x, y, w, h, d) => { if (!open(x, y, w, h, 0.004)) { if (w < 0.012 || h < 0.012) return; if (d < 2 || (x >= 0.3 && w < 0.3)) { const u = w > h; cut(x, y, u ? w / 2 : w, u ? h : h / 2, d); cut(u ? x + w / 2 : x, u ? y : y + h / 2, u ? w / 2 : w, u ? h : h / 2, d); return; } } else if (d <= 0 || (d < 3 && r() < 0.2)) { fill(x, y, w, h); return; } const f = 0.32 + r() * 0.36; if (w > h) { cut(x, y, w * f, h, d - 1); cut(x + w * f, y, w * (1 - f), h, d - 1); } else { cut(x, y, w, h * f, d - 1); cut(x, y + h * f, w, h * (1 - f), d - 1); } }; cut(0, 0, 1, 1, 7); SC.push(a); MV.push(m); }
  { // Standard cells
    const a = [[0, 0, 1, 1, '#e9f3ff']], m = [], r = rng(13); for (let j = 0; j < 10; j++) { const y = j * 0.1; a.push([0, y, 1, 0.011, '#1e49ff']); m.push([0, y + 0.0055, 1, y + 0.0055, 0.008, '#ffffff', 0.12 + r() * 0.1, r()]); let x = 0; while (x < 0.985) { const w = Math.min(1 - x, 0.036 + (r() * 4 | 0) * 0.018); for (const [q, c] of [[0.021, '#ff8fb5'], [0.058, '#7fdcc4']]) if (open(x + 0.003, y + q, w - 0.006, 0.029)) a.push([x + 0.003, y + q, w - 0.006, 0.029, c]); for (let k = 0.011; k < w - 0.005; k += 0.018) if (open(x + k, y + 0.016, 0.005, 0.077)) a.push([x + k, y + 0.016, 0.005, 0.077, '#e0263c']); for (let k = 0.0045; k < w - 0.004; k += 0.018) for (const q of [0.03, 0.068]) if (open(x + k, y + q, 0.005, 0.005)) a.push([x + k, y + q, 0.0048, 0.0048, K]); if (r() < 0.7 && open(x + 0.006, y + 0.0515, w - 0.01, 0.005)) { a.push([x + 0.006, y + 0.051, w - 0.01, 0.005, '#1e49ff', 'g', r() * 30, '#ffb03a']); } x += w; } }
    for (let k = 0; k < 15; k++) { const x = 0.03 + k * 0.066; if (open(x, 0, 0.006, 1)) { a.push([x, 0, 0.0055, 1, '#ffb03a']); for (let q = 0; q < 3; q++) m.push([x + 0.0027, q % 2, x + 0.0027, 1 - q % 2, 0.0085, K, 0.1 + r() * 0.1, r()]); } else for (const [y, h] of [[0, 0.42], [0.58, 0.42]]) { a.push([x, y, 0.0055, h, '#ffb03a']); m.push([x + 0.0027, y, x + 0.0027, y + h, 0.0085, K, 0.2, r()]); } } SC.push(a); MV.push(m); }
  { // Transistor in cross-section; the gate switches and electrons cross only while it is on
    const a = [[0, 0, 1, 1, '#ff7350']], m = []; for (let k = 0; k < 9; k++) a.push([0, 0.04 + k * 0.05, 1, 0.003, '#f5623d']); a.push([0, 0.52, 1, 0.48, '#2b5bff'], [0, 0.5, 1, 0.02, '#ffffff']); for (let j = 0; j < 9; j++) for (let k = 0; k < 24; k++) a.push([(k + (j % 2) * 0.5) * 0.0415 + 0.005, 0.635 + j * 0.04, 0.007, 0.007, '#7f9dff', 'c']);
    a.push([0.325, 0.5, 0.135, 0.115, '#ffe27a'], [0.58, 0.5, 0.135, 0.115, '#ffe27a'], [0.35, 0.52, 0.085, 0.07, '#ffc53a'], [0.605, 0.52, 0.085, 0.07, '#ffc53a'], [0.43, 0.38, 0.018, 0.12, '#8fdcff'], [0.592, 0.38, 0.018, 0.12, '#8fdcff'], [0.445, 0.487, 0.15, 0.014, '#ffffff'], [0.45, 0.37, 0.14, 0.117, '#b3122c', 'G', 0, '#ff3b57'], [0.45, 0.35, 0.14, 0.022, '#ffb3c6'], [0.365, 0.3, 0.05, 0.2, '#0a0a0c'], [0.625, 0.3, 0.05, 0.2, '#0a0a0c'], [0.495, 0.2, 0.05, 0.15, '#0a0a0c'], [0.28, 0.275, 0.15, 0.035, '#0a0a0c'], [0.61, 0.275, 0.15, 0.035, '#0a0a0c'], [0.4, 0.17, 0.24, 0.035, '#0a0a0c']); SC.push(a); MV.push(m); }
  const spark = Array.from({ length: 44 }, (_, i) => [(i * 0.618) % 1, (i * 0.377) % 1]);
  // Draws the levels around zoom z, with the point everything zooms into at px, py
  const drawStage = (g, X0, Y0, w, h, z, px, py) => {
    const B = Math.max(px, w - px, py, h - py) * 2.05, on6 = (t * 0.45) % 1 < 0.62; g.save(); g.beginPath(); g.rect(X0, Y0, w, h); g.clip();
    for (let k = 0; k < 6; k++) { const s = B * Math.pow(1 / Q, z - k); if (s < 5 || s > B / Q * 1.5) continue; const x0 = X0 + px - s / 2, y0 = Y0 + py - s / 2, min = s < 260 ? 1.1 : 0.55;
      for (const q of SC[k]) { const W = q[2] * s, H = q[3] * s; if (W < min && H < min) continue; const x = x0 + q[0] * s, y = y0 + q[1] * s; if (x > X0 + w || y > Y0 + h || x + W < X0 || y + H < Y0) continue; let c = q[4]; const kind = q[5]; if (kind === 'b') { if (Math.sin(t * (2 + q[6] % 3) + q[6] * 7) < -0.25) continue; } else if (kind === 'g') { const v = Math.sin(t * 0.9 + q[6] * 2.1); if (v > 0.93) c = q[7]; } else if (kind === 'G') c = on6 ? q[7] : q[4];
        g.fillStyle = c; if (kind === 'c') { if (W < 2) { g.fillRect(x, y, W, H); continue; } g.beginPath(); g.arc(x + W / 2, y + H / 2, W / 2, 0, 7); g.fill(); } else if (kind === 'f') { if (W < 6) continue; g.save(); g.translate(x + W / 2, y + H / 2); g.rotate(t * 5 + q[6]); for (let b = 0; b < 7; b++) { g.rotate(Math.PI * 2 / 7); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(W * 0.24, -W * 0.2, W * 0.44, 0); g.quadraticCurveTo(W * 0.24, -W * 0.05, 0, 0); g.fill(); } g.fillStyle = K; g.beginPath(); g.arc(0, 0, W * 0.1, 0, 7); g.fill(); g.restore(); } else { const X = Math.max(X0 - 2, x), Y = Math.max(Y0 - 2, y); g.fillRect(X, Y, Math.min(X0 + w + 2, x + W) - X, Math.min(Y0 + h + 2, y + H) - Y); } }
      for (const m of MV[k]) { const f = (t * m[6] + m[7]) % 1, e = m[4] * s; if (e < 1.4) continue; const x = x0 + (m[0] + (m[2] - m[0]) * f) * s, y = y0 + (m[1] + (m[3] - m[1]) * f) * s; if (x < X0 - e || y < Y0 - e || x > X0 + w + e || y > Y0 + h + e || !open(m[0] + (m[2] - m[0]) * f - m[4] / 2, m[1] + (m[3] - m[1]) * f - m[4] / 2, m[4], m[4], 0)) continue; g.fillStyle = m[5]; const long = m[0] === m[2] ? [1, 2.4] : [2.4, 1]; g.fillRect(x - e / 2 * long[0], y - e / 2 * long[1], e * long[0], e * long[1]); }
      if (k === 5 && s > 120) { const u = s * 0.011; for (const q of spark) { let f = (q[0] + t * 0.16) % 1; const gate = f > 0.34 && f < 0.66; if (gate && !on6) continue; const x = 0.345 + f * 0.35; g.fillStyle = '#0a0a0c'; g.beginPath(); g.arc(x0 + x * s, y0 + (0.507 + q[1] * 0.012 + q[1] * 0.075 * ease(f < 0.5 ? (0.34 - f) / 0.16 : (f - 0.66) / 0.16)) * s, u * 0.42, 0, 7); g.fill(); } } }
    g.restore();
  };

  // The level whose section is in the middle of the window, with fractions in between. It lingers
  // at each level, and stops just short of the last one so that the whole transistor shows
  const LAST = levels.length - 1;
  const where = () => {
    const mid = innerHeight / 2, c = levels.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
    let i = 0; while (i < LAST && mid >= c[i + 1]) i++;
    const f = i === LAST ? 0 : lim((mid - c[i]) / (c[i + 1] - c[i]), 0, 1);
    return i + f - Math.sin(f * Math.PI * 2) * 0.11;
  };
  let W = 0, H = 0, z = where(), raf = 0, last = 0, woke = 0, seen = true;
  const draw = () => {
    const big = innerWidth > 820;
    drawStage(g, 0, 0, W, H, Math.min(z, LAST - 0.15), W * (big ? 0.64 : 0.5), H * (big ? 0.5 : 0.27));
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === Math.round(z))));
  };
  const tick = (now) => {
    raf = 0;
    if (now - last >= 28) {
      const dt = calm.matches ? 0 : Math.min(0.05, (now - last) / 1000), to = where(); last = now; t += dt;
      z = dt && Math.abs(to - z) > 0.0005 ? z + (to - z) * (1 - Math.exp(-dt * 11)) : to;
      draw();
    }
    // Rests when nobody has touched the page for a while
    if (seen && now - woke < (calm.matches ? 300 : 45000)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { woke = performance.now(); if (!raf) raf = requestAnimationFrame(tick); };
  const fit = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; const k = Math.min(2, devicePixelRatio || 1, Math.sqrt(4e6 / (w * h)));
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); g.setTransform(k, 0, 0, k, 0, 0); z = where(); draw(); wake();
  };
  new ResizeObserver(fit).observe(cv); fit();
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(cv);
  for (const ev of ['scroll', 'pointermove', 'pointerdown', 'focusin']) addEventListener(ev, wake, { passive: true });
})();
