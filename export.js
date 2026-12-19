// File exporters use the project's raw colors only. Guides, onion skin and zoom never enter a file.
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, n >> 8 & 255, n & 255];
}

// Median cut is only necessary if a single frame has over 255 opaque colors.
function colorTable(colors) {
  const entries = [...colors].map(color => ({ color, rgb: rgb(color) }));
  const index = new Map([[null, 0]]);
  const table = new Uint8Array(256 * 3);
  function box(items) {
    let axis = 0, spread = -1;
    for (let c = 0; c < 3; c++) {
      const values = items.map(p => p.rgb[c]);
      const d = Math.max(...values) - Math.min(...values);
      if (d > spread) { axis = c; spread = d; }
    }
    return { items, axis, spread };
  }
  let boxes;
  if (entries.length > 255) {
    boxes = [box(entries)];
    while (boxes.length < 255) {
      boxes.sort((a, b) => a.spread - b.spread);
      const { items, axis } = boxes.pop();
      items.sort((a, b) => a.rgb[axis] - b.rgb[axis]);
      const mid = items.length >> 1;
      boxes.push(box(items.slice(0, mid)), box(items.slice(mid)));
    }
  } else {
    boxes = entries.map(item => ({ items: [item] }));
  }
  boxes.forEach(({items}, i) => {
    for (const item of items) index.set(item.color, i + 1);
    for (let c = 0; c < 3; c++) {
      table[(i + 1) * 3 + c] = Math.round(items.reduce((sum, p) => sum + p.rgb[c], 0) / items.length);
    }
  });
  return {index, table};
}

// GIF LZW codes are packed least-significant bit first. The decoder builds one
// entry behind the encoder, so the code width changes *after* the next write.
function lzw(indices) {
  const clear = 256, end = 257;
  const dictionary = new Map();
  let width = 9, next = 258, bits = 0, pending = 0;
  const bytes = [];
  function emit(code) {
    pending |= code << bits;
    bits += width;
    while (bits >= 8) {
      bytes.push(pending & 255);
      pending >>>= 8;
      bits -= 8;
    }
    if (next === 1 << width && width < 12) width++;
  }
  emit(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const suffix = indices[i];
    const key = prefix * 256 + suffix;
    const code = dictionary.get(key);
    if (code !== undefined) {
      prefix = code;
      continue;
    }
    emit(prefix);
    if (next < 4096) {
      dictionary.set(key, next++);
    } else {
      emit(clear);
      dictionary.clear();
      next = 258;
      width = 9;
    }
    prefix = suffix;
  }
  emit(prefix);
  emit(end);
  if (bits) bytes.push(pending & 255);
  return Uint8Array.from(bytes);
}

export function encodeGIF({size, frames, fps}) {
  const scale = 16, edge = size * scale;
  const parts = [];
  const byte = (...values) => parts.push(Uint8Array.from(values));
  const word = n => byte(n & 255, n >>> 8);
  const colors = new Set(frames.flat());
  colors.delete(null);
  const shared = colors.size <= 255 ? colorTable(colors) : null;
  parts.push('GIF89a');
  word(edge);
  word(edge);
  byte(0xf7, 0, 0);
  parts.push(shared?.table ?? new Uint8Array(768));
  byte(0x21, 0xff, 11);
  parts.push('NETSCAPE2.0');
  byte(3, 1, 0, 0, 0);
  const indices = new Uint8Array(edge * edge);
  frames.forEach((frame, i) => {
    const local = new Set(frame);
    local.delete(null);
    const {index, table} = shared || colorTable(local);
    // Restore the transparent background between full-size frames.
    byte(0x21, 0xf9, 4, 0x09);
    word(Math.round((i + 1) * 100 / fps) - Math.round(i * 100 / fps));
    byte(0, 0);
    byte(0x2c, 0, 0, 0, 0);
    word(edge);
    word(edge);
    byte(shared ? 0 : 0x87);
    if (!shared) parts.push(table);
    for (let y = 0; y < size; y++) {
      const offset = y * scale * edge;
      for (let x = 0; x < size; x++) {
        const start = offset + x * scale;
        indices.fill(index.get(frame[y * size + x]), start, start + scale);
      }
      for (let j = 1; j < scale; j++) {
        indices.copyWithin(offset + j * edge, offset, offset + edge);
      }
    }
    const data = lzw(indices);
    byte(8);
    for (let j = 0; j < data.length; j += 255) {
      const block = data.subarray(j, j + 255);
      byte(block.length);
      parts.push(block);
    }
    byte(0);
  });
  byte(0x3b);
  return new Blob(parts, {type:'image/gif'});
}

export function paint(ctx, pixels, size, scale = 1, offset = 0) {
  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i] === null) continue;
    ctx.fillStyle = pixels[i];
    ctx.fillRect(offset + (i % size) * scale, Math.floor(i / size) * scale, scale, scale);
  }
}

export async function encodePNG(size, frames, scale) {
  if (![1, 8, 16].includes(scale)) throw new RangeError('请选择 1×、8× 或 16×');
  const edge = size * scale;
  if (edge * frames.length > 16384) throw new RangeError('精灵表过宽，请降低倍率');
  const canvas = document.createElement('canvas');
  canvas.width = edge * frames.length;
  canvas.height = edge;
  const ctx = canvas.getContext('2d');
  frames.forEach((frame, i) => paint(ctx, frame, size, scale, i * edge));
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('PNG 生成失败，请降低倍率重试')), 'image/png'
  ));
}
