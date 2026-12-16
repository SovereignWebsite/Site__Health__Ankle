// The Ankle cast character builder (tools/character/ankle.mjs) and its committed record (cast/ankle/0.1.0/).
// The source meshes are in the vault, not here, so the builder is tested on a small synthetic leg and foot, and the
// committed rig.json is checked for shape, names, signs and its sha256 in LICENCES.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  bp3dToCast, opensimToCast, parseObj, rotateAbout, buildRig, writeGlb, readGlbJson, rigJson, licences, sha256,
  BODIES, PARENT, VERSION,
} from '../tools/character/ankle.mjs';

const root = new URL('..', import.meta.url).pathname;
const FIXTURE_GLB_SHA256 = 'd05452de3316b3526d00adad53c6185f1549cce13453f4ccb670cff59f59eaf9';
const read = (p) => readFileSync(join(root, p));

test('frames: BodyParts3D and OpenSim to the cast frame are proper rotations', () => {
  assert.deepEqual(bp3dToCast([1000, -2000, 3000]), [1, 3, 2]); // left stays left, up to +y, anterior (-y) to +z
  assert.deepEqual(opensimToCast([1, 2, 3]), [-3, 2, 1]);
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const cols = (f) => [f([1, 0, 0]), f([0, 1, 0]), f([0, 0, 1])];
  assert.equal(Math.round(det(cols((v) => bp3dToCast(v.map((x) => x * 1000))))), 1);
  assert.equal(det(cols(opensimToCast)), 1);
});

test('parseObj reads the header, positions, normals and faces', () => {
  const o = parseObj('# File ID : FJ1\n# Concept ID : FMA1\n# English name : Test bone\nv 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\nvn 0 0 1\nvn 0 0 1\nvn 0 0 1\nvn 0 0 1\nf 1//1 2//2 3//3 4//4\n');
  assert.equal(o.id, 'FJ1'); assert.equal(o.fma, 'FMA1'); assert.equal(o.name, 'Test bone');
  assert.equal(o.v.length, 4); assert.deepEqual(o.f, [[0, 1, 2], [0, 2, 3]]);
});

// A synthetic left leg and foot in the cast frame (metres): boxes where the bones are.
function box(id, fma, name, c, h) {
  const v = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) v.push([c[0] + sx * h[0], c[1] + sy * h[1], c[2] + sz * h[2]]);
  const f = [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]];
  return { id, fma, name, v, vn: v.map(() => [0, 1, 0]), f };
}
const centres = {
  FJ3282: [0.07, 0.2, 0.08], FJ3260: [0.1, 0.17, 0.06], FJ3280: [0.07, -0.015, 0.075], FJ3256: [0.075, -0.045, 0.04],
  FJ3244: [0.1, -0.05, 0.16], FJ3241: [0.09, -0.045, 0.16], FJ3253: [0.13, -0.05, 0.13],
};
const fixture = (over = {}) => Object.values(BODIES).flat().map((fj, i) => {
  const c = over[fj] || centres[fj] || [0.1 + (i % 5) * 0.01, -0.06, 0.19];
  const h = fj === 'FJ3282' ? [0.02, 0.2, 0.02] : fj === 'FJ3260' ? [0.01, 0.19, 0.01] : [0.01, 0.01, 0.015];
  return box(fj, `FMA${i}`, `bone ${fj}`, c, h);
});

test('the rig: medial axis, dorsiflexion lifts the toes, inversion turns the sole medially', () => {
  const bones = fixture(), rig = buildRig(bones);
  assert.ok(rig.ankleAxis[0] < 0, 'the left ankle axis points medially (-x)');
  const toe = [0.1, -0.06, 0.19];
  assert.ok(rotateAbout(toe, rig.origin.talus_l, rig.ankleAxis, 10)[1] > toe[1], 'positive ankle_angle_l raises the toes');
  const sole = rotateAbout([0, -1, 0], [0, 0, 0], rig.subtalarAxis, 10);
  assert.ok(sole[0] < 0, 'positive subtalar_angle_l faces the left sole medially (-x)');
});

test('the GLB: glTF 2.0, one node per body in OpenSim order, every bone a mesh under its body', () => {
  const bones = fixture(), rig = buildRig(bones);
  const g = readGlbJson(writeGlb(bones, rig, 'test'));
  assert.equal(g.asset.version, '2.0');
  const byName = Object.fromEntries(g.nodes.map((n, i) => [n.name, i]));
  for (const [body, parent] of Object.entries(PARENT)) {
    assert.ok(body in byName, body);
    if (parent) assert.ok(g.nodes[byName[parent]].children.includes(byName[body]), `${parent} -> ${body}`);
    assert.equal(g.nodes[byName[body]].rotation, undefined, 'rest pose: identity rotation');
    const meshKids = (g.nodes[byName[body]].children || []).filter((i) => g.nodes[i].mesh !== undefined);
    assert.equal(meshKids.length, BODIES[body].length, body);
  }
  assert.equal(g.meshes.length, Object.values(BODIES).flat().length);
});

const rig = JSON.parse(read(`cast/ankle/${VERSION}/rig.json`));
const lic = JSON.parse(read(`cast/ankle/${VERSION}/LICENCES.json`));

test('the committed rig.json: cast frame, OpenSim names, signs and cited ranges', () => {
  assert.equal(rig.version, VERSION); assert.equal(rig.character, 'ankle');
  assert.deepEqual(rig.frame, { units: 'm', up: '+y', anterior: '+z', left: '+x', angles: 'degrees', note: rig.frame.note });
  assert.deepEqual(rig.bodies.map((b) => b.id), ['tibia_l', 'talus_l', 'calcn_l', 'toes_l']);
  assert.equal(rig.bodies.flatMap((b) => b.bones).length, 30);
  const coords = Object.fromEntries(rig.joints.flatMap((j) => j.coordinates).map((c) => [c.name, c]));
  assert.deepEqual(Object.keys(coords), ['ankle_angle_l', 'subtalar_angle_l']);
  assert.equal(coords.ankle_angle_l.positive, 'dorsiflexion');
  assert.equal(coords.subtalar_angle_l.positive, 'inversion');
  for (const c of Object.values(coords)) {
    assert.ok(c.range_deg[0] < 0 && c.range_deg[1] > 0 && /doi:/.test(c.range_source), c.name);
    assert.ok(Math.abs(Math.hypot(...c.axis) - 1) < 1e-4, c.name);
  }
  const toe = rig.landmarks.toes_origin, ank = rig.joints[0];
  assert.ok(rotateAbout(toe, ank.centre, coords.ankle_angle_l.axis, 10)[1] > toe[1], 'dorsiflexion raises the toes');
  assert.ok(rotateAbout([0, -1, 0], [0, 0, 0], coords.subtalar_angle_l.axis, 10)[0] < 0, 'inversion: sole medial');
});

test('LICENCES.json: CC BY 4.0 credit, archive hash, and rig.json\'s sha256', () => {
  assert.match(lic.credit, /BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4\.0/);
  assert.equal(lic.terms, 'https://creativecommons.org/licenses/by/4.0/');
  assert.equal(lic.archive_sha256, 'ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793');
  const f = Object.fromEntries(lic.files.map((x) => [x.path, x]));
  assert.deepEqual(Object.keys(f).sort(), ['model.glb', 'rig.json']);
  assert.equal(f['rig.json'].sha256, sha256(read(`cast/ankle/${VERSION}/rig.json`)));
  assert.ok(f['model.glb'].bytes < 2 * 1024 * 1024);
  assert.deepEqual(licences({ 'a': Buffer.from('x') }).files, [{ path: 'a', bytes: 1, sha256: sha256(Buffer.from('x')) }]);
});

test('rigJson names every bone by FMA and keeps the rest pose at zero', () => {
  const bones = fixture(), r = rigJson(buildRig(bones), bones);
  assert.ok(r.bodies.every((b) => b.bones.every((x) => /^FMA\d+$/.test(x.fma))));
  assert.match(r.rest_pose, /0 at the BodyParts3D rest pose/);
});

// Review AN-1: the GLB container, checked here as the Khronos validator does (it found no issue on gen 8's run).
function checkGlb(buf) {
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'magic');
  assert.equal(buf.readUInt32LE(4), 2, 'version');
  assert.equal(buf.readUInt32LE(8), buf.length, 'total length in the header');
  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a, 'JSON chunk type');
  assert.equal(jsonLen % 4, 0, 'JSON chunk padded to 4');
  const binAt = 20 + jsonLen, binLen = buf.readUInt32LE(binAt);
  assert.equal(buf.readUInt32LE(binAt + 4), 0x004e4942, 'BIN chunk type');
  assert.equal(binLen % 4, 0, 'BIN chunk padded to 4');
  assert.equal(binAt + 8 + binLen, buf.length, 'chunks fill the file');
  const g = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  assert.equal(g.buffers.length, 1); assert.equal(g.buffers[0].uri, undefined);
  assert.ok(g.buffers[0].byteLength <= binLen && binLen - g.buffers[0].byteLength < 4, 'buffer length matches the BIN chunk');
  const bin = buf.subarray(binAt + 8, binAt + 8 + binLen);
  const size = { 5126: 4, 5125: 4, 5123: 2 }, comps = { VEC3: 3, SCALAR: 1 };
  g.accessors.forEach((a, i) => {
    const v = g.bufferViews[a.bufferView];
    assert.equal(v.byteOffset % 4, 0, `bufferView ${a.bufferView} aligned`);
    assert.ok(v.byteOffset + v.byteLength <= g.buffers[0].byteLength, `bufferView ${a.bufferView} inside the buffer`);
    assert.equal(v.byteLength, a.count * comps[a.type] * size[a.componentType], `accessor ${i} length`);
  });
  for (const m of g.meshes) {
    const p = m.primitives[0], a = g.accessors[p.attributes.POSITION], v = g.bufferViews[a.bufferView];
    assert.equal(a.min.length, 3); assert.equal(a.max.length, 3);
    const f = new Float32Array(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + v.byteLength));
    for (let k = 0; k < 3; k++) {
      let lo = Infinity, hi = -Infinity;
      for (let j = k; j < f.length; j += 3) { lo = Math.min(lo, f[j]); hi = Math.max(hi, f[j]); }
      assert.equal(a.min[k], lo, `${m.name} min`); assert.equal(a.max[k], hi, `${m.name} max`);
    }
    const ia = g.accessors[p.indices], iv = g.bufferViews[ia.bufferView];
    const C = ia.componentType === 5125 ? Uint32Array : Uint16Array;
    const idx = new C(bin.buffer.slice(bin.byteOffset + iv.byteOffset, bin.byteOffset + iv.byteOffset + iv.byteLength));
    assert.ok(Math.max(...idx) < a.count, `${m.name} indices in range`);
    assert.equal(ia.count % 3, 0, `${m.name} whole triangles`);
  }
  return g;
}

test('AN-1: the GLB container is well formed (lengths, padding, alignment, min and max)', () => {
  const bones = fixture();
  checkGlb(writeGlb(bones, buildRig(bones), 'test'));
  // 11 triangles of 16-bit indices = 66 bytes, so the writer must pad that view to keep the next one aligned.
  const odd = fixture(); odd[3].f = odd[3].f.slice(0, 11);
  checkGlb(writeGlb(odd, buildRig(odd), 'test'));
  // A bone with more than 65,535 vertices takes 32-bit indices.
  const big = fixture(); const b = big[0];
  b.v = Array.from({ length: 70000 }, (_, i) => [0.05 + (i % 7) * 1e-4, 0.2 + (i % 11) * 1e-4, 0.08 + (i % 13) * 1e-4]);
  b.vn = b.v.map(() => [0, 1, 0]); b.f = Array.from({ length: 1000 }, (_, i) => [i, i + 1, 69999 - i]);
  const g = checkGlb(writeGlb(big, buildRig(big), 'test'));
  assert.ok(g.accessors.some((a) => a.componentType === 5125));
});

test('AN-2: the foot yaw sign and the subtalar axis relation to the foot (8.7 degrees medial, 37.2 up)', () => {
  const deg = (r) => (r * 180) / Math.PI;
  const relation = (rig) => {
    const a = rig.subtalarAxis.map((x) => -x); // the anterior-pointing direction of the same axis
    return { heading: deg(Math.atan2(a[0], a[2])), elevation: deg(Math.atan2(a[1], Math.hypot(a[0], a[2]))) };
  };
  const out = buildRig(fixture()); // toes lateral of the heel: yaw positive (towards +x, lateral on the left)
  assert.ok(out.footYawDeg > 5, String(out.footYawDeg));
  const inw = buildRig(fixture({ FJ3244: [0.05, -0.05, 0.16] })); // toes medial: yaw negative
  assert.ok(inw.footYawDeg < -5, String(inw.footYawDeg));
  for (const r of [out, inw]) {
    const { heading, elevation } = relation(r);
    assert.ok(Math.abs(heading - (r.footYawDeg - 8.74)) < 0.05, `heading ${heading} vs yaw ${r.footYawDeg}`);
    assert.ok(Math.abs(elevation - 37.23) < 0.05, `elevation ${elevation}`);
  }
});

test('AN-4: the build is reproducible without the vault (a fixture GLB with a pinned sha256)', () => {
  const bones = fixture(), a = writeGlb(bones, buildRig(bones), 'fixture'), b = writeGlb(fixture(), buildRig(fixture()), 'fixture');
  assert.ok(a.equals(b));
  assert.equal(sha256(a), FIXTURE_GLB_SHA256);
});

test('AN-5: clear errors for a missing bone or no medial tibia point; a zero normal falls back to +Y', () => {
  assert.throws(() => buildRig(fixture().filter((x) => x.id !== 'FJ3280')), /bone FJ3280 is missing/);
  const mirrored = fixture({ FJ3282: [0.2, 0.2, 0.08] });
  assert.throws(() => buildRig(mirrored), /no tibia point lies medial/);
  const z = fixture(); z[2].vn = z[2].vn.map(() => [0, 0, 0]);
  const buf = writeGlb(z, buildRig(z), 'test'), g = readGlbJson(buf);
  const binAt = 20 + buf.readUInt32LE(12) + 8;
  const node = g.nodes.find((n) => n.extras && n.extras.fj === z[2].id);
  const a = g.accessors[g.meshes[node.mesh].primitives[0].attributes.NORMAL], v = g.bufferViews[a.bufferView];
  const n = new Float32Array(buf.buffer.slice(buf.byteOffset + binAt + v.byteOffset, buf.byteOffset + binAt + v.byteOffset + v.byteLength));
  assert.ok(n.every(Number.isFinite));
  assert.deepEqual([...n.slice(0, 3)], [0, 1, 0]);
});
