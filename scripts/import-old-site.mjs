// Copies the photos, titles and About text from the old website. Run once.
// Existing entries are left alone, so running it again is safe.
import fs from 'node:fs/promises';
import path from 'node:path';

const OLD = process.env.OLD_SITE || 'https://www.renatevonbuelow.com';
const ROOT = process.env.SITE_ROOT || process.cwd();
const IMAGE = process.env.IMAGE_PATTERN ? new RegExp(process.env.IMAGE_PATTERN) : /images\.squarespace-cdn\.com|static1\.squarespace\.com/;

const decode = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&rsquo;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (tag, name) => decode(tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] ?? '').trim();
const get = async url => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return r;
};
function images(html) {
  const seen = new Map();
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
    let url = attr(tag, 'data-src') || attr(tag, 'data-image') || attr(tag, 'src');
    if (!IMAGE.test(url)) continue;
    url = new URL(url, OLD).href.split('?')[0];
    const alt = attr(tag, 'alt');
    if (!seen.has(url) || (!seen.get(url) && alt)) seen.set(url, alt);
  }
  return [...seen].map(([url, alt]) => ({ url, alt }));
}
async function download(url, stem) {
  const r = await get(`${url}?format=2500w`);
  const type = (r.headers.get('content-type') || '').split(';')[0];
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
  if (!ext) throw new Error(`${url} is ${type}, not a photo`);
  await fs.writeFile(path.join(ROOT, 'photos', `${stem}.${ext}`), Buffer.from(await r.arrayBuffer()));
  return `/photos/${stem}.${ext}`;
}

const list = images(await (await get(`${OLD}/paintings`)).text());
if (!list.length) { console.error('No photos found on the old site. Nothing was changed.'); process.exit(1); }

const dir = path.join(ROOT, 'content/paintings');
await fs.mkdir(path.join(ROOT, 'photos'), { recursive: true });
let added = 0;
for (const [i, { url, alt }] of list.entries()) {
  const stem = `old-site-${String(i + 1).padStart(3, '0')}`;
  // Early dates keep these below anything new; the first on the old page stays first.
  const file = path.join(dir, `2000-01-01-${String(900000 - i)}-${stem}.json`);
  if (await fs.stat(file).catch(() => null)) continue;
  const photo = await download(url, stem);
  const title = !alt || /\.(jpe?g|png|webp|tiff?)$/i.test(alt) ? 'Untitled' : alt.replace(/^"\s*(.*?)\s*"$/, '$1');
  await fs.writeFile(file, JSON.stringify({ photo, title, medium: '', size: '', year: '', front: false }, null, 2) + '\n');
  console.log(`${stem}: ${title}`);
  added++;
}
for (const d of [dir, path.join(ROOT, 'photos')])
  for (const f of await fs.readdir(d)) if (f.includes('stand-in')) await fs.rm(path.join(d, f));

const aboutFile = path.join(ROOT, 'content/about.json');
const about = JSON.parse(await fs.readFile(aboutFile, 'utf8'));
if (!about.photo) try {
  const html = await (await get(`${OLD}/about`)).text();
  const paras = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map(m => decode(m[1].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).trim()).filter(t => t.length > 60);
  if (paras.length) about.text = paras.join('\n\n');
  const portrait = images(html)[0];
  if (portrait) about.photo = await download(portrait.url, 'about');
  await fs.writeFile(aboutFile, JSON.stringify(about, null, 2) + '\n');
} catch (e) { console.log(`::warning::About page not copied: ${e.message}`); }
console.log(`Added ${added} paintings`);
