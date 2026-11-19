/* ============================================================
   betbooth — ตัวหลักของเว็บ
   ขั้นตอน: หน้าแรก (เลือกมีม) → ถ่าย → แต่งรูป → ดาวน์โหลด
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- ตั้งค่าที่แก้ได้ ---------------- */
  const FILTERS = {               // ฟิลเตอร์ (ใช้ CSS filter)
    none: 'none',
    soft: 'brightness(1.08) saturate(.85) contrast(.92)',
    warm: 'sepia(.25) saturate(1.25) brightness(1.05)',
    sepia: 'sepia(.85) contrast(1.05) brightness(1.03)',
    mono: 'grayscale(1) contrast(1.1)',
    cool: 'saturate(1.1) hue-rotate(-12deg) brightness(1.05)'
  };
  const PAPERS = {                // สีกระดาษพื้นหลังของแถบรูป
    cream: '#fbf5ec', white: '#ffffff', pink: '#ffe3ec', butter: '#fff1c4',
    sky: '#dfeeff', mint: '#dcf3e6', dark: '#2f2a2d'
  };
  const IDLE_HOME_SECONDS = 60;   // หน้าเสร็จ: ไม่มีใครแตะกี่วินาทีแล้วกลับหน้าแรก
  const STRIP = { W: 1100, pad: 28, gap: 14, foot: 130 };   // ขนาดแถบรูป (px)
  STRIP.cw = (STRIP.W - STRIP.pad * 2 - STRIP.gap) / 2;
  STRIP.ch = Math.round(STRIP.cw * 3 / 4);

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

  /* ---------------- ภาษา ---------------- */
  let lang = store.get('lang', 'th');
  const t = k => I18N[lang][k];
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    if ($('#camErr').style.display === 'block') $('#camErr').textContent = t('camErr');
    renderGrids(); buildFilters();
    if (state.screen === 'edit') renderStrip();
  }
  $$('.lang button').forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set('lang', lang); applyLang(); });

  /* ---------------- state ---------------- */
  const state = {
    screen: 'home', rows: store.get('rows', 4), timer: store.get('timer', 5),
    library: [], selected: [],      // id ของมีมที่เลือก
    session: [],                    // [{meme, photo}]
    filter: store.get('filter', 'none'), filterMeme: store.get('filterMeme', true),
    paper: store.get('paper', 'cream'), caption: store.get('caption', ''), date: '',
    busy: false, urls: {}
  };
  let lastAct = Date.now();
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { lastAct = Date.now(); }, { passive: true }));
  function show(id) { state.screen = id; $$('.screen').forEach(s => s.classList.toggle('active', s.id === id)); lastAct = Date.now(); }

  /* ---------------- เสียงน่ารักๆ ---------------- */
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d = .12, type = 'sine', v = .08) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d);
  }
  function shutter() {
    const a = ac(); if (!a) return;
    const n = a.sampleRate * .12, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource(), g = a.createGain(); g.gain.value = .2; s.buffer = b; s.connect(g).connect(a.destination); s.start();
  }
  const chime = () => [784, 988, 1318].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .07), i * 100));

  /* ---------------- ตกแต่งลอยๆ ---------------- */
  setInterval(() => {
    if (document.hidden) return;
    const s = document.createElement('span');
    s.textContent = ['♡', '✿', '✦', '♡', '☁︎', '★'][Math.random() * 6 | 0];
    s.style.left = Math.random() * 100 + 'vw';
    s.style.color = ['#ff8fb1', '#f5c784', '#9fd8bb', '#a8c8ff', '#c7b3ff'][Math.random() * 5 | 0];
    s.style.animationDuration = 9 + Math.random() * 8 + 's';
    s.style.fontSize = 16 + Math.random() * 18 + 'px';
    $('#floaties').appendChild(s); setTimeout(() => s.remove(), 18000);
  }, 1400);

  /* ============================================================
     คลังมีม: ท่าที่วาดไว้ + โฟลเดอร์ memes/ + รูปที่อัปโหลด (IndexedDB)
     ============================================================ */
  const DB = {
    db: null,
    open() {
      return this.db || (this.db = new Promise((res, rej) => {
        const r = indexedDB.open('betbooth', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('memes', { keyPath: 'id' });
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      }));
    },
    async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('memes', mode); const out = fn(tx.objectStore('memes')); tx.oncomplete = () => res(out && out.result); tx.onerror = () => rej(tx.error); }); },
    all() { return this.tx('readonly', s => s.getAll()); },
    put(v) { return this.tx('readwrite', s => s.put(v)); },
    del(id) { return this.tx('readwrite', s => s.delete(id)); }
  };

  async function loadLibrary() {
    const lib = [];
    (window.BOOTH_MEME_FILES || []).forEach((f, i) => {
      const file = typeof f === 'string' ? f : f.file;
      const label = typeof f === 'string' ? '' : (f.label || '');
      lib.push({ id: 'folder-' + file, kind: 'folder', src: 'memes/' + encodeURI(file), label: { th: label, en: label } });
    });
    try {
      const rows = (await DB.all()) || [];
      rows.sort((a, b) => a.added - b.added).forEach(r => {
        const url = URL.createObjectURL(r.blob);
        lib.push({ id: r.id, kind: 'upload', src: url, label: { th: '', en: '' } });
      });
    } catch (e) { console.warn('IndexedDB ใช้ไม่ได้', e); }
    window.BOOTH_POSES.forEach(p => lib.push({ ...p, kind: 'pose' }));
    state.library = lib;
    state.selected = state.selected.filter(id => lib.some(m => m.id === id));
    renderGrids();
  }

  async function addFiles(files) {
    const imgs = [...files].filter(f => f.type.startsWith('image/'));
    for (const f of imgs) {
      // ย่อรูปก่อนเก็บ เพื่อไม่ให้เปลืองที่
      const blob = await shrink(f, 1280);
      await DB.put({ id: 'up-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), blob, name: f.name, added: Date.now() });
    }
    if (imgs.length) { tone(1046, .1, 'triangle'); await loadLibrary(); }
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

  function tile(m) {
    const b = document.createElement('button');
    b.className = 'tile'; b.type = 'button';
    const i = state.selected.indexOf(m.id);
    if (i >= 0) b.classList.add('sel');
    b.innerHTML = `<img src="${m.src}" alt="" loading="lazy">` +
      (i >= 0 ? `<span class="num">${i + 1}</span>` : '') +
      (m.label[lang] ? `<span class="cap">${m.label[lang]}</span>` : '');
    b.onclick = () => toggleSelect(m.id);
    if (m.kind === 'upload') {
      const d = document.createElement('span'); d.className = 'del'; d.textContent = '✕'; d.setAttribute('role', 'button');
      d.style.display = ''; d.onclick = async e => { e.stopPropagation(); await DB.del(m.id); state.selected = state.selected.filter(x => x !== m.id); loadLibrary(); };
      b.appendChild(d);
    }
    return b;
  }
  function renderGrids() {
    const mine = $('#gridMine'), poses = $('#gridPoses');
    mine.innerHTML = ''; poses.innerHTML = '';
    const my = state.library.filter(m => m.kind !== 'pose');
    if (!my.length) mine.innerHTML = `<div class="empty">${t('emptyMine')}</div>`;
    my.forEach(m => mine.appendChild(tile(m)));
    state.library.filter(m => m.kind === 'pose').forEach(m => poses.appendChild(tile(m)));
    $('#pickedCount').textContent = `${Math.min(state.selected.length, state.rows)}/${state.rows}`;
  }
  function toggleSelect(id) {
    const i = state.selected.indexOf(id);
    if (i >= 0) state.selected.splice(i, 1);
    else if (state.selected.length < state.rows) { state.selected.push(id); tone(880 + state.selected.length * 110, .08, 'triangle'); }
    else { tone(220, .12); return; }
    renderGrids();
  }
  function fillRandom() {
    const pool = state.library.filter(m => !state.selected.includes(m.id));
    while (state.selected.length < state.rows && pool.length) state.selected.push(pool.splice(Math.random() * pool.length | 0, 1)[0].id);
  }
  $('#randomBtn').onclick = () => { state.selected = []; fillRandom(); tone(988, .1, 'triangle'); renderGrids(); };
  $('#clearBtn').onclick = () => { state.selected = []; renderGrids(); };
  $('#fileInput').onchange = e => { addFiles(e.target.files); e.target.value = ''; };

  // ลากไฟล์มาวาง
  let dragDepth = 0;
  addEventListener('dragenter', e => { if (state.screen !== 'home' || !e.dataTransfer.types.includes('Files')) return; dragDepth++; $('#dropHint').classList.add('on'); });
  addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#dropHint').classList.remove('on'); } });
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('#dropHint').classList.remove('on'); if (state.screen === 'home') addFiles(e.dataTransfer.files); });

  /* ---------------- ตัวเลือกหน้าแรก ---------------- */
  function seg(id, key, after) {
    $$(`#${id} button`).forEach(b => {
      b.classList.toggle('on', +b.dataset.v === state[key]);
      b.onclick = () => { state[key] = +b.dataset.v; store.set(key, state[key]); $$(`#${id} button`).forEach(x => x.classList.toggle('on', x === b)); tone(660, .07); after && after(); };
    });
  }
  seg('optRows', 'rows', () => { state.selected = state.selected.slice(0, state.rows); renderGrids(); });
  seg('optTimer', 'timer');

  /* ============================================================
     กล้อง
     ============================================================ */
  let stream = null;
  const video = $('#video');
  async function ensureCam() {
    if (stream && stream.active) return true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      video.srcObject = stream;
      await new Promise(r => { if (video.readyState >= 2) r(); else video.onloadeddata = r; });
      $('#camErr').style.display = 'none';
      return true;
    } catch (e) {
      console.error(e);
      $('#camErr').style.display = 'block'; $('#camErr').textContent = t('camErr');
      return false;
    }
  }
  // ถ่ายภาพ "ไม่กลับด้าน" (พรีวิวเป็นกระจก แต่รูปจริงเป็นด้านปกติ) ครอปเป็น 4:3
  function capture() {
    const vw = video.videoWidth, vh = video.videoHeight, r = 4 / 3;
    let sw = vw, sh = vh, sx = 0, sy = 0;
    if (vw / vh > r) { sw = vh * r; sx = (vw - sw) / 2; } else { sh = vw / r; sy = (vh - sh) / 2; }
    const c = document.createElement('canvas'); c.width = 1032; c.height = 774;
    c.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c;
  }

  /* ============================================================
     ถ่ายรูป
     ============================================================ */
  async function start() {
    if (state.busy) return;
    state.busy = true; ac();
    try {
      if (!(await ensureCam())) return;
      fillRandom();
      const ids = state.selected.slice(0, state.rows);
      const memes = ids.map(id => state.library.find(m => m.id === id));
      const imgs = await Promise.all(memes.map(m => loadImg(m.src)));
      state.session = memes.map((m, i) => ({ meme: m, img: imgs[i], photo: null }));
      state.date = today();
      show('shoot');
      for (let i = 0; i < state.session.length; i++) await shootRow(i);
      chime(); openEdit();
    } finally { state.busy = false; }
  }
  async function retakeRow(i) {
    if (state.busy) return;
    state.busy = true;
    try { if (!(await ensureCam())) return; show('shoot'); await shootRow(i); chime(); openEdit(); }
    finally { state.busy = false; }
  }
  async function shootRow(i) {
    const row = state.session[i], n = state.session.length;
    $('#memeNow').src = row.img.src;
    $('#memeNow').style.animation = 'none'; void $('#memeNow').offsetWidth; $('#memeNow').style.animation = '';
    $('#poseNo').textContent = t('poseOf')(i + 1, n);
    $('#poseName').textContent = row.meme.label[lang] || '';
    $('#progress').innerHTML = state.session.map((r, k) => `<i class="${r.photo ? 'done' : ''} ${k === i ? 'now' : ''}"></i>`).join('');
    const num = $('#countNum');
    const pop = (txt, say) => { num.className = ''; void num.offsetWidth; num.textContent = txt; num.className = 'pop' + (say ? ' say' : ''); };
    pop(t('ready'), true); await sleep(1200);
    for (let s = state.timer; s > 0; s--) { pop(s); tone(s === 1 ? 1046 : 784, .1, 'triangle'); await sleep(1000); }
    pop(t('says')[i % t('says').length], true);
    shutter();
    $('#flash').classList.remove('go'); void $('#flash').offsetWidth; $('#flash').classList.add('go');
    row.photo = capture();
    $('#progress').children[i].classList.add('done');
    await sleep(900);
    num.textContent = '';
  }

  /* ============================================================
     วาดแถบรูป: ซ้ายมีม | ขวาเรา
     ============================================================ */
  function drawCover(ctx, img, x, y, w, h, filter) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
    ctx.save();
    roundRect(ctx, x, y, w, h, 10); ctx.clip();
    if (canFilter) ctx.filter = filter;
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  const fontFam = () => getComputedStyle(document.body).fontFamily;
  function fitFont(ctx, txt, max, size, weight) {
    do { ctx.font = `${weight} ${size}px ${fontFam()}`; size -= 2; } while (ctx.measureText(txt).width > max && size > 12);
  }
  function drawFooter(ctx, W, y, h, scale) {
    const dark = state.paper === 'dark', ink = dark ? '#fff' : '#5b4650', sub = dark ? '#d8c8d0' : '#a08a95';
    const cap = state.caption.trim() || t('defaultCaption');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink;
    fitFont(ctx, cap, W - 200 * scale, 46 * scale, 700);
    ctx.fillText(cap, W / 2, y + h * .4);
    ctx.fillStyle = sub; ctx.font = `400 ${22 * scale}px ${fontFam()}`;
    ctx.fillText(state.date, W / 2, y + h * .75);
    ctx.fillStyle = '#ff8fb1'; ctx.font = `700 ${34 * scale}px ${fontFam()}`;
    ctx.fillText('♡', 60 * scale, y + h * .5); ctx.fillText('♡', W - 60 * scale, y + h * .5);
  }
  function renderStripTo(canvas) {
    const { W, pad, gap, cw, ch, foot } = STRIP, n = state.session.length;
    const H = pad + n * ch + (n - 1) * gap + foot;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = PAPERS[state.paper]; ctx.fillRect(0, 0, W, H);
    const f = FILTERS[state.filter];
    state.session.forEach((r, i) => {
      const y = pad + i * (ch + gap);
      drawCover(ctx, r.img, pad, y, cw, ch, state.filterMeme ? f : 'none');
      if (r.photo) drawCover(ctx, r.photo, pad + cw + gap, y, cw, ch, f);
    });
    drawFooter(ctx, W, H - foot, foot, 1);
  }
  const renderStrip = () => renderStripTo($('#strip'));

  /* ---------------- หน้าแต่ง ---------------- */
  function buildFilters() {
    const box = $('#filters'); box.innerHTML = '';
    Object.keys(FILTERS).forEach(k => {
      const b = document.createElement('button'); b.textContent = t('filters')[k]; b.classList.toggle('on', k === state.filter);
      b.onclick = () => { state.filter = k; store.set('filter', k); buildFilters(); renderStrip(); tone(880, .06, 'triangle'); };
      box.appendChild(b);
    });
  }
  function buildPapers() {
    const box = $('#papers'); box.innerHTML = '';
    Object.entries(PAPERS).forEach(([k, c]) => {
      const b = document.createElement('button'); b.style.background = c; b.title = k; b.classList.toggle('on', k === state.paper);
      b.onclick = () => { state.paper = k; store.set('paper', k); buildPapers(); renderStrip(); tone(988, .06, 'triangle'); };
      box.appendChild(b);
    });
  }
  function openEdit() {
    $('#caption').value = state.caption; $('#dateText').value = state.date; $('#filterMeme').checked = state.filterMeme;
    buildFilters(); buildPapers(); show('edit');
    renderStrip();
    if (document.fonts) document.fonts.ready.then(() => state.screen === 'edit' && renderStrip());
  }
  $('#caption').oninput = e => { state.caption = e.target.value; store.set('caption', state.caption); renderStrip(); };
  $('#dateText').oninput = e => { state.date = e.target.value; renderStrip(); };
  $('#filterMeme').onchange = e => { state.filterMeme = e.target.checked; store.set('filterMeme', state.filterMeme); renderStrip(); };
  $('#strip').onclick = e => {
    const c = e.currentTarget, r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) * c.width / r.width, y = (e.clientY - r.top) * c.height / r.height;
    if (x < STRIP.W / 2) return;
    const i = Math.floor((y - STRIP.pad) / (STRIP.ch + STRIP.gap));
    if (i >= 0 && i < state.session.length) retakeRow(i);
  };
  $('#retakeAll').onclick = async () => {
    if (state.busy) return; state.busy = true;
    try { if (!(await ensureCam())) return; state.session.forEach(r => r.photo = null); show('shoot'); for (let i = 0; i < state.session.length; i++) await shootRow(i); chime(); openEdit(); }
    finally { state.busy = false; }
  };
  $('#saveBtn').onclick = finish;

  /* ============================================================
     เสร็จ + ดาวน์โหลด
     ============================================================ */
  function today() { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`; }
  function stamp() { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; }
  function revoke() { Object.values(state.urls).forEach(u => URL.revokeObjectURL(u)); state.urls = {}; }
  let fileStamp = '';

  async function finish() {
    revoke(); fileStamp = stamp();
    const c = document.createElement('canvas'); renderStripTo(c);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    state.urls.png = URL.createObjectURL(blob); $('#outStrip').src = state.urls.png;
    $('#outGif').hidden = true; $('#gifLoading').style.display = ''; $('#dlGif').disabled = true;
    show('done'); hearts(); chime();
    setTimeout(() => {
      try {
        state.urls.gif = URL.createObjectURL(new Blob([makeGif()], { type: 'image/gif' }));
        $('#outGif').src = state.urls.gif; $('#outGif').hidden = false; $('#dlGif').disabled = false;
      } catch (e) { console.error(e); }
      $('#gifLoading').style.display = 'none';
    }, 400);
  }
  function makeGif() {
    const W = 640, pad = 14, gap = 10, cw = (W - pad * 2 - gap) / 2, ch = Math.round(cw * 3 / 4), foot = 52, H = pad + ch + foot;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true }), f = FILTERS[state.filter], frames = [];
    state.session.forEach(r => {
      ctx.fillStyle = PAPERS[state.paper]; ctx.fillRect(0, 0, W, H);
      drawCover(ctx, r.img, pad, pad, cw, ch, state.filterMeme ? f : 'none');
      drawCover(ctx, r.photo, pad + cw + gap, pad, cw, ch, f);
      drawFooter(ctx, W, pad + ch, foot, .55);
      frames.push(ctx.getImageData(0, 0, W, H).data.slice());
    });
    return encodeGIF(frames, W, H, 80);
  }
  function download(url, name) { if (!url) return; const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); tone(1318, .1, 'triangle'); }
  $('#dlPng').onclick = () => download(state.urls.png, `betbooth-${fileStamp}.png`);
  $('#dlGif').onclick = () => download(state.urls.gif, `betbooth-${fileStamp}.gif`);
  $('#homeBtn').onclick = goHome;
  function goHome() { show('home'); state.session = []; state.selected = []; renderGrids(); }
  function hearts() {
    for (let i = 0; i < 26; i++) {
      const h = document.createElement('div'); h.className = 'heart-burst';
      h.textContent = ['♡', '♥', '✿', '✦'][i % 4];
      h.style.color = ['#ff8fb1', '#ffb3c9', '#f5c784', '#a8c8ff'][i % 4];
      h.style.left = '50vw'; h.style.top = '45vh';
      h.style.setProperty('--dx', (Math.random() - .5) * 90 + 'vw');
      h.style.setProperty('--dy', (Math.random() - .7) * 70 + 'vh');
      document.body.appendChild(h); setTimeout(() => h.remove(), 1700);
    }
  }

  setInterval(() => {
    if (state.screen !== 'done') return;
    const left = Math.max(0, Math.ceil(IDLE_HOME_SECONDS - (Date.now() - lastAct) / 1000));
    $('#backIn').textContent = t('backIn')(left);
    if (left === 0) goHome();
  }, 500);

  /* ---------------- คีย์บอร์ด ---------------- */
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (state.screen === 'home' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); start(); }
  });
  $('#startBtn').onclick = start;

  applyLang();
  loadLibrary();
})();
