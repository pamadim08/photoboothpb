/* ============================================================
   ท่าโพสต้นฉบับ (วาดเองด้วย SVG) — ใช้เป็นมีมตั้งต้น
   ตัวละคร: กระต่าย (ซ้าย) กับ หมี (ขวา)

   อยากเพิ่มท่าใหม่? คัดลอก object ใน POSES แล้วแก้:
     face  : 'smile' | 'wink' | 'tongue' | 'o' | 'grin' | 'side' | 'up' | 'closed' | 'cool' | 'kiss'
     hands : [[x,y], ...] ตำแหน่งมือ (ภาพกว้าง 400 สูง 300)
     extra : ของตกแต่งเพิ่ม เช่น 'heartHands', 'v', 'point', 'hearts', 'sparkles'
   ============================================================ */
(function () {
  const INK = '#5b4650';
  const A = { cx: 135, body: '#fff4f7', ear: 'bunny', inner: '#ffc4d6' };   // กระต่าย
  const B = { cx: 265, body: '#ffe7b8', ear: 'bear', inner: '#f5c784' };    // หมี

  const shoulder = (c, side) => [c.cx + (side < 0 ? -42 : 42), 232];

  function ears(c) {
    if (c.ear === 'bunny') {
      return `<g stroke="${INK}" stroke-width="5">
        <ellipse cx="${c.cx - 28}" cy="78" rx="17" ry="46" fill="${c.body}" transform="rotate(-10 ${c.cx - 28} 78)"/>
        <ellipse cx="${c.cx + 28}" cy="78" rx="17" ry="46" fill="${c.body}" transform="rotate(10 ${c.cx + 28} 78)"/>
        <ellipse cx="${c.cx - 28}" cy="82" rx="7" ry="30" fill="${c.inner}" stroke="none" transform="rotate(-10 ${c.cx - 28} 82)"/>
        <ellipse cx="${c.cx + 28}" cy="82" rx="7" ry="30" fill="${c.inner}" stroke="none" transform="rotate(10 ${c.cx + 28} 82)"/></g>`;
    }
    return `<g stroke="${INK}" stroke-width="5">
      <circle cx="${c.cx - 44}" cy="122" r="22" fill="${c.body}"/><circle cx="${c.cx + 44}" cy="122" r="22" fill="${c.body}"/>
      <circle cx="${c.cx - 44}" cy="122" r="10" fill="${c.inner}" stroke="none"/><circle cx="${c.cx + 44}" cy="122" r="10" fill="${c.inner}" stroke="none"/></g>`;
  }

  function face(c, f) {
    const x = c.cx, ey = 178, my = 205, L = x - 22, R = x + 22;
    const dot = (cx, cy, r = 6) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${INK}"/>`;
    const happy = cx => `<path d="M${cx - 9} ${ey + 3} Q${cx} ${ey - 8} ${cx + 9} ${ey + 3}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    const smile = `<path d="M${x - 10} ${my} Q${x} ${my + 10} ${x + 10} ${my}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
    const blush = `<ellipse cx="${x - 38}" cy="${my - 6}" rx="11" ry="7" fill="#ff9fb8" opacity=".7"/><ellipse cx="${x + 38}" cy="${my - 6}" rx="11" ry="7" fill="#ff9fb8" opacity=".7"/>`;
    let s = blush;
    switch (f) {
      case 'wink': s += dot(L, ey) + happy(R) + smile; break;
      case 'tongue': s += dot(L, ey) + dot(R, ey) + `<path d="M${x - 12} ${my} H${x + 12}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M${x - 7} ${my} v8 a7 7 0 0 0 14 0 v-8z" fill="#ff7c9c" stroke="${INK}" stroke-width="3.5"/>`; break;
      case 'o': s += dot(L, ey, 7) + dot(R, ey, 7) + `<ellipse cx="${x}" cy="${my + 4}" rx="8" ry="10" fill="#c45c74" stroke="${INK}" stroke-width="4"/>`; break;
      case 'grin': s += happy(L) + happy(R) + `<path d="M${x - 15} ${my - 3} Q${x} ${my - 3} ${x + 15} ${my - 3} Q${x + 13} ${my + 17} ${x} ${my + 17} Q${x - 13} ${my + 17} ${x - 15} ${my - 3}Z" fill="#c45c74" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`; break;
      case 'side': s += `<circle cx="${L}" cy="${ey}" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${R}" cy="${ey}" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/>${dot(L - 5, ey + 1, 5)}${dot(R - 5, ey + 1, 5)}<path d="M${L - 11} ${ey - 3} H${L + 11} M${R - 11} ${ey - 3} H${R + 11}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M${x - 10} ${my + 3} H${x + 10}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`; break;
      case 'up': s += `<circle cx="${L}" cy="${ey}" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${R}" cy="${ey}" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/>${dot(L + 1, ey - 4, 5)}${dot(R + 1, ey - 4, 5)}<circle cx="${x}" cy="${my + 3}" r="4" fill="${INK}"/>`; break;
      case 'closed': s += happy(L) + happy(R) + smile; break;
      case 'cool': s += `<rect x="${L - 18}" y="${ey - 12}" width="34" height="22" rx="9" fill="${INK}"/><rect x="${R - 16}" y="${ey - 12}" width="34" height="22" rx="9" fill="${INK}"/><path d="M${L + 14} ${ey - 4} H${R - 14}" stroke="${INK}" stroke-width="4"/><path d="M${L - 10} ${ey - 6} l8 0" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M${x - 8} ${my + 2} Q${x + 2} ${my + 8} ${x + 10} ${my - 2}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`; break;
      case 'kiss': s += happy(L) + happy(R) + `<path d="M${x} ${my + 10} c-10 -6 -10 -16 0 -12 c10 -4 10 6 0 12z" fill="#ff7c9c" stroke="${INK}" stroke-width="3"/>`; break;
      default: s += dot(L, ey) + dot(R, ey) + smile;
    }
    return s;
  }

  function arm(c, side, hand) {
    const [sx, sy] = shoulder(c, side), [hx, hy] = hand;
    return `<path d="M${sx} ${sy} L${hx} ${hy}" stroke="${INK}" stroke-width="27" stroke-linecap="round"/>
      <path d="M${sx} ${sy} L${hx} ${hy}" stroke="${c.body}" stroke-width="18" stroke-linecap="round"/>
      <circle cx="${hx}" cy="${hy}" r="13" fill="${c.body}" stroke="${INK}" stroke-width="4.5"/>`;
  }

  // วาดตัว (หู + ตัว + หน้า) ก่อน แล้วค่อยวาดแขนทับ เพื่อไม่ให้ตัวอีกฝั่งบังแขน
  function character(c, p) {
    let s = ears(c);
    s += `<rect x="${c.cx - 57}" y="112" width="114" height="230" rx="57" fill="${c.body}" stroke="${INK}" stroke-width="5"/>`;
    s += face(c, p.face[c === A ? 0 : 1]);
    return s;
  }
  function arms(c, p) {
    return (p[c === A ? 'a' : 'b'] || []).map(h => arm(c, h[0] < c.cx ? -1 : 1, h)).join('');
  }

  const heart = (x, y, s, fill, stroke = INK) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8 C0 -2 -14 -4 -14 6 C-14 14 -4 20 0 24 C4 20 14 14 14 6 C14 -4 0 -2 0 8Z" fill="${fill}" stroke="${stroke}" stroke-width="${3 / s}" stroke-linejoin="round"/>`;
  const sparkle = (x, y, s, fill = '#fff3a6') =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 Q0 0 10 0 Q0 0 0 10 Q0 0 -10 0 Q0 0 0 -10Z" fill="${fill}" stroke="${INK}" stroke-width="${2 / s}"/>`;
  const vSign = (x, y, dir = 1) =>
    `<path d="M${x - 5} ${y - 8} L${x - 13 * dir - 4} ${y - 34} M${x + 5} ${y - 8} L${x + 4} ${y - 36}" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M${x - 5} ${y - 8} L${x - 13 * dir - 4} ${y - 34} M${x + 5} ${y - 8} L${x + 4} ${y - 36}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;

  const BGS = {
    pink: ['#ffe3ec', '#ffd0df'], butter: ['#fff4cf', '#ffe8a3'], mint: ['#dcf5e8', '#bfe9d3'],
    sky: ['#e1efff', '#c8e0ff'], lilac: ['#ece4ff', '#dccfff'], peach: ['#ffe8dc', '#ffd2bd']
  };
  function bg(name) {
    const [a, b] = BGS[name];
    let dots = '';
    for (let y = 18; y < 300; y += 36) for (let x = (y / 36 % 2) * 18 + 10; x < 400; x += 36) dots += `<circle cx="${x}" cy="${y}" r="3.5" fill="${b}"/>`;
    return `<rect width="400" height="300" fill="${a}"/>${dots}`;
  }

  /* ---------- รายการท่า ---------- */
  const POSES = [
    { id: 'heart', th: 'มือหัวใจ', en: 'Heart hands', bg: 'pink', face: ['closed', 'smile'],
      a: [[200, 150]], b: [[200, 150]], extra: null /* ตั้งค่าไว้ด้านล่าง */ },
    { id: 'peace', th: 'ชูสองนิ้ว', en: 'Peace sign', bg: 'mint', face: ['wink', 'smile'],
      a: [[178, 160]], b: [[222, 160]], extra: () => vSign(178, 152, 1) + vSign(222, 152, -1) + sparkle(60, 60, 1.6) + sparkle(345, 80, 1.3) },
    { id: 'cheeks', th: 'มือแนบแก้ม', en: 'Hands on cheeks', bg: 'butter', face: ['closed', 'closed'],
      a: [[82, 196], [188, 196]], b: [[212, 196], [318, 196]], extra: () => heart(200, 40, 1.4, '#ff9fb8') },
    { id: 'point', th: 'ชี้แล้วขำ', en: 'Point & laugh', bg: 'sky', face: ['grin', 'side'],
      a: [[226, 214]], b: [], extra: () => `<path d="M234 212 l26 -4" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M234 212 l26 -4" stroke="#fff4f7" stroke-width="6" stroke-linecap="round"/><text x="60" y="70" font-size="34" font-family="sans-serif" font-weight="700" fill="${INK}">ฮ่าๆ</text>` },
    { id: 'pray', th: 'พนมมือขอพร', en: 'Pretty please', bg: 'lilac', face: ['up', 'up'],
      a: [[135, 238]], b: [[265, 238]], extra: () => sparkle(70, 50, 1.4) + sparkle(200, 36, 1.8) + sparkle(330, 50, 1.4) },
    { id: 'tongue', th: 'แลบลิ้น', en: 'Tongue out', bg: 'peach', face: ['tongue', 'tongue'],
      a: [[176, 150]], b: [], extra: () => vSign(176, 142, 1) },
    { id: 'shock', th: 'ตกใจ!', en: 'Shocked!', bg: 'sky', face: ['o', 'o'],
      a: [[86, 180], [184, 180]], b: [[216, 180], [314, 180]], extra: () => `<text x="190" y="62" font-size="54" font-family="sans-serif" font-weight="900" fill="#ff6f98" stroke="${INK}" stroke-width="3">!!</text>` },
    { id: 'arms-up', th: 'ชูมือเป็นวง', en: 'Arms up circle', bg: 'mint', face: ['grin', 'closed'],
      a: [[106, 60], [164, 60]], b: [[236, 60], [294, 60]], extra: () => '' },
    { id: 'cool', th: 'เท่ๆ กอดอก', en: 'Too cool', bg: 'butter', face: ['cool', 'cool'],
      a: [[160, 252], [110, 252]], b: [[290, 252], [240, 252]], extra: () => sparkle(46, 60, 1.5) + sparkle(356, 50, 1.5) },
    { id: 'kiss', th: 'ส่งจุ๊บ', en: 'Blow a kiss', bg: 'pink', face: ['kiss', 'kiss'],
      a: [[170, 200]], b: [[230, 200]], extra: () => heart(200, 70, 1.6, '#ff8fb1') + heart(160, 40, 1.1, '#ffc4d6') + heart(244, 34, 1, '#ffc4d6') }
  ];

  // heartHands: วาดหัวใจใหญ่ระหว่างมือ
  POSES[0].extra = () => `<path d="M200 168 C170 140 160 112 180 100 C192 93 200 104 200 112 C200 104 208 93 220 100 C240 112 230 140 200 168Z" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/><path d="M200 168 C170 140 160 112 180 100 C192 93 200 104 200 112 C200 104 208 93 220 100 C240 112 230 140 200 168Z" fill="none" stroke="#ff8fb1" stroke-width="6" stroke-linejoin="round"/>` + heart(70, 50, 1.2, '#ffc4d6') + heart(330, 60, 1.1, '#ffc4d6');

  function poseSVG(p) {
    const extra = typeof p.extra === 'function' ? p.extra() : p.extra;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600">${bg(p.bg)}${character(A, p)}${character(B, p)}${arms(A, p)}${arms(B, p)}${extra}</svg>`;
  }

  window.BOOTH_POSES = POSES.map(p => ({
    id: 'pose-' + p.id, label: { th: p.th, en: p.en },
    src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(poseSVG(p))
  }));
})();
