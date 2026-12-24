import {
  CatmullRomCurve3, DirectionalLight, Group, HemisphereLight, InstancedMesh, MathUtils, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, Object3D, PCFSoftShadowMap, PlaneGeometry, ShadowMaterial, TubeGeometry, Vector3,
} from 'three';
import { createStage } from './stage';
import { makePiece } from './pieces';

// Paul Morphy against the Duke of Brunswick and Count Isouard, Paris Opera, 1858.
const GAME = `e2e4 e4|e7e5 e5|g1f3 Nf3|d7d6 d6|d2d4 d4|c8g4 Bg4|d4e5 dxe5|g4f3 Bxf3|d1f3 Qxf3|d6e5 dxe5|f1c4 Bc4|g8f6 Nf6|f3b3 Qb3|d8e7 Qe7|b1c3 Nc3|c7c6 c6|c1g5 Bg5|b7b5 b5|c3b5 Nxb5|c6b5 cxb5|c4b5 Bxb5+|b8d7 Nbd7|e1c1 O-O-O a1d1|a8d8 Rd8|d1d7 Rxd7|d8d7 Rxd7|h1d1 Rd1|e7e6 Qe6|b5d7 Bxd7+|f6d7 Nxd7|b3b8 Qb8+|d7b8 Nxb8|d1d8 Rd8#`
  .split('|')
  .map((m, i) => {
    const [path, san, rook] = m.split(' ');
    return { from: path.slice(0, 2), to: path.slice(2), san, rook, white: i % 2 === 0 };
  });
const PAUSE = 30; // White to play and win

const BACK = 'rnbqkbnr';
const at = (sq) => new Vector3(sq.charCodeAt(0) - 97 - 3.5, 0, 3.5 - (Number(sq[1]) - 1));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** A real game on a carved set. Each move leaves its arc in the air. */
export function mountChess(canvas, { onMove }) {
  const wood = (color) => new MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const light = wood('#d9a964');
  const dark = wood('#2a2230');
  const squares = new MeshBasicMaterial({ transparent: true, opacity: 0.1 });
  const shade = new ShadowMaterial({ opacity: 0.28 });
  const inks = [new MeshBasicMaterial(), new MeshBasicMaterial()];

  const board = new Group();
  let pieces = {}; // square -> piece
  let trails = [];
  let ply = 0;
  let active = null;
  let playing = false;
  let speed = 1;
  let end = 0; // 0..1 after mate
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  const paint = () => {
    dark.color.set(css('--ebony'));
    light.color.set(css('--boxwood'));
    squares.color.set(css('--ink'));
    inks[0].color.set(css('--arc-light'));
    inks[1].color.set(css('--arc-dark'));
  };

  const clearTrails = () => {
    trails.forEach((t) => { board.remove(t); t.geometry.dispose(); });
    trails = [];
  };

  const reset = () => {
    Object.values(pieces).forEach((p) => board.remove(p));
    clearTrails();
    pieces = {};
    ply = 0;
    end = 0;
    for (let f = 0; f < 8; f++) {
      const file = String.fromCharCode(97 + f);
      for (const [rank, type, white] of [[1, BACK[f], true], [2, 'p', true], [7, 'p', false], [8, BACK[f], false]]) {
        const piece = makePiece(type, white ? light : dark);
        piece.userData = { type, white };
        piece.position.copy(at(file + rank));
        // Knights are carved facing +x, so turn them towards the other side.
        piece.rotation.y = type === 'n' ? (white ? 1 : -1) * (Math.PI / 2) - (f > 3 ? -0.35 : 0.35) : 0;
        pieces[file + rank] = piece;
        board.add(piece);
      }
    }
  };

  const arc = (move) => {
    const a = at(move.from);
    const b = at(move.to);
    const lift = 0.7 + a.distanceTo(b) * 0.36;
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return a.clone().lerp(b, t).setY(0.04 + Math.sin(t * Math.PI) * lift);
    });
    const curve = new CatmullRomCurve3(pts);
    const mesh = new Mesh(new TubeGeometry(curve, 48, 0.021, 7), inks[move.white ? 0 : 1]);
    mesh.userData.count = mesh.geometry.index.count;
    mesh.geometry.setDrawRange(0, 0);
    board.add(mesh);
    trails.push(mesh);
    return { curve, mesh };
  };
  const drawArc = (mesh, t) => mesh.geometry.setDrawRange(0, Math.floor((mesh.userData.count * t) / 42) * 42);

  const begin = () => {
    const move = GAME[ply];
    const piece = pieces[move.from];
    const taken = pieces[move.to];
    delete pieces[move.from];
    pieces[move.to] = piece;
    active = { move, piece, taken, t: 0, ...arc(move) };
    if (move.rook) {
      active.rook = pieces[move.rook.slice(0, 2)];
      delete pieces[move.rook.slice(0, 2)];
      pieces[move.rook.slice(2)] = active.rook;
    }
  };

  const pose = (t) => {
    const { curve, mesh, piece, taken, rook, move } = active;
    const k = ease(t);
    piece.position.copy(curve.getPoint(k));
    if (t >= 1) piece.position.y = 0;
    drawArc(mesh, k);
    if (taken) {
      const f = MathUtils.smoothstep(t, 0.55, 1);
      taken.scale.setScalar(1 - f);
      taken.position.y = -f * 0.3;
    }
    if (rook) rook.position.lerpVectors(at(move.rook.slice(0, 2)), at(move.rook.slice(2)), k);
  };

  const finish = () => {
    pose(1);
    if (active.taken) board.remove(active.taken);
    ply += 1;
    onMove?.({ san: active.move.san, number: Math.ceil(ply / 2), white: active.move.white, mate: ply === GAME.length, playing: true });
    active = null;
  };

  const jump = (n) => {
    while (ply < n) {
      begin();
      finish();
    }
  };

  const king = () => pieces.e8;
  const fall = (k) => {
    const p = king();
    const bounce = k < 0.75 ? (k / 0.75) ** 2 : 1 - Math.sin(((k - 0.75) / 0.25) * Math.PI) * 0.06;
    p.rotation.z = bounce * 1.42;
    p.position.y = bounce * 0.3;
  };

  let wait = 0;
  const frame = (dt, t) => {
    if (playing) {
      if (active) {
        active.t = Math.min(1, active.t + (dt * speed) / (0.55 + active.curve.getLength() * 0.07));
        pose(active.t);
        if (active.t === 1) {
          finish();
          wait = 0.3 / speed;
        }
      } else if ((wait -= dt) <= 0) {
        if (ply < GAME.length) begin();
        else playing = false;
      }
      // The replay races through the opening and slows for the finish.
      if (ply >= PAUSE) speed = 0.8;
    }
    if (ply === GAME.length && end < 1) {
      end = Math.min(1, end + dt / 1.1);
      fall(end);
    }

    pointer.sx = MathUtils.damp(pointer.sx, pointer.x, 3, dt);
    pointer.sy = MathUtils.damp(pointer.sy, pointer.y, 3, dt);
    board.rotation.y = -0.62 + pointer.sx * 0.16 + Math.sin(t * 0.17) * 0.035;
    board.rotation.x = pointer.sy * 0.05;
  };

  const stage = createStage(canvas, {
    fov: 26,
    setup(renderer, scene, camera) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = PCFSoftShadowMap;
      camera.position.set(0, 11.5, 17);
      const sun = new DirectionalLight('#fff4e2', 3.1);
      sun.position.set(-7, 11, 3);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
      sun.shadow.radius = 5;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.02;
      const rim = new DirectionalLight('#b9c6ff', 1.4);
      rim.position.set(8, 5, -8);
      scene.add(sun, rim, new HemisphereLight('#ffffff', '#8c8794', 1.5), board);
    },
    frame,
    onResize(camera, w, h) {
      const fit = Math.max(1, 1.3 / (w / h));
      camera.position.set(0, 11.5 * fit, 17 * fit);
      camera.lookAt(0, 0.35, 0);
    },
  });

  // Only the dark squares are drawn; the light ones are the page itself.
  const tiles = new InstancedMesh(new PlaneGeometry(1, 1), squares, 32);
  const o = new Object3D();
  o.rotation.x = -Math.PI / 2;
  let n = 0;
  for (let x = 0; x < 8; x++) {
    for (let z = 0; z < 8; z++) {
      if ((x + z) % 2 === 0) continue;
      o.position.set(x - 3.5, 0, z - 3.5);
      o.updateMatrix();
      tiles.setMatrixAt(n++, o.matrix);
    }
  }
  const floor = new Mesh(new PlaneGeometry(30, 30), shade);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.002;
  floor.receiveShadow = true;
  board.add(tiles, floor);

  const onTheme = () => { paint(); stage.draw(); };
  const move = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  paint();
  reset();
  const report = onMove;
  onMove = undefined;
  jump(PAUSE);
  clearTrails(); // The drawing only begins when the visitor plays.
  onMove = report;
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('themechange', onTheme);
  stage.start();

  return {
    /** Plays the finish; once the game is over, replays it from the first move. */
    play() {
      if (playing) return;
      if (ply === GAME.length) {
        reset();
        speed = 3.2;
      } else {
        speed = 0.8;
      }
      if (stage.still) {
        jump(GAME.length);
        end = 1;
        fall(1);
        stage.draw();
        return;
      }
      playing = true;
      wait = 0;
    },
    dispose() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('themechange', onTheme);
      stage.dispose();
    },
  };
}
