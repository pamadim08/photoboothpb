/* ข้อความทั้งหมดบนเว็บ — แก้คำพูดได้ที่นี่ */
window.I18N = {
  th: {
    tag: 'ยิ้มหน่อย ♡', shots: 'จำนวนช็อต',
    hint: 'นับ 1 2 3 แล้วถ่ายอัตโนมัติ · กด <kbd>Space</kbd> ก็ได้',
    openCam: 'เปิดกล้อง',
    camAsk: 'กดอนุญาตให้ใช้กล้องก่อนนะ',
    camNoSupport: 'เบราว์เซอร์นี้เปิดกล้องไม่ได้ ลอง Chrome หรือ Edge นะ',
    camInsecure: 'ต้องเปิดเว็บผ่าน localhost หรือ https ถึงจะใช้กล้องได้ (ดับเบิลคลิก start.bat)',
    camBusy: 'กล้องถูกโปรแกรมอื่นใช้อยู่ ปิด Zoom / Meet / OBS แล้วลองใหม่',
    memeTitle: 'ถ่ายคู่มีม', memeSub: 'ไม่บังคับ · เลือกแล้วรูปจะออกมาเป็น มีม | เรา',
    add: 'เพิ่มรูป', clear: 'ไม่ใช้มีม', dropHere: 'วางรูปมีมตรงนี้',
    poseOf: (i, n) => `ท่า ${i}/${n}`,
    doneTitle: 'น่ารักมาก<br>เก็บไว้เลย ♡', doneSub: 'รูปจริงไม่กลับด้าน เลือกฟิลเตอร์แล้วเซฟได้เลย',
    dlPng: 'ดาวน์โหลดรูป', dlGif: 'ดาวน์โหลด GIF', makingGif: 'กำลังทำ GIF…', retake: 'ถ่ายใหม่',
    backIn: s => `กลับไปหน้าถ่ายอัตโนมัติใน ${s} วิ`,
    filters: { none: 'ปกติ', soft: 'นุ่ม', warm: 'อุ่น', sepia: 'ซีเปีย', mono: 'ขาวดำ', cool: 'ฟ้า' }
  },
  en: {
    tag: 'say cheese ♡', shots: 'Shots',
    hint: 'Counts 1 2 3, then snaps · or press <kbd>Space</kbd>',
    openCam: 'Open camera',
    camAsk: 'Please allow camera access',
    camNoSupport: "This browser can't open the camera. Try Chrome or Edge",
    camInsecure: 'Open via localhost or https to use the camera (double-click start.bat)',
    camBusy: 'Camera is in use by another app. Close Zoom / Meet / OBS and retry',
    memeTitle: 'Pose with memes', memeSub: 'optional · picked memes go side by side: meme | you',
    add: 'Add', clear: 'No memes', dropHere: 'Drop meme images here',
    poseOf: (i, n) => `Pose ${i}/${n}`,
    doneTitle: 'So cute.<br>Keep it ♡', doneSub: 'Photos are not mirrored. Pick a filter and save.',
    dlPng: 'Download photo', dlGif: 'Download GIF', makingGif: 'Making GIF…', retake: 'Retake',
    backIn: s => `Back to camera in ${s}s`,
    filters: { none: 'Original', soft: 'Soft', warm: 'Warm', sepia: 'Sepia', mono: 'B&W', cool: 'Cool' }
  }
};
