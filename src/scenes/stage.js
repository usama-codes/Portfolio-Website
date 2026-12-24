import { PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three';

export const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Shared set-up for the small 3D pieces: one renderer per canvas that sizes to its
 * parent, caps pixel density, and stops drawing when it is off screen.
 *
 * `frame(dt, time)` updates the scene. With reduced motion nothing loops;
 * the scene calls `draw()` when its state changes.
 */
export function createStage(canvas, { fov = 35, z = 8, frame, onResize, setup }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 0.1, 50);
  camera.position.z = z;

  setup?.(renderer, scene, camera);

  const still = reducedMotion();
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;

  const draw = (dt = 0) => {
    frame(dt, time);
    renderer.render(scene, camera);
  };

  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    if (canvas.parentElement.dataset.paused !== 'true') draw(dt);
    raf = requestAnimationFrame(loop);
  };

  const update = () => {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden && !still) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    onResize?.(camera, w, h);
    camera.updateProjectionMatrix();
    draw();
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    update();
  });
  const ro = new ResizeObserver(resize);

  return {
    renderer,
    scene,
    camera,
    still,
    draw,
    start() {
      ro.observe(canvas.parentElement);
      io.observe(canvas);
      document.addEventListener('visibilitychange', update);
    },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', update);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
    },
  };
}
