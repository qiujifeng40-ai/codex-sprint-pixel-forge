// Helpers operate on a single row-major array of opaque hex colors or null.
export function resize(frame, from, to) {
  const at = v => Math.floor((v + 0.5) * from / to);
  return Array.from({length: to * to}, (_, i) => frame[at(i % to) + at(Math.floor(i / to)) * from]);
}

function fill(pixels, n, start, color) {
  const target = pixels[start];
  if (target === color) return;
  const stack = [start];
  while (stack.length) {
    const i = stack.pop();
    if (pixels[i] !== target) continue;
    pixels[i] = color;
    if (i % n) stack.push(i - 1);
    if (i % n < n - 1) stack.push(i + 1);
    if (i >= n) stack.push(i - n);
    if (i + n < pixels.length) stack.push(i + n);
  }
}

function dab(state, x, y) {
  const n = state.size;
  const pixels = state.frames[state.current];
  const color = state.tool === 'eraser' ? null : state.color;
  const xs = state.mirrorX ? [x, n - x - 1] : [x];
  const ys = state.mirrorY ? [y, n - y - 1] : [y];
  for (const j of ys) {
    for (const i of xs) {
      if (state.tool === 'fill') fill(pixels, n, i + j * n, color);
      else pixels[i + j * n] = color;
    }
  }
}

export function line(state, from, to) {
  let {x, y} = from;
  const dx = Math.abs(to.x - x), dy = -Math.abs(to.y - y);
  const sx = x < to.x ? 1 : -1, sy = y < to.y ? 1 : -1;
  let err = dx + dy;
  while (true) {
    dab(state, x, y);
    if (x === to.x && y === to.y) return;
    const e = 2 * err;
    if (e >= dy) { err += dy; x += sx; }
    if (e <= dx) { err += dx; y += sy; }
  }
}

const clamp = (v, max = 1, min = 0) => Math.min(max, Math.max(min, v));
const distance = (a,b) => Math.hypot(b.x-a.x, b.y-a.y);
const mean = (a,b) => ({x:(a.x+b.x)/2, y:(a.y+b.y)/2});

// Positions are fractions of the viewport. The same transform drives rendering,
// hit testing, and two-finger navigation at any device pixel ratio.
export function createBoard(canvas, state, events) {
  const ctx = canvas.getContext('2d', {alpha:false});
  const pointers = new Map();
  let zoom = 1, left = 0, top = 0, stroke, gesture;
  const middle = {x:0.5, y:0.5};
  function render() {
    const edge = Math.round(canvas.getBoundingClientRect().width * window.devicePixelRatio);
    if (!edge) return;
    if (canvas.width !== edge) canvas.width = canvas.height = edge;
    const n = state.size;
    const pixels = state.frames[state.current];
    const prev = state.onion && state.frames.length > 1
      ? state.frames[(state.current + state.frames.length - 1) % state.frames.length] : null;
    const xs = [], ys = [];
    for (let i = 0; i <= n; i++) {
      xs.push(Math.round((i * zoom / n - left) * edge));
      ys.push(Math.round((i * zoom / n - top) * edge));
    }
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, edge, edge);
    const block = n === 16 ? 1 : 2;
    for (let y = 0; y < n; y++) {
      if (ys[y] > edge || ys[y + 1] <= 0) continue;
      for (let x = 0; x < n; x++) {
        if (xs[x] > edge || xs[x + 1] <= 0) continue;
        const i = x + y * n;
        const w = xs[x + 1] - xs[x], h = ys[y + 1] - ys[y];
        const dark = (Math.floor(x / block) + Math.floor(y / block)) % 2 === 0;
        ctx.fillStyle = pixels[i] ?? (dark ? '#efedf9' : '#fff');
        ctx.fillRect(xs[x], ys[y], w, h);
        if (!pixels[i] && prev?.[i]) {
          ctx.fillStyle = prev[i];
          ctx.globalAlpha = .32;
          ctx.fillRect(xs[x], ys[y], w, h);
          ctx.globalAlpha = 1;
        }
      }
    }
    if (state.grid) {
      const thickness = Math.max(1, Math.round(devicePixelRatio * 0.6));
      ctx.fillStyle = 'rgba(64,51,102,.24)';
      for (let i = 1; i < n; i++) {
        ctx.fillRect(xs[i], 0, thickness, edge);
        ctx.fillRect(0, ys[i], edge, thickness);
      }
    }
    if (state.mirrorX || state.mirrorY) {
      ctx.save();
      ctx.strokeStyle = '#764bfa';
      ctx.lineWidth = 1.5 * devicePixelRatio;
      ctx.setLineDash([4 * devicePixelRatio, 3 * devicePixelRatio]);
      ctx.beginPath();
      if (state.mirrorX) { ctx.moveTo(xs[n/2],0); ctx.lineTo(xs[n/2],edge); }
      if (state.mirrorY) { ctx.moveTo(0,ys[n/2]); ctx.lineTo(edge,ys[n/2]); }
      ctx.stroke();
      ctx.restore();
    }
  }
  function transform(scale, anchor = middle, origin = {zoom, left, top, anchor}) {
    zoom = clamp(scale, 8, 1);
    left = clamp((origin.left + origin.anchor.x) * zoom / origin.zoom - anchor.x, zoom - 1);
    top = clamp((origin.top + origin.anchor.y) * zoom / origin.zoom - anchor.y, zoom - 1);
    events.zoom(zoom);
    render();
  }
  function locate(e) {
    const box = canvas.getBoundingClientRect();
    return {x:(e.clientX - box.left) / box.width, y:(e.clientY - box.top) / box.height};
  }
  function cell(pt) {
    const n = state.size;
    return {
      x: clamp(Math.floor((clamp(pt.x) + left) * n / zoom), n - 1),
      y: clamp(Math.floor((clamp(pt.y) + top) * n / zoom), n - 1)
    };
  }
  function finish(cancel = false) {
    if (!stroke) return;
    const { before, picked } = stroke;
    stroke = null;
    if (picked) {
      if (!cancel) events.pick(picked.color);
    } else {
      events.end(before, cancel);
    }
  }
  function move(e) {
    if (!pointers.has(e.pointerId)) return;
    const pt = locate(e);
    pointers.set(e.pointerId, pt);
    if (gesture) {
      const [a,b] = pointers.values();
      if (a && b) {
        const scale = gesture.zoom * distance(a,b) / gesture.distance;
        transform(scale, mean(a,b), gesture);
      } else if (a && gesture.pan) {
        transform(zoom, a, gesture);
      }
    } else if (stroke && state.tool !== 'fill') {
      const next = cell(pt);
      if (next.x === stroke.last.x && next.y === stroke.last.y) return;
      if (stroke.picked) {
        stroke.picked.color = state.frames[state.current][next.x + next.y * state.size];
      } else {
        line(state, stroke.last, next);
        events.change();
      }
      stroke.last = next;
    }
  }
  function up(e) {
    if (!pointers.has(e.pointerId)) return;
    if (e.type === 'pointerup') move(e);
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      finish(e.type === 'pointercancel');
      gesture = null;
    }
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button > 1 || pointers.size >= 2) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const pt = locate(e);
    pointers.set(e.pointerId, pt);
    if (pointers.size === 2) {
      finish(true); // The first contact belongs to a pinch, undo its temporary mark.
      const [a,b] = pointers.values();
      gesture = { zoom, left, top, anchor: mean(a,b), distance: Math.max(.01, distance(a,b)) };
    } else if (e.shiftKey || e.button === 1) {
      gesture = { zoom, left, top, anchor: pt, pan:true };
    } else {
      const last = cell(pt);
      if (state.tool === 'picker') {
        stroke = {last, picked: {color: state.frames[state.current][last.x + last.y * state.size]}};
      } else {
        stroke = {last, before: events.start()};
        line(state, last, last);
        events.change();
      }
    }
  });
  canvas.addEventListener('pointermove', move);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, up);
  // Keep Chrome's native fling suppression from swallowing the next toolbar tap.
  canvas.addEventListener('touchstart', e => e.preventDefault(), {passive:false});
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  new ResizeObserver(render).observe(canvas);
  const levels = [1,1.5,2,3,4,6,8];
  return {
    render, finish,
    get zoom() { return zoom; },
    reset: () => transform(1),
    plus: () => transform(levels.find(v => v > zoom + .001) || 8),
    minus: () => transform(levels.slice().reverse().find(v => v < zoom - .001) || 1)
  };
}
