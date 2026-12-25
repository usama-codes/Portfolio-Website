const clamp = (x) => Math.min(1, Math.max(0, x));
const part = (x, from, to) => clamp((x - from) / (to - from));
const ease = (x) => x * x * (3 - 2 * x);

/**
 * Points the camera for scroll position `at`, in screens. The project panels stand side by
 * side at full size. At 0 the camera is far back, so they line up with the slots under the
 * name; at 1 to `count` it is right in front of one of them; after that they leave upwards.
 * Because everything follows the scroll, it runs backwards and stops wherever a finger stops.
 */
export function aim(stage, at, count) {
  const track = stage.querySelector('.track');
  const hero = stage.querySelector('.hero');
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  hero.style.setProperty('--screen', w / h);
  const [slot, second] = [...hero.querySelectorAll('.slot')].map((el) => el.getBoundingClientRect());
  const { left, top } = stage.getBoundingClientRect();
  const far = slot.width / w;
  const pitch = (second.left - slot.left) / far;

  let scale = 1;
  let x = 0;
  let y = 0;
  let front = 0; // the panel the camera faces, as a fraction while it moves across
  if (at < 1) {
    scale = far ** (1 - ease(clamp(at)));
    const k = (scale - far) / (1 - far);
    x = (slot.left - left) * (1 - k);
    y = (slot.top - top) * (1 - k);
  } else {
    const on = Math.min(at, count);
    const f = on % 1;
    const step = Math.floor(on) - 1;
    const gone = ease(part(at, count, count + 0.9));
    front = step + ease(f);
    scale = 1 - 0.3 * Math.sin(Math.PI * f) ** 2 - 0.22 * gone;
    x = w / 2 - ((step + ease(f)) * pitch + w / 2) * scale;
    y = (h / 2) * (1 - scale) - h * 1.05 * gone;
  }
  const back = part(1 - scale, 0, 0.08);
  track.style.setProperty('--pitch', `${pitch}px`);
  track.style.setProperty('--round', `${(back * Math.min(20, w * 0.018)) / scale ** 0.75}px`);
  track.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  track.style.visibility = at > count + 0.92 ? 'hidden' : '';

  // Panels turn away from the camera on either side of the one it faces, like a carousel.
  const depth = ease(part(at, 0.55, 1));
  stage.querySelectorAll('.panel').forEach((panel, i) => {
    const off = Math.max(-1, Math.min(1, i - front)) * depth;
    panel.style.transform = Math.abs(off) < 0.002 ? '' : `perspective(${w * 1.4}px) rotateY(${off * -24}deg) scale(${1 - Math.abs(off) * 0.1})`;
  });

  const text = hero.querySelector('.hero-text');
  const leave = part(at, 0, 0.45);
  text.style.transform = `translateY(${-ease(leave) * h * 0.35}px)`;
  text.style.opacity = 1 - part(at, 0.1, 0.42);
  hero.style.setProperty('--labels', 1 - part(at, 0, 0.12));
  hero.style.visibility = leave < 1 ? '' : 'hidden';
}
