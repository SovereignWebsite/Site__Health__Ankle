// The ankle viewer's joint maths (site/assets/ankle-rig.mjs) on the real atlas bones and rig (review AK-1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lowest, pivots, groupOf, posePoint, rotateAbout, axesOf, TIBIA, FIBULA, UNIT } from '../site/assets/ankle-rig.mjs';

const root = new URL('..', import.meta.url).pathname;
const foot = JSON.parse(readFileSync(join(root, 'site/assets/models/foot.json'), 'utf8'));
const rig = JSON.parse(readFileSync(join(root, 'site/assets/models/rig.json'), 'utf8'));
const piv = pivots(foot, rig), axes = axesOf(rig);
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
// The most anterior point of a bone (a metatarsal head, a toe tip), in metres.
const front = (key) => { const v = foot[key].xyz; let j = 0; for (let i = 3; i < v.length; i += 3) if (v[i + 2] > v[j + 2]) j = i; return [v[j] * UNIT, v[j + 1] * UNIT, v[j + 2] * UNIT]; };
const bodyOf = (key) => foot[key].body;

test('every bone is in a group, and the groups match the rig bodies', () => {
  assert.equal(groupOf('tibia_l'), 'shin'); assert.equal(groupOf('talus_l'), 'ankle');
  assert.equal(groupOf('calcn_l'), 'heel'); assert.equal(groupOf('toes_l'), 'heel');
  assert.equal(foot[TIBIA].body, 'tibia_l'); assert.equal(foot[FIBULA].body, 'tibia_l');
  assert.equal(foot.FJ3280.body, 'talus_l');
  assert.equal(Object.keys(foot).length, 30);
});

test('the ankle pivot matches the rig: malleoli tips as far apart, and the same axis direction', () => {
  const tib = lowest(foot, TIBIA), fib = lowest(foot, FIBULA);
  const l = rig.landmarks;
  assert.ok(Math.abs(dist(tib, fib) - dist(l.medial_malleolus_tip, l.lateral_malleolus_tip)) < 0.002, 'within 2 mm');
  const atlasAxis = tib.map((v, i) => v - fib[i]), n = Math.hypot(...atlasAxis);
  const cos = atlasAxis.reduce((s, v, i) => s + (v / n) * axes[0][i], 0);
  assert.ok(Math.acos(Math.min(1, cos)) * 180 / Math.PI < 2, 'axis within 2 degrees');
  assert.ok(dist(piv.ankle, tib.map((v, i) => (v + fib[i]) / 2)) < 1e-12);
  const off = piv.subtalar.map((v, i) => v - piv.ankle[i]), want = rig.joints[1].centre.map((v, i) => v - rig.joints[0].centre[i]);
  assert.ok(dist(off, want) < 1e-12, 'subtalar keeps the rig offset');
});

test('zero is the scan pose: nothing moves at 0 and 0', () => {
  for (const key of ['FJ3280', 'FJ3256', 'FJ3241', 'FJ3182']) {
    const p = front(key);
    assert.ok(dist(posePoint(p, bodyOf(key), piv, axes, 0, 0), p) < 1e-12, key);
  }
});

test('dorsiflexion raises the toes; the shin never moves', () => {
  const toe = front('FJ3182');
  const up = posePoint(toe, bodyOf('FJ3182'), piv, axes, 20, 0);
  assert.ok(up[1] - toe[1] > 0.02, `toe rises ${(up[1] - toe[1]) * 1000} mm`);
  const down = posePoint(toe, bodyOf('FJ3182'), piv, axes, -30, 0);
  assert.ok(down[1] < toe[1]);
  const shin = lowest(foot, TIBIA);
  assert.deepEqual(posePoint(shin, 'tibia_l', piv, axes, 20, 25), shin);
});

test('inversion turns the sole medially (-X on the left): the first metatarsal head rises against the fifth', () => {
  const m1 = front('FJ3241'), m5 = front('FJ3253');
  const p1 = posePoint(m1, 'calcn_l', piv, axes, 0, 25), p5 = posePoint(m5, 'calcn_l', piv, axes, 0, 25);
  assert.ok((p1[1] - m1[1]) - (p5[1] - m5[1]) > 0.005);
  const sole = rotateAbout([0, -1, 0], [0, 0, 0], axes[1], 25);
  assert.ok(sole[0] < 0, 'the sole normal turns to -X');
  const talus = front('FJ3280');
  assert.ok(dist(posePoint(talus, 'talus_l', piv, axes, 0, 25), talus) < 1e-12, 'the talus does not turn at the subtalar joint');
});

test('the order is the subtalar turn inside the ankle turn, and the other order differs', () => {
  const toe = front('FJ3182');
  const got = posePoint(toe, 'toes_l', piv, axes, 20, 25);
  const inner = rotateAbout(rotateAbout(toe, piv.subtalar, axes[1], 25), piv.ankle, axes[0], 20);
  assert.ok(dist(got, inner) < 1e-12);
  const other = rotateAbout(rotateAbout(toe, piv.ankle, axes[0], 20), piv.subtalar, axes[1], 25);
  assert.ok(dist(got, other) > 0.005, 'the reverse order lands elsewhere');
});

// Review AK-5: the page's own wiring, run with the same vendored three.js the page uses.
import * as T from '../site/assets/vendor/three/0.180.0/three.module.min.js';
import { buildJoints, applyPose } from '../site/assets/ankle-rig.mjs';

const world = (obj) => { obj.updateWorldMatrix(true, false); return obj.getWorldPosition(new T.Vector3()).toArray(); };
function scenePoint(key, ankleDeg, subtalarDeg) {
  const scene = new T.Scene(), joints = buildJoints(T, scene, piv);
  const bone = joints.attach(new T.Object3D(), bodyOf(key)); // stands in for the bone's mesh
  const probe = new T.Object3D(); probe.position.set(...front(key)); bone.add(probe);
  applyPose(T, joints, axes, ankleDeg, subtalarDeg);
  return world(probe);
}

test('AK-5: the scene graph poses each bone exactly as posePoint does', () => {
  for (const key of ['FJ3282', 'FJ3280', 'FJ3256', 'FJ3241', 'FJ3253', 'FJ3182']) {
    for (const [a, s] of [[0, 0], [20, 0], [-40, 0], [0, 25], [0, -15], [20, 25], [-30, 30]]) {
      const got = scenePoint(key, a, s), want = posePoint(front(key), bodyOf(key), piv, axes, a, s);
      assert.ok(dist(got, want) < 1e-6, `${key} at ${a}, ${s}: ${dist(got, want)}`);
    }
  }
});

test('AK-5: the page drives applyPose with the ankle slider first and the subtalar slider second', () => {
  const js = readFileSync(join(root, 'site/assets/ankle.mjs'), 'utf8');
  const page = readFileSync(join(root, 'site/index.html'), 'utf8');
  assert.match(js, /const inputs=\[\$\('bend'\),\$\('roll'\)\]/);
  assert.match(js, /applyPose\(T,joints,axes,inputs\[0\]\.valueAsNumber,inputs\[1\]\.valueAsNumber\)/);
  assert.match(js, /joints\.attach\(mesh,bone\.body\)/);
  assert.match(page, /<label for="bend">Plantar flexion to dorsiflexion<\/label>/);
  assert.match(page, /<label for="roll">Eversion to inversion<\/label>/);
});
