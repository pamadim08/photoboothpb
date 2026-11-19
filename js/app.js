/* ============================================================
   betbooth — ตัวหลักของเว็บ
   หน้าถ่าย (เปิดกล้องทันที → นับ 1 2 3 → ถ่าย) → หน้าผลลัพธ์ (ฟิลเตอร์ + ดาวน์โหลด)
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- ตั้งค่าที่แก้ได้ ---------------- */
  const COUNT_TO_DEFAULT = 3;            // นับถึงเลขอะไร (1 2 3)
  const COUNT_MS = 1000;          // แต่ละเลขค้างกี่มิลลิวินาที
  const IDLE_BACK_SECONDS = 90;  // หน้าผลลัพธ์: ไม่มีใครแตะกี่วินาทีแล้วกลับหน้าถ่าย
  const FILTERS = {
    none: 'none',
    soft: 'brightness(1.08) saturate(.85) contrast(.92)',
    warm: 'sepia(.25) saturate(1.25) brightness(1.05)',
    sepia: 'sepia(.85) contrast(1.05) brightness(1.03)',
    mono: 'grayscale(1) contrast(1.1)',
    cool: 'saturate(1.1) hue-rotate(-12deg) brightness(1.05)'
  };
  const PAPERS = {               // สีกรอบแถบรูป (เพิ่มสีเองได้)
    white: '#FFFFFF', cream: '#FBF5EC', pink: '#FFD9E6', butter: '#FFF1C4',
    mint: '#D9F3E6', sky: '#DCEBFF', lilac: '#E7DEFF', dark: '#1F1D1F'
  };
  const INK = '#141414', MUTED = '#6B6B6B';

  /* ---------------- helpers ---------------- */
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('betbooth_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('betbooth_' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const canFilter = 'filter' in CanvasRenderingContext2D.prototype;
  const pad2 = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`; };
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`; };

  /* ---------------- state ---------------- */
  const state = {
    view: 'shoot', shots: store.get('shots', 3), filter: store.get('filter', 'none'),
    link: store.get('link', ''), stickers: [], sel: -1,
    timer: store.get('timer', COUNT_TO_DEFAULT), paper: store.get('paper', 'white'), frame: store.get('frame', 'hearts'),
    busy: false, picking: true, library: [], selected: [], session: [], urls: {}, fileStamp: '', camErr: null
  };
  let lang = store.get('lang', 'th');
  const t = k => I18N[lang][k];
  let lastAct = Date.now();
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { lastAct = Date.now(); }, { passive: true }));

  function show(view) { state.view = view; $$('.view').forEach(v => v.classList.toggle('active', v.id === view)); lastAct = Date.now(); }

  /* ---------------- ภาษา ---------------- */
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    if (state.camErr) $('#camMsg').textContent = t(state.camErr);
    if (!$('#dlGif').disabled) $('#dlGif').textContent = t('dlGif');
    renderMemes(); renderFilters(); renderFrames(); updatePreview();
  }
  $$('.lang button').forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set('lang', lang); applyLang(); });

  /* ---------------- เสียง ---------------- */
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d = .1, v = .07) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d);
  }
  function shutterSound() {
    const a = ac(); if (!a) return;
    const n = a.sampleRate * .12, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource(), g = a.createGain(); g.gain.value = .2; s.buffer = b; s.connect(g).connect(a.destination); s.start();
  }

  /* ============================================================
     กล้อง — เปิดทันทีที่เข้าเว็บ
     ============================================================ */
  let stream = null;
  const video = $('#video');
  function camError(key) {
    state.camErr = key;
    $('#camMsg').textContent = t(key);
    $('#camOff').hidden = false; $('#live').hidden = true;
  }
  async function openCam() {
    if (stream && stream.active) return true;
    if (!window.isSecureContext) { camError('camInsecure'); return false; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camError('camNoSupport'); return false; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' }, audio: false });
      video.srcObject = stream;
      await video.play().catch(() => {});
      await new Promise(r => { if (video.videoWidth) r(); else video.onloadedmetadata = r; });
      state.camErr = null;
      $('#camOff').hidden = true; $('#live').hidden = false;
      return true;
    } catch (e) {
      console.error(e);
      camError(e && (e.name === 'NotReadableError' || e.name === 'TrackStartError') ? 'camBusy' : 'camAsk');
      return false;
    }
  }
  $('#openCam').onclick = openCam;

  // ถ่ายภาพให้ "เหมือนที่เห็นในจอ" (แบบกระจก) ครอป 4:3
  // ถ้าอยากได้รูปด้านจริง (ไม่กลับซ้ายขวา) เปลี่ยน MIRROR_PHOTO เป็น false
  const MIRROR_PHOTO = true;
  function capture() {
    const vw = video.videoWidth, vh = video.videoHeight, r = 4 / 3;
    let sw = vw, sh = vh, sx = 0, sy = 0;
    if (vw / vh > r) { sw = vh * r; sx = (vw - sw) / 2; } else { sh = vw / r; sy = (vh - sh) / 2; }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768;
    const ctx = c.getContext('2d');
    if (MIRROR_PHOTO) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c;
  }

  /* ============================================================
     จำนวนช็อต
     ============================================================ */
  function renderShots() { $$('#optShots button').forEach(b => b.classList.toggle('on', +b.dataset.v === state.shots)); }
  $$('#optShots button').forEach(b => b.onclick = () => {
    if (state.busy) return;
    state.shots = +b.dataset.v; store.set('shots', state.shots);
    state.selected = state.selected.slice(0, state.shots);
    if (!state.selected.length) state.picking = true;
    renderShots(); renderMemes(); updatePreview(); tone(660, .06);
  });

  /* ============================================================
     มีม (ไม่บังคับ): ท่าที่วาดไว้ + โฟลเดอร์ memes/ + อัปโหลด (IndexedDB)
     ============================================================ */
  const DB = {
    db: null,
    open() {
      return this.db || (this.db = new Promise((res, rej) => {
        const r = indexedDB.open('betbooth', 2);
        r.onupgradeneeded = () => { ['memes', 'stickers'].forEach(n => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); }); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      }));
    },
    async tx(mode, fn, store = 'memes') { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction(store, mode); const req = fn(tx.objectStore(store)); tx.oncomplete = () => res(req && req.result); tx.onerror = () => rej(tx.error); }); },
    all(st) { return this.tx('readonly', s => s.getAll(), st); },
    put(v, st) { return this.tx('readwrite', s => s.put(v), st); },
    del(id, st) { return this.tx('readwrite', s => s.delete(id), st); }
  };
  async function loadLibrary() {
    state.library.filter(m => m.kind === 'upload').forEach(m => URL.revokeObjectURL(m.src));
    const lib = [];
    try {
      ((await DB.all()) || []).sort((a, b) => a.added - b.added)
        .forEach(r => lib.push({ id: r.id, kind: 'upload', src: URL.createObjectURL(r.blob), label: { th: '', en: '' } }));
    } catch (e) { console.warn('IndexedDB ใช้ไม่ได้', e); }
    (window.BOOTH_MEME_FILES || []).forEach(f => {
      const file = typeof f === 'string' ? f : f.file, label = typeof f === 'string' ? '' : (f.label || '');
      lib.push({ id: 'folder-' + file, kind: 'folder', src: 'memes/' + encodeURI(file), label: { th: label, en: label } });
    });
    (window.BOOTH_POSES || []).forEach(p => lib.push({ ...p, kind: 'pose' }));
    state.library = lib;
    state.selected = state.selected.filter(id => lib.some(m => m.id === id));
    renderMemes(); updatePreview();
  }
  async function shrink(file, max) {
    try {
      const url = URL.createObjectURL(file), img = await loadImg(url); URL.revokeObjectURL(url);
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
    } catch (e) { return file; }
  }
  async function addFiles(files) {
    const imgs = [...files].filter(f => f.type.startsWith('image/'));
    for (const f of imgs) await DB.put({ id: 'up-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), blob: await shrink(f, 1280), added: Date.now() });
    if (imgs.length) { tone(1046); await loadLibrary(); }
  }
  function renderMemes() {
    const row = $('#memeRow'); row.innerHTML = '';
    const add = document.createElement('button');
    add.className = 'mtile add'; add.type = 'button'; add.innerHTML = `<b>+</b>${t('add')}`;
    add.onclick = () => $('#fileInput').click();
    row.appendChild(add);
    state.library.forEach(m => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mtile';
      const i = state.selected.indexOf(m.id);
      if (i >= 0) b.classList.add('sel');
      b.title = m.label[lang] || '';
      b.innerHTML = `<img src="${m.src}" alt="${m.label[lang] || ''}" loading="lazy">` + (i >= 0 ? `<span class="num">${i + 1}</span>` : '');
      b.onclick = () => toggleMeme(m.id);
      if (m.kind === 'upload') {
        const d = document.createElement('span'); d.className = 'del'; d.textContent = '✕';
        d.onclick = async e => { e.stopPropagation(); await DB.del(m.id); state.selected = state.selected.filter(x => x !== m.id); loadLibrary(); };
        b.appendChild(d);
      }
      row.appendChild(b);
    });
    const k = state.selected.length;
    $('#pickHint').textContent = t('pickHint')(k, state.shots);
    $('#clearMemes').hidden = !k;
    $('#donePick').hidden = !k;
  }
  function toggleMeme(id) {
    if (state.busy) return;
    const i = state.selected.indexOf(id);
    if (i >= 0) state.selected.splice(i, 1);
    else if (state.selected.length < state.shots) { state.selected.push(id); tone(880 + state.selected.length * 110, .07); }
    else { state.selected.shift(); state.selected.push(id); }
    // เลือกครบจำนวนช็อตแล้ว → ปิดตัวเลือก โชว์ท่าแรกให้โพสตาม
    if (state.selected.length === state.shots) state.picking = false;
    renderMemes(); updatePreview();
  }
  $('#clearMemes').onclick = () => { state.selected = []; state.picking = true; renderMemes(); updatePreview(); };
  $('#donePick').onclick = () => { state.picking = false; updatePreview(); };
  $('#changeMeme').onclick = () => { if (state.busy) return; state.picking = true; updatePreview(); };
  $('#fileInput').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
  let dragDepth = 0;
  addEventListener('dragenter', e => { if (state.view !== 'shoot' || !e.dataTransfer.types.includes('Files')) return; dragDepth++; $('#drop').classList.add('on'); });
  addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#drop').classList.remove('on'); } });
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('#drop').classList.remove('on'); if (state.view === 'shoot') addFiles(e.dataTransfer.files); });

  // ช่องซ้าย: ถ้ามีมีม → โชว์ท่าที่ต้องโพสตาม, ถ้าไม่มี → โชว์ตัวเลือกมีม
  function showMeme(m, i, n) {
    $('#pose').hidden = !m;
    $('#picker').hidden = !!m;
    $('#changeMeme').hidden = state.busy;
    if (!m) return;
    if ($('#memeNow').getAttribute('src') !== m.src) $('#memeNow').src = m.src;
    $('#memeLabel').textContent = t('poseOf')(i + 1, n) + (m.label[lang] ? ' · ' + m.label[lang] : '');
  }
  function updatePreview() {
    if (state.busy || state.view !== 'shoot') return;
    const m = state.picking ? null : state.library.find(x => x.id === state.selected[0]);
    showMeme(m, 0, state.shots);
    $('#progress').hidden = true;
  }

  /* ============================================================
     ถ่าย: นับ 1 2 3 → แฟลช → เก็บรูป
     ============================================================ */
  const countEl = $('#count');
  function popCount(txt) { countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.textContent = txt; countEl.classList.add('pop'); }
  function flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

  async function startShoot() {
    if (state.busy || state.view !== 'shoot') return;
    ac();
    if (!(await openCam())) return;
    state.busy = true; $('#shutter').disabled = true;
    try {
      // ถ้าเลือกมีมไว้แต่ไม่ครบจำนวนช็อต สุ่มเติมให้
      let memes = [];
      if (state.selected.length) {
        const ids = state.selected.slice();
        const pool = state.library.filter(m => !ids.includes(m.id));
        while (ids.length < state.shots && pool.length) ids.push(pool.splice(Math.random() * pool.length | 0, 1)[0].id);
        memes = ids.map(id => state.library.find(m => m.id === id));
      }
      const memeImgs = await Promise.all(memes.map(m => loadImg(m.src).catch(() => null)));
      state.session = [];
      $('#thumbs').innerHTML = '';
      $('#progress').hidden = false;
      for (let i = 0; i < state.shots; i++) {
        $('#progress').textContent = `${i + 1} / ${state.shots}`;
        showMeme(memes[i], i, state.shots);
        await sleep(i === 0 ? 200 : 500);
        for (let n = 1; n <= state.timer; n++) { popCount(n); tone(n === state.timer ? 1046 : 784); await sleep(COUNT_MS); }
        countEl.textContent = '';
        shutterSound(); flash();
        const photo = capture();
        state.session.push({ photo, meme: memeImgs[i] || null });
        const th = new Image(); th.src = photo.toDataURL('image/jpeg', .6); th.alt = ''; $('#thumbs').appendChild(th);
        await sleep(600);
      }
      await openResult();
    } finally {
      state.busy = false; $('#shutter').disabled = false; countEl.textContent = '';
    }
  }
  $('#shutter').onclick = startShoot;
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space' && state.view === 'shoot') { e.preventDefault(); startShoot(); }
  });

  /* ============================================================
     วาดแถบรูป
     ============================================================ */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawCover(ctx, img, x, y, w, h, filter, r) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
    ctx.save(); roundRect(ctx, x, y, w, h, r); ctx.clip();
    if (canFilter) ctx.filter = filter;
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
    ctx.restore();
  }
  function footer(ctx, W, y, h, pad, k, hasQR) {
    ctx.textBaseline = 'middle';
    const dark = state.paper === 'dark';
    ctx.fillStyle = dark ? '#FFFFFF' : INK; ctx.textAlign = 'left';
    ctx.font = `700 ${26 * k}px "Space Grotesk", sans-serif`;
    ctx.fillText('betbooth', pad, y + h / 2 - (hasQR ? 14 * k : 0));
    ctx.fillStyle = dark ? '#CFC8CC' : MUTED;
    ctx.font = `500 ${18 * k}px "Space Grotesk", sans-serif`;
    if (hasQR) ctx.fillText(today(), pad, y + h / 2 + 16 * k);
    else { ctx.textAlign = 'right'; ctx.fillText(today(), W - pad, y + h / 2); }
  }

  /* ---------- QR มุมขวาล่าง (ลิงก์ YouTube / Spotify / ข้อความ) ---------- */
  let qrCache = { text: null, mod: null };
  function getQR() {
    const text = (state.link || '').trim();
    if (!text) return null;
    if (qrCache.text !== text) { try { qrCache = { text, mod: makeQR(text) }; } catch (e) { qrCache = { text, mod: null }; } }
    return qrCache.mod;
  }
  function drawQR(ctx, mod, W, y, h, pad, k) {
    const s = h - 28 * k, x0 = W - pad - s, y0 = y + (h - s) / 2, n = mod.length, q = 2, m = s / (n + q * 2);
    ctx.save();
    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, x0, y0, s, s, 10 * k); ctx.fill();   // พื้นขาว + ขอบเงียบ (quiet zone) ให้สแกนติดง่าย
    ctx.fillStyle = '#141414';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (mod[r][c]) ctx.fillRect(x0 + (c + q) * m, y0 + (r + q) * m, Math.ceil(m), Math.ceil(m));
    ctx.restore();
  }
  /* ---------- กรอบลายน่ารัก: ลายพื้นหลัง + สติกเกอร์ทับขอบรูป ---------- */
  const FRAME_STYLES = ['none', 'dots', 'gingham', 'hearts', 'stars', 'flowers', 'clouds'];
  const FC = ['#FF8FB1', '#FFD76A', '#9CCBFF', '#B9A6FF', '#8EDDB5'];   // สีของลายและสติกเกอร์
  const FRAME_KIND = {   // สติกเกอร์ที่ใช้ในแต่ละกรอบ (เพิ่ม/เปลี่ยนได้)
    dots: ['sparkle'], gingham: ['bow', 'heart'], hearts: ['heart'],
    stars: ['star', 'sparkle'], flowers: ['flower'], clouds: ['cloud', 'sparkle']
  };
  const frameInk = () => state.paper === 'dark' ? '#FFFFFF' : INK;

  function sticker(ctx, kind, x, y, s, rot, color, outline) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = color; ctx.strokeStyle = frameInk(); ctx.lineWidth = Math.max(2, s * .07); ctx.lineJoin = 'round';
    const h = s / 2;
    ctx.beginPath();
    if (kind === 'heart') {
      ctx.moveTo(0, h * .7); ctx.bezierCurveTo(-h * 1.3, -h * .2, -h * .5, -h * 1.1, 0, -h * .35);
      ctx.bezierCurveTo(h * .5, -h * 1.1, h * 1.3, -h * .2, 0, h * .7);
    } else if (kind === 'star') {
      for (let i = 0; i < 10; i++) { const r = i % 2 ? h * .45 : h, a = -Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    } else if (kind === 'sparkle') {
      const q = h * 1.05;
      ctx.moveTo(0, -q); ctx.quadraticCurveTo(0, 0, q, 0); ctx.quadraticCurveTo(0, 0, 0, q);
      ctx.quadraticCurveTo(0, 0, -q, 0); ctx.quadraticCurveTo(0, 0, 0, -q);
    } else if (kind === 'cloud') {
      ctx.moveTo(-s * .4, s * .2); ctx.bezierCurveTo(-s * .65, s * .2, -s * .65, -s * .15, -s * .35, -s * .12);
      ctx.bezierCurveTo(-s * .3, -s * .4, s * .1, -s * .45, s * .15, -s * .15);
      ctx.bezierCurveTo(s * .4, -s * .25, s * .65, -s * .05, s * .45, s * .2); ctx.closePath();
    } else if (kind === 'bow') {
      ctx.moveTo(0, 0); ctx.lineTo(-h, -h * .62); ctx.lineTo(-h, h * .62); ctx.lineTo(0, 0);
      ctx.lineTo(h, -h * .62); ctx.lineTo(h, h * .62); ctx.closePath();
    } else if (kind === 'flower') {
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; ctx.moveTo(Math.cos(a) * h * .5 + h * .45, Math.sin(a) * h * .5); ctx.arc(Math.cos(a) * h * .5, Math.sin(a) * h * .5, h * .45, 0, 7); }
    }
    ctx.fill(); if (outline) ctx.stroke();
    if (kind === 'bow' || kind === 'flower') {   // จุดกลาง (ปมโบว์ / เกสร)
      ctx.beginPath(); ctx.arc(0, 0, kind === 'bow' ? h * .26 : h * .3, 0, 7);
      ctx.fillStyle = kind === 'bow' ? color : '#FFF4B8'; ctx.fill(); if (outline) ctx.stroke();
    }
    ctx.restore();
  }
  function drawFrameBg(ctx, W, H, k) {
    const f = state.frame; if (f === 'none') return;
    ctx.save();
    if (f === 'gingham') {
      ctx.globalAlpha = .22; ctx.fillStyle = FC[0];
      for (let x = 0; x < W; x += 56 * k) ctx.fillRect(x, 0, 28 * k, H);
      for (let y = 0; y < H; y += 56 * k) ctx.fillRect(0, y, W, 28 * k);
    } else {
      ctx.globalAlpha = .6;
      const step = (f === 'dots' ? 30 : 62) * k;
      let i = 0;
      for (let y = step / 2, r = 0; y < H + step; y += step, r++) {
        for (let x = (r % 2 ? step / 2 : 0); x < W + step; x += step, i++) {
          const col = FC[i % FC.length], rot = Math.sin(i * 12.9898) * .5;
          if (f === 'dots') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 5 * k, 0, 7); ctx.fill(); }
          else sticker(ctx, FRAME_KIND[f][i % FRAME_KIND[f].length], x, y, 22 * k, rot, col, false);
        }
      }
    }
    ctx.restore();
  }
  function drawFrameOver(ctx, W, H, k, gapYs) {
    const f = state.frame; if (f === 'none') return;
    const kinds = FRAME_KIND[f], s = 64 * k, m = 28 * k;
    const pts = [[m, m, 1.15], [W - m, m, 1.15], [W / 2, H - 34 * k, 1.05]];
    gapYs.forEach((y, i) => pts.push([i % 2 ? W - m * .6 : m * .6, y, .9]));
    pts.forEach((p, i) => sticker(ctx, kinds[i % kinds.length], p[0], p[1], s * p[2], (i % 2 ? 1 : -1) * .3, FC[i % FC.length], true));
  }

  // layout: แถบเดียว (เฉพาะรูปเรา) หรือ สองคอลัมน์ (มีม | เรา)
  function layout(duo, W, pad, gap, foot) {
    const cw = duo ? (W - pad * 2 - gap) / 2 : W - pad * 2;
    return { W, pad, gap, foot, cw, ch: Math.round(cw * 3 / 4) };
  }
  function drawRow(ctx, L, row, y, f, r) {
    if (row.meme) {
      drawCover(ctx, row.meme, L.pad, y, L.cw, L.ch, f, r);
      drawCover(ctx, row.photo, L.pad + L.cw + L.gap, y, L.cw, L.ch, f, r);
    } else drawCover(ctx, row.photo, L.pad, y, L.cw, L.ch, f, r);
  }
  function renderStrip() {
    const duo = state.session.some(r => r.meme), n = state.session.length, qr = getQR();
    const L = layout(duo, duo ? 1000 : 600, state.frame === 'none' ? 24 : 40, duo ? 12 : 14, (state.frame === 'none' ? 80 : 96) + (qr ? 56 : 0));
    const H = L.pad + n * L.ch + (n - 1) * L.gap + L.foot;
    const c = document.createElement('canvas'); c.width = L.W; c.height = H;
    const ctx = c.getContext('2d'), f = FILTERS[state.filter];
    ctx.fillStyle = PAPERS[state.paper]; ctx.fillRect(0, 0, L.W, H);
    const k = duo ? 1.1 : 1;
    drawFrameBg(ctx, L.W, H, k);
    state.session.forEach((row, i) => drawRow(ctx, L, row, L.pad + i * (L.ch + L.gap), f, 6));
    footer(ctx, L.W, H - L.foot, L.foot, L.pad, 1, !!qr);
    drawFrameOver(ctx, L.W, H, k, state.session.slice(1).map((_, i) => L.pad + (i + 1) * (L.ch + L.gap) - L.gap / 2));
    drawStickers(ctx);
    if (qr) drawQR(ctx, qr, L.W, H - L.foot, L.foot, L.pad, 1);   // QR อยู่บนสุดเสมอ ไม่ให้สติกเกอร์บัง
    return c;
  }
  function makeGif() {
    const duo = state.session.some(r => r.meme), qr = getQR();
    const L = layout(duo, duo ? 640 : 480, state.frame === 'none' ? 12 : 22, 8, (state.frame === 'none' ? 44 : 54) + (qr ? 48 : 0)), H = L.pad + L.ch + L.foot;
    const c = document.createElement('canvas'); c.width = L.W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true }), f = FILTERS[state.filter], frames = [];
    state.session.forEach(row => {
      ctx.fillStyle = PAPERS[state.paper]; ctx.fillRect(0, 0, L.W, H);
      drawFrameBg(ctx, L.W, H, .6);
      drawRow(ctx, L, row, L.pad, f, 4);
      footer(ctx, L.W, L.pad + L.ch, L.foot, L.pad, .62, !!qr);
      drawFrameOver(ctx, L.W, H, .6, []);
      if (qr) drawQR(ctx, qr, L.W, L.pad + L.ch, L.foot, L.pad, .62);
      frames.push(ctx.getImageData(0, 0, L.W, H).data.slice());
    });
    return encodeGIF(frames, L.W, H, 70);
  }

  /* ============================================================
     หน้าผลลัพธ์
     ============================================================ */
  function revoke() { Object.values(state.urls).forEach(u => URL.revokeObjectURL(u)); state.urls = {}; }
  let gifJob = 0, exportTimer = 0;
  // วาดแถบรูปลงในจอ (แก้ไขสติกเกอร์ได้) — เรียกทุกครั้งที่เปลี่ยนอะไรก็ตาม
  function liveRender() {
    if (!state.session.length) return;
    const c = renderStrip(), v = $('#stripCv');
    v.width = c.width; v.height = c.height;
    const ctx = v.getContext('2d');
    ctx.drawImage(c, 0, 0);
    drawSelection(ctx);
  }
  // GIF ทำช้ากว่า เลยหน่วงไว้จนหยุดแก้ไขสักครู่
  function scheduleExport() {
    clearTimeout(exportTimer);
    const job = ++gifJob, btn = $('#dlGif');
    btn.disabled = true; btn.textContent = t('makingGif');
    exportTimer = setTimeout(() => {
      if (job !== gifJob) return;
      try {
        if (state.urls.gif) URL.revokeObjectURL(state.urls.gif);
        state.urls.gif = URL.createObjectURL(new Blob([makeGif()], { type: 'image/gif' }));
        btn.disabled = false; btn.textContent = t('dlGif');
      } catch (e) { console.error(e); }
    }, 400);
  }
  function refreshOutputs() { liveRender(); scheduleExport(); }

  /* ============================================================
     สติกเกอร์ตกแต่ง: ในตัว (รูปทรงน่ารัก + อีโมจิ + คำวัยรุ่น) และอัปโหลด PNG เอง
     รูปที่อัปโหลดจะถูกลบพื้นหลังเรียบๆ ให้อัตโนมัติ และเติมขอบสีขาวรอบตัว
     ============================================================ */
  const EMOJI_STICKERS = ['💖', '✨', '🎀', '🌈', '🍓', '😎', '🥺', '🫶', '🦄', '🍒'];
  const PHRASE_STICKERS = ['ปังมาก', 'เบสตี้', 'ว้าย!', '555+', 'แซ่บ', 'ฟินเว่อร์', 'จุ๊บๆ', 'ตัวมัม', 'ชิลๆ', 'ใจฟู', 'เลิฟเลย', 'บ๊ายบาย',
    'slay', 'bestie', 'so cute', 'yay!', 'mood', 'iconic', 'xoxo', 'omg'];
  let builtinItems = [], uploadItems = [], stickerReady = null;

  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // ขอบสีขาวรอบรูปทรง (ขยายเงา alpha ออกเป็นวงกลม) — เหมือนสติกเกอร์ไดคัท
  function withOutline(src, r) {
    const w = src.width + r * 2, h = src.height + r * 2;
    const sil = mkCanvas(w, h), sc = sil.getContext('2d');
    sc.drawImage(src, r, r); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#FFFFFF'; sc.fillRect(0, 0, w, h);
    const out = mkCanvas(w, h), oc = out.getContext('2d');
    [r, r * .66, r * .33].forEach(ring => {
      const steps = Math.max(16, Math.round(ring * 3));
      for (let i = 0; i < steps; i++) { const a = i / steps * Math.PI * 2; oc.drawImage(sil, Math.cos(a) * ring, Math.sin(a) * ring); }
    });
    oc.drawImage(sil, 0, 0);
    oc.drawImage(src, r, r);
    return out;
  }
  function trimTransparent(c) {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    const out = mkCanvas(x1 - x0 + 1, y1 - y0 + 1);
    out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }
  // ถ้ารูปยังไม่ตัดพื้นหลัง และพื้นหลังเป็นสีเรียบ → ลบออกจากขอบรูปเข้ามา (flood fill)
  // คืนค่า 'alpha' (มีพื้นโปร่งใสอยู่แล้ว) | 'removed' (ลบพื้นหลังให้แล้ว) | 'kept' (พื้นหลังซับซ้อน คงไว้ทั้งสี่เหลี่ยม)
  function removeBackground(c) {
    const w = c.width, h = c.height, ctx = c.getContext('2d'), id = ctx.getImageData(0, 0, w, h), d = id.data;
    let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 200) clear++;
    if (clear > w * h * 0.01) return 'alpha';
    const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const corner = (cx, cy) => { let r = 0, g = 0, b = 0, n = 0; for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) { const p = px(Math.min(w - 1, Math.max(0, cx + dx)), Math.min(h - 1, Math.max(0, cy + dy))); r += p[0]; g += p[1]; b += p[2]; n++; } return [r / n, g / n, b / n]; };
    const cs = [corner(0, 0), corner(w - 4, 0), corner(0, h - 4), corner(w - 4, h - 4)];
    const bg = cs[0], dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
    if (cs.some(k => dist(k, bg) > 40)) return 'kept';          // มุมสีไม่ตรงกัน = พื้นหลังไม่เรียบ
    const TOL = 46, seen = new Uint8Array(w * h), q = new Int32Array(w * h);
    let qh = 0, qt = 0;
    const push = (x, y) => { const k = y * w + x; if (seen[k]) return; if (dist(px(x, y), bg) > TOL) return; seen[k] = 1; q[qt++] = k; };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (qh < qt) { const k = q[qh++], x = k % w, y = (k / w) | 0; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
    if (qt < w * h * 0.05) return 'kept';                          // ลบได้น้อยมาก = ไม่ใช่พื้นหลังจริง
    for (let k = 0; k < seen.length; k++) if (seen[k]) d[k * 4 + 3] = 0;
    // กัดขอบเข้ามา 1 พิกเซล กันเศษสีพื้นหลังเป็นขอบเทาๆ
    const edge = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (!seen[k] && (seen[k - 1] || seen[k + 1] || seen[k - w] || seen[k + w])) edge.push(k); }
    edge.forEach(k => { d[k * 4 + 3] = 0; });
    ctx.putImageData(id, 0, 0);
    return 'removed';
  }
  async function processStickerFile(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImg(url);
      const s = Math.min(1, 560 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = mkCanvas(Math.max(1, Math.round(img.naturalWidth * s)), Math.max(1, Math.round(img.naturalHeight * s)));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const mode = removeBackground(c);
      const r = Math.round(Math.min(16, Math.max(6, Math.max(c.width, c.height) * .025)));
      return { cv: withOutline(trimTransparent(c), r), mode };
    } finally { URL.revokeObjectURL(url); }
  }

  function shapeBitmap(kind, color) {
    const c = mkCanvas(220, 220), keep = state.paper; state.paper = 'white';
    sticker(c.getContext('2d'), kind, 110, 110, 170, 0, color, true);
    state.paper = keep;
    return withOutline(c, 10);
  }
  function emojiBitmap(e) {
    const c = mkCanvas(200, 200), x = c.getContext('2d');
    x.font = '150px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(e, 100, 108);
    return withOutline(trimTransparent(c), 8);
  }
  function phraseBitmap(text, color) {
    const font = '800 96px "IBM Plex Sans Thai","Space Grotesk",sans-serif', m = mkCanvas(10, 10).getContext('2d');
    m.font = font; const w = Math.ceil(m.measureText(text).width) + 50;
    const c = mkCanvas(w, 190), x = c.getContext('2d');
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 16; x.strokeStyle = INK; x.strokeText(text, w / 2, 100);
    x.fillStyle = color; x.fillText(text, w / 2, 100);
    return withOutline(trimTransparent(c), 12);
  }
  const toItem = (id, cv, extra) => ({ id, cv, w: cv.width, h: cv.height, thumb: cv.toDataURL('image/png'), ...extra });
  function buildBuiltin() {
    const items = [];
    [['heart', FC[0]], ['star', FC[1]], ['sparkle', FC[2]], ['bow', FC[0]], ['flower', FC[1]], ['cloud', FC[2]]]
      .forEach(([k, col]) => items.push(toItem('shape-' + k, shapeBitmap(k, col))));
    EMOJI_STICKERS.forEach(e => items.push(toItem('emoji-' + e, emojiBitmap(e))));
    PHRASE_STICKERS.forEach((p, i) => items.push(toItem('phrase-' + p, phraseBitmap(p, FC[i % FC.length]))));
    return items;
  }
  async function loadUploads() {
    uploadItems = [];
    try {
      for (const r of ((await DB.all('stickers')) || []).sort((a, b) => a.added - b.added)) {
        const url = URL.createObjectURL(r.blob);
        try { const img = await loadImg(url), c = mkCanvas(img.naturalWidth, img.naturalHeight); c.getContext('2d').drawImage(img, 0, 0); uploadItems.push(toItem(r.id, c, { upload: true })); }
        finally { URL.revokeObjectURL(url); }
      }
    } catch (e) { console.warn('โหลดสติกเกอร์ที่อัปโหลดไม่ได้', e); }
  }
  function ensureStickers() {
    if (!stickerReady) stickerReady = (async () => {
      if (document.fonts) { try { await Promise.all([document.fonts.load('800 40px "IBM Plex Sans Thai"'), document.fonts.load('700 40px "Space Grotesk"')]); } catch (e) { /* ไม่เป็นไร */ } }
      builtinItems = buildBuiltin(); await loadUploads();
    })();
    return stickerReady;
  }
  function renderStickerGrid() {
    const g = $('#stickerGrid'); g.innerHTML = '';
    const up = document.createElement('button'); up.type = 'button'; up.className = 'stk add';
    up.innerHTML = `<b>+</b><span>${t('add')}</span>`; up.onclick = () => $('#stickerFile').click();
    g.appendChild(up);
    uploadItems.concat(builtinItems).forEach(it => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'stk';
      b.innerHTML = `<img src="${it.thumb}" alt="">`;
      b.onclick = () => addSticker(it);
      if (it.upload) {
        const d = document.createElement('span'); d.className = 'del'; d.textContent = '✕'; d.setAttribute('role', 'button');
        d.onclick = async e => { e.stopPropagation(); await DB.del(it.id, 'stickers'); await loadUploads(); renderStickerGrid(); };
        b.appendChild(d);
      }
      g.appendChild(b);
    });
  }
  $('#stickerFile').onchange = async e => {
    const files = [...e.target.files]; e.target.value = '';
    const png = files.filter(f => f.type.startsWith('image/')), bad = files.length - png.length;
    $('#stickerHint').textContent = bad ? t('pngOnly') : '';
    let removed = 0, kept = 0;
    for (const f of png) {
      try {
        const { cv, mode } = await processStickerFile(f);
        const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
        await DB.put({ id: 'stk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), blob, added: Date.now() }, 'stickers');
        if (mode === 'removed') removed++; else if (mode === 'kept') kept++;
      } catch (err) { console.error(err); }
    }
    if (png.length) {
      await loadUploads(); renderStickerGrid(); tone(1046, .1);
      $('#stickerHint').textContent = [bad ? t('pngOnly') : '', kept ? t('bgKept') : removed ? t('bgRemoved') : ''].filter(Boolean).join(' · ');
    }
  };

  // วาง / ย้าย / ย่อขยาย / หมุน บนแถบรูป
  const stkH = s => s.w * s.item.h / s.item.w;
  function addSticker(item) {
    const v = $('#stripCv'), W = v.width, H = v.height;
    state.stickers.push({ item, x: W / 2 + (Math.random() - .5) * W * .3, y: H * .3 + Math.random() * H * .35,
      w: W * (item.w > item.h * 1.4 ? .42 : .26), rot: (Math.random() - .5) * .35 });
    state.sel = state.stickers.length - 1; tone(1175, .07); refreshOutputs();
  }
  function drawStickers(ctx) {
    state.stickers.forEach(s => {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
      ctx.shadowColor = 'rgba(20,20,20,.22)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.drawImage(s.item.cv, -s.w / 2, -stkH(s) / 2, s.w, stkH(s));
      ctx.restore();
    });
  }
  function drawSelection(ctx) {
    const s = state.stickers[state.sel]; if (!s) return;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
    const w = s.w + 12, h = stkH(s) + 12;
    ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.strokeStyle = '#141414'; roundRect(ctx, -w / 2, -h / 2, w, h, 10); ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineDashOffset = 9; ctx.stroke();
    ctx.restore();
  }
  const stripPt = e => { const v = $('#stripCv'), r = v.getBoundingClientRect(); return { x: (e.clientX - r.left) * v.width / r.width, y: (e.clientY - r.top) * v.height / r.height }; };
  function hitSticker(p) {
    for (let i = state.stickers.length - 1; i >= 0; i--) {
      const s = state.stickers[i], dx = p.x - s.x, dy = p.y - s.y, c = Math.cos(s.rot), n = Math.sin(s.rot);
      const lx = dx * c + dy * n, ly = -dx * n + dy * c;
      if (Math.abs(lx) <= s.w / 2 && Math.abs(ly) <= stkH(s) / 2) return i;
    }
    return -1;
  }
  let dragSt = null;
  $('#stripCv').addEventListener('pointerdown', e => {
    const p = stripPt(e), i = hitSticker(p);
    state.sel = i;
    if (i >= 0) {
      const s = state.stickers.splice(i, 1)[0]; state.stickers.push(s); state.sel = state.stickers.length - 1;   // ดึงขึ้นหน้าสุด
      dragSt = { dx: p.x - s.x, dy: p.y - s.y }; e.currentTarget.setPointerCapture(e.pointerId);
    }
    liveRender();
  });
  $('#stripCv').addEventListener('pointermove', e => {
    if (!dragSt) return;
    const p = stripPt(e), s = state.stickers[state.sel], v = $('#stripCv');
    s.x = Math.max(0, Math.min(v.width, p.x - dragSt.dx)); s.y = Math.max(0, Math.min(v.height, p.y - dragSt.dy));
    liveRender();
  });
  const endDragSt = () => { if (dragSt) { dragSt = null; scheduleExport(); } };
  $('#stripCv').addEventListener('pointerup', endDragSt); $('#stripCv').addEventListener('pointercancel', endDragSt);
  function scaleSel(f) { const s = state.stickers[state.sel]; if (!s) return; s.w = Math.max(40, Math.min($('#stripCv').width * 1.2, s.w * f)); refreshOutputs(); }
  $('#stripCv').addEventListener('wheel', e => {
    const i = hitSticker(stripPt(e)); if (i < 0 && state.sel < 0) return;
    e.preventDefault(); if (i >= 0) state.sel = i; scaleSel(e.deltaY < 0 ? 1.08 : 1 / 1.08);
  }, { passive: false });
  $('#stBig').onclick = () => scaleSel(1.15); $('#stSmall').onclick = () => scaleSel(1 / 1.15);
  $('#stRotL').onclick = () => { const s = state.stickers[state.sel]; if (s) { s.rot -= .2; refreshOutputs(); } };
  $('#stRotR').onclick = () => { const s = state.stickers[state.sel]; if (s) { s.rot += .2; refreshOutputs(); } };
  function delSticker() { if (state.sel < 0) return; state.stickers.splice(state.sel, 1); state.sel = -1; tone(330, .08); refreshOutputs(); }
  $('#stDel').onclick = delSticker;
  addEventListener('keydown', e => {
    if (state.view !== 'result' || e.target.tagName === 'INPUT') return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSticker(); }
  });

  // ช่องใส่ลิงก์สำหรับ QR
  function updateLinkHint() { const txt = (state.link || '').trim(); $('#linkHint').textContent = txt && !getQR() ? t('linkTooLong') : ''; }
  $('#linkInput').oninput = e => { state.link = e.target.value; store.set('link', state.link); updateLinkHint(); refreshOutputs(); };
  function renderFilters() {
    const box = $('#filters'); box.innerHTML = '';
    Object.keys(FILTERS).forEach(k => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t('filters')[k];
      b.classList.toggle('on', k === state.filter);
      b.onclick = () => { state.filter = k; store.set('filter', k); renderFilters(); refreshOutputs(); tone(880, .05); };
      box.appendChild(b);
    });
  }
  async function openResult() {
    state.fileStamp = stamp(); state.stickers = []; state.sel = -1;
    if (document.fonts) await document.fonts.ready;
    $('#linkInput').value = state.link; updateLinkHint(); $('#stickerHint').textContent = '';
    renderFilters(); renderFrames(); renderPapers(); show('result'); tone(784, .15); setTimeout(() => tone(1175, .2), 120);
    refreshOutputs();
    ensureStickers().then(renderStickerGrid);
  }
  function download(url, name) { if (!url) return; const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  $('#dlPng').onclick = () => {   // สร้างจากสถานะล่าสุดตอนกดเลย จึงตรงกับที่เห็นเสมอ
    state.sel = -1;
    renderStrip().toBlob(b => { const u = URL.createObjectURL(b); download(u, `betbooth-${state.fileStamp}.png`); setTimeout(() => URL.revokeObjectURL(u), 4000); liveRender(); }, 'image/png');
  };
  $('#dlGif').onclick = () => download(state.urls.gif, `betbooth-${state.fileStamp}.gif`);
  function backToShoot() { gifJob++; show('shoot'); $('#thumbs').innerHTML = ''; state.session = []; updatePreview(); }
  $('#retake').onclick = backToShoot;
  setInterval(() => {
    if (state.view !== 'result') return;
    const left = Math.max(0, Math.ceil(IDLE_BACK_SECONDS - (Date.now() - lastAct) / 1000));
    $('#backIn').textContent = t('backIn')(left);
    if (left === 0) backToShoot();
  }, 500);

  /* ---------------- วินาทีนับถอยหลัง + สีกรอบ ---------------- */
  function renderTimer() { $$('#optTimer button').forEach(b => b.classList.toggle('on', +b.dataset.v === state.timer)); }
  $$('#optTimer button').forEach(b => b.onclick = () => {
    if (state.busy) return;
    state.timer = +b.dataset.v; store.set('timer', state.timer); renderTimer(); tone(660, .06);
  });
  function renderFrames() {
    const box = $('#frames'); box.innerHTML = '';
    FRAME_STYLES.forEach(k => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t('frames')[k];
      b.classList.toggle('on', k === state.frame);
      b.onclick = () => { state.frame = k; store.set('frame', k); renderFrames(); refreshOutputs(); tone(1175, .05); };
      box.appendChild(b);
    });
  }
  function renderPapers() {
    const box = $('#papers'); box.innerHTML = '';
    Object.entries(PAPERS).forEach(([k, c]) => {
      const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', k);
      b.classList.toggle('on', k === state.paper);
      b.onclick = () => { state.paper = k; store.set('paper', k); renderPapers(); refreshOutputs(); tone(988, .05); };
      box.appendChild(b);
    });
  }

  /* ---------------- เริ่ม ---------------- */
  renderTimer();
  renderShots();
  applyLang();
  loadLibrary();
  openCam();
})();
