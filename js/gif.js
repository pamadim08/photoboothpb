/* ============================================================
   ตัวสร้างไฟล์ GIF แบบเขียนเอง (ไม่ใช้ไลบรารี ใช้ออฟไลน์ได้)
   ใช้: const bytes = encodeGIF([imageData.data, ...], width, height, delayCentiseconds)
   ============================================================ */
(function () {
  function buildPalette(frames) {
    const px = [];
    for (const d of frames) for (let i = 0; i < d.length; i += 28) px.push([d[i], d[i + 1], d[i + 2]]);
    const box = arr => {
      const mn = [255, 255, 255], mx = [0, 0, 0];
      for (const p of arr) for (let c = 0; c < 3; c++) { if (p[c] < mn[c]) mn[c] = p[c]; if (p[c] > mx[c]) mx[c] = p[c]; }
      const rg = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
      const ch = rg.indexOf(Math.max(...rg));
      return { arr, ch, range: rg[ch] };
    };
    const boxes = [box(px)];
    while (boxes.length < 256) {
      let bi = -1, best = 0;
      boxes.forEach((b, i) => { if (b.arr.length > 1 && b.range > best) { best = b.range; bi = i; } });
      if (bi < 0) break;
      const b = boxes[bi];
      b.arr.sort((p, q) => p[b.ch] - q[b.ch]);
      const m = b.arr.length >> 1;
      boxes.splice(bi, 1, box(b.arr.slice(0, m)), box(b.arr.slice(m)));
    }
    const pal = boxes.map(b => {
      let r = 0, g = 0, bb = 0;
      for (const p of b.arr) { r += p[0]; g += p[1]; bb += p[2]; }
      const n = b.arr.length || 1;
      return [r / n | 0, g / n | 0, bb / n | 0];
    });
    while (pal.length < 256) pal.push([0, 0, 0]);
    return pal;
  }

  function lzw(idx, minSize) {
    const clear = 1 << minSize, eoi = clear + 1, bytes = [];
    let size = minSize + 1, next = eoi + 1, cur = 0, bits = 0;
    const dict = new Map();
    const emit = code => { cur |= code << bits; bits += size; while (bits >= 8) { bytes.push(cur & 255); cur >>>= 8; bits -= 8; } };
    emit(clear);
    let prefix = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], key = prefix * 256 + k, f = dict.get(key);
      if (f !== undefined) { prefix = f; continue; }
      emit(prefix);
      if (next === 4096) { emit(clear); dict.clear(); next = eoi + 1; size = minSize + 1; }
      else { if (next >= (1 << size)) size++; dict.set(key, next++); }
      prefix = k;
    }
    emit(prefix); emit(eoi);
    if (bits > 0) bytes.push(cur & 255);
    return bytes;
  }

  window.encodeGIF = function (frames, w, h, delay) {
    const pal = buildPalette(frames), cache = new Int16Array(1 << 18).fill(-1), out = [];
    const u16 = v => out.push(v & 255, (v >> 8) & 255);
    const str = s => { for (const ch of s) out.push(ch.charCodeAt(0)); };
    str('GIF89a'); u16(w); u16(h); out.push(0xF7, 0, 0);
    pal.forEach(c => out.push(c[0], c[1], c[2]));
    out.push(0x21, 0xFF, 0x0B); str('NETSCAPE2.0'); out.push(3, 1, 0, 0, 0); // วนไม่สิ้นสุด
    for (const d of frames) {
      const idx = new Uint8Array(w * h);
      for (let i = 0, j = 0; i < d.length; i += 4, j++) {
        const key = ((d[i] >> 2) << 12) | ((d[i + 1] >> 2) << 6) | (d[i + 2] >> 2);
        let v = cache[key];
        if (v < 0) {
          let bd = 1e9; const r = d[i], g = d[i + 1], b = d[i + 2];
          for (let k = 0; k < 256; k++) { const p = pal[k], dd = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (dd < bd) { bd = dd; v = k; } }
          cache[key] = v;
        }
        idx[j] = v;
      }
      out.push(0x21, 0xF9, 4, 0); u16(delay); out.push(0, 0);
      out.push(0x2C); u16(0); u16(0); u16(w); u16(h); out.push(0);
      out.push(8);
      const data = lzw(idx, 8);
      for (let i = 0; i < data.length; i += 255) {
        const n = Math.min(255, data.length - i);
        out.push(n); for (let k = 0; k < n; k++) out.push(data[i + k]);
      }
      out.push(0);
    }
    out.push(0x3B);
    return new Uint8Array(out);
  };
})();
