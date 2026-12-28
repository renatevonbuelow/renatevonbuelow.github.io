import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import sharp from 'sharp';
const run = promisify(execFile), repo = process.cwd();

test('imports an old-style page, builds, and survives a bad photo', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'site-'));
  await fs.mkdir(path.join(root, 'content/paintings'), { recursive: true });
  await fs.mkdir(path.join(root, 'photos'));
  await fs.cp(path.join(repo, 'scripts'), path.join(root, 'scripts'), { recursive: true });
  await fs.symlink(path.join(repo, 'node_modules'), path.join(root, 'node_modules'));
  await fs.writeFile(path.join(root, 'content/about.json'), '{"text":"draft","email":"a@b.c","phone":"1.2"}');
  const jpg = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#b03050' } }).jpeg().toBuffer();
  const pages = {
    '/paintings': `<img data-src="/cdn/a.jpg" alt="Dahlias"><noscript><img src="/cdn/a.jpg" alt="Dahlias"></noscript>
      <img data-src="/cdn/b.jpg" alt="IMG_3542.jpg"><img data-src="/cdn/c.jpg" alt="Dahlias"><img data-src="/cdn/d.jpg" alt="&quot; Hideaway &quot;"><img src="/logo.png">`,
    '/about': `<p>${'Colour &amp; flowers. '.repeat(6)}</p><img src="/cdn/me.jpg">`,
  };
  const srv = http.createServer((q, r) => {
    const p = q.url.split('?')[0];
    if (pages[p]) return r.end(pages[p]);
    r.setHeader('content-type', 'image/jpeg'); r.end(jpg);
  }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const env = { ...process.env, SITE_ROOT: root, OLD_SITE: `http://127.0.0.1:${srv.address().port}`, IMAGE_PATTERN: '/cdn/', NO_PROXY: '127.0.0.1' };
  try {
    await run('node', ['scripts/import-old-site.mjs'], { cwd: root, env });
    const again = await run('node', ['scripts/import-old-site.mjs'], { cwd: root, env });
    assert.match(again.stdout, /Added 0/);
    await fs.writeFile(path.join(root, 'photos/bad.jpg'), 'not a photo');
    await fs.writeFile(path.join(root, 'content/paintings/2027-01-01-000000.json'), '{"photo":"/photos/bad.jpg","title":"Bad"}');
    const out = await run('node', ['scripts/build.mjs'], { cwd: root, env });
    assert.match(out.stdout, /Skipped 2027/); assert.match(out.stdout, /Built 4 paintings/);
    const home = await fs.readFile(path.join(root, '_site/index.html'), 'utf8');
    assert.deepEqual([...home.matchAll(/data-title="(.*?)"/g)].map(m => m[1]), ['Dahlias', 'Untitled', 'Dahlias', 'Hideaway']);
    for (const s of ['dahlias', 'dahlias-2', 'hideaway']) await fs.access(path.join(root, `_site/paintings/${s}/index.html`));
    assert.match(await fs.readFile(path.join(root, '_site/about/index.html'), 'utf8'), /Colour &#38; flowers/);
  } finally { srv.close(); await fs.rm(root, { recursive: true }); }
});
