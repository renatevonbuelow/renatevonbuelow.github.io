// Opens a painting full screen. Without this script the links go to each painting's own page.
const viewer = document.getElementById('viewer');
const links = [...document.querySelectorAll('.grid a')];
const img = viewer.querySelector('img');
let now = 0, startX = null;
function show(i) {
  now = (i + links.length) % links.length;
  const a = links[now];
  img.removeAttribute('src'); // do not leave the last painting above the new title
  img.src = a.dataset.full;
  img.alt = a.dataset.title;
  viewer.querySelector('strong').textContent = a.dataset.title;
  viewer.querySelector('span').textContent = a.dataset.details;
}
links.forEach((a, i) => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open a new tab
  e.preventDefault(); show(i); viewer.showModal();
}));
viewer.querySelector('.prev').onclick = () => show(now - 1);
viewer.querySelector('.next').onclick = () => show(now + 1);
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
