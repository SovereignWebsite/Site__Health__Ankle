// The ankle viewer's joint maths, kept free of three.js so it can be tested (review AK-1, cl-1.google.dev gen 8).
// foot.json holds the atlas bones (coordinates in units of 10 micrometres); rig.json is the Ankle character's rig
// (cast frame: metres, +Y up, +Z anterior, +X anatomical left). The atlas shares the cast orientation but not its
// origin, so the ankle pivot is refitted on the atlas and the subtalar pivot keeps the rig's offset from it.

export const UNIT = 0.00001; // foot.json coordinates to metres
export const TIBIA = 'FJ3282';
export const FIBULA = 'FJ3260';

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);

// The lowest vertex (least y) of one atlas bone, in metres.
export function lowest(foot, key) {
  const v = foot[key].xyz;
  let j = 0;
  for (let i = 3; i < v.length; i += 3) if (v[i + 1] < v[j + 1]) j = i;
  return [v[j] * UNIT, v[j + 1] * UNIT, v[j + 2] * UNIT];
}

// The two pivots on the atlas: the ankle at the midpoint of the lowest fibula and tibia points (the malleoli tips),
// the subtalar at the rig's offset from its own ankle centre.
export function pivots(foot, rig) {
  const ankle = lowest(foot, FIBULA).map((v, i) => (v + lowest(foot, TIBIA)[i]) / 2);
  const subtalar = add(ankle, sub(rig.joints[1].centre, rig.joints[0].centre));
  return { ankle, subtalar };
}

// Which moving group a bone belongs to: the shin stays still, the talus turns at the ankle, and the rest of the foot
// turns at the subtalar joint inside the ankle's turn.
export function groupOf(body) {
  return body === 'tibia_l' ? 'shin' : body === 'talus_l' ? 'ankle' : 'heel';
}

// Rotate p about the unit axis k through c by deg degrees (right-hand rule).
export function rotateAbout(p, c, k, deg) {
  const t = (deg * Math.PI) / 180, r = sub(p, c);
  const cr = [k[1] * r[2] - k[2] * r[1], k[2] * r[0] - k[0] * r[2], k[0] * r[1] - k[1] * r[0]];
  const d = k[0] * r[0] + k[1] * r[1] + k[2] * r[2];
  return add(c, r.map((v, i) => v * Math.cos(t) + cr[i] * Math.sin(t) + k[i] * d * (1 - Math.cos(t))));
}

// Where a point of a bone ends up for the two angles (degrees): the subtalar turn first, then the ankle turn, which is
// what nesting the heel group inside the ankle group gives in the viewer.
export function posePoint(p, body, piv, axes, ankleDeg, subtalarDeg) {
  const g = groupOf(body);
  if (g === 'shin') return p;
  const q = g === 'heel' ? rotateAbout(p, piv.subtalar, axes[1], subtalarDeg) : p;
  return rotateAbout(q, piv.ankle, axes[0], ankleDeg);
}

// The unit axes of ankle_angle_l and subtalar_angle_l from the rig.
export function axesOf(rig) {
  return rig.joints.slice(0, 2).map((j) => {
    const a = j.coordinates[0].axis, n = Math.hypot(...a);
    return a.map((v) => v / n);
  });
}
