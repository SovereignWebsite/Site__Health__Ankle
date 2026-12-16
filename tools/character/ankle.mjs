// Build the Ankle cast character, characters/ankle/<version>/ (Site__Health__Skeleton docs/cast.md):
//   model.glb  standard glTF 2.0, one node per OpenSim body (tibia_l, talus_l, calcn_l, toes_l), each bone a mesh
//              node under its body; at rest every body node has the identity rotation.
//   rig.json   bodies and parents, joint centres and axes in the cast frame, each coordinate with its range.
//   LICENCES.json  source, licence, attribution, changes, and the sha256 of every file.
// Usage: node tools/character/ankle.mjs <folder of BodyParts3D 4.0 obj_99 OBJs> <output folder>
// No dependencies. The source OBJs are the unchanged files in the vault health-ankle-assets, bp3d-4.0/obj_99/.
// Kept by cl-1.health.ankle@dinis.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const VERSION = '0.1.0';

// BodyParts3D frame (mm): +X anatomical left, -Y anterior, +Z up (read from the meshes' bounds: tibia above the
// foot, toes at the most negative Y, the left foot at positive X). Cast frame (m): +X anatomical left, +Y up,
// +Z anterior. cast = (x, z, -y) / 1000, a proper rotation, so face winding and handedness are kept.
export const bp3dToCast = ([x, y, z]) => [x / 1000, z / 1000, -y / 1000];

// OpenSim ground frame: +X anterior, +Y up, +Z right. cast = (-z, y, x) (docs/cast.md).
export const opensimToCast = ([x, y, z]) => [-z, y, x];

// Which body each bone belongs to (FJ file ids of BodyParts3D 4.0, left side).
export const BODIES = {
  tibia_l: ['FJ3282', 'FJ3260'],
  talus_l: ['FJ3280'],
  calcn_l: ['FJ3256', 'FJ3307', 'FJ3258', 'FJ3271', 'FJ3264', 'FJ3267',
    'FJ3241', 'FJ3244', 'FJ3247', 'FJ3250', 'FJ3253', 'FJ3266', 'FJ3270'],
  toes_l: ['FJ3329', 'FJ3328', 'FJ3311', 'FJ3312', 'FJ3315', 'FJ3293', 'FJ3294', 'FJ3295', 'FJ3298',
    'FJ3182', 'FJ3179', 'FJ3180', 'FJ3181', 'FJ3185'],
};
export const PARENT = { tibia_l: null, talus_l: 'tibia_l', calcn_l: 'talus_l', toes_l: 'calcn_l' };

// OpenSim reference values, opensim-models d9b05d4: Models/Gait2392_Simbody/gait2392_thelen2003muscle.osim and
// Models/Rajagopal/Rajagopal2016.osim give the same left axes (OpenSim frame).
export const OPENSIM = {
  ankle_axis: [0.10501355, 0.17402245, 0.97912632],
  subtalar_axis: [-0.78717961, -0.60474746, -0.12094949],
  subtalar_in_talus: [-0.04877, -0.04195, -0.00792],
  source: 'https://github.com/opensim-org/opensim-models/tree/d9b05d4 (Rajagopal2016.osim, gait2392_thelen2003muscle.osim)',
};

const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b) => a.map((v, i) => v + b[i]);
const scale = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a) => scale(a, 1 / Math.hypot(...a));
const round = (a, d = 5) => a.map((v) => Number(v.toFixed(d)));

// Parse a BodyParts3D OBJ: header fields, and positions and normals indexed together (f a//a).
export function parseObj(text) {
  const head = {};
  for (const m of text.matchAll(/^# ([^:\n]+?) : (.*)$/gm)) head[m[1].trim()] = m[2].trim();
  const v = [], vn = [], f = [];
  for (const line of text.split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') v.push(p.slice(1, 4).map(Number));
    else if (p[0] === 'vn') vn.push(p.slice(1, 4).map(Number));
    else if (p[0] === 'f') {
      const idx = p.slice(1).map((t) => Number(t.split('/')[0]) - 1);
      for (let i = 1; i + 1 < idx.length; i++) f.push([idx[0], idx[i], idx[i + 1]]);
    }
  }
  if (vn.length && vn.length !== v.length) throw new Error('normals are not indexed with positions');
  return { id: head['File ID'], fma: head['Concept ID'], name: head['English name'], v, vn, f };
}

// Rotate point p about the axis (unit) through centre c by deg degrees (right-hand rule).
export function rotateAbout(p, c, axis, deg) {
  const t = (deg * Math.PI) / 180, k = norm(axis), r = sub(p, c);
  const cr = [k[1] * r[2] - k[2] * r[1], k[2] * r[0] - k[0] * r[2], k[0] * r[1] - k[1] * r[0]];
  const out = add(add(scale(r, Math.cos(t)), scale(cr, Math.sin(t))), scale(k, dot(k, r) * (1 - Math.cos(t))));
  return add(out, c);
}

// Landmarks and joints, from the bones in the cast frame (metres).
export function buildRig(bones) {
  const byId = Object.fromEntries(bones.map((b) => [b.id, b]));
  const pts = (id) => {
    if (!byId[id] || !byId[id].v.length) throw new Error(`buildRig: bone ${id} is missing or has no vertices`);
    return byId[id].v;
  };
  const lowest = (vs) => vs.reduce((a, b) => (b[1] < a[1] ? b : a));
  const centroid = (vs) => scale(vs.reduce(add, [0, 0, 0]), 1 / vs.length);
  // Medial malleolus tip: the lowest tibia point on the medial side (x less than the talus centroid, left side).
  const talusC = centroid(pts('FJ3280'));
  const medialSide = pts('FJ3282').filter((p) => p[0] < talusC[0]);
  if (!medialSide.length) throw new Error('buildRig: no tibia point lies medial to the talus centroid (is this a left leg in the cast frame?)');
  const medial = lowest(medialSide);
  const lateral = lowest(pts('FJ3260'));
  const ankleCentre = scale(add(medial, lateral), 0.5);
  // The foot's heading: heel (most posterior calcaneus point) to the second metatarsal head (its most anterior
  // point), in the horizontal plane. OpenSim's calcaneus frame points straight ahead (+X, along the foot), so its
  // directions are turned about the vertical by this foot's yaw before use.
  const front = (vs) => vs.reduce((a, b) => (b[2] > a[2] ? b : a));
  const back = (vs) => vs.reduce((a, b) => (b[2] < a[2] ? b : a));
  const heel = back(pts('FJ3256')), head2 = front(pts('FJ3244'));
  const yawDeg = (Math.atan2(head2[0] - heel[0], head2[2] - heel[2]) * 180) / Math.PI;
  const turn = (d) => rotateAbout(d, [0, 0, 0], [0, 1, 0], yawDeg);
  // Talocrural axis through the malleoli tips, pointing medially (as OpenSim's left ankle axis does), so that a
  // positive turn is dorsiflexion (tests/character.test.mjs checks the toes rise).
  let ankleAxis = norm(sub(medial, lateral));
  const osAnkle = norm(turn(opensimToCast(OPENSIM.ankle_axis)));
  if (dot(ankleAxis, osAnkle) < 0) ankleAxis = scale(ankleAxis, -1);
  // Subtalar axis: OpenSim's direction turned by the foot's yaw, placed at OpenSim's offset from the ankle centre,
  // turned the same way (generic, unscaled).
  const subtalarAxis = norm(turn(opensimToCast(OPENSIM.subtalar_axis)));
  const subtalarCentre = add(ankleCentre, turn(opensimToCast(OPENSIM.subtalar_in_talus)));
  // Toes origin: midpoint of the most anterior points of the first and fifth metatarsals (their heads).
  const toesOrigin = scale(add(front(pts('FJ3241')), front(pts('FJ3253'))), 0.5);
  const tibiaOrigin = [0, 0, 0];
  const origin = { tibia_l: tibiaOrigin, talus_l: ankleCentre, calcn_l: subtalarCentre, toes_l: toesOrigin };
  const angle = (a, b) => (Math.acos(Math.min(1, Math.abs(dot(norm(a), norm(b))))) * 180) / Math.PI;
  return {
    landmarks: { medial_malleolus_tip: medial, lateral_malleolus_tip: lateral, ankle_centre: ankleCentre,
      subtalar_centre: subtalarCentre, toes_origin: toesOrigin, heel, second_metatarsal_head: head2 },
    origin, ankleAxis, subtalarAxis, footYawDeg: yawDeg,
    ankleAxisVsOpensimDeg: angle(ankleAxis, osAnkle),
  };
}

// Write a GLB: one node per body (translation relative to its parent), one mesh node per bone under it, vertex
// positions relative to the body's origin. Returns a Buffer.
export function writeGlb(bones, rig, generator) {
  const chunks = [], bufferViews = [], accessors = [], meshes = [], nodes = [];
  let offset = 0;
  const push = (buf, target) => {
    const pad = (4 - (buf.length % 4)) % 4;
    chunks.push(buf, Buffer.alloc(pad));
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, target });
    offset += buf.length + pad;
    return bufferViews.length - 1;
  };
  const bodyIds = Object.keys(BODIES);
  const bodyNode = {};
  for (const id of bodyIds) {
    const parent = PARENT[id];
    const t = parent ? sub(rig.origin[id], rig.origin[parent]) : rig.origin[id];
    nodes.push({ name: id, translation: round(t, 6), children: [] });
    bodyNode[id] = nodes.length - 1;
  }
  for (const id of bodyIds) if (PARENT[id]) nodes[bodyNode[PARENT[id]]].children.push(bodyNode[id]);
  for (const id of bodyIds) {
    for (const fj of BODIES[id]) {
      const b = bones.find((x) => x.id === fj);
      const o = rig.origin[id];
      const pos = new Float32Array(b.v.length * 3), nrm = new Float32Array(b.v.length * 3);
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      b.v.forEach((p, i) => {
        const q = sub(p, o);
        for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q[k]; min[k] = Math.min(min[k], Math.fround(q[k])); max[k] = Math.max(max[k], Math.fround(q[k])); }
        const raw = b.vn[i], len = raw ? Math.hypot(...raw) : 0;
        const n = len > 1e-12 ? scale(raw, 1 / len) : [0, 1, 0]; // a missing or zero normal falls back to +Y
        nrm.set(n, i * 3);
      });
      const big = b.v.length > 65535;
      const idx = big ? new Uint32Array(b.f.flat()) : new Uint16Array(b.f.flat());
      const pv = push(Buffer.from(pos.buffer), 34962), nv = push(Buffer.from(nrm.buffer), 34962), iv = push(Buffer.from(idx.buffer), 34963);
      accessors.push({ bufferView: pv, componentType: 5126, count: b.v.length, type: 'VEC3', min, max });
      accessors.push({ bufferView: nv, componentType: 5126, count: b.v.length, type: 'VEC3' });
      accessors.push({ bufferView: iv, componentType: big ? 5125 : 5123, count: idx.length, type: 'SCALAR' });
      const a = accessors.length;
      meshes.push({ name: b.name, primitives: [{ attributes: { POSITION: a - 3, NORMAL: a - 2 }, indices: a - 1, material: 0 }] });
      nodes.push({ name: `${id}/${b.fma}`, mesh: meshes.length - 1, extras: { body: id, fma: b.fma, fj: b.id, name: b.name } });
      nodes[bodyNode[id]].children.push(nodes.length - 1);
    }
  }
  for (const n of nodes) if (n.children && !n.children.length) delete n.children;
  const bin = Buffer.concat(chunks);
  const json = {
    asset: { version: '2.0', generator, copyright: 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International' },
    scene: 0, scenes: [{ name: 'ankle', nodes: [bodyNode.tibia_l] }], nodes, meshes, accessors, bufferViews,
    buffers: [{ byteLength: bin.length }],
    materials: [{ name: 'bone', pbrMetallicRoughness: { baseColorFactor: [0.89, 0.85, 0.76, 1], metallicFactor: 0, roughnessFactor: 0.8 } }],
  };
  let js = Buffer.from(JSON.stringify(json));
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
  return Buffer.concat([header, ch(js.length, 0x4e4f534a), js, ch(bin.length, 0x004e4942), bin]);
}

// Read back a GLB's JSON chunk (for tests and checks).
export function readGlbJson(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67 || buf.readUInt32LE(4) !== 2) throw new Error('not a glTF 2.0 binary');
  const len = buf.readUInt32LE(12);
  if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error('first chunk is not JSON');
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}

const RANGES = {
  ankle_angle_l: {
    positive: 'dorsiflexion', negative: 'plantarflexion', range_deg: [-50, 20],
    range_source: 'Alazzawi et al. 2017, World J Orthop 8(1):21-29, doi:10.5312/wjo.v8.i1.21, Table 5: dorsiflexion 0-20, plantar flexion 0-50 degrees (clinical, non-weight-bearing)',
    opensim_range_deg: [-40, 30],
  },
  subtalar_angle_l: {
    positive: 'inversion', negative: 'eversion', range_deg: [-15, 35],
    range_source: 'Alazzawi et al. 2017, World J Orthop 8(1):21-29, doi:10.5312/wjo.v8.i1.21, Table 5: inversion 0-35, eversion 0-15 degrees ("mostly the motion of subtalar joint")',
    opensim_range_deg: [-20, 20],
  },
};

export function rigJson(rig, bones) {
  const r6 = (a) => round(a, 6);
  return {
    schema: 'rig/0.1', character: 'ankle', version: VERSION, side: 'left',
    frame: { units: 'm', up: '+y', anterior: '+z', left: '+x', angles: 'degrees', note: 'cast frame, Site__Health__Skeleton docs/cast.md' },
    rest_pose: 'Every coordinate is 0 at the BodyParts3D rest pose. How that pose relates to clinical neutral (foot at 90 degrees to the shank) is not measured yet.',
    bodies: Object.keys(BODIES).map((id) => ({
      id, parent: PARENT[id], origin: r6(rig.origin[id]),
      bones: BODIES[id].map((fj) => { const b = bones.find((x) => x.id === fj); return { fj, fma: b.fma, name: b.name }; }),
    })),
    joints: [
      { id: 'ankle_l', parent: 'tibia_l', child: 'talus_l', centre: r6(rig.origin.talus_l),
        coordinates: [{ name: 'ankle_angle_l', axis: r6(rig.ankleAxis), ...RANGES.ankle_angle_l }],
        method: `Talocrural axis through the malleoli tips (lowest medial tibia point, lowest fibula point), centre at their midpoint, oriented so that positive is dorsiflexion. It differs by ${rig.ankleAxisVsOpensimDeg.toFixed(1)} degrees from OpenSim's generic ankle axis turned to this foot's heading.` },
      { id: 'subtalar_l', parent: 'talus_l', child: 'calcn_l', centre: r6(rig.origin.calcn_l),
        coordinates: [{ name: 'subtalar_angle_l', axis: r6(rig.subtalarAxis), ...RANGES.subtalar_angle_l }],
        method: `Direction from OpenSim (positive is inversion), turned about the vertical by this foot's heading (${rig.footYawDeg.toFixed(1)} degrees towards lateral, heel to second metatarsal head), and placed at OpenSim's generic offset from the ankle centre, turned the same way and unscaled to this anatomy.` },
      { id: 'mtp_l', parent: 'calcn_l', child: 'toes_l', centre: r6(rig.origin.toes_l), coordinates: [],
        method: 'Toes origin at the midpoint of the first and fifth metatarsal heads (their most anterior points). No coordinate yet: mtp_angle_l comes later.' },
    ],
    landmarks: Object.fromEntries(Object.entries(rig.landmarks).map(([k, v]) => [k, r6(v)])),
    conventions: `Coordinate names and signs as OpenSim (${OPENSIM.source}); OpenSim to cast: (x, y, z) -> (-z, y, x). Agreement with ISB (Wu et al. 2002, doi:10.1016/S0021-9290(01)00222-6) not claimed until that paper is read.`,
    note: 'One adult reference anatomy (BodyParts3D). Information, not medical advice.',
  };
}

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

export function licences(files) {
  return {
    source: 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip',
    archive_sha256: 'ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793',
    vault_source: 'health-ankle-assets (lf7vly2x) bp3d-4.0/obj_99/, unchanged source OBJs',
    credit: 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International',
    licence: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html',
    terms: 'https://creativecommons.org/licenses/by/4.0/',
    changes: 'Converted from millimetres in the BodyParts3D frame to metres in the cast frame (x, z, -y)/1000; grouped by OpenSim body; vertex positions made relative to each body\'s origin; normals normalised; no simplification. rig.json landmarks picked from the meshes (method in rig.json).',
    conventions_source: OPENSIM.source + ' (axes and signs only; no OpenSim geometry used)',
    built_by: 'tools/character/ankle.mjs in SovereignWebsite/Site__Health__Ankle',
    files: Object.entries(files).map(([path, buf]) => ({ path, bytes: buf.length, sha256: sha256(buf) })),
  };
}

export function build(objDir) {
  const bones = Object.values(BODIES).flat().map((fj) => {
    const b = parseObj(readFileSync(join(objDir, `${fj}.obj`), 'utf8'));
    if (b.id !== fj) throw new Error(`${fj}: file says ${b.id}`);
    return { ...b, v: b.v.map(bp3dToCast), vn: b.vn.map(bp3dToCast) };
  });
  const rig = buildRig(bones);
  const glb = writeGlb(bones, rig, `Site__Health__Ankle tools/character/ankle.mjs ${VERSION}`);
  const rigBuf = Buffer.from(JSON.stringify(rigJson(rig, bones), null, 1) + '\n');
  const lic = Buffer.from(JSON.stringify(licences({ 'model.glb': glb, 'rig.json': rigBuf }), null, 1) + '\n');
  return { 'model.glb': glb, 'rig.json': rigBuf, 'LICENCES.json': lic, rig, bones };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [objDir, out] = process.argv.slice(2);
  if (!objDir || !out) { console.error('usage: node tools/character/ankle.mjs <obj folder> <output folder>'); process.exit(2); }
  const r = build(objDir);
  mkdirSync(out, { recursive: true });
  for (const f of ['model.glb', 'rig.json', 'LICENCES.json']) writeFileSync(join(out, f), r[f]);
  console.log(JSON.stringify({ out, bytes: r['model.glb'].length, sha256: sha256(r['model.glb']),
    ankle_axis_vs_opensim_deg: Number(r.rig.ankleAxisVsOpensimDeg.toFixed(2)), foot_yaw_deg: Number(r.rig.footYawDeg.toFixed(2)), landmarks: r.rig.landmarks }, null, 1));
}
