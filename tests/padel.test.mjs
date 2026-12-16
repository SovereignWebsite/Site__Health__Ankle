// The padel study (cg-1 PR #3): hand-set cues on the ankle rig. Its label, and no Simulation source (cl-8.health.simulation,
// 16 Dec 2026 19:03Z: it uses no Simulation data, so it must not link to or name H3 or Simulation as a source).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');

test('/padel/ says its cues are set by hand, not measured or simulated, and is not advice', () => {
  const h = read('site/padel/index.html');
  assert.ok(h.includes('Illustrative cues set by hand, not measured or simulated.'));
  assert.ok(h.includes('not advice'));
});

test('/padel/ names no Simulation run or result as a source', () => {
  const h = read('site/padel/index.html');
  const main = h.slice(h.indexOf('<main id="main" class="padel">'), h.indexOf('<footer>'));
  assert.doesNotMatch(main, /simulation\.health\.sovereignweb\.site|\bH3\b|Tier B/i);
  for (const f of ['site/padel/main.mjs', 'site/padel/timeline.mjs', 'site/padel/LICENCES.json'])
    assert.doesNotMatch(read(f), /simulation\.health\.sovereignweb\.site|\bh3\b|tier.?b/i, f);
});

test('/padel/ plays only a file chosen on this device: no audio in the repository, no remote media', () => {
  const h = read('site/padel/index.html');
  assert.match(h, /<input id="file" type="file" accept="audio\/\*">/);
  assert.doesNotMatch(h, /<audio[^>]+src=|\.mp3"/);
});

test('the /padel/ canvas is an image with a descriptive label (cl-8.programme.dev AP-R1)', () => {
  assert.match(read('site/padel/index.html'), /<canvas id="stage" role="img" aria-label="[^"]{30,}"><\/canvas>/);
});
