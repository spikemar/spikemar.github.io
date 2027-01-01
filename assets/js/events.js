// Google Analytics events: which dies, papers, patents and profiles get opened
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || (e.defaultPrevented && !a.matches('[data-dive]')) || typeof gtag !== 'function') return;
  const item = a.closest('.pap, .pat, [data-item]'), here = a.host === location.host;
  if (a.matches('[data-dive]')) gtag('event', 'zoom_open', { from: a.matches('.dive') ? 'wafer' : 'menu' });
  else if (a.matches('.pick')) gtag('event', 'die_block_click', { item_id: a.hash.slice(1) });
  else if (a.protocol === 'mailto:') gtag('event', 'email_click');
  else if (item && here) gtag('event', 'zoom_item_click', { item_id: item.dataset.item });
  else if (item) gtag('event', item.matches('.pat, [data-patent]') ? 'patent_open' : 'paper_open', { item_id: item.dataset.item || item.id, link_text: a.textContent });
  else if (a.href.endsWith('/cv.pdf')) gtag('event', 'cv_open');
  else if (a.closest('.gauge')) gtag('event', 'zoom_level_click', { level: a.hash.slice(1) });
  else if (a.closest('.nav') && !here) gtag('event', 'profile_open', { link_text: a.textContent });
});
