// Powers up the block of the die under the pointer, shows it magnified with its
// citation, and prefetches: it guesses which block comes next and warms it up
(() => {
  const die = document.querySelector('.die'), src = die.querySelector('[data-die]');
  const cv = die.querySelector('[data-fetch]'), g = cv.getContext('2d');
  const card = document.querySelector('.card'), view = card.querySelector('canvas'), vg = view.getContext('2d');
  const rate = document.querySelector('.rate');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 820px)');
  const GOLD = '255,217,160', ZOOM = 3, OFF = 0.2, WARM = 0.62;
  const links = [...die.querySelectorAll('.blk')];
  let W = 0, H = 0, rects = [], lit = links.map(() => 0), boot = 0, raf = 0;
  let at = null, v = [0, 0], cur = -1, next = -1, log = [], eye = null;

  // The card repeats what the paper and patent lists below already say
  const shorten = (text) => {
    const names = text.split(/,\s*(?:and\s+)?/), me = names.indexOf('Furkan Eris');
    if (names.length <= 6) return text;
    return names.slice(0, 2).join(', ') + (me > 1 ? ' … Furkan Eris' : '') + ' et al.';
  };
  const info = links.map((a) => {
    const el = document.querySelector(a.hash), patent = el.matches('.pat');
    const venue = patent ? el.querySelector('.s').textContent : el.querySelector('.v').firstChild.textContent.trim();
    return {
      kind: `${el.dataset.kind || (patent ? 'Patent' : 'Paper')}, ${a.dataset.level.toLowerCase()} level`, year: (venue.match(/\b20[12]\d\b/g) || ['']).pop(),
      title: el.querySelector('.t').textContent, by: patent ? '' : shorten(el.querySelector('.s').textContent), venue,
    };
  });

  const size = () => {
    W = die.clientWidth; H = die.clientHeight;
    if (!W || !H) return;
    const s = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * s); cv.height = Math.round(H * s);
    g.setTransform(s, 0, 0, s, 0, 0);
    rects = links.map((a) => ({ x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight }));
  };
  const find = (x, y) => rects.findIndex((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);

  // Follow the pointer's heading to the first block it would reach
  const predict = () => {
    const m = Math.hypot(...v);
    if (m < 0.6) return next === cur ? -1 : next;
    for (let d = 8; d < W; d += 8) {
      const x = at[0] + v[0] / m * d, y = at[1] + v[1] / m * d;
      if (x < 0 || y < 0 || x > W || y > H) break;
      const i = find(x, y);
      if (i >= 0 && i !== cur) return i;
    }
    return -1;
  };

  const mark = () => links.forEach((a, i) => { a.classList.toggle('cur', i === cur); a.classList.toggle('next', i === next); });

  const show = (i) => {
    const first = cur < 0, r = rects[i], n = info[i];
    cur = i; eye = null;
    die.classList.add('on');
    card.querySelector('.kind').textContent = n.kind; card.querySelector('.year').textContent = n.year;
    card.querySelector('.ct').textContent = n.title; card.querySelector('.by').textContent = n.by;
    card.querySelector('.ve').textContent = n.venue;
    card.hidden = false;
    const s = Math.min(2, window.devicePixelRatio || 1);
    view.width = Math.round(view.clientWidth * s); view.height = Math.round(view.clientHeight * s);
    if (!narrow.matches) {
      // Sit on the side the pointer came from, so the predicted block stays visible
      const w = card.offsetWidth, h = card.offsetHeight, right = r.x + r.w + 10, left = r.x - w - 10;
      const fitsRight = right + w <= W - 6, fitsLeft = left >= 6;
      const x = fitsLeft && (v[0] > 0 || !fitsRight) ? left : fitsRight ? right : W - w - 6;
      if (first) card.style.transition = 'none';
      card.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.max(6, Math.min(H - h - 6, r.y)))}px)`;
      if (first) { card.offsetWidth; card.style.transition = ''; }
    }
    card.classList.add('in');
  };
  const hide = () => { at = null; v = [0, 0]; cur = next = -1; die.classList.remove('on'); card.classList.remove('in'); mark(); wake(); };

  const draw = (now) => {
    let busy = false;
    g.clearRect(0, 0, W, H);
    rects.forEach((r, i) => {
      // On load the blocks power up from left to right
      const off = boot && now - boot < r.x / W * 900 + (i % 3) * 90;
      const want = off ? 0 : cur < 0 || i === cur ? 1 : i === next ? WARM : OFF, d = want - lit[i];
      lit[i] = calm.matches || Math.abs(d) < 0.005 ? want : lit[i] + d * (d > 0 ? 0.15 : 0.08);
      if (off || lit[i] !== want) busy = true;
      if (lit[i] < 1) { g.fillStyle = `rgba(4,2,12,${(1 - lit[i]) * 0.92})`; g.fillRect(r.x, r.y, r.w, r.h); }
    });
    if (!busy && cur < 0) boot = 0;
    if (cur < 0) return busy;
    const r = rects[cur];
    g.strokeStyle = `rgba(${GOLD},.95)`; g.lineWidth = 2; g.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    if (next >= 0) {
      const n = rects[next];
      g.setLineDash([5, 5]); g.lineWidth = 1; g.strokeStyle = `rgba(${GOLD},.7)`; g.strokeRect(n.x + 2.5, n.y + 2.5, n.w - 5, n.h - 5); g.setLineDash([]);
    }
    // The magnified patch stays inside the block; the reticle shows where it is
    const vw = view.clientWidth, vh = view.clientHeight, z = Math.max(ZOOM, vw / (r.w - 8), vh / (r.h - 8)), w = vw / z, h = vh / z;
    const to = [Math.max(r.x + 4, Math.min(r.x + r.w - 4 - w, at[0] - w / 2)), Math.max(r.y + 4, Math.min(r.y + r.h - 4 - h, at[1] - h / 2))];
    eye = eye && !calm.matches ? eye.map((e, i) => e + (to[i] - e) * 0.25) : to;
    const k = src.width / W;
    vg.imageSmoothingEnabled = false;
    vg.drawImage(src, eye[0] * k, eye[1] * k, w * k, h * k, 0, 0, view.width, view.height);
    g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeRect(eye[0], eye[1], w, h);
    g.lineWidth = 1; g.strokeStyle = '#fff'; g.strokeRect(eye[0], eye[1], w, h);
    return true;
  };
  const tick = (now) => { raf = 0; if (W && draw(now)) wake(); };
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }

  const point = (x, y) => {
    if (at) v = [v[0] * 0.75 + (x - at[0]) * 0.25, v[1] * 0.75 + (y - at[1]) * 0.25];
    at = [x, y]; boot = 0;
    const i = find(x, y);
    if (i >= 0 && i !== cur) {
      if (cur >= 0) {
        log.push(next === i ? 1 : 0); if (log.length > 30) log.shift();
        rate.textContent = `Hit rate ${Math.round(log.reduce((a, b) => a + b, 0) / log.length * 100)}%`;
      }
      show(i);
    }
    if (cur < 0) { at = null; return; }
    next = predict(); mark(); wake();
  };
  const local = (e) => { const r = die.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const centre = (i) => [rects[i].x + rects[i].w / 2, rects[i].y + rects[i].h / 2];

  die.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') point(...local(e)); });
  die.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
  // Touch has no hover: the first tap shows the block, the second opens it
  let touch = false;
  die.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; });
  links.forEach((a, i) => {
    const select = (p) => { v = [0, 0]; boot = 0; next = -1; at = p; show(i); mark(); wake(); };
    a.addEventListener('click', (e) => { if (touch && cur !== i) { e.preventDefault(); select(local(e)); } });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !touch) select(centre(i)); });
    a.addEventListener('blur', () => { if (!touch && !die.matches(':hover')) hide(); });
  });

  new ResizeObserver(() => { if (die.clientWidth !== W || die.clientHeight !== H) { size(); if (cur >= 0) show(cur); wake(); } }).observe(die);
  size();
  if (calm.matches) lit.fill(1); else boot = performance.now() + 150;
  wake();
})();
