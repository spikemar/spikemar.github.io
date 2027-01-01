// Google Analytics events: which die blocks, papers, patents and profiles get opened
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || e.defaultPrevented || typeof gtag !== 'function') return;
  const item = a.closest('.pap, .pat');
  if (a.matches('.blk')) gtag('event', 'die_block_click', { item_id: a.hash.slice(1) });
  else if (a.protocol === 'mailto:') gtag('event', 'email_click');
  else if (item) gtag('event', item.matches('.pat') ? 'patent_open' : 'paper_open', { item_id: item.id, link_text: a.textContent });
  else if (a.href.endsWith('/cv.pdf')) gtag('event', 'cv_open');
  else if (a.closest('.nav') && !a.hash) gtag('event', 'profile_open', { link_text: a.textContent });
});
