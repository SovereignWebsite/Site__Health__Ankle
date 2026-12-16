// The health family (Site__Health 3b60e77 overlay/files/family) and the strict CSP on every page.
// Review ANK-1 and ANK-2 (cl-1.google.dev gen 7, family-5c09e1d), after Site__Health__Supplements c75a958.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const sha = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');
const pages = (dir) => readdirSync(join(root, dir)).flatMap((n) => {
  const p = join(dir, n);
  return statSync(join(root, p)).isDirectory() ? pages(p) : n === 'index.html' ? [p] : [];
});
const all = pages('site');
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://dev.send.sgraph.ai; font-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'";

test('the family files are byte for byte Site__Health 924e835', () => {
  assert.equal(sha('site/family/family.json'), '85464596b2071920eb3ea8962386caaa471eb24322b1c1dd8c5cb764e01871a7');
  assert.equal(sha('site/family/health-family.mjs'), '282ad6929e2d03b08c6cc59c3ca73f3754983c30538f86d41ccc05c3f06b8fea');
  assert.equal(sha('site/family/health-family.css'), '74939987f5257e38b41e9545583fa2ba53df7ce7ca0682db7cf6fbea22ba29c6');
  assert.equal(sha('site/family/fonts/DMSans_400Regular.woff'), '526a747ed43de2b823a6678ca214cb691be0a75b9ed8fc40cd92e8809b881427');
  assert.equal(sha('site/family/fonts/DMSans_700Bold.woff'), '0d9f38fa8d524dacae577263afa3df290c80deef2ae0b0c211800013881c4a79');
  assert.equal(sha('site/family/fonts/OFL.txt'), '9af36190332437f5ecd09974de43c1f7c77a310a996cdd8ceb25628b458840e1');
});

test('every page carries one family bar, and nothing links My Knee Score', () => {
  assert.ok(all.length >= 5, String(all.length));
  for (const p of all) {
    const h = read(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/family/health-family.css">'), p);
    assert.ok(h.includes('<script type="module" src="/family/health-family.mjs"></script>'), p);
    assert.equal(h.split('<nav class="health-sites" aria-label="Health family" data-health-family></nav>').length, 2, p);
    assert.ok(!h.toLowerCase().includes('mykneescore'), p);
  }
});

test('every page with a Health family section lists the family: live sites linked, the others named but not linked', () => {
  // AK-R1 (cl-8.programme.dev, family-3b60e77): run over every such page, not only the home page.
  const withList = all.filter((p) => read(p).includes('<h2>Health family</h2>'));
  assert.ok(withList.includes(join('site', 'index.html')) && withList.includes(join('site', 'viewer', 'index.html')), withList.join());
  const sites = JSON.parse(read('site/family/family.json')).sites;
  for (const p of withList) {
    const h = read(p);
    const start = h.indexOf('<h2>Health family</h2>');
    const sec = h.slice(start, h.indexOf('</ul>', start));
    for (const s of sites) {
      assert.ok(sec.includes(s.name), `${p} ${s.id}`);
      assert.equal(sec.includes(`href="${s.url}"`), s.live === true, `${p} ${s.id}`);
    }
  }
});

test('every page has one strict CSP and no inline style, script or handler', () => {
  for (const p of all) {
    const h = read(p);
    const csp = [...h.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/g)].map((m) => m[1]);
    assert.equal((h.match(/http-equiv="Content-Security-Policy"/g) || []).length, 1, p);
    // The padel study alone adds media-src blob: for a locally chosen audio file (cg-1 PR #3); nothing else differs.
    const want = p === join('site', 'padel', 'index.html') ? CSP.replace("default-src 'none'; ", "default-src 'none'; media-src blob:; ") : CSP;
    assert.deepEqual(csp, [want], p); // the whole value, so a weakened directive anywhere fails (gen 8 SH-1, via Shoulder)
    assert.ok(!/<style[\s>]/.test(h) && !/\sstyle="/.test(h) && !/\son[a-z]+="/.test(h), p);
    for (const m of h.matchAll(/<script\b([^>]*)>/g)) assert.match(m[1], /\ssrc="/, p);
  }
});

test('the family bar is styled only by /family/, and the site design sheets leave the credit menu alone', () => {
  // As on the hub (Site__Health 854f4e9 F1 and F2, b52b7df HB-R1): no local restyling of the teal bar or the credit menu,
  // no generated text. Every stylesheet under site/ except /family/ (cl-8.programme.dev AD-R2, AD-R3).
  const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');
  const sheets = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'family' && dir === 'site' ? [] : sheets(join(dir, e.name))) : e.name.endsWith('.css') ? [join(dir, e.name)] : []);
  const files = sheets('site');
  for (const f of ['site/page.css', 'site/assets/guide.css', 'site/assets/surface.css']) assert.ok(files.includes(f), f);
  for (const f of files) {
    const rules = [...strip(read(f)).matchAll(/([^{}]*)\{[^{}]*\}/g)].map((m) => m[1]);
    for (const sel of rules) {
      assert.doesNotMatch(sel, /\.health-sites/, `${f}: ${sel.trim()}`);
      // The credit menu's own seed rules sit in each page sheet; the site's design sheets under site/assets/ leave it alone.
      if (f.startsWith(join('site', 'assets'))) assert.ok(!/\.family-credit/.test(sel) || /\.family-credit\)? *header\b/.test(sel) || /:is\(header\.guide-head,main,\.family-credit\) :focus-visible$/.test(sel.trim()), `${f}: ${sel.trim()} styles the credit menu`);
    }
  }
});

test('the site mark is the file its licence record names', () => {
  const rec = JSON.parse(read('site/assets/brand.LICENCES.json'));
  assert.equal(rec.asset, 'brand.svg');
  assert.equal(rec.licence, 'CC BY 4.0');
  assert.equal(sha('site/assets/brand.svg'), rec.sha256);
});

test('the site focus ring is scoped to the header, the page and the credit menu, never the family bar', () => {
  // cl-8.programme.dev FR-1 on design-2a (a rust ring on the teal bar is about 1.6:1); as Elbow's ed787ad.
  const css = read('site/assets/guide.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = [...css.matchAll(/([^{}]*)\{[^{}]*outline[^{}]*\}/g)].map((m) => m[1]).filter((x) => x.includes(':focus-visible'));
  assert.ok(sels.length >= 1);
  for (const sel of sels) for (const one of sel.split(/,(?![^(]*\))/)) assert.match(one.trim(), /:is\(header\.guide-head,main,\.family-credit\) :focus-visible$/, one);
});

test("the site's own menu is its entry in family.json, and every page's header carries it", () => {
  // cg-1 PR #4 (two navigation levels) with the hub's #4 (Site__Health 924e835): one menu, kept in step.
  const fam = JSON.parse(read('site/family/family.json'));
  const mine = fam.sites.find((s) => s.id === 'ankle');
  const local = JSON.parse(read('tools/local-menu.json'));
  assert.deepEqual(local, mine.menu);
  for (const p of all) {
    const h = read(p);
    const head = h.slice(h.indexOf('<header'), h.indexOf('</header>'));
    const nav = head.match(/<nav class="own local-links" aria-label="This site">([\s\S]*?)<\/nav>/);
    assert.ok(nav, p);
    const links = [...nav[1].matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((m) => [m[2], m[1]]);
    assert.deepEqual(links, local.links, p);
    assert.ok(head.includes(`<a class="clinic" href="${local.clinic[1]}">${local.clinic[0]} <span aria-hidden="true">↗</span></a>`), p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/local-nav.css">'), p);
  }
});
