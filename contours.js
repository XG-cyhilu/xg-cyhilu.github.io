import { createProgram } from './webgl.js';

// One sample at each date, plus a zero-height margin so edge peaks close.
const divisions = 16;
const cols = 13 * divisions + 1, rows = 8 * divisions + 1;
const levels = 22;

// Monotone cubic interpolation passes through each day without creating
// extra peaks or dipping below zero between quiet days.
function tangent(a, b) {
  return a * b > 0 ? 2 * a * b / (a + b) : 0;
}

function interpolate(field, start, stride, cells) {
  const step = stride * divisions;
  let left = 0;
  for (let i = 0; i < cells; i++, start += step) {
    const a = field[start], b = field[start + step];
    const right = i + 1 === cells ? 0 : tangent(b - a, field[start + 2 * step] - b);
    for (let j = 1; j < divisions; j++) {
      const t = j / divisions;
      field[start + j * stride] = a + (b - a) * t*t*(3 - 2*t)
        + t * (1 - t) * ((1 - t) * left - t * right);
    }
    left = right;
  }
}

export function elevationField(points) {
  const field = new Float32Array(cols * rows);
  for (const { index, h } of points) {
    const x = Math.floor(index / 7) + 1, y = index % 7 + 1;
    field[(y * cols + x) * divisions] = h;
  }
  for (let y = 1; y <= 7; y++) interpolate(field, y * divisions * cols, 1, 13);
  for (let x = 1; x < cols - 1; x++) interpolate(field, x, cols, 8);
  return field;
}

// Sample the same two triangles per cell used by the WebGL strips.
function sample(field, x, y) {
  if (x < 0 || y < 0 || x >= cols - 1 || y >= rows - 1) return 0;
  const i = Math.floor(x), j = Math.floor(y), p = j * cols + i;
  const u = x - i, v = y - j;
  if (u + v <= 1) return field[p] * (1-u-v) + field[p+1] * u + field[p+cols] * v;
  return field[p+cols+1] * (u+v-1) + field[p+cols] * (1-u) + field[p+1] * (1-v);
}

// Orthographic rays run up a single screen column, from the nearest slope
// to the farthest. Stop at the pointer, or fill a column for the 2D fallback.
function scan(scene, x, y, pixels, offset, stride, dy) {
  const { origin, week: [ux, uy], weekday: [vx, vy], field, height } = scene;
  const k = divisions / (ux*vy - uy*vx);
  const dx = x - origin[0];
  let u = (vy * dx - vx * (height - origin[1])) * k;
  let v = (ux * (height - origin[1]) - uy * dx) * k;
  let previous = height;
  for (let base = height - 1; base >= 0; base--) {
    u += vx * k;
    v -= ux * k;
    const screen = base - sample(field, u, v);
    while (screen <= y) {
      const h = base + (y - screen) / (previous - screen) - y;
      if (!pixels) return h;
      pixels[offset] = h;
      offset -= stride;
      y -= dy;
    }
    previous = screen;
  }
  return 0;
}

export function dayAt(scene, x, y, radius = 9) {
  const { origin, week: [ux, uy], weekday: [vx, vy], points } = scene;
  // Peaks may project to less than a pixel at the skyline. Give their
  // markers and the dots for empty days a usable target before tracing.
  let nearest, distance = radius * radius;
  for (const point of points) {
    if (!point.visible) continue;
    const d = (x - point.x) ** 2 + (y - point.y + point.h) ** 2;
    if (d < distance) {
      distance = d;
      nearest = point.index;
    }
  }
  if (nearest !== undefined) return nearest;
  const h = scan(scene, x, y);
  const dx = x - origin[0], dy = y + h - origin[1];
  const det = ux*vy - uy*vx;
  const u = (dx*vy - dy*vx) / det - 1, v = (dy*ux - dx*uy) / det - 1;
  if (u < -1 || u > 12 || v < -1 || v > 7) return;
  if (h < .01 && (u < -.5 || u > 11.5 || v < -.5 || v > 6.5)) return;
  // A slope belongs to the closest contributing date, including at the margin.
  distance = Infinity;
  for (const point of points) {
    if (h >= .01 && !point.count) continue;
    const d = (u - Math.floor(point.index / 7)) ** 2 + (v - point.index % 7) ** 2;
    if (d < distance) {
      distance = d;
      nearest = point.index;
    }
  }
  return nearest;
}

export function projectSurface(scene) {
  scene.field = elevationField(scene.points);
  for (const p of scene.points) p.visible = scan(scene, p.x, p.y - p.h) <= p.h + 1;
  return scene;
}

// Visual reference: glcss.dev Topography (third_party/glcss.dev/1.html).
// Elevation comes entirely from the commit calendar.
const vertex = `#version 300 es
layout(location=0) in float elevation;
uniform vec2 origin, week, weekday, size;
out float altitude;
out vec2 day;
void main() {
  day = vec2(gl_VertexID % ${cols}, gl_VertexID / ${cols}) / ${divisions}.0;
  vec2 base = origin + day.x * week + day.y * weekday;
  vec2 clip = (base - vec2(0, elevation)) / size * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, -base.y / size.y, 1);
  altitude = elevation;
}`;

const fragment = `#version 300 es
precision highp float;
in float altitude;
in vec2 day;
uniform vec2 selected;
uniform float peak, light, pixel;
out vec4 color;
void main() {
  float z = altitude / peak;
  float level = z * ${levels}.0 + .5;
  vec2 slope = vec2(dFdx(level), dFdy(level));
  float density = max(.0001, length(slope));
  float dist = abs(level - round(level)) / density;
  float major = 1.0 - step(.5, mod(round(level), 5.0));
  float width = (.62 + .36 * major) * pixel;
  float stroke = 1.0 - smoothstep(width - .6, width + .6, dist);
  stroke = mix(stroke, .44, smoothstep(.32, .8, density));
  float glow = exp(-dist / (2.0 * pixel));
  vec2 delta = day - selected;
  float focus = exp(-dot(delta, delta) * 1.9);
  float facing = clamp(.55 - slope.x * pixel * 2.0, .0, 1.0);
  float shine = .54 + .25 * facing + .21 * major + .35 * focus;
  vec3 base = mix(vec3(.013,.048,.16), vec3(.64,.79,1), light);
  vec3 blue = mix(vec3(.12,.35,1), vec3(.03,.24,.80), light);
  vec3 cyan = mix(vec3(.32,.93,1), vec3(.01,.47,.88), light);
  vec3 ink = mix(blue, cyan, min(1.0, z + .24 * focus));
  ink = mix(ink, vec3(.84,1,1), (.24 * major + .5 * focus) * (1.0 - light));
  vec3 fill = mix(base, blue, .04 + .23 * z + .12 * facing);
  vec3 rgb = mix(fill, ink, min(1.0, shine * (stroke + .3 * glow)));
  float alpha = smoothstep(.0, .023, z) * (.82 + .18 * stroke);
  color = vec4(rgb * alpha, alpha);
}`;

export function createContours(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
  if (!gl || gl.isContextLost()) return null;
  const program = createProgram(gl, vertex, fragment);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0);
  const indices = new Uint16Array((rows - 1) * (cols * 2 + 1));
  let i = 0;
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols; x++) {
      indices[i++] = y * cols + x;
      indices[i++] = (y + 1) * cols + x;
    }
    indices[i++] = 0xffff; // WebGL 2 primitive restart
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const uniforms = {};
  for (const name of ['size', 'origin', 'week', 'weekday', 'selected', 'light', 'peak', 'pixel']) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return (scene, selected, light) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(uniforms.size, scene.width, scene.height);
    gl.uniform2fv(uniforms.origin, scene.origin);
    gl.uniform2fv(uniforms.week, scene.week);
    gl.uniform2fv(uniforms.weekday, scene.weekday);
    gl.uniform2f(uniforms.selected, Math.floor(selected / 7) + 1, selected % 7 + 1);
    gl.uniform1f(uniforms.light, Number(light));
    gl.uniform1f(uniforms.peak, scene.peak);
    gl.uniform1f(uniforms.pixel, Math.max(.8, canvas.width / scene.width));
    gl.bufferData(gl.ARRAY_BUFFER, scene.field, gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLE_STRIP, indices.length, gl.UNSIGNED_SHORT, 0);
  };
}

export function drawContours2D(ctx, scene, light) {
  const { width, height } = ctx.canvas;
  const image = ctx.createImageData(width, height);
  const elevations = new Float32Array(width * height);
  const dy = scene.height / height;
  for (let x = 0; x < width; x++) {
    scan(scene, (x + .5) * scene.width / width, scene.height - dy/2,
      elevations, (height - 1) * width + x, width, dy);
  }
  const fill = light ? [153, 193, 255] : [6, 26, 87];
  for (let i = 0; i < elevations.length; i++) {
    const h = elevations[i];
    if (h <= 0) continue;
    const z = h / scene.peak, level = z * levels + .5;
    const slope = Math.hypot(h - elevations[i-1], h - elevations[i-width]);
    const dist = Math.abs(level - Math.round(level)) * scene.peak / levels / Math.max(.001, slope);
    const weight = Math.round(level) % 5 ? .65 : 1;
    const line = Math.max(0, Math.min(1, .6 + weight / dy - dist));
    const ink = light ? [8, 60 + 64*z, 215] : [48 + 68*z, 105 + 135*z, 255];
    for (let c = 0; c < 3; c++) image.data[i*4+c] = fill[c] + (ink[c] - fill[c]) * line;
    image.data[i*4+3] = Math.min(1, z * 42) * (212 + 43 * line);
  }
  ctx.putImageData(image, 0, 0);
}
