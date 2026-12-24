import {
  Camera, CapsuleGeometry, CircleGeometry, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial,
  NoColorSpace, Plane, PlaneGeometry, Raycaster, Scene, ShaderMaterial, TorusGeometry, Vector2, Vector3, WebGLRenderTarget,
} from 'three';
import { createStage } from './stage';

const W = 18;
const H = 11;
const R = 1.02;

// A procedural patch of skin. It is painted once into a texture, which the page and the lens share.
const skin = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
  float spot(vec2 p, vec2 c, float r, float rough) {
    vec2 d = p - c;
    return 1.0 - smoothstep(r * 0.72, r, length(d) + (fbm(d * 3.0 + c * 5.0) - 0.5) * rough);
  }
  vec3 skinAt(vec2 p) {
    vec3 col = mix(vec3(0.85, 0.725, 0.67), vec3(0.885, 0.775, 0.725), fbm(p * 1.6));
    // Fine creases, as real skin has, instead of speckle.
    float crease = abs(noise(p * 9.0 + fbm(p * 4.0) * 3.0) * 2.0 - 1.0);
    col -= 0.035 * (1.0 - smoothstep(0.0, 0.16, crease));
    float a = spot(p, vec2(1.7, 0.75), 0.66, 0.75);
    vec3 mole = mix(vec3(0.36, 0.18, 0.13), vec3(0.16, 0.08, 0.10), fbm(p * 5.0 + 2.0));
    mole = mix(mole, vec3(0.30, 0.24, 0.36), smoothstep(0.55, 0.75, fbm(p * 3.0 + 11.0)) * 0.7);
    col = mix(col, mole, a * 0.93);
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(-2.6, 1.5), 0.17, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(3.7, -0.5), 0.13, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(-0.7, -0.5), 0.10, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(-3.9, 0.1), 0.12, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(0.3, 1.9), 0.09, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(3.2, 1.9), 0.15, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(-1.5, 0.9), 0.07, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(5.4, 1.0), 0.17, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(-5.6, 1.8), 0.12, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(2.6, -1.6), 0.09, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(-5.0, -1.4), 0.15, 0.06));
    col = mix(col, vec3(0.52, 0.30, 0.21), 0.8 * spot(p, vec2(6.6, -1.7), 0.12, 0.06));
    return col;
  }`;

function paintSkin(renderer) {
  const target = new WebGLRenderTarget(2560, Math.round((2560 * H) / W), { colorSpace: NoColorSpace });
  const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `${skin} varying vec2 vP; void main() { gl_FragColor = vec4(skinAt(vP * vec2(${(W / 2).toFixed(1)}, ${(H / 2).toFixed(1)})), 1.0); }`,
  }));
  const scene = new Scene();
  scene.add(quad);
  renderer.setRenderTarget(target);
  renderer.render(scene, new Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  return target;
}

const vertexShader = 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const sample = `uniform sampler2D uSkin; vec3 at(vec2 p) { return texture2D(uSkin, p / vec2(${W.toFixed(1)}, ${H.toFixed(1)}) + 0.5).rgb; }`;

const LOW = -0.15; // the lens stays above the project's text

/** A dermatoscope lens over skin that fills the panel. It follows the pointer. */
export function mountLens(canvas) {
  const lensAt = new Vector2(1.7, 0.75);
  const target = new Vector2(1.7, 0.75);
  const reach = new Vector2(3, 1.6);
  let lastMove = -10;
  let now = 0;
  let paint;

  const uniforms = { uLens: { value: lensAt }, uSkin: { value: null }, uNight: { value: 0 } };
  const top = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: `${sample}
      varying vec2 vP; uniform vec2 uLens; uniform float uNight;
      void main() {
        vec3 col = at(vP);
        float d = length(vP - uLens - vec2(0.3, -0.38));
        col *= mix(0.58, 1.0, smoothstep(${(R * 0.75).toFixed(2)}, ${(R * 1.55).toFixed(2)}, d));
        // In the dark theme the lens is the lamp: warm light spills from it and falls away.
        float spill = exp(-pow(length(vP - uLens) / 2.3, 2.0));
        vec3 night = col * mix(vec3(0.27, 0.15, 0.115), vec3(0.74, 0.47, 0.36), spill);
        gl_FragColor = vec4(mix(col, night, uNight), 1.0);
      }`,
  });
  const glass = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: `${sample}
      varying vec2 vP; uniform vec2 uLens; uniform float uNight;
      void main() {
        float r = length(vP) / ${R.toFixed(2)};
        vec3 col = at(uLens + vP * mix(0.42, 0.62, r * r));
        col = pow(col, vec3(0.86)) * 1.08;
        col *= 1.0 - 0.35 * smoothstep(0.75, 1.0, r);
        col += 0.18 * smoothstep(0.5, 0.0, length(vP - vec2(-0.38, 0.46)) * 2.2);
        gl_FragColor = vec4(mix(col, col * vec3(1.0, 0.86, 0.76), uNight), 1.0);
      }`,
  });

  const rig = new Group();
  const lens = new Group();
  const ringMat = new MeshStandardMaterial({ color: '#2b1a17', roughness: 0.32, metalness: 0.35 });
  const ring = new Mesh(new TorusGeometry(R + 0.09, 0.13, 20, 96), ringMat);
  const light = new Mesh(new TorusGeometry(R, 0.03, 10, 96), new MeshStandardMaterial({ color: '#fff', emissive: '#fff1dc', emissiveIntensity: 0.9 }));
  light.position.z = 0.09;
  const handle = new Mesh(new CapsuleGeometry(0.15, 1.5, 8, 24), ringMat);
  handle.position.set(1.36, 1.42, 0); // points up, away from the text below
  handle.rotation.z = -0.76;
  lens.add(new Mesh(new CircleGeometry(R, 96), glass), ring, light, handle);
  lens.rotation.set(-0.1, 0.14, 0);
  rig.add(new Mesh(new PlaneGeometry(W, H), top), lens);

  const stage = createStage(canvas, {
    fov: 30,
    z: 10.4,
    setup(renderer) {
      paint = paintSkin(renderer);
      uniforms.uSkin.value = paint.texture;
    },
    frame(dt, t) {
      now = t;
      if (!stage.still && t - lastMove > 2.5) {
        target.set(reach.x * (0.25 + Math.sin(t * 0.38) * 0.7), MathUtils.lerp(LOW, reach.y, 0.5 + Math.sin(t * 0.61) * 0.5));
      }
      lensAt.x = stage.still ? target.x : MathUtils.damp(lensAt.x, target.x, 3.5, dt);
      lensAt.y = stage.still ? target.y : MathUtils.damp(lensAt.y, target.y, 3.5, dt);
      lens.position.set(lensAt.x, lensAt.y, 0.6);
    },
    onResize(camera, w, h) {
      reach.set(2.55 * (w / h) - 0.8, 1.7);
    },
  });
  const sun = new DirectionalLight('#ffffff', 2.6);
  sun.position.set(-3, 5, 6);
  stage.scene.add(rig, sun, new HemisphereLight('#ffffff', '#b98a72', 1.6));

  const ray = new Raycaster();
  const plane = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();
  const panel = canvas.closest('.panel') ?? canvas;
  const move = (e) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), stage.camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    target.set(MathUtils.clamp(hit.x, -reach.x, reach.x), MathUtils.clamp(hit.y, LOW, reach.y));
    lastMove = now;
    if (stage.still) stage.draw();
  };
  panel.addEventListener('pointermove', move, { passive: true });
  panel.addEventListener('pointerdown', move, { passive: true });
  const onTheme = () => {
    uniforms.uNight.value = getComputedStyle(document.documentElement).colorScheme === 'dark' ? 1 : 0;
    stage.draw();
  };
  window.addEventListener('themechange', onTheme);
  stage.start();
  onTheme();

  return {
    dispose() {
      panel.removeEventListener('pointermove', move);
      panel.removeEventListener('pointerdown', move);
      window.removeEventListener('themechange', onTheme);
      paint.dispose();
      stage.dispose();
    },
  };
}
