import { createPearl } from './pearl.js';
import { $, t, params, updateURL } from './ui.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const light = () => document.documentElement.dataset.theme === 'light';

function size(canvas, budget) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(2, devicePixelRatio, Math.sqrt(budget / (w * h)));
  const width = Math.max(1, Math.round(w * scale)), height = Math.max(1, Math.round(h * scale));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

// Draw a stack of illuminated cross sections. Sampling the x coordinate
// through a sawtooth gives the glass ridges in the CPU preview.
function ribbon(canvas, phase, amplitude, glass, pointer) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  const gradient = ctx.createLinearGradient(0, height, width, 0);
  const stops = light() ? ['#6330d4','#6941f3','#2651e7','#008beb','#4633ec'] :
    ['#6233fd','#a684ff','#5284ff','#77edff','#6145fa'];
  stops.forEach((color, i) => gradient.addColorStop(i / 4, color));
  ctx.strokeStyle = gradient;
  ctx.lineWidth = Math.max(1, height / 360);
  const lines = 46, steps = 180;
  for (let i = 0; i < lines; i++) {
    const a = i / (lines - 1);
    ctx.beginPath();
    ctx.globalAlpha = .18 + .6 * (1 - a) ** 2 + .15 * Math.sin(a * Math.PI * 6) ** 2;
    for (let j = 0; j <= steps; j++) {
      const u = j / steps;
      const x = u + glass * ((u * 28 * width / height) % 1 - .5) * .09;
      const curl = Math.sin(7 * x + phase + 2.1 * a);
      const wave = Math.cos(11 * x - .48 * phase - 2.7 * a);
      const hit = pointer[2] * Math.exp(-22 * (x - pointer[0]) ** 2) * (.5 - pointer[1]);
      const y = .5 + amplitude * (.22 * curl + .135 * wave + .12 * (a - .5) + .4 * hit);
      ctx.lineTo(u * width, y * height);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function lab() {
  const stage = $('.stage'), form = $('.controls'), play = $('#play'), engine = $('#engine');
  const gpu = stage.querySelector('canvas'), cpu = document.createElement('canvas');
  const inputs = [...form.querySelectorAll('input')];
  let render, frame, last = 0, time = 0, pointer = [.5,.5,0], pulse = [0,0,10];
  let paused = reduced.matches || params.get('paused') === '1';
  for (const input of inputs) if (params.has(input.id)) input.value = params.get(input.id);
  if (params.get('engine') === 'cpu') engine.value = 'cpu';

  function initGPU() {
    try {
      const gl = gpu.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' });
      if (gl && !gl.isContextLost()) render = createPearl(gl);
    } catch { render = null; }
    engine.options[0].disabled = !render;
    $('#fallback').hidden = !!render;
    if (!render) engine.value = 'cpu';
  }
  function draw(now) {
    frame = 0;
    if (!paused && now - last < 32) return schedule();
    const delta = !paused && last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    time += delta * $('#speed').valueAsNumber / 100;
    pulse[2] += delta;
    const amplitude = .2 + $('#depth').valueAsNumber * .012;
    const glass = $('#glass').valueAsNumber / 100;
    const useGPU = render && engine.value === 'gpu';
    const canvas = useGPU ? gpu : cpu;
    if (stage.firstChild !== canvas) stage.replaceChildren(canvas);
    size(canvas, useGPU ? 610000 : 840000);
    canvas.style.filter = `hue-rotate(${$('#colour').value}deg)`;
    if (useGPU) render({ time, light: light(), pointer, pulse, amplitude, glass });
    else ribbon(cpu, .5 + time * .52, amplitude, glass, pointer);
    if (!paused && $('#speed').valueAsNumber) schedule();
  }
  function schedule() {
    if (!document.hidden && !$('dialog[open]')) frame ||= requestAnimationFrame(draw);
  }
  function refresh(save = true) {
    if (!render) engine.value = 'cpu';
    const values = { engine: engine.value, paused: paused ? '1' : '' };
    for (const input of inputs) {
      values[input.id] = input.value;
      input.parentNode.querySelector('output').value = input.value + (input.id === 'colour' ? '°' : '%');
    }
    if (save) updateURL(values);
    play.textContent = paused ? t.play : t.pause;
    last = 0;
    schedule();
  }
  initGPU();
  gpu.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    render = null;
    engine.options[0].disabled = true;
    $('#fallback').hidden = false;
    refresh(false);
  });
  gpu.addEventListener('webglcontextrestored', () => { initGPU(); refresh(false); });
  play.addEventListener('click', () => { paused = !paused; refresh(); });
  form.addEventListener('input', () => refresh());
  form.addEventListener('reset', () => requestAnimationFrame(() => {
    time = 0;
    paused = reduced.matches;
    refresh();
  }));
  stage.addEventListener('pointermove', event => {
    const bounds = stage.getBoundingClientRect();
    pointer = [(event.clientX - bounds.left) / bounds.width, 1 - (event.clientY - bounds.top) / bounds.height, 1];
    schedule();
  });
  stage.addEventListener('pointerleave', () => { pointer[2] = 0; schedule(); });
  stage.addEventListener('pointerdown', () => { if (!paused) pulse = [...pointer.slice(0,2),0]; });
  reduced.addEventListener('change', () => { paused = reduced.matches; refresh(); });
  document.addEventListener('visibilitychange', schedule);
  new ResizeObserver(schedule).observe(stage);
  new MutationObserver(schedule).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  new MutationObserver(schedule).observe($('#finder'), { attributeFilter: ['open'] });
  refresh(false);
}
