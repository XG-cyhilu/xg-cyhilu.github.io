import { screenVertex, shaderPass } from './webgl.js';

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform float time, light, aspect, amplitude, glass;
uniform vec3 pointer, pulse;
out vec4 color;

// Iridescence field from glcss.dev/珠光.html, sampled along a broad sweep.
vec3 pearl(vec2 p, float t) {
  float d = -.5*t, a = 0.0;
  for (int i=0; i<8; i++) {
    float f = float(i);
    a += cos(f-d-a*p.x);
    d += sin(p.y*f+a);
  }
  d += .5*t;
  vec3 wave = vec3(cos(p*vec2(d,a))*.6+.4,cos(a+d)*.5+.5);
  return cos(wave*cos(vec3(d,a,2.5))*.5+.5);
}

// A soft shadow below the fold and a narrower highlight on its lip.
vec4 silk(float h, vec3 tint, vec3 highlight, float gloss) {
  float side = smoothstep(-.025,.025,h);
  float body = exp(-abs(h)*mix(7.0,21.0,side));
  float rim = exp(-abs(h)*mix(48.0,155.0,side));
  float alpha = .8*body+.2*exp(-4.8*abs(h));
  vec3 ink = mix(tint,highlight,rim*gloss);
  return vec4(ink,1)*alpha*mix(1.0,.72,light);
}

void main() {
  float t = time*.32;
  vec2 p = uv, scale = vec2(aspect,1);
  // A vertical prism offsets alternating slices of the underlying light.
  float flute = fract(p.x*aspect*28.0);
  p.x += glass*(flute-.5)*.09;
  p.y = .5+(p.y-.5)/amplitude;
  if (pulse.z < 3.0) {
    vec2 delta = (uv-pulse.xy)*scale;
    float spin = .9*exp(-dot(delta,delta)*16.0-2.0*pulse.z);
    p = pulse.xy+mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*delta/scale;
  }
  vec2 offset = (uv-pointer.xy)*scale;
  float touch = pointer.z*exp(-10.0*dot(offset,offset));
  p.y += .06*touch;

  float x = p.x;
  float curl = .36+.18*x+.15*sin(6.45*x-2.52+.48*t);
  float rise = .265+.43*smoothstep(.3,.93,x)
             + .071*sin(7.85*x-.57*t+.28)+.024*sin(.79*t-4.0*x);
  float h = p.y-rise;
  vec3 film = pearl(vec2((x-.63)*1.15+.035*sin(.65*t),.94*h+.09),t);
  float sheen = smoothstep(.58,1.0,film.g);

  vec4 back = silk(p.y-curl,vec3(.31,.13,.96),vec3(.78,.69,1),.75);
  back *= .55+.25*film.r;

  // Let the inner crease approach and leave the leading edge as it moves.
  float crease = h+.096+.079*sin(7.5*x-2.9+.55*t);
  float fold = exp(-24.0*abs(crease));
  vec3 tint = mix(vec3(.14,.12,.81),vec3(.02,.49,1),smoothstep(-.16,.02,h));
  tint = mix(tint,vec3(.35,.22,1),fold*film.r);
  tint += vec3(.02,.18,.04)*sheen*exp(-7.0*abs(h));
  vec4 front = silk(h, tint, vec3(.77,.98,1),.55+.43*sheen);
  color = front+back*(1.0-front.a);
  color.rgb *= 1.0-glass*.38*flute;
  color += glass*(1.0-color.a)*vec4(.8,.93,1,1)*pow(1.0-flute,8.0)*.42;
}`;

export function createPearl(gl) {
  const { uniforms: u } = shaderPass(gl, screenVertex, fragment);
  return ({ time, light, pointer, pulse, amplitude = 1, glass = 0 }) => {
    const { width, height } = gl.canvas;
    gl.viewport(0,0,width,height);
    gl.uniform1f(u.aspect,width/height);
    gl.uniform1f(u.time,time);
    gl.uniform1f(u.light,light);
    gl.uniform1f(u.amplitude,amplitude);
    gl.uniform1f(u.glass,glass);
    gl.uniform3fv(u.pointer,pointer);
    gl.uniform3fv(u.pulse,pulse);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

