import { createPlasma, drawPlasmaFallback } from './plasma.js';
import { createBends } from './bends.js';
import { t } from './ui.js';

const root = document.documentElement;
const toggle = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const labels = [t.pause, t.play];
let paused = reduced.matches;
let frame = 0, last = 0;

// A canvas that has acquired a WebGL context cannot switch to Canvas 2D.
function fallback(canvas, lower, light) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0,0,width,height);
  ctx.save();
  if (lower) {
    ctx.scale(width,height);
    for (const side of [0,1]) {
      const wash = ctx.createRadialGradient(side,.3+.4*side,0,side,.3+.4*side,.58);
      const tone = side ? '#326dff' : '#713fff';
      wash.addColorStop(0,tone+'15');
      wash.addColorStop(.36,tone+(light ? '26' : '48'));
      wash.addColorStop(.52,tone+'18');
      wash.addColorStop(1,tone+'00');
      ctx.fillStyle = wash;
      ctx.fillRect(0,0,1,1);
    }
  } else drawPlasmaFallback(ctx,light);
  ctx.restore();
}

function effect(selector, create) {
  const host = document.querySelector(selector);
  const canvas = document.createElement('canvas');
  const lower = create === createBends;
  let render, backup;
  const state = {
    host, time: 0, pointer: [.5,.5,0], pulse: [0,0,10],
    get animated() { return !!render; },
    budget: lower ? 480000 : 520000, interval: 1000/(lower ? 20 : 30), slow: 0
  };

  function useBackup(error) {
    if (error) console.warn('WebGL 初始化失败，已切换到 Canvas 2D。',error);
    render = null;
    backup ??= document.createElement('canvas');
    host.replaceChildren(backup);
    toggle.hidden = !plasma.animated && !bends.animated;
  }
  function init() {
    try {
      const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' });
      if (!gl || gl.isContextLost()) return useBackup();
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      if (info && /SwiftShader|Basic Render|llvmpipe|WARP/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) {
        state.budget = lower ? 98000 : 180000;
        state.interval = 1000/12;
      }
      render = create(gl);
      host.replaceChildren(canvas);
      toggle.hidden = false;
    } catch (error) { useBackup(error); }
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    useBackup();
    refresh();
  });
  canvas.addEventListener('webglcontextrestored', () => { init(); refresh(); });

  state.resize = () => {
    if (!host.firstChild) init();
    const w = host.clientWidth, h = host.clientHeight;
    const target = render ? canvas : backup;
    const ratio = Math.min(devicePixelRatio,lower ? .72 : 1.6,Math.sqrt(state.budget/(w*h)));
    const width = Math.max(1,Math.round(w*ratio)), height = Math.max(1,Math.round(h*ratio));
    if (target.width !== width) target.width = width;
    if (target.height !== height) target.height = height;
    state.light = root.dataset.theme === 'light';
    if (!render) fallback(backup,lower,state.light);
  };
  state.draw = () => {
    if (!render) return false;
    try { render(state); }
    catch (error) {
      useBackup(error);
      state.resize();
      return false;
    }
    return true;
  };
  return state;
}

const plasma = effect('.plasma',createPlasma);
const bends = effect('.color-bends',createBends);
let active, mouse;

// There is only one animation loop. The inactive canvas holds its last
// composited frame while both sections are visible at the scroll boundary.
function draw(now) {
  const s = active;
  const elapsed = last ? now-last : 0;
  if (last && elapsed < s.interval-2) {
    frame = requestAnimationFrame(draw);
    return;
  }
  // Lower resolution and frame rate only on sustained slow frames.
  s.slow = elapsed > Math.max(65,s.interval*1.7) ? s.slow+1 : 0;
  if (s.slow === 3) {
    s.slow = 0;
    const canvas = s.host.firstChild;
    s.budget = Math.max(90000,canvas.width*canvas.height*.65);
    s.interval = Math.min(1000/12,s.interval*1.4);
    s.resize();
  }
  last = now;
  const dt = paused ? 0 : Math.min(.1,elapsed/1000);
  s.time += dt;
  s.pulse[2] = Math.min(10,s.pulse[2]+dt);
  const p = s.pointer;
  if (mouse) {
    const k = 1-Math.exp(-dt*8);
    p[0] += (mouse[0]-p[0])*k;
    p[1] += (mouse[1]-p[1])*k;
  }
  p[2] += (Number(!!mouse)-p[2])*(1-Math.exp(-dt*(mouse ? 4 : 2)));
  if (s.draw() && !paused) frame = requestAnimationFrame(draw);
}

function refresh() {
  cancelAnimationFrame(frame);
  last = 0;
  mouse = null;
  if (!active || document.hidden || document.querySelector('dialog[open]')) return;
  active.resize();
  if (active.animated) frame = requestAnimationFrame(draw);
}

new IntersectionObserver(([entry]) => {
  // In short landscape viewports the artwork can start below the fold.
  if (entry.boundingClientRect.top >= 0) active = entry.isIntersecting ? plasma : null;
  else active = entry.intersectionRatio >= .22 ? plasma : bends;
  refresh();
}, { threshold: [0,.22] }).observe(plasma.host);

// Paint the project background as its heading enters, before it takes
// over the animation loop from the hero.
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  if (!bends.host.firstChild) {
    bends.resize();
    bends.draw();
  }
}).observe(document.querySelector('#projects .heading'));

const resize = new ResizeObserver(entries => {
  if (entries.some(entry => entry.target === active?.host)) refresh();
});
resize.observe(plasma.host);
resize.observe(bends.host);
new MutationObserver(() => {
  // Re-tint the retained frame as well, without starting a second loop.
  const other = active === plasma ? bends : plasma;
  if (other.host.firstChild) {
    other.resize();
    other.draw();
  }
  refresh();
}).observe(root,{ attributes: true, attributeFilter: ['data-theme'] });
for (const dialog of document.querySelectorAll('dialog')) {
  new MutationObserver(refresh).observe(dialog,{ attributes: true, attributeFilter: ['open'] });
}
document.addEventListener('visibilitychange',refresh);

function motion(stop) {
  paused = stop;
  toggle.classList.toggle('paused',paused);
  toggle.title = labels[Number(paused)];
  toggle.setAttribute('aria-label',toggle.title);
  refresh();
}
toggle.querySelector('span').textContent = labels[1];
toggle.addEventListener('click', () => motion(!paused));
reduced.addEventListener('change', () => motion(reduced.matches));
motion(paused);

function point(event) {
  const box = active.host.getBoundingClientRect();
  const x = (event.clientX-box.left)/box.width, y = 1-(event.clientY-box.top)/box.height;
  return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? [x,y] : null;
}
window.addEventListener('pointermove', event => {
  if (active && !paused && event.isPrimary) mouse = point(event);
}, { passive: true });
root.addEventListener('pointerleave', () => { mouse = null; });
window.addEventListener('pointerup', event => {
  if (event.pointerType === 'touch') mouse = null;
});
window.addEventListener('pointerdown', event => {
  if (active !== plasma || paused || event.button !== 0 || !event.isPrimary) return;
  if (event.target.closest('a,button,dialog,header')) return;
  const hit = point(event);
  if (hit) plasma.pulse = [...hit,0];
});
