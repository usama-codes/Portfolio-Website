import {
  CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, Shape, SphereGeometry, TorusGeometry, Vector2, BoxGeometry,
} from 'three';

// Turned profiles, as [radius, height] pairs from the foot up. One square is 1 unit wide.
const foot = (r) => [[0, 0], [r, 0], [r, 0.05], [r * 0.97, 0.09], [r * 0.82, 0.12], [r * 0.86, 0.16], [r * 0.7, 0.22]];
const PROFILES = {
  p: [...foot(0.29), [0.15, 0.32], [0.1, 0.46], [0.1, 0.5], [0.18, 0.53], [0.18, 0.56], [0.09, 0.59]],
  r: [...foot(0.34), [0.22, 0.34], [0.19, 0.6], [0.19, 0.66], [0.27, 0.71], [0.27, 0.92], [0.2, 0.92], [0.2, 0.84], [0, 0.84]],
  n: [...foot(0.34), [0.27, 0.27], [0.27, 0.3], [0, 0.3]],
  b: [...foot(0.33), [0.17, 0.38], [0.11, 0.66], [0.11, 0.7], [0.21, 0.74], [0.21, 0.77], [0.1, 0.8], [0.15, 0.86], [0.17, 0.95], [0.12, 1.07], [0.03, 1.16], [0, 1.16]],
  q: [...foot(0.37), [0.2, 0.42], [0.12, 0.86], [0.12, 0.92], [0.24, 0.96], [0.24, 1.0], [0.12, 1.04], [0.15, 1.14], [0.24, 1.32], [0.2, 1.33], [0.12, 1.3], [0, 1.3]],
  k: [...foot(0.38), [0.21, 0.44], [0.13, 0.94], [0.13, 1.0], [0.26, 1.04], [0.26, 1.08], [0.13, 1.12], [0.16, 1.24], [0.22, 1.4], [0.12, 1.46], [0, 1.48]],
};

function knightHead() {
  const s = new Shape();
  s.moveTo(-0.2, 0);
  s.bezierCurveTo(-0.27, 0.24, -0.25, 0.5, -0.06, 0.68); // back of the neck
  s.lineTo(-0.03, 0.8); // ear
  s.lineTo(0.05, 0.7);
  s.bezierCurveTo(0.16, 0.66, 0.24, 0.55, 0.36, 0.4); // brow and nose
  s.bezierCurveTo(0.4, 0.34, 0.37, 0.27, 0.3, 0.27); // muzzle
  s.bezierCurveTo(0.24, 0.27, 0.2, 0.33, 0.1, 0.34); // jaw
  s.bezierCurveTo(0.06, 0.28, 0.2, 0.2, 0.21, 0); // chest
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.045, bevelSegments: 5, curveSegments: 18 });
  g.translate(0, 0.32, -0.065);
  return g;
}

const cache = {};
const once = (key, make) => (cache[key] ??= make());

export function makePiece(type, material) {
  const g = new Group();
  const add = (geometry, y = 0) => {
    const m = new Mesh(geometry, material);
    m.position.y = y;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  add(once(type, () => new LatheGeometry(PROFILES[type].map(([x, y]) => new Vector2(x, y)), 48)));
  if (type === 'p') add(once('p1', () => new SphereGeometry(0.17, 32, 20)), 0.72);
  if (type === 'b') add(once('b1', () => new SphereGeometry(0.045, 16, 12)), 1.19);
  if (type === 'n') add(once('n1', knightHead));
  if (type === 'q') {
    add(once('q1', () => new SphereGeometry(0.07, 20, 14)), 1.4);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const m = add(once('q2', () => new SphereGeometry(0.038, 12, 8)), 1.34);
      m.position.x = Math.cos(a) * 0.215;
      m.position.z = Math.sin(a) * 0.215;
    }
  }
  if (type === 'k') {
    add(once('k1', () => new BoxGeometry(0.055, 0.22, 0.055)), 1.58);
    add(once('k2', () => new BoxGeometry(0.16, 0.055, 0.055)), 1.61);
  }
  if (type === 'r') {
    // Crenellations: dark gaps would need boolean cuts, so raise the merlons instead.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const m = add(once('r1', () => new CylinderGeometry(0.045, 0.05, 0.08, 10)), 0.95);
      m.position.x = Math.cos(a) * 0.232;
      m.position.z = Math.sin(a) * 0.232;
    }
  }
  if (type === 'k' || type === 'q') add(once('ring', () => new TorusGeometry(0.15, 0.025, 10, 40)), 0.9).rotation.x = Math.PI / 2;
  return g;
}
