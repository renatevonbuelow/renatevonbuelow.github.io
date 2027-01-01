// Opens a painting full screen. Without this script the links go to each painting's own page.
const viewer = document.getElementById('viewer');
const links = [...document.querySelectorAll('.grid a')];
const img = viewer.querySelector('img');
const share = viewer.querySelector('.share');
const ask = viewer.querySelector('.ask');
let now = 0, startX = null;
function show(i) {
  now = (i + links.length) % links.length;
  const a = links[now];
  share.textContent = 'Share';
  if (ask) ask.href = a.dataset.ask;
  img.removeAttribute('src'); // do not leave the last painting above the new title
  img.src = a.dataset.full;
  img.alt = a.dataset.title;
  img.setAttribute('aria-label', `${a.dataset.title}, open at full size`);
  viewer.querySelector('strong').textContent = a.dataset.title;
  viewer.querySelector('span').textContent = a.dataset.details;
}
// Keep the keyboard focus on the viewer as a whole, so no button gets an outline
// unless someone is really moving between buttons with the Tab key.
viewer.tabIndex = -1;
viewer.style.outline = 'none';
viewer.addEventListener('click', e => { if (e.detail > 0 && viewer.open) viewer.focus(); });
links.forEach((a, i) => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open a new tab
  e.preventDefault(); show(i); viewer.showModal(); viewer.focus();
}));
// Clicking the enlarged painting opens it alone, at full resolution, in a new tab.
const openOriginal = () => window.open(new URL(links[now].dataset.original, location.href), '_blank', 'noopener');
img.tabIndex = 0;
img.setAttribute('role', 'button');
img.title = 'Open at full size';
img.onclick = openOriginal;
img.onkeydown = e => { if (e.key === 'Enter') openOriginal(); };
viewer.querySelector('.prev').onclick = () => show(now - 1);
viewer.querySelector('.next').onclick = () => show(now + 1);
// Phones open their own share menu; computers copy the link to this painting.
share.onclick = async () => {
  const a = links[now], phone = matchMedia('(pointer: coarse)').matches;
  try {
    if (phone && navigator.share) await navigator.share({ title: a.dataset.title, url: a.href });
    else { await navigator.clipboard.writeText(a.href); share.textContent = 'Link copied'; }
  } catch (e) {
    if (e.name !== 'AbortError') location.href = a.href; // the painting's own page has the link in the address bar
  }
};
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') show(now - 1);
  if (e.key === 'ArrowRight') show(now + 1);
});
viewer.addEventListener('touchstart', e => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
viewer.addEventListener('touchend', e => {
  const dx = startX === null ? 0 : e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 50) show(now + (dx < 0 ? 1 : -1));
});
viewer.addEventListener('close', () => links[now].focus());
