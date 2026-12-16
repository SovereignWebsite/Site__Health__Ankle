// Visit counting (sg-obs v1.4.1 from SovereignWebsite/Site__Template__Observability f393b7a, byte for byte),
// live on Dinis's word, ~03:12:57Z 16 Dec 2026: "Go live as it is, it is fine since we are not capturing identifiable data
// and we will say it on our policy". Every page loads the config then the client, names the counting in its footer, and
// /policy/#counting says what a note holds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const sha = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');
const pages = (dir) => readdirSync(join(root, dir)).flatMap((n) => {
  const p = join(dir, n);
  return statSync(join(root, p)).isDirectory() ? pages(p) : n === 'index.html' ? [p] : [];
});
const config = () => { const ctx = { window: {} }; vm.runInNewContext(read('site/assets/obs/config.js'), ctx); return JSON.parse(JSON.stringify(ctx.window.SG_OBS_CONFIG)); };

test('sg-obs.js is v1.4.1 byte for byte', () => {
  assert.equal(sha('site/assets/obs/sg-obs.js'), '00243a8e32c03a6f9e3c2264c35f39f547a69ee61a736a99fd7fe4a01d454223');
});

test('the config counts only this site, sends only to dev.send.sgraph.ai, and keeps the stated limits', () => {
  const c = config();
  assert.equal(c.enabled, true);
  assert.equal(c.site, 'ankle.health.sovereignweb.site');
  assert.deepEqual(c.hosts, ['ankle.health.sovereignweb.site']);
  assert.equal(c.endpoint, 'https://dev.send.sgraph.ai');
  assert.equal(c.cap, 4);
  assert.equal(c.event_cap, 20);
  assert.equal(c.visitor, true);
  assert.equal(c.visitor_days, 30);
  assert.equal(c.pause_key, 'sg.obs.off');
  assert.equal(c.about_url, '/policy/#counting');
  assert.equal(c.privacy_url, '/policy/');
  assert.match(c.recipient.encrypt, /^-----BEGIN PUBLIC KEY-----\n/);
  assert.ok(!/PRIVATE/.test(read('site/assets/obs/config.js')));
});

test('every page loads the config, then the client, and names the counting in its footer', () => {
  const all = pages('site');
  assert.ok(all.length >= 6);
  for (const p of all) {
    const h = read(p);
    const a = h.indexOf('<script defer src="/assets/obs/config.js"></script>');
    const b = h.indexOf('<script defer src="/assets/obs/sg-obs.js"></script>');
    assert.ok(a > 0 && b > a, p);
    const f = h.slice(h.indexOf('<footer>'));
    assert.ok(f.includes('<a href="/policy/#counting">how</a>') && f.includes('<span data-sg-obs-panel></span>'), p);
  }
});

test('/policy/#counting says what is counted, and no page still claims "no tracking"', () => {
  const h = read('site/policy/index.html');
  const s = h.slice(h.indexOf('<h2 id="counting">'), h.indexOf('<footer>'));
  for (const w of ['sg.obs.vid', 'sg.obs.off', 'used only to count visits', 'no name, email address, answer or rating', 'Pause', 'Do Not Track', 'dev.send.sgraph.ai', 'after 30 days', 'utm_campaign', 'utm_source'])
    assert.ok(s.includes(w), w);
  // Every published text file, not only the pages (cl-8.programme.dev AN-R1: site/llms.txt).
  const texts = (dir) => readdirSync(join(root, dir)).flatMap((n) => { const p = join(dir, n); return statSync(join(root, p)).isDirectory() ? texts(p) : /\.(html|txt|md|json)$/.test(n) ? [p] : []; });
  for (const p of texts('site')) assert.ok(!/no tracking(?! beyond the visit counting)/i.test(read(p)), p);
});

test('every query key sg-obs.js reads is named on /policy/#counting', () => {
  // After Site__Health__Shoulder tests/obs.test.mjs (0221e6f), suggested by cl-8.programme.dev.
  const keys = [...read('site/assets/obs/sg-obs.js').matchAll(/\.get\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(keys.length >= 3, keys.join());
  const h = read('site/policy/index.html');
  const s = h.slice(h.indexOf('<h2 id="counting">'), h.indexOf('<footer>'));
  for (const k of new Set(keys)) assert.ok(s.includes(`<code>${k === 'via' ? '?via=' : k}</code>`), k);
});
