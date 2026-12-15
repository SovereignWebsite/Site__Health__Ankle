// The health family (Site__Health 67e7ace overlay/files/family) and the strict CSP on every page.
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
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'";

test('the family files are byte for byte Site__Health 67e7ace', () => {
  assert.equal(sha('site/family/family.json'), 'daf623b050d113962516d4add271ee85baa9eb486aeeb431e8a71adcc073bc72');
  assert.equal(sha('site/family/health-family.mjs'), '282ad6929e2d03b08c6cc59c3ca73f3754983c30538f86d41ccc05c3f06b8fea');
  assert.equal(sha('site/family/health-family.css'), '1cb5441838fda3b3f477c35073f27d9e072e1cec8af9ec9bd91c3e369a5339f7');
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

test('the home page lists the family: live sites linked, the others named but not linked', () => {
  const h = read('site/index.html');
  const start = h.indexOf('<h2>Health family</h2>');
  assert.ok(start > 0);
  const sec = h.slice(start, h.indexOf('</ul>', start));
  for (const s of JSON.parse(read('site/family/family.json')).sites) {
    assert.ok(sec.includes(s.name), s.id);
    assert.equal(sec.includes(`href="${s.url}"`), s.live === true, s.id);
  }
});

test('every page has one strict CSP and no inline style, script or handler', () => {
  for (const p of all) {
    const h = read(p);
    const csp = [...h.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/g)].map((m) => m[1]);
    assert.equal((h.match(/http-equiv="Content-Security-Policy"/g) || []).length, 1, p);
    assert.deepEqual(csp, [CSP], p); // the whole value, so a weakened directive anywhere fails (gen 8 SH-1, via Shoulder)
    assert.ok(!/<style[\s>]/.test(h) && !/\sstyle="/.test(h) && !/\son[a-z]+="/.test(h), p);
    for (const m of h.matchAll(/<script\b([^>]*)>/g)) assert.match(m[1], /\ssrc="/, p);
  }
});
