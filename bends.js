import { screenVertex, shaderPass } from './webgl.js';

// glcss.dev/色彩弯折.html, with the unit-warp path and two color channels.
// Each channel has its own phase, but they move through the same field.
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform float aspect, time, light;
uniform vec3 pointer;
out vec4 color;

float band(vec2 p, float phase) {
  vec2 wave = sin(1.5*p.yx+2.0*cos(p));
  float dist = length(wave+.25*sin(5.0*wave.y+phase));
  float width = 4.0*tanh(.25*dist);
  return 1.0-exp(-4.6*exp(-4.6*width));
}

void main() {
  float t = time*.14;
  vec2 mouse = (pointer.xy-.5)*pointer.z;
  vec2 p = uv*2.0-1.0+.09*mouse;
  vec2 rotated = vec2(-p.y,p.x);
  vec2 q = rotated*vec2(clamp(aspect,.8,2.0),1);
  q /= .5+.2*dot(q,q);
  q += .2*cos(t)-7.56+.17*(mouse-rotated);
  float violet = band(q-.01,-3.0*t);
  float blue = band(q-.02,1.0-3.0*t);
  float edge = smoothstep(.09,.52,abs(uv.x-.5));
  float opacity = (.16+.34*edge)*mix(1.0,.68,light);
  vec3 rgb = violet*vec3(.37,.14,.85)+blue*vec3(.025,.46,1);
  float alpha = max(violet,blue);
  color = vec4(min(rgb,vec3(alpha)),alpha)*opacity;
}`;

export function createBends(gl) {
  const { uniforms: u } = shaderPass(gl, screenVertex, fragment);
  return ({ time, light, pointer }) => {
    const { width, height } = gl.canvas;
    gl.viewport(0,0,width,height);
    gl.uniform1f(u.aspect,width/height);
    gl.uniform1f(u.time,time);
    gl.uniform1f(u.light,light);
    gl.uniform3fv(u.pointer,pointer);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}
