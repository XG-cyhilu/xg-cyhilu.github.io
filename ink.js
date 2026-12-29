import { screenVertex, shaderPass } from './webgl.js';

const header = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 color;
`;

// The underlying wash is drawn once. Pull the edges of several overlapping
// pools through a warped noise field to leave fine veins of pigment.
const wash = `
float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float cloud(vec2 p) {
  float f = 0., a = .54;
  for(int i=0; i<5; i++) {
    f += a*noise(p);
    p = mat2(1.51,1.37,-1.37,1.51)*p + 9.3;
    a *= .47;
  }
  return f;
}
void main() {
  vec2 p = vec2(uv.x*1.48,uv.y);
  vec2 q = vec2(cloud(p*2.7),cloud(p*2.7+7.1));
  vec2 r = vec2(cloud(3.4*p+3.8*q),cloud(3.4*p+3.8*q+4.1));
  float m = cloud(p*4.5 + 5.2*r);
  vec2 v = p + .37*(q-.5) + .19*(r-.5);
  float pool = 1.-smoothstep(.05,.58,length((v-vec2(1.32,.95))*vec2(.84,1.25)));
  pool += .65*(1.-smoothstep(.06,.5,length((v-vec2(.03,.21))*vec2(1.3,.94))));
  float veil = smoothstep(.21,.84,m);
  float vein = exp(-35.*abs(m-.55));
  vec3 violet = vec3(.29,.105,.94);
  vec3 blue = vec3(.035,.33,.97);
  vec3 tint = mix(violet,blue,smoothstep(.3,.69,r.x));
  tint = mix(tint,vec3(.1,.78,.96),smoothstep(.46,.79,q.y)*veil);
  color = vec4(tint,1.)*pool*(.065+.48*veil+.14*vein);
}`;

// A compact version of glcss.dev/泼墨.html. RG carries velocity, BA carries
// two dyes. Pressure is solved on a smaller grid than the visible pigment.
const advect = `
uniform sampler2D field;
uniform vec2 scale;
uniform vec4 stroke;
uniform float dt, splash, phase;
void main() {
  vec2 v = texture(field,uv).xy;
  vec4 next = texture(field,uv-v*dt);
  next *= exp(-dt*vec4(1.65,1.65,1.46,1.46));
  vec2 d = (uv-stroke.zw)*scale;
  vec2 delta = (stroke.zw-stroke.xy)*scale;
  vec2 dye = vec2(.5+.5*cos(phase),.5-.5*cos(phase));
  if (splash > 0.) {
    float angle = atan(d.y,d.x);
    float petals = .85+.18*sin(angle*7.+phase)+.12*cos(angle*4.-phase);
    float spread = exp(-dot(d,d)/.009);
    next.xy += (d*petals + .32*d.yx*vec2(-1.,1.)*sin(5.*angle))*spread*35./scale;
    next.zw += exp(-dot(d,d)/.0023)*dye;
    for(int i=0; i<7; i++) {
      float a = float(i)*.897598+phase;
      vec2 q = d - vec2(cos(a),sin(a))*(.063+.016*sin(a*3.));
      next.zw += .84*exp(-dot(q,q)/.00034)*mix(dye,dye.yx,.5+.5*cos(2.*a));
    }
  } else if (dot(delta,delta) > 0.) {
    d += delta*clamp(-dot(d,delta)/dot(delta,delta),0.,1.);
    float ink = exp(-dot(d,d)/.0019);
    next.xy += delta*ink*min(19.,1./length(delta))/scale;
    next.zw += ink*dye*.45;
  }
  color = clamp(next,vec4(-1.7,-1.7,0.,0.),vec4(1.7));
}`;

const neighbors = `
uniform sampler2D field, pressure;
uniform vec2 pixel;
void main() {
  vec2 x = vec2(pixel.x,0.), y = vec2(0.,pixel.y);
  float l = texture(pressure,uv-x).r, r = texture(pressure,uv+x).r;
  float b = texture(pressure,uv-y).r, t = texture(pressure,uv+y).r;
`;
const solve = neighbors + `
  float divergence = texture(field,uv+x).x - texture(field,uv-x).x
                   + texture(field,uv+y).y - texture(field,uv-y).y;
  color = vec4(.25*(l+r+t+b-.5*divergence),0.,0.,1.);
}`;
const project = neighbors + `
  color = texture(field,uv);
  color.xy -= .5*vec2(r-l,t-b);
}`;
const display = `
uniform sampler2D field, background;
void main() {
  vec4 f = texture(field,uv);
  vec4 base = texture(background,uv-.017*f.xy);
  vec3 trail = f.z*vec3(.04,.66,1.) + f.w*vec3(.44,.16,1.);
  float a = 1.-exp(-f.z-f.w);
  color = base*(1.-a)+vec4(trail/max(.001,f.z+f.w),1.)*a;
}`;

function fluid(gl) {
  if (!gl.getExtension('EXT_color_buffer_float')) return null;
  const pass = code => shaderPass(gl, screenVertex, header + code);
  const pool = pass(wash), flow = pass(advect), pressure = pass(solve);
  const gradient = pass(project), composite = pass(display);
  const buffer = gl.createFramebuffer();
  let base, field, temp, p, next;

  function texture(width, height, internal, format) {
    const image = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format,
      internal === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, null);
    return { image, width, height };
  }
  function draw(pass, target, inputs = {}) {
    gl.useProgram(pass.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? buffer : null);
    if (target) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.image, 0);
    let slot = 0;
    for (const [key, input] of Object.entries(inputs)) {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, input.image);
      gl.uniform1i(pass.uniforms[key], slot++);
    }
    const { width, height } = target || gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function resize() {
    const { width, height } = gl.canvas;
    for (const target of [base, field, temp, p, next]) if (target) gl.deleteTexture(target.image);
    base = texture(width, height, gl.RGBA8, gl.RGBA);
    const grid = (size, internal, format) => {
      const ratio = size / Math.max(width,height);
      return texture(Math.max(1,Math.round(width*ratio)), Math.max(1,Math.round(height*ratio)), internal, format);
    };
    field = grid(560, gl.RGBA16F, gl.RGBA);
    temp = grid(560, gl.RGBA16F, gl.RGBA);
    p = grid(152, gl.R16F, gl.RED);
    next = grid(152, gl.R16F, gl.RED);
    for (const pass of [pressure, gradient]) {
      gl.useProgram(pass.program);
      gl.uniform2f(pass.uniforms.pixel, 1/p.width, 1/p.height);
    }
    draw(pool, base);
    draw(composite, null, { field, background: base });
  }
  function step(dt, start, end, burst, phase) {
    const { width, height } = gl.canvas;
    const unit = Math.min(width,height);
    gl.useProgram(flow.program);
    const u = flow.uniforms;
    gl.uniform2f(u.scale, width/unit, height/unit);
    gl.uniform4f(u.stroke, ...start, ...end);
    gl.uniform1f(u.dt, dt);
    gl.uniform1f(u.splash, Number(burst));
    gl.uniform1f(u.phase, phase);
    draw(flow, temp, { field });
    for (let i=0; i<10; i++) {
      draw(pressure, next, { field: temp, pressure: p });
      [p, next] = [next, p];
    }
    draw(gradient, field, { field: temp, pressure: p });
    draw(composite, null, { field, background: base });
  }
  return { resize, step };
}

// Static watercolor fallback. Reuse the same seed on resize and theme changes.
function watercolor(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  let seed = 421;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  ctx.clearRect(0, 0, width, height);
  ctx.scale(width, height);
  for (const [x,y,tone] of [[.98,.19,'#593bff'], [.79,.04,'#116bff'], [.92,.08,'#31cced'], [.02,.79,'#5138f5']]) {
    ctx.fillStyle = tone;
    ctx.globalAlpha = .018;
    for (let layer=0; layer<28; layer++) {
      ctx.beginPath();
      const size = .1+.15*random();
      for (let i=0; i<100; i++) {
        const a = i*.02*Math.PI;
        const r = size*(1+.18*Math.cos(5*a+16*x)+.09*Math.sin(11*a+7*y)+.12*random());
        ctx.lineTo(x+r*Math.cos(a), y+1.15*r*Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function splashInk(host) {
  const canvas = document.createElement('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer, frame, last = 0, until, previous, point, burst;
  function resize(force = false) {
    const target = host.firstChild;
    const w = host.clientWidth, h = host.clientHeight;
    const scale = Math.min(devicePixelRatio, Math.sqrt(960000 / Math.max(1, w*h)));
    const width = Math.max(1, Math.round(w*scale)), height = Math.max(1, Math.round(h*scale));
    if (!force && target.width === width && target.height === height) return;
    target.width = width;
    target.height = height;
    if (renderer) renderer.resize();
    else watercolor(target);
  }
  function init() {
    try {
      const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' });
      renderer = gl && !gl.isContextLost() && fluid(gl);
    } catch { renderer = null; }
    host.replaceChildren(renderer ? canvas : document.createElement('canvas'));
    resize(true);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    previous = point = burst = null;
  }
  function paint(now) {
    if (now - last < 32) {
      frame = requestAnimationFrame(paint);
      return;
    }
    const end = burst || point;
    const start = previous && Math.hypot(end[0]-previous[0],end[1]-previous[1]) < .3 ? previous : end;
    renderer.step(last ? Math.min(.04, (now-last)/1000) : 1/60, start, end, !!burst, now*.0017);
    previous = end;
    burst = null;
    last = now;
    if (now < until) frame = requestAnimationFrame(paint);
    else stop();
  }
  function interact(event) {
    if (!renderer || reduced.matches || !event.isPrimary || document.querySelector('dialog[open]')) return;
    if (event.target.closest('header,footer,.plot,.stage')) { previous = null; return; }
    const bounds = host.getBoundingClientRect();
    point = [(event.clientX-bounds.left)/bounds.width, 1-(event.clientY-bounds.top)/bounds.height];
    if (event.type === 'pointerdown' && event.button === 0) burst = point;
    previous ??= point;
    until = performance.now() + 3200;
    frame ||= requestAnimationFrame(paint);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    stop();
    renderer = null;
    host.replaceChildren(document.createElement('canvas'));
    resize(true);
  });
  canvas.addEventListener('webglcontextrestored', init);
  init();
  new ResizeObserver(() => resize()).observe(host);
  reduced.addEventListener('change', () => { stop(); resize(true); });
  document.addEventListener('visibilitychange', stop);
  document.addEventListener('pointermove', interact, { passive: true });
  document.addEventListener('pointerdown', interact, { passive: true });
}
