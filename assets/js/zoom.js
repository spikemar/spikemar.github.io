// One continuous zoom from a data center down to a transistor, driven by scrolling
(() => {
  const { inks, draw, view, lamp, LIGHT } = window.stage;
  const cv = document.querySelector('.pin canvas'), g = cv.getContext('2d');
  const levels = [...document.querySelectorAll('.lev')], dots = [...document.querySelectorAll('.gauge a[href^="#"]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const LAST = levels.length - 1;
  let t = 0, [lx, ly] = LIGHT, mouse = null;

  // Coming from the window in the wafer: carry on from its last frame, then bring in the cards
  try { const from = sessionStorage.getItem('dive'); sessionStorage.removeItem('dive'); if (from) { t = +from || 0; document.documentElement.classList.add('landed'); } } catch { /* no storage: start fresh */ }

  // The level whose section is in the middle of the window, with fractions in between. It lingers
  // at each level, and stops just short of the last one so that the whole transistor shows
  const where = () => {
    const mid = innerHeight / 2, c = levels.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
    let i = 0; while (i < LAST && mid >= c[i + 1]) i++;
    const f = i === LAST ? 0 : lim((mid - c[i]) / (c[i + 1] - c[i]), 0, 1);
    return i + f - Math.sin(f * Math.PI * 2) * 0.11;
  };
  let W = 0, H = 0, z = where(), raf = 0, last = 0, woke = 0, seen = true, sharp = 2, slow = 0;
  const paint = () => {
    const v = view(W, H, z);
    draw(g, [0, 0, W, H], v.cx, v.cy, v.B, Math.min(z, LAST - 0.15), t, inks(g, lx, ly, v.film)); lamp(g, W, H, lx, ly, 1);
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === Math.round(z))));
  };
  const tick = (now) => {
    raf = 0;
    if (now - last >= 28) {
      // Too slow for this computer: draw fewer pixels
      slow = now - last < 400 && now - last > 48 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 12 && sharp > 1) { slow = 0; sharp = Math.max(1, Math.min(sharp, devicePixelRatio || 1) * 0.75); W = 0; fit(); }
      const dt = calm.matches ? 0 : Math.min(0.05, (now - last) / 1000), to = where(); last = now; t += dt;
      z = dt && Math.abs(to - z) > 0.0005 ? z + (to - z) * (1 - Math.exp(-dt * 11)) : to;
      // The cursor tilts the film, as it does the wafer
      const [x, y] = mouse || [LIGHT[0] + Math.sin(t * 0.4) * 0.3, LIGHT[1] + Math.sin(t * 0.29) * 0.3];
      if (dt) { lx += (x - lx) * 0.06; ly += (y - ly) * 0.06; }
      paint();
    }
    // Rests when nobody has touched the page for a while
    if (seen && now - woke < (calm.matches ? 300 : 45000)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { woke = performance.now(); if (!raf) raf = requestAnimationFrame(tick); };
  const fit = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; const k = Math.min(sharp, devicePixelRatio || 1, Math.sqrt(3.2e6 / (w * h)));
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); g.setTransform(k, 0, 0, k, 0, 0); if (!last) z = where(); paint(); wake();
  };
  new ResizeObserver(fit).observe(cv); fit();
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(cv);
  for (const ev of ['scroll', 'pointerdown', 'focusin']) addEventListener(ev, wake, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') mouse = [e.clientX / innerWidth * 1.8 - 0.9, e.clientY / innerHeight * 1.8 - 0.9]; wake(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse = null; });

  // Going back to the wafer: the home page pulls out of its window again
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-wafer-link]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    try { sessionStorage.setItem('rise', String(t)); } catch { /* no storage: the page just opens */ }
  });
})();
