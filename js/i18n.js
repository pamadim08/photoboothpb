/* ข้อความทั้งหมดบนเว็บ — แก้คำพูดได้ที่นี่ */
window.I18N = {
  th: {
    tag: 'ยิ้มหน่อย ♡', shots: 'จำนวนช็อต', timer: 'นับถอยหลัง', paper: 'สีพื้น', frameLabel: 'ลายกรอบ',
    frames: { none: 'เรียบ', dots: 'จุดๆ', gingham: 'ตาราง', hearts: 'หัวใจ', stars: 'ดาว', flowers: 'ดอกไม้', clouds: 'เมฆ' },
    hint: 'นับ 1 2 3 แล้วถ่ายอัตโนมัติ · กด <kbd>Space</kbd> ก็ได้',
    openCam: 'เปิดกล้อง',
    camAsk: 'กดอนุญาตให้ใช้กล้องก่อนนะ',
    camNoSupport: 'เบราว์เซอร์นี้เปิดกล้องไม่ได้ ลอง Chrome หรือ Edge นะ',
    camInsecure: 'ต้องเปิดเว็บผ่าน localhost หรือ https ถึงจะใช้กล้องได้ (ดับเบิลคลิก start.bat)',
    camBusy: 'กล้องถูกโปรแกรมอื่นใช้อยู่ ปิด Zoom / Meet / OBS แล้วลองใหม่',
    memeTitle: 'เลือกมีมให้โพสตาม',
    pickHint: (k, n) => k ? `เลือกแล้ว ${k}/${n} · ถ้าไม่ครบจะสุ่มเติมให้` : `เลือกได้ ${n} รูปตามลำดับ · ไม่เลือกก็ถ่ายได้`,
    usePick: 'ใช้มีมนี้', change: 'เปลี่ยนมีม',
    add: 'เพิ่มรูป', clear: 'ล้าง', dropHere: 'วางรูปมีมตรงนี้',
    poseOf: (i, n) => `ท่า ${i}/${n}`,
    doneTitle: 'น่ารักมาก<br>เก็บไว้เลย ♡', doneSub: 'รูปออกมาเหมือนที่เห็นในจอตอนถ่าย เลือกฟิลเตอร์แล้วเซฟได้เลย',
    dlPng: 'ดาวน์โหลดรูป', dlGif: 'ดาวน์โหลด GIF', makingGif: 'กำลังทำ GIF…', retake: 'ถ่ายใหม่',
    backIn: s => `กลับไปหน้าถ่ายอัตโนมัติใน ${s} วิ`,
    filters: { none: 'ปกติ', soft: 'นุ่ม', warm: 'อุ่น', sepia: 'ซีเปีย', mono: 'ขาวดำ', cool: 'ฟ้า' }
  },
  en: {
    tag: 'say cheese ♡', shots: 'Shots', timer: 'Timer', paper: 'Background', frameLabel: 'Frame style',
    frames: { none: 'Plain', dots: 'Dots', gingham: 'Gingham', hearts: 'Hearts', stars: 'Stars', flowers: 'Flowers', clouds: 'Clouds' },
    hint: 'Counts 1 2 3, then snaps · or press <kbd>Space</kbd>',
    openCam: 'Open camera',
    camAsk: 'Please allow camera access',
    camNoSupport: "This browser can't open the camera. Try Chrome or Edge",
    camInsecure: 'Open via localhost or https to use the camera (double-click start.bat)',
    camBusy: 'Camera is in use by another app. Close Zoom / Meet / OBS and retry',
    memeTitle: 'Pick memes to copy',
    pickHint: (k, n) => k ? `${k}/${n} picked · missing ones get filled randomly` : `Pick up to ${n} in order · or skip it`,
    usePick: 'Use these', change: 'Change meme',
    add: 'Add', clear: 'Clear', dropHere: 'Drop meme images here',
    poseOf: (i, n) => `Pose ${i}/${n}`,
    doneTitle: 'So cute.<br>Keep it ♡', doneSub: 'Photos look exactly like the screen. Pick a filter and save.',
    dlPng: 'Download photo', dlGif: 'Download GIF', makingGif: 'Making GIF…', retake: 'Retake',
    backIn: s => `Back to camera in ${s}s`,
    filters: { none: 'Original', soft: 'Soft', warm: 'Warm', sepia: 'Sepia', mono: 'B&W', cool: 'Cool' }
  }
};
