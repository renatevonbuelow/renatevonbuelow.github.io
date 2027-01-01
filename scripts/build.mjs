// Builds the website into _site/ from content/ and photos/.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.env.SITE_ROOT || process.cwd();
const OUT = path.join(ROOT, '_site');
// TITLE is the name at the top of the site, in page titles and on shared links.
// NAME is her full name, used in the copyright notice and descriptions.
const TITLE = 'Renate von Buelow';
const NAME = 'Renate von Buelow Wilson';
// Link previews need full addresses. Update this if she moves to her own domain.
//const SITE = 'https://renatevonbuelow.github.io/';
const SITE = 'https://renatevonbuelow.com/';
const WIDTHS = [600, 1200, 2000];
// Written into every image file, so the notice travels with saved copies.
const COPYRIGHT = { IFD0: { Artist: NAME, Copyright: `Copyright ${NAME}. Not to be reproduced or used commercially without permission. ${SITE}` } };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const slugify = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled';
const warn = m => console.log(`::warning::${m}`);

// Removes a plain white border around a painting. Thin edges are left alone, because
// they may be pale paint. The original in photos/ is never changed.
async function trimWhite(data, info) {
  const t = await sharp(data).trim({ background: '#fff', threshold: 12 }).toBuffer({ resolveWithObject: true }).catch(() => null);
  const cut = t && Math.max(1 - t.info.width / info.width, 1 - t.info.height / info.height);
  return cut > 0.04 && cut < 0.8 ? t : { data, info };
}

// The 1200 x 630 picture shown when a link is shared: one or more whole paintings, side by side.
async function card(name, photos) {
  const gap = 40, slot = Math.floor((1200 - gap) / photos.length) - gap;
  const layers = await Promise.all(photos.map(async (d, i) => {
    const { data, info } = await sharp(d).resize(slot, 550, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
    return { input: data, left: gap + i * (slot + gap) + Math.floor((slot - info.width) / 2), top: Math.floor((630 - info.height) / 2) };
  }));
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#f3f4f2' } })
    .composite(layers).withExif(COPYRIGHT).jpeg({ quality: 86 }).toFile(path.join(OUT, 'img', name));
}

// Resizes one photo; the copies carry no camera or location data.
async function processPhoto(ref) {
  const file = path.basename(decodeURIComponent(ref));
  let { data, info } = await sharp(path.join(ROOT, 'photos', file)).rotate().toBuffer({ resolveWithObject: true });
  ({ data, info } = await trimWhite(data, info));
  const base = slugify(file);
  const widths = [...new Set(WIDTHS.map(w => Math.min(w, info.width)))];
  for (const w of widths) {
    await sharp(data).resize(w).flatten({ background: '#fff' }).toColourspace('srgb')
      .withExif(COPYRIGHT).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(OUT, 'img', `${base}-${w}.jpg`));
  }
  // Full resolution, opened by clicking a painting that is already enlarged.
  await sharp(data).flatten({ background: '#fff' }).toColourspace('srgb')
    .withExif(COPYRIGHT).jpeg({ quality: 92, mozjpeg: true }).toFile(path.join(OUT, 'img', `${base}-full.jpg`));
  await card(`${base}-card.jpg`, [data]);
  return { base, widths, data, w: info.width, h: info.height };
}

const picture = (p, up, sizes, alt, extra = '') => {
  const src = w => `${up}img/${p.base}-${w}.jpg`;
  return `<img src="${src(p.widths.at(-1))}" srcset="${p.widths.map(w => `${src(w)} ${w}w`).join(', ')}" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${esc(alt)}"${extra}>`;
};

function page({ title, up, body, current, address = '', image, imageAlt = NAME, facts, shareTitle, shareText, about = `Paintings and prints by ${NAME}, an artist in Concord, Massachusetts. Flowers, landscapes, portraits and still life.` }) {
  const nav = (href, label, id) => `<a href="${up}${href}"${current === id ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${SITE}${address}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${TITLE}">
<meta property="og:title" content="${esc(shareTitle || title)}">
<meta property="og:description" content="${esc(shareText || about)}">
<meta property="og:url" content="${SITE}${address}">${image ? `
<meta property="og:image" content="${SITE}img/${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="${up}icon.png" type="image/png">
<link rel="apple-touch-icon" href="${up}icon.png">
<link rel="stylesheet" href="${up}style.css">${facts ? `
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...facts }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<header><a class="name" href="${up || './'}">${TITLE}</a>
<nav>${nav('#paintings', 'Paintings &amp; prints', 'paintings')} ${nav('about/', 'About &amp; contact', 'about')}</nav></header>
${body}
<footer>&copy; ${NAME}. Images may not be reproduced or used commercially without <a href="${up}about/#contact">permission</a>.</footer>
<script data-goatcounter="https://renatevonbuelow.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
</body>
</html>
`;
}

const write = async (file, text) => {
  const f = path.join(OUT, file);
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, text);
};
const redirect = to => `<!doctype html><meta charset="utf-8"><title>Moved</title><meta http-equiv="refresh" content="0; url=${to}"><a href="${to}">Continue</a>`;

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(path.join(OUT, 'img'), { recursive: true });

// A painting's address comes from its file name, not its title, so shared links
// keep working when a title is corrected or another painting is removed.
const address = f => 'painting-' + f.replace('.json', '').replace(/^2000-01-01-\d+-old-site-0*/, '').replace(/^(\d{4})-(\d\d)-(\d\d)-/, '$1$2$3-');
const dir = path.join(ROOT, 'content/paintings');
const works = [];
for (const f of (await fs.readdir(dir).catch(() => [])).filter(f => f.endsWith('.json')).sort()) {
  try {
    const d = JSON.parse(await fs.readFile(path.join(dir, f), 'utf8'));
    const photo = await processPhoto(d.photo);
    const title = d.title || 'Untitled';
    const slug = slugify(address(f));
    works.push({ ...d, title, slug, photo });
  } catch (e) { warn(`Skipped ${f}: ${e.message}`); }  // one bad photo must not take the site down
}
works.reverse(); // newest first

const details = w => [w.medium, w.size, w.year].filter(Boolean).map(esc).join(', ');
const about = JSON.parse(await fs.readFile(path.join(ROOT, 'content/about.json'), 'utf8'));
// Opens an email to her that already names the painting and links to it.
const ask = w => about.email ? `mailto:${esc(about.email)}?subject=${encodeURIComponent(`Your painting: ${w.title}`)}&amp;body=${encodeURIComponent(`\n\n\nThe painting: ${SITE}paintings/${w.slug}/`)}` : '';

// Words for search engines and screen readers: the title, plus what the painting shows if that is filled in.
const alt = w => w.description ? `${w.title}: ${w.description}` : w.title;
const artist = { '@type': 'Person', '@id': `${SITE}#artist`, name: TITLE, alternateName: NAME, url: SITE, jobTitle: 'Artist' };
// Numbered paintings come first, lowest number first; the rest follow, newest first.
const place = w => (w.position === '' || w.position == null || Number.isNaN(Number(w.position))) ? Infinity : Number(w.position);
const shown = [...works].sort((a, b) => place(a) === place(b) ? 0 : place(a) - place(b));

const home = shown.length ? `<main><h1 class="hidden" id="paintings">Paintings &amp; prints by ${TITLE}</h1><ul class="grid">
${shown.map((w, i) => `<li><a href="paintings/${w.slug}/" data-full="img/${w.photo.base}-${w.photo.widths.at(-1)}.jpg" data-original="img/${w.photo.base}-full.jpg" data-ask="${ask(w)}" data-title="${esc(w.title)}" data-details="${details(w)}">${picture(w.photo, '', '(max-width: 600px) 45vw, 30vw', alt(w), i > 3 ? ' loading="lazy"' : '')}</a></li>`).join('\n')}
</ul></main>
<dialog id="viewer" aria-label="Painting"><img alt=""><p><strong></strong><span></span><button class="share">Share</button>${about.email ? '<a class="ask">Ask about this painting</a>' : ''}</p>
<button class="prev" aria-label="Previous painting">&#8249;</button><button class="next" aria-label="Next painting">&#8250;</button><button class="close" aria-label="Close">&#215;</button></dialog>
<script src="viewer.js"></script>`
  : '<main class="about plain"><h1 id="paintings">Paintings &amp; prints</h1><p>New work will be shown here soon.</p></main>';
if (shown.length) {
  await card('home-card.jpg', shown.slice(0, 3).map(w => w.photo.data));
  await sharp(shown[0].photo.data).resize(180, 180, { fit: 'cover', position: 'attention' }).png().toFile(path.join(OUT, 'icon.png'));
}
await write('index.html', page({ title: `${TITLE} | Paintings and prints, Concord, Massachusetts`, up: '', body: home, facts: artist, current: 'paintings', image: shown.length && 'home-card.jpg' }));

for (const [i, w] of shown.entries()) {
  const link = (x, label) => x ? `<a href="../${x.slug}/">${label}: ${esc(x.title)}</a>` : '<span></span>';
  await write(`paintings/${w.slug}/index.html`, page({
    title: `${alt(w)}, by ${TITLE}`, up: '../../', current: 'paintings', address: `paintings/${w.slug}/`,
    image: `${w.photo.base}-card.jpg`, imageAlt: alt(w),
    // Shown when the link is shared. "What it shows" is left out here; it is for search engines and screen readers.
    shareTitle: `${w.title}, by ${TITLE}`, shareText: [w.medium, w.size, w.year].filter(Boolean).join(', ') || 'Paintings and prints',
    facts: { '@type': 'VisualArtwork', name: w.title, url: `${SITE}paintings/${w.slug}/`, image: `${SITE}img/${w.photo.base}-${w.photo.widths.at(-1)}.jpg`,
      description: w.description || undefined, artMedium: w.medium || undefined, size: w.size || undefined, dateCreated: w.year || undefined, creator: artist, copyrightHolder: artist, copyrightNotice: `© ${NAME}` },
    about: [w.description, details(w) && [w.medium, w.size, w.year].filter(Boolean).join(', '), `By ${NAME}`].filter(Boolean).join('. ') + '.',
    body: `<main class="single"><a class="original" href="../../img/${w.photo.base}-full.jpg" target="_blank" rel="noopener" title="Open at full size">${picture(w.photo, '../../', '92vw', alt(w))}</a>
<h1>${esc(w.title)}</h1>${details(w) ? `<p>${details(w)}</p>` : ''}${ask(w) ? `<p><a class="ask" href="${ask(w)}">Ask about this painting</a></p>` : ''}
<nav class="turn" aria-label="More paintings">${link(shown[i - 1], 'Previous')}${link(shown[i + 1], 'Next')}</nav></main>`,
  }));
}

let portrait = '', aboutCard = shown.length && 'home-card.jpg';
if (about.photo) try {
  const photo = await processPhoto(about.photo);
  aboutCard = `${photo.base}-card.jpg`;
  portrait = picture(photo, '../', '(max-width: 700px) 92vw, 30rem', NAME);
} catch (e) { warn(`Skipped the About photo: ${e.message}`); }
// Exhibitions, newest year first. Each year is written once. With no shows, the section disappears.
const { shows } = JSON.parse(await fs.readFile(path.join(ROOT, 'content/exhibitions.json'), 'utf8').catch(() => '{}'));
const listed = (shows || []).filter(s => s?.title).sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0));
const exhibitions = listed.length ? `<h2 id="exhibitions">Selected exhibitions</h2>
<dl class="shows">${[...new Set(listed.map(s => String(s.year ?? '')))].map(y => `
<dt>${esc(y)}</dt>${listed.filter(s => String(s.year ?? '') === y).map(s => `
<dd><strong>${esc(s.title)}</strong>${s.work ? `<cite>${esc(s.work)}</cite>` : ''}${s.venue ? `<span>${esc(s.venue)}</span>` : ''}</dd>`).join('')}`).join('')}
</dl>
` : '';
await write('about/index.html', page({
  title: `About ${TITLE}, artist in Concord, Massachusetts`, up: '../', current: 'about', address: 'about/', image: aboutCard, about: `About the painter ${NAME}, and how to contact her.`,
  body: `<main class="about${portrait ? '' : ' plain'}">${portrait}<div><h1>About</h1>
${String(about.text || '').split(/\r?\n\s*\r?\n/).filter(s => s.trim()).map(s => `<p>${esc(s.trim()).replace(/\n/g, '<br>')}</p>`).join('\n')}
${exhibitions}<h2 id="contact">Contact</h2><p>${[
    about.email && `<a href="mailto:${esc(about.email)}">${esc(about.email)}</a>`,
    about.phone && `<a href="tel:${esc(about.phone.replace(/[^\d+]/g, ''))}">${esc(about.phone)}</a>`].filter(Boolean).join('<br>')}</p></div></main>`,
}));

// Lists every page and painting for search engines.
const entry = (address, w) => `<url><loc>${SITE}${address}</loc>${w ? `<image:image><image:loc>${SITE}img/${w.photo.base}-${w.photo.widths.at(-1)}.jpg</image:loc></image:image>` : ''}</url>`;
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[entry(''), entry('about/'), ...shown.map(w => entry(`paintings/${w.slug}/`, w))].join('\n')}
</urlset>
`);
await write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);

// Addresses used by the old site keep working.
await write('paintings/index.html', redirect('../#paintings'));
await write('contact/index.html', redirect('../about/#contact'));
await write('404.html', `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found</title><p style="font:1.2rem sans-serif;padding:2rem">This page does not exist. <a href="/">See the paintings</a></p>`);
await fs.copyFile(path.join(ROOT, 'scripts/style.css'), path.join(OUT, 'style.css'));
await fs.copyFile(path.join(ROOT, 'scripts/viewer.js'), path.join(OUT, 'viewer.js'));
await fs.copyFile(path.join(ROOT, 'node_modules/@fontsource-variable/ysabeau/files/ysabeau-latin-wght-normal.woff2'), path.join(OUT, 'ysabeau.woff2'));
console.log(`Built ${works.length} paintings`);
