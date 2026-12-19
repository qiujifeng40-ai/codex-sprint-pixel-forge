import {enableReorder} from './timeline.js';
import {palettes, templates} from './art.js';
import {decorate, icon} from './icons.js';
import {encodeGIF, encodePNG, paint} from './export.js';
import {createBoard, resize} from './editor.js';

const $ = selector => document.querySelector(selector);
const bind = (selector, fn) => { $(selector).onclick = fn; };
const pressed = (el, value) => el.setAttribute('aria-pressed', String(value));
const sizes = [16, 24, 32];
const tools = ['pen','eraser','fill','picker'];
const switches = ['grid','mirrorX','mirrorY','onion'];
const storageKey = 'pixel-forge.draft.v1';
const maxFrames = 64, historyLimit = 80;
const undoStack = [], redoStack = [];
const blank = size => Array(size * size).fill(null);
const isColor = value => typeof value === 'string' && /^#[0-9A-F]{6}$/.test(value);
function project(template, size = template.size) {
  const {id, fps} = template;
  const frames = template.versions?.[size] || template.frames;
  return {size, template:id, fps, frames:frames.map(frame => frame.slice()), current:0};
}
function readDraft() {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey));
    if (s && sizes.includes(s.size) && Array.isArray(s.frames) && s.frames.length && s.frames.length <= maxFrames &&
      s.frames.every(f => Array.isArray(f) && f.length === s.size ** 2 && f.every(c => c === null || isColor(c))) &&
      s.frames[s.current] && Number.isInteger(s.current) && Number.isInteger(s.fps) && s.fps >= 2 && s.fps <= 16 &&
      tools.includes(s.tool) && isColor(s.color) && Number.isInteger(s.palette) && palettes[s.palette] &&
      [...switches, 'playing'].every(k => typeof s[k] === 'boolean')) return s;
  } catch { /* A disabled or full storage area must not prevent drawing. */ }
}
const state = readDraft() || {
  ...project(templates[0]), palette:0, color:'#FF004D', tool:'pen', playing:true,
  mirrorX:false, mirrorY:false, onion:false, grid:false
};
const save = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    $('#saving').classList.remove('error');
    $('#saving span').textContent = '已保存';
  } catch {
    $('#saving').classList.add('error');
    $('#saving span').textContent = '未保存';
  }
};
let noticeTimer;
function notify(message) {
  clearTimeout(noticeTimer);
  $('#notice').textContent = message;
  $('#notice').classList.add('show');
  noticeTimer = setTimeout(() => $('#notice').classList.remove('show'), 1600);
}

decorate(document);
let playIndex = state.current, playTimer;
function drawThumb(canvas, pixels, size = state.size) {
  if (!canvas) return;
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), pixels, size);
}
function drawPreview() {
  drawThumb($('#player'), state.frames[playIndex]);
}
function playback() {
  clearInterval(playTimer);
  pressed($('#preview'), state.playing);
  $('#preview').setAttribute('aria-label', state.playing ? '暂停动画' : '播放动画');
  $('#preview-icon').innerHTML = icon(state.playing ? 'pause' : 'play');
  if (!state.playing || playIndex >= state.frames.length) playIndex = state.current;
  drawPreview();
  if (state.playing && state.frames.length > 1 && !document.hidden) {
    playTimer = setInterval(() => {
      playIndex = (playIndex + 1) % state.frames.length;
      drawPreview();
    }, 1000 / state.fps);
  }
}

// Pixel edits use copy-on-write. Every other frame is shared by history entries.
function snapshot() {
  const {size, current, frames, fps, template} = state;
  return {size, current, frames:frames.slice(), fps, template};
}
function historyButtons() {
  $('#undo').disabled = !undoStack.length;
  $('#redo').disabled = !redoStack.length;
}
function commit(before) {
  undoStack.push(before);
  if (undoStack.length > historyLimit) undoStack.shift();
  redoStack.length = 0;
  historyButtons();
  save();
}
function travel(from, to) {
  board.finish();
  if (!from.length) return;
  to.push(snapshot());
  const before = from.pop();
  const changedSize = before.size !== state.size;
  Object.assign(state, before);
  if (changedSize) board.reset();
  refresh();
  save();
}
function edit(fn) {
  board.finish();
  const before = snapshot();
  fn();
  commit(before);
  refresh();
}
function updatePixels() {
  board.render();
  drawThumb($('#frames .frame[aria-current=true] canvas'), state.frames[state.current]);
  if (playIndex === state.current) drawPreview();
}
const board = createBoard($('#canvas'), state, {
  start() {
    const before = snapshot();
    state.frames[state.current] = state.frames[state.current].slice();
    return before;
  },
  change: updatePixels,
  end(before, cancel) {
    if (cancel || state.frames[state.current].every((c,i) => c === before.frames[state.current][i])) {
      state.frames = before.frames;
      updatePixels();
    } else commit(before);
  },
  pick(color) {
    if (color === null) { notify('这里是透明像素'); return; }
    useColor(color);
  },
  zoom(level) {
    $('#reset').textContent = Math.round(level * 100) + '%';
    $('#minus').disabled = level === 1;
    $('#plus').disabled = level === 8;
  }
});

function toolUI() {
  document.querySelectorAll('[data-tool]').forEach(el => pressed(el, el.dataset.tool === state.tool));
  for (const key of switches) pressed($('#' + key), state[key]);
}
function setTool(name) {
  state.tool = name;
  toolUI();
  save();
}
function useColor(color) {
  state.color = color;
  setTool(state.tool === 'fill' ? 'fill' : 'pen');
  renderPalette();
}
function renderPalette() {
  const palette = palettes[state.palette];
  const custom = !palette.colors.includes(state.color);
  $('#palette-menu span').textContent = palette.name;
  $('#custom').classList.toggle('active', custom);
  $('#color-wheel').style.background = custom ? state.color : '';
  $('#color-name').textContent = custom ? state.color : '自定义';
  $('#custom').setAttribute('aria-label', '自定义颜色，当前 ' + state.color);
  $('#swatches').replaceChildren();
  for (const color of palette.colors) {
    const swatch = document.createElement('button');
    swatch.className = 'swatch';
    swatch.setAttribute('aria-label', '颜色 ' + color);
    swatch.title = color;
    swatch.style.setProperty('--color', color);
    pressed(swatch, color === state.color);
    if (color === state.color) {
      swatch.innerHTML = icon('check');
      const [r,g,b] = color.slice(1).match(/../g).map(c => parseInt(c,16));
      swatch.classList.toggle('light', r*.299 + g*.587 + b*.114 > 155);
    }
    swatch.onclick = () => useColor(color);
    $('#swatches').append(swatch);
  }
}

function selectFrame(index) {
  if (index === state.current) return;
  state.current = index;
  playIndex = index;
  renderFrames();
  board.render();
  drawPreview();
  save();
}
function renderFrames() {
  const list = $('#frames');
  const add = $('#add-frame');
  const scroll = list.scrollLeft;
  list.replaceChildren();
  state.frames.forEach((pixels, i) => {
    const button = document.createElement('button');
    button.className = 'frame checker';
    button.dataset.index = i;
    button.setAttribute('aria-label', '第 ' + (i + 1) + ' 帧');
    button.setAttribute('aria-current', String(i === state.current));
    button.innerHTML = '<canvas></canvas><span>' + (i + 1) + '</span>';
    drawThumb(button.firstElementChild, pixels);
    button.onclick = () => selectFrame(i);
    list.append(button);
  });
  list.append(add);
  list.scrollLeft = scroll;
  const current = list.children[state.current].getBoundingClientRect();
  const bounds = list.getBoundingClientRect();
  if (current.left < bounds.left) list.scrollLeft += current.left - bounds.left;
  if (current.right > bounds.right) list.scrollLeft += current.right - bounds.right;
  if (state.current === state.frames.length - 1) list.scrollLeft = list.scrollWidth;
  $('#delete-frame').disabled = state.frames.length === 1;
  $('#move-left').disabled = state.current === 0;
  $('#move-right').disabled = state.current === state.frames.length - 1;
}
function insert(copy) {
  if (state.frames.length >= maxFrames) return notify('一个工程最多可放 64 帧');
  edit(() => {
    const next = copy ? state.frames[state.current] : blank(state.size);
    state.frames.splice(++state.current, 0, next);
  });
}
function reorder(from, to) {
  if (from === to || to < 0 || to >= state.frames.length) return;
  edit(() => {
    const [moved] = state.frames.splice(from, 1);
    state.frames.splice(to, 0, moved);
    state.current = to;
  });
}
function refresh() {
  $('#size').value = state.size;
  $('#size-text').textContent = state.size + ' × ' + state.size;
  $('#fps span').textContent = state.fps + ' FPS';
  toolUI();
  historyButtons();
  renderPalette();
  renderFrames();
  board.render();
  playIndex = state.current;
  playback();
}

for (const key of switches) {
  bind('#' + key, () => {
    state[key] = !state[key];
    toolUI();
    board.render();
    save();
    if (key === 'onion' && state.onion && state.frames.length === 1) notify('添加一帧后即可描摹上一帧');
  });
}
document.querySelectorAll('[data-tool]').forEach(el => { el.onclick = () => setTool(el.dataset.tool); });
bind('#undo', () => travel(undoStack, redoStack));
bind('#redo', () => travel(redoStack, undoStack));
bind('#add-frame', () => insert(false));
bind('#copy-frame', () => insert(true));
bind('#delete-frame', () => {
  if (state.frames.length === 1) return;
  edit(() => {
    state.frames.splice(state.current, 1);
    state.current = Math.min(state.current, state.frames.length - 1);
  });
});
bind('#move-left', () => reorder(state.current, state.current - 1));
bind('#move-right', () => reorder(state.current, state.current + 1));
bind('#preview', () => {
  state.playing = !state.playing;
  playback();
  save();
});
for (const key of ['minus','plus','reset']) bind('#' + key, board[key]);
// Unedited templates have bespoke art at all three resolutions. Other frames
// retain their source until the next brush edit, avoiding cumulative rounding.
const resizeSources = new WeakMap();
function scaledFrame(frame, to) {
  const source = resizeSources.get(frame) || {pixels:frame, size:state.size};
  const template = templates.find(t => t.id === state.template);
  const index = template?.versions[source.size].findIndex(f =>
    f.every((color, i) => color === source.pixels[i])) ?? -1;
  if (to === source.size) return source.pixels;
  const result = index >= 0 ? template.versions[to][index].slice() : resize(source.pixels, source.size, to);
  resizeSources.set(result, source);
  return result;
}
$('#size').onchange = e => {
  const next = Number(e.target.value);
  if (next === state.size || !sizes.includes(next)) return;
  edit(() => {
    state.frames = state.frames.map(f => scaledFrame(f, next));
    state.size = next;
    board.reset();
  });
  notify('已调整所有帧尺寸，可撤销');
};
document.addEventListener('visibilitychange', playback);
window.addEventListener('pagehide', () => { board.finish(); save(); });

const modal = $('#modal');
const content = $('#modal-content');
let cleanup;
function show(title, html, type = '') {
  cleanup?.();
  cleanup = null;
  modal.className = type;
  $('#modal-title').textContent = title;
  content.innerHTML = html;
  decorate(content);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function close() { modal.close(); }
bind('#close', close);
modal.onclose = () => {
  if (modal.open) return;
  cleanup?.();
  cleanup = null;
  content.replaceChildren();
};
modal.onclick = e => {
  if (e.target !== modal) return;
  const rect = modal.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close();
};

bind('#templates', () => {
  show('精选模板', '<div id="gallery"></div><button class="key full" id="blank"><i data-icon="frame"></i>新建空白画布</button>');
  const apply = template => {
    edit(() => {
      Object.assign(state, project(template, state.size));
      state.tool = 'pen';
      state.playing = true;
      board.reset();
    });
    close();
  };
  templates.forEach(t => {
    const el = document.createElement('button');
    el.className = 'template';
    el.dataset.template = t.id;
    el.innerHTML = '<canvas class="checker"></canvas><span>' + t.name + '<small>' + t.frames.length + ' 帧</small></span>';
    drawThumb(el.firstElementChild, t.versions[state.size][0]);
    el.onclick = () => apply(t);
    $('#gallery').append(el);
  });
  let frame = 0;
  const timer = setInterval(() => {
    frame++;
    const thumbs = document.querySelectorAll('#gallery canvas');
    templates.forEach((t,i) => drawThumb(thumbs[i], t.versions[state.size][frame % t.frames.length]));
  }, 280);
  cleanup = () => clearInterval(timer);
  bind('#blank', () => apply({id:'blank', size:state.size, fps:state.fps, frames:[blank(state.size)]}));
});
bind('#palette-menu', () => {
  show('选择调色板', '<div class="palette-list"></div>');
  palettes.forEach((palette, i) => {
    const el = document.createElement('button');
    el.dataset.palette = i;
    pressed(el, i === state.palette);
    el.innerHTML = '<span>' + palette.name + (i === state.palette ? icon('check') : '') + '</span><div>' +
      palette.colors.map(c => '<b style="background:' + c + '"></b>').join('') + '</div>';
    el.onclick = () => {
      state.palette = i;
      useColor(palette.colors[i === 1 ? 0 : 8]);
      close();
    };
    $('.palette-list').append(el);
  });
});
bind('#fps', () => {
  show('播放速度', `
    <div class="speed"><button id="slower" class="key" aria-label="降低帧率"><i data-icon="minus"></i></button>
      <output id="rate"></output><button id="faster" class="key" aria-label="提高帧率"><i data-icon="add"></i></button>
    </div>
    <input type="range" id="fps-range" min="2" max="16" value="${state.fps}" aria-label="每秒帧数">
    <div class="range-ends"><span>2 FPS</span><span>16 FPS</span></div>
    <button id="done" class="key full primary">完成</button>`);
  const slider = $('#fps-range');
  const beforeSpeed = snapshot();
  cleanup = () => {
    if (beforeSpeed.fps !== state.fps) commit(beforeSpeed);
  };
  function change() {
    state.fps = Number(slider.value);
    $('#rate').textContent = $('#fps span').textContent = state.fps + ' FPS';
    $('#slower').disabled = state.fps === 2;
    $('#faster').disabled = state.fps === 16;
    playback();
    save();
  }
  slider.oninput = change;
  bind('#slower', () => { slider.stepDown(); change(); });
  bind('#faster', () => { slider.stepUp(); change(); });
  bind('#done', close);
  change();
});

// HSV keeps the hue stable when the user drags across desaturated colors.
function toHSV(color) {
  const [r,g,b] = color.slice(1).match(/../g).map(n => parseInt(n,16) / 255);
  const v = Math.max(r,g,b), d = v - Math.min(r,g,b);
  const h = d === 0 ? 0 : v === r ? (g-b)/d : v === g ? 2+(b-r)/d : 4+(r-g)/d;
  return [(360 + 60*h) % 360, v ? d/v : 0, v];
}
function fromHSV(h,s,v) {
  return '#' + [5,3,1].map(n => {
    const k = (n + h / 60) % 6;
    const channel = v - v*s*Math.max(0, Math.min(k,4-k,1));
    return Math.round(channel * 255).toString(16).padStart(2,'0').toUpperCase();
  }).join('');
}
bind('#custom', () => {
  show('自定义颜色', `
    <div id="spectrum" aria-label="饱和度与明度"><b></b></div>
    <input type="range" id="hue" min="0" max="360" aria-label="色相">
    <div class="color-entry"><span></span><input id="hex" maxlength="7" spellcheck="false" aria-label="十六进制颜色" autocomplete="off">
    <button id="choose-color" class="key primary">使用颜色</button></div>`);
  const area = $('#spectrum'), hue = $('#hue'), hex = $('#hex');
  let [h,s,v] = toHSV(state.color);
  function render(keepInput = false) {
    const chosen = fromHSV(h,s,v);
    $('.color-entry span').style.background = chosen;
    area.style.backgroundColor = fromHSV(h,1,1);
    area.firstChild.style.left = (100*s) + '%';
    area.firstChild.style.top = (100-100*v) + '%';
    hue.value = h;
    if (!keepInput) hex.value = chosen;
    $('#choose-color').disabled = false;
  }
  function point(e) {
    const bounds = area.getBoundingClientRect();
    s = Math.max(0,Math.min(1,(e.clientX-bounds.left)/bounds.width));
    v = 1 - Math.max(0,Math.min(1,(e.clientY-bounds.top)/bounds.height));
    render();
  }
  area.onpointerdown = e => { area.setPointerCapture(e.pointerId); point(e); };
  area.onpointermove = e => { if (area.hasPointerCapture(e.pointerId)) point(e); };
  hue.oninput = () => { h = Number(hue.value); render(); };
  hex.oninput = () => {
    const color = '#' + hex.value.replace(/^#/,'').toUpperCase();
    if (!isColor(color)) { $('#choose-color').disabled = true; return; }
    [h,s,v] = toHSV(color);
    render(true);
  };
  hex.onkeydown = e => { if (e.key === 'Enter') $('#choose-color').click(); };
  bind('#choose-color', () => { useColor(fromHSV(h,s,v)); close(); });
  render();
});

const exportGIF = async () => encodeGIF(state);
const exportPNG = (scale = 8) => encodePNG(state.size, [state.frames[state.current]], scale);
const exportSpriteSheet = (scale = 1) => encodePNG(state.size, state.frames, scale);
let pngScale = 8;
function exportOptions() {
  const n = state.size, count = state.frames.length;
  show('导出作品', `
    <button class="format" id="gif" data-format="gif">
      <i data-icon="gif"></i><span>动态 GIF<small>${n*16} × ${n*16} px · ${count} 帧 · ${state.fps} FPS</small></span><i data-icon="download"></i>
    </button>
    <div class="png-format">
      <button class="format" id="png" data-format="png">
        <i data-icon="image"></i><span>单帧 PNG<small id="png-size"></small></span><i data-icon="download"></i>
      </button>
      <div class="scales" role="group" aria-label="PNG 放大倍数">
        <button data-scale="1">1×</button><button data-scale="8">8×</button><button data-scale="16">16×</button>
      </div>
    </div>
    <button class="format" id="sheet" data-format="sheet">
      <i data-icon="sheet"></i><span>精灵表 PNG<small>${count*n} × ${n} px · 横向排列 ${count} 帧</small></span><i data-icon="download"></i>
    </button>
  `);
  const options = document.querySelectorAll('[data-scale]');
  function setScale(scale) {
    pngScale = scale;
    options.forEach(b => pressed(b, Number(b.dataset.scale) === scale));
    $('#png-size').textContent = n * scale + ' × ' + n * scale + ' px · 第 ' + (state.current + 1) + ' 帧';
  }
  options.forEach(b => { b.onclick = () => setScale(Number(b.dataset.scale)); });
  setScale(pngScale);
  bind('#gif', () => download('gif', exportGIF));
  bind('#png', () => download('png', () => exportPNG(pngScale)));
  bind('#sheet', () => download('sheet', () => exportSpriteSheet()));
}

async function download(type, encode) {
  const gif = type === 'gif', sheet = type === 'sheet';
  const ext = gif ? 'gif' : 'png';
  const label = gif ? '动态 GIF' : sheet ? '精灵表 PNG' : '单帧 PNG';
  const name = 'pixel-forge-' + (gif ? 'animation' : sheet ? 'sprites' : 'frame-' + (state.current+1)) + '.' + ext;
  const height = state.size * (gif ? 16 : sheet ? 1 : pngScale);
  const count = state.frames.length;
  const info = height * (sheet ? count : 1) + ' × ' + height + ' px' +
    (gif ? ' · ' + count + ' 帧 · ' + state.fps + ' FPS' : sheet ? ' · ' + count + ' 帧' : ' · ' + pngScale + '×');
  const trigger = content.querySelector('[data-format="' + type + '"]');
  trigger.disabled = true;
  try {
    const blob = await encode();
    if (!modal.open || !trigger.isConnected) return;
    const url = URL.createObjectURL(blob);
    show(label + ' 预览', `
      <div class="output checker ${sheet ? 'strip' : ''}"><img class="pixel" alt="${label} 预览"></div>
      <p class="metadata">${info}</p>
      <div class="export-actions">
        <button id="back" class="key">其他格式</button>
        <a class="key primary" id="download" download="${name}"><i data-icon="download"></i>下载 ${ext.toUpperCase()}</a>
      </div>`);
    cleanup = () => URL.revokeObjectURL(url);
    $('.output img').src = url;
    $('#download').href = url;
    bind('#back', exportOptions);
    $('#download').click();
  } catch (err) {
    trigger.disabled = false;
    show('导出失败', '<p></p><button class="key full" id="retry">返回导出</button>');
    $('#modal-content p').textContent = err.message;
    bind('#retry', exportOptions);
  }
}
bind('#export', exportOptions);
document.addEventListener('keydown', e => {
  if (modal.open || e.target.matches('input,select')) return;
  const key = e.key.toLowerCase();
  if (['b','e','g','i','arrowleft','arrowright'].includes(key)) board.finish();
  if (e.metaKey || e.ctrlKey) {
    if (key === 'z' || key === 'y') {
      e.preventDefault();
      $(key === 'y' || e.shiftKey ? '#redo' : '#undo').click();
    }
  } else if (!e.altKey && !e.repeat) {
    const action = {b:'pen',e:'eraser',g:'fill',i:'picker'}[key];
    if (action) setTool(action);
    if (key === 'arrowleft' && state.current) selectFrame(state.current - 1);
    if (key === 'arrowright' && state.current < state.frames.length - 1) selectFrame(state.current + 1);
  }
});
enableReorder($('#frames'), reorder);
document.addEventListener('pointerdown', e => { if (e.target !== $('#canvas')) board.finish(); }, true);
board.reset();
refresh();
save();

function getState() {
  const frames = state.frames.map(f => f.slice());
  return {...state, frames, frameCount:frames.length, currentFrame:state.current,
    pixels:frames[state.current], currentPixels:frames[state.current],
    mirrorH:state.mirrorX, mirrorV:state.mirrorY, paletteName:palettes[state.palette].name,
    zoom:board.zoom, previewFrame:playIndex, undoCount:undoStack.length, redoCount:redoStack.length};
}
window.PixelForge = Object.freeze({
  getState, get state() { return getState(); },
  getPixel(x,y,frame=state.current) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= state.size || y < 0 || y >= state.size) return undefined;
    return state.frames[frame]?.[y * state.size + x];
  },
  exportGIF, exportPNG, exportSpriteSheet
});
