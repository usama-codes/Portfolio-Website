const VERTEX = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';

// `d` runs from 0 at the horizon to 1 at the shore. Swells are squeezed together near the
// horizon, the way perspective squeezes them, and roll towards the viewer.
const FRAGMENT = `
precision highp float;
varying vec2 uv; uniform sampler2D picture; uniform float time, top, bottom, wide;
void main() {
  float d = 1.0 - uv.y;
  float far = 1.0 / (d + 0.045);
  float x = (uv.x - 0.5) * wide * far;
  float roll = far * 5.0 + time * 0.55;
  float a = sin(roll + sin(x * 0.55 + time * 0.12) * 1.3);
  float b = sin(roll * 2.3 + x * 1.1 - time * 0.4);
  float c = sin(roll * 4.7 - x * 2.3 + time * 0.7);
  float grow = smoothstep(0.0, 0.25, d) * (1.0 - smoothstep(0.86, 1.0, d));
  float lift = (a * 0.6 + b * 0.28 + c * 0.12) * d * grow;
  vec2 at = vec2(uv.x + (b * 0.5 + c * 0.5) * 0.0022 * grow, mix(top, bottom, d) + lift * 0.0085);
  vec3 col = texture2D(picture, at).rgb;
  col *= 1.0 + lift * 0.16;
  float edge = smoothstep(0.0, 0.03, d) * (1.0 - smoothstep(0.9, 1.0, d));
  gl_FragColor = vec4(col * edge, edge);
}`;

/** Sets the still photo of the sea moving between the horizon and the shore. Returns a function that stops it. */
export default function mountSea(canvas, image, { top, bottom }) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return () => {};
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]
    .forEach(([key, value]) => gl.texParameteri(gl.TEXTURE_2D, key, value));
  const uniform = (name) => gl.getUniformLocation(program, name);
  gl.uniform1f(uniform('top'), top);
  gl.uniform1f(uniform('bottom'), bottom);
  const time = uniform('time');
  const wide = uniform('wide');

  let frame = 0;
  const draw = (now) => {
    const w = Math.min(canvas.clientWidth, image.naturalWidth);
    const h = Math.round((w * canvas.clientHeight) / canvas.clientWidth);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform1f(time, now / 1000);
    gl.uniform1f(wide, w / h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  };
  const io = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(draw);
  });
  io.observe(canvas);
  return () => {
    io.disconnect();
    cancelAnimationFrame(frame);
  };
}
