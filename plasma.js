import { screenVertex, shaderPass } from './webgl.js';

// glcss.dev Plasma: integrate the light in a twisted, hollow tube. Composite
// in the same pass so the hero needs no floating-point render targets.
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform float time, aspect, light;
uniform vec3 pointer, pulse;
out vec4 color;

mat2 rotate(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c,s,-s,c);
}

void main() {
  float t = .29*time + 1.73;
  vec2 scale = vec2(aspect,1.);
  vec2 offset = (uv-vec2(.54,.46))*scale;
  vec2 orbit = (pointer.xy-.5)*pointer.z;
  vec2 c = rotate(.65)*(offset - .035*orbit);
  vec3 ray = normalize(vec3(c, .82*min(aspect,1.)));
  vec3 eye = vec3(0.,0.,-4.);
  mat2 yaw = rotate(.35 + .62*orbit.x);
  mat2 pitch = rotate(.17 + .45*orbit.y);
  eye.yz *= pitch;
  ray.yz *= pitch;
  eye.xz *= yaw;
  ray.xz *= yaw;

  float z = 0., density = 0., band = 0.;
  for (int i=0; i<58; i++) {
    vec3 s = eye + z*ray;
    vec3 p = s;
    float d = p.y - t;
    p.x += .45*(1.+p.y)*sin(d+.1*p.x)*cos(.34*d+.05*p.x);
    p.xz *= mat2(cos(1.42*p.y + vec4(0.,11.,33.,0.) - t));
    float shell = abs(sqrt(length(p.xz*p.xz)) - .158*(5.+s.y))/3.;
    float stepLength = shell + .0008;
    float phase = s.y + p.z*.5 + s.z - length(s-p);
    float seam = .5+.5*sin(5.*p.x + 2.8*p.z + .5*t);
    float filament = seam*seam*seam;
    float weight = (.41+.34*sin(phase+8.)+1.8*filament)*exp(-shell*85.)*stepLength;
    density += weight;
    band += weight*(.5+.5*sin(phase*.5+1.));
    z += stepLength;
    if (z > 12.) break;
  }

  vec2 hit = (uv-pulse.xy)*scale;
  float heat = exp(-dot(hit,hit)/(.015+.12*pulse.z)-1.7*pulse.z);
  float mixBand = smoothstep(.2,.95,band/max(density,.00001));
  vec3 tint = mix(vec3(.23,.019,.94),vec3(.005,.25,1.),mixBand);
  density *= 5.65*(1.+1.45*heat);
  float edge = smoothstep(.86,2.,density);
  vec3 hdr = tint*density + vec3(.35,.83,1.)*density*density*.14;
  vec3 rgb = mix(1.-exp(-hdr),vec3(.88,.97,1.),edge*.88);
  float alpha = 1.-exp(-density*1.2);
  if (light > .5) {
    rgb = mix(vec3(.28,.13,.89),vec3(.025,.39,.98),mixBand);
    rgb = mix(rgb,vec3(.56,.88,1.),edge);
    alpha = pow(alpha,.7);
  } else {
    rgb = sqrt(rgb);
    alpha = max(rgb.r,max(rgb.g,rgb.b));
    rgb /= max(.0001,alpha);
  }
  color = vec4(rgb,1.)*alpha;
}`;

export function createPlasma(gl) {
  const { uniforms: u } = shaderPass(gl, screenVertex, fragment);
  return ({ time, light, pointer, pulse }) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform1f(u.aspect, width / height);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.light, light);
    gl.uniform3fv(u.pointer, pointer);
    gl.uniform3fv(u.pulse, pulse);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Cross sections of the same diagonal tube for browsers without WebGL.
export function drawPlasmaFallback(ctx, light) {
  const { width, height } = ctx.canvas;
  const unit = Math.min(width, height);
  ctx.translate(.56 * width, .5 * height);
  ctx.rotate(.52);
  ctx.scale(unit, unit);
  for (let i = 0; i < 680; i++) {
    const y = i / 680 * 1.6 - .8;
    const x = Math.sin(y * 6 + .9) * (.08 - .14 * y);
    const radius = .18 + .035 * Math.sin(y * 10) - .08 * y;
    const glow = ctx.createLinearGradient(x - radius, y, x + radius, y);
    const rim = light ? '#78c6ff' : '#e4fdff';
    const fold = .48 + .24 * Math.sin(7 * y);
    for (const [at, tone] of [
      [0,'#5526ff00'], [.08,'#603dff85'], [.12,'#a2aaff'], [.18,'#4825f99a'],
      [fold,'#1253ff50'], [fold+.08,'#34aaffde'], [.86,rim], [.9,'#2362ffe5'], [1,'#0a5bff00']
    ]) glow.addColorStop(at, tone);
    ctx.fillStyle = glow;
    ctx.fillRect(x-radius, y, 2*radius, .0035);
  }
}
