// Static height field. Redraw only when the hero changes size or palette.
(() => {
  const canvas = document.querySelector('#terrain');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { sin, cos, exp, floor } = Math;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  function hash(x, y) {
    const n = sin(127.1 * x + 311.7 * y) * 43758.5453;
    return n - floor(n);
  }
  function noise(x, y) {
    const i = floor(x), j = floor(y);
    const u = smooth(x - i), v = smooth(y - j);
    return mix(mix(hash(i, j), hash(i + 1, j), u),
      mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) - .5;
  }

  function elevation(x, depth) {
    const y = depth + .036 * sin(19 * x) + .026 * cos(32 * x - 6 * depth);
    const peak = (cx, cy, w, h) => exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2));
    const ridges = .42 * peak(.56, .35, .116, .205) + .22 * peak(.31, .42, .10, .164)
      + .236 * peak(.79, .42, .104, .21) + .175 * peak(.435, .68, .15, .125)
      + .11 * peak(.68, .8, .16, .115);
    const detail = .092 * noise(14 * x, y * 7) + .04 * noise(31 * x, y * 12)
      + .015 * noise(58 * x, y * 27) + .007 * noise(121 * x, y * 55);
    return ridges + detail * (.72 + 2.55 * ridges) + .025 * sin(17 * x - 12 * y);
  }

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const light = document.documentElement.dataset.theme === 'light';
    const ink = light ? '0,95,180' : '100,198,255';
    const paper = light ? '#f3f6fa' : '#090d12';
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const glow = ctx.createRadialGradient(.55*w, .52*h, 0, .55*w, .52*h, .45*w);
    glow.addColorStop(0, light ? '#61bcff42' : '#007eef35');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Project rows from back to front. A filled silhouette clips hidden lines.
    const rows = h < 250 ? 44 : 72;
    const columns = rows * 2;
    const peaks = [null, null, null];
    const surface = ctx.createLinearGradient(0, h * .15, 0, h);
    const lines = ctx.createLinearGradient(0, h * .15, 0, h);
    surface.addColorStop(0, light ? '#89cfff' : '#0e4b88');
    surface.addColorStop(.48, light ? '#d1eaff' : '#071f3d');
    surface.addColorStop(1, paper);
    lines.addColorStop(0, light ? '#056ec6' : '#b1efff');
    lines.addColorStop(.38, light ? '#1981cf' : '#45b6ff');
    lines.addColorStop(.72, light ? '#5899dc' : '#2075c0');
    lines.addColorStop(1, light ? '#87c8ff' : '#195483');

    let last;
    for (let j = 0; j <= rows; j++) {
      const depth = j / rows;
      const row = [];
      const path = new Path2D();
      const ribs = new Path2D();
      for (let i = -columns / 2; i < columns * 1.15; i++) {
        const u = .5 + (i / columns - .5) * (.76 + depth * .6) + (depth - .5) * .34;
        const x = u * w;
        const z = elevation(u, depth);
        const y = h * (.432 + .578 * depth - z);
        const p = { x, y, z };
        if (last) {
          const q = last[row.length];
          if (q.y < y) {
            ribs.moveTo(q.x, q.y);
            ribs.lineTo(x, y);
          }
        }
        path.lineTo(x, y);
        row.push(p);
        const k = u < .365 ? 0 : u > .724 ? 2 : 1;
        if (u > .24 && u < .86 && (!peaks[k] || y < peaks[k].y)) peaks[k] = p;
      }
      const fill = new Path2D(path);
      fill.lineTo(2*w, 2*h);
      fill.lineTo(-w, 2*h);
      ctx.fillStyle = surface;
      ctx.fill(fill);
      ctx.strokeStyle = lines;
      ctx.lineWidth = .7;
      ctx.globalAlpha = j % 5 === 0 ? .95 : .73;
      ctx.stroke(path);
      ctx.globalAlpha = .62;
      ctx.stroke(ribs);
      ctx.globalAlpha = 1;
      ctx.fillStyle = light ? '#045296' : '#b9eeff';
      for (const p of row) {
        if (hash(p.x, j) > .967) ctx.fillRect(p.x - .75, p.y - .75, 1.5, 1.5);
      }
      last = row;
    }

    const fade = (x, y, stops) => {
      const gradient = ctx.createLinearGradient(0, 0, x, y);
      for (const [at, opacity] of stops) gradient.addColorStop(at, `rgba(0,0,0,${opacity})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    };
    ctx.globalCompositeOperation = 'destination-in';
    fade(w, 0, [[0, 0], [.12, .14], [.29, .93], [.55, 1], [.78, .91], [1, 0]]);
    fade(0, h, [[0, 0], [.25, 1], [.65, .95], [.84, .5], [1, 0]]);
    ctx.globalCompositeOperation = 'source-over';

    // Survey marks and elevation readings in model units.
    const cross = (x, y, size) => {
      ctx.fillRect(x - size, y, 2 * size + 1, 1);
      ctx.fillRect(x, y - size, 1, 2 * size + 1);
    };
    ctx.fillStyle = `rgba(${ink},.55)`;
    for (const [x, y] of [[.18,.22], [.41,.16], [.83,.23], [.26,.81], [.8,.83]]) {
      cross(Math.round(w*x), Math.round(h*y), 4);
    }
    ctx.font = `${w < 760 ? 9 : 11}px "Plex Mono", monospace`;
    ctx.lineWidth = 1;
    peaks.forEach(({ x, y, z }, index) => {
      const top = Math.max(16, y - (index === 1 ? .107 : .1) * h);
      const centered = index === 2 || w < 600;
      ctx.strokeStyle = `rgba(${ink},.78)`;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, top);
      if (!centered) ctx.lineTo(x + 16, top);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = light ? '#006abc' : '#e5faff';
      ctx.fillRect(x - 2, y - 2, 4, 4);
      ctx.fillStyle = `rgb(${ink})`;
      ctx.textAlign = centered ? 'center' : 'left';
      ctx.fillText(`Z ${z >= 0 ? '+' : ''}${(z * 1000).toFixed(1)}`, centered ? x : x + 20, centered ? top - 4 : top + 4);
    });
  }

  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  document.fonts.ready.then(draw);
})();
