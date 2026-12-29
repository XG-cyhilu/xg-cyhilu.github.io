import { createContours, dayAt, drawContours2D, projectSurface } from './contours.js';

const width = 680, height = 424;
const home = { angle: .68, slope: .43 };
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const shortDate = date => date.key.slice(5).replace('-', '/');

// The GPU, Canvas fallback and hit testing share the same orthographic projection.
export function project(dates, camera = home, progress = 1) {
  const { angle, slope } = camera;
  const c = Math.cos(angle), s = Math.sin(angle);
  const scale = Math.min(52, 640 / (13*c + 8*s), 264 / ((13*s + 8*c) * slope));
  const week = [scale * c, -scale * s * slope];
  const weekday = [scale * s, scale * c * slope];
  const origin = [width/2 - 6.5 * week[0] - 4 * weekday[0], 382 - 8 * weekday[1]];
  const maxCount = Math.max(1, ...dates.map(d => d.commits.length));
  let peak = 160;
  const points = dates.map(({ index, commits }) => {
    const u = Math.floor(index / 7) + 1, v = index % 7 + 1;
    const x = origin[0] + u * week[0] + v * weekday[0];
    const y = origin[1] + u * week[1] + v * weekday[1];
    // Square-root scaling keeps small contributions legible beside busy days.
    const h = Math.sqrt(commits.length / maxCount);
    if (h) peak = Math.min(peak, (y - 55) / h);
    return { x, y, index, count: commits.length, h };
  });
  for (const point of points) {
    const t = clamp(progress * 1.4 - .4 * point.index / (dates.length - 1), 0, 1);
    point.h *= peak * (1 - (1 - t) ** 3);
  }
  return projectSurface({ width, height, origin, week, weekday, peak, points });
}

function marker(ctx, point, light, focus) {
  const { x, y, h, count } = point;
  ctx.fillStyle = light ? '#1349bc' : '#d4f5ff';
  ctx.globalAlpha = focus || count ? 1 : .65;
  ctx.beginPath();
  ctx.arc(x, y - h, focus ? 4 : count ? 2.5 : 1.8, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (focus) {
    ctx.beginPath();
    ctx.arc(x, y - h, 8, 0, 2 * Math.PI);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function perspective(ctx, dates, scene, gpu, active, light, fontSize) {
  if (gpu) gpu(scene, active, light);
  else drawContours2D(ctx, scene, light);
  for (const point of scene.points) {
    if (point.index !== active && point.visible) marker(ctx, point, light, false);
  }
  marker(ctx, scene.points[active], light, true);
  ctx.fillStyle = light ? '#455b80' : '#96acd1';
  let previous = Infinity;
  for (let i = dates.length - 1; i >= 0; i -= 7) {
    if (i !== dates.length - 1 && i % 21 !== 6) continue;
    const point = scene.points[i];
    if (previous - point.x < fontSize * 3.4) continue;
    ctx.fillText(shortDate(dates[i]), Math.min(648, point.x + scene.weekday[0]), point.y + 38);
    previous = point.x;
  }
}

function heatmap(ctx, dates, active, light, fontSize) {
  const peak = Math.max(1, ...dates.map(d => d.commits.length));
  return dates.map(({ index, key, commits }) => {
    const row = index % 7, count = commits.length;
    const x = 72 + 50 * Math.floor(index / 7), y = 63 + row * 45;
    const path = new Path2D();
    path.roundRect(x - 22, y - 19.5, 44, 39, 5);
    ctx.fillStyle = count ? `hsl(218 87% ${28 + 25 * Math.sqrt(count / peak)}%)` : light ? '#d4e1f6' : '#202c43';
    ctx.fill(path);
    if (active === index) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = light ? '#062055' : '#bef5ff';
      ctx.stroke(path);
    }
    ctx.fillStyle = light ? '#455b80' : '#acbedb';
    if (index % 14 === 0) ctx.fillText(shortDate(dates[index]), x, 395);
    if (index < 7) {
      const labels = document.documentElement.lang === 'en' ? ['Su','Mo','Tu','We','Th','Fr','Sa'] : '日一二三四五六';
      ctx.fillText(labels[new Date(key).getUTCDay()], 20, y);
    }
    if (count) {
      ctx.save();
      ctx.font = `600 ${Math.max(fontSize, 17)}px "Plex Mono", monospace`;
      ctx.fillStyle = '#fff';
      ctx.fillText(count, x, y);
      ctx.restore();
    }
    return { index, x, y, h: 19.5, path };
  });
}

export function createCalendar(chart, { preview, pick, positionTip }) {
  const canvas = document.querySelector('#contours');
  const ctx = chart.getContext('2d');
  const reset = document.querySelector('#reset-camera');
  const hint = document.querySelector('#orbit-help');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let camera = home, dates, active, flat, gpu, drag, scene;
  let paths = [], frame = 0, start = 0, visible = false, initialized = false;

  function initGPU() {
    try { gpu = createContours(canvas); }
    catch (error) {
      console.warn('WebGL 初始化失败，已切换到 Canvas 2D。', error);
      gpu = null;
    }
    schedule();
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    gpu = null;
    schedule();
  });
  canvas.addEventListener('webglcontextrestored', initGPU);

  function schedule() {
    if (visible && dates && !frame) frame = requestAnimationFrame(draw);
  }

  function draw(time) {
    frame = 0;
    const cssWidth = chart.getBoundingClientRect().width;
    if (!cssWidth) return;
    const ratio = cssWidth * Math.min(2.5, devicePixelRatio) / width;
    for (const layer of [canvas, chart]) {
      if (layer.width !== Math.round(width * ratio)) {
        layer.width = Math.round(width * ratio);
        layer.height = Math.round(height * ratio);
      }
    }
    ctx.setTransform(chart.width / width, 0, 0, chart.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const light = document.documentElement.dataset.theme === 'light';
    const fontSize = clamp(10 * width / cssWidth, 13, 21);
    ctx.font = `${fontSize}px "Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    canvas.hidden = flat || !gpu;
    reset.hidden = flat || camera === home;
    hint.hidden = flat;
    const progress = start && motion.matches ? clamp((time - start) / 820, 0, 1) : 1;
    if (flat) {
      paths = heatmap(ctx, dates, active, light, fontSize);
    } else {
      scene = project(dates, camera, progress);
      perspective(ctx, dates, scene, gpu, active, light, fontSize);
    }
    const selected = flat ? paths[active] : scene.points[active];
    positionTip(selected.x / width, (selected.y - selected.h) / height);
    if (progress < 1 && !flat) schedule();
    else start = 0;
  }

  function hit(event) {
    const bounds = chart.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (!flat) return scene && dayAt(scene, x * width, y * height, event.pointerType === 'touch' ? 18 : 9);
    return paths.find(day => ctx.isPointInPath(day.path, x * chart.width, y * chart.height))?.index;
  }
  chart.addEventListener('pointerdown', event => {
    if (flat || event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, camera };
    chart.setPointerCapture(event.pointerId);
  });
  chart.addEventListener('pointermove', event => {
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      start = 0;
      chart.classList.add('rotating');
      camera = {
        angle: clamp(drag.camera.angle + dx / chart.clientWidth * 2, .27, 1.22),
        slope: clamp(drag.camera.slope - dy / chart.clientWidth, .29, .56)
      };
      schedule();
    } else if (!drag && event.pointerType !== 'touch') {
      const index = hit(event);
      chart.classList.toggle('over-day', index !== undefined);
      if (index !== undefined && index !== active) preview(index);
    }
  });
  chart.addEventListener('lostpointercapture', () => {
    chart.classList.remove('rotating');
    drag = null;
  });
  chart.addEventListener('pointerup', event => {
    if (drag?.moved || !event.isPrimary || event.button !== 0) return;
    const index = hit(event);
    if (index !== undefined) pick(index);
  });
  chart.addEventListener('pointerleave', () => { if (!drag) preview(); });
  reset.addEventListener('click', () => {
    camera = home;
    chart.focus({ preventScroll: true });
    schedule();
  });
  new ResizeObserver(schedule).observe(chart);
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts.ready.then(schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) return;
    if (!initialized) {
      initialized = true;
      initGPU();
    } else schedule();
  }, { rootMargin: '100px' }).observe(chart);
  return {
    update(next, index, topDown) {
      if (!dates) start = performance.now();
      dates = next;
      active = index;
      flat = topDown;
      chart.classList.toggle('flat', flat);
      schedule();
    },
    highlight(index) {
      active = index;
      schedule();
    }
  };
}
