/* ข้อความทั้งหมดบนเว็บ — แก้คำพูดได้ที่นี่ */
window.I18N = {
  th: {
    heroA: 'ถ่ายรูปตามมีม', heroB: 'กับเพื่อนสนิท ♡',
    lead: 'เลือกมีมที่ชอบ แล้วโพสตามให้เหมือนที่สุด! ได้แถบรูปมีมคู่กับรูปเรา + GIF',
    rows: 'จำนวนแถว', timer: 'นับถอยหลัง', picked: 'เลือกมีมแล้ว', random: 'สุ่มให้', clear: 'ล้าง',
    start: 'เริ่มถ่ายเลย ♡', hintSpace: 'หรือกด <kbd>Space</kbd>',
    choose: 'เลือกมีมต้นแบบ', chooseSub: 'กดเลือกตามลำดับที่อยากถ่าย ถ้าเลือกไม่ครบจะสุ่มเติมให้',
    upload: '+ เพิ่มรูปมีม', myMemes: 'มีมของฉัน', poses: 'ท่าน่ารักจาก betbooth',
    emptyMine: 'ยังไม่มีรูปมีม — กด “+ เพิ่มรูปมีม” หรือลากไฟล์มาวางตรงนี้ได้เลย',
    dropHere: 'วางรูปมีมตรงนี้เลย ♡',
    you: 'เรา', poseOf: (i, n) => `ท่า ${i}/${n}`, ready: 'เตรียมโพส~', says: ['ชีส!', 'ยิ้ม~', 'ปัง!', 'น่ารัก!'],
    camErr: 'เปิดกล้องไม่ได้ 🥲 กดอนุญาตกล้องแล้วลองใหม่นะ (ต้องเปิดผ่าน localhost หรือ https)',
    retakeTip: 'แตะรูปของเราเพื่อถ่ายแถวนั้นใหม่', filter: 'ฟิลเตอร์', filterMeme: 'ใส่ฟิลเตอร์ให้รูปมีมด้วย',
    paper: 'สีกระดาษ', caption: 'ข้อความ', captionPh: 'เช่น เบสตี้ตลอดไป ♡',
    retakeAll: 'ถ่ายใหม่หมด', save: 'เสร็จแล้ว ✓',
    yay: 'น่ารักมากกก ♡', dlStrip: 'ดาวน์โหลดรูป', dlGif: 'ดาวน์โหลด GIF', makingGif: 'กำลังทำ GIF',
    home: 'กลับหน้าแรก', backIn: s => `กลับหน้าแรกอัตโนมัติใน ${s} วิ`,
    filters: { none: 'ปกติ', soft: 'นุ่มฟู', warm: 'อุ่นๆ', sepia: 'ซีเปีย', mono: 'ขาวดำ', cool: 'ฟ้าใส' },
    defaultCaption: 'betbooth ♡'
  },
  en: {
    heroA: 'Copy the meme', heroB: 'with your bestie ♡',
    lead: 'Pick memes you love and pose just like them! Get a side-by-side strip + GIF.',
    rows: 'Rows', timer: 'Countdown', picked: 'Memes picked', random: 'random', clear: 'clear',
    start: 'Start shooting ♡', hintSpace: 'or press <kbd>Space</kbd>',
    choose: 'Pick your memes', chooseSub: 'Tap in the order you want to shoot. Missing slots get filled randomly.',
    upload: '+ Add memes', myMemes: 'My memes', poses: 'Cute poses by betbooth',
    emptyMine: 'No memes yet — tap “+ Add memes” or drop image files here',
    dropHere: 'Drop your memes here ♡',
    you: 'You', poseOf: (i, n) => `Pose ${i}/${n}`, ready: 'Get ready~', says: ['Cheese!', 'Smile~', 'Yay!', 'Cute!'],
    camErr: "Couldn't open the camera 🥲 Allow camera access and try again (open via localhost or https)",
    retakeTip: 'Tap one of your photos to retake that row', filter: 'Filter', filterMeme: 'Apply filter to memes too',
    paper: 'Paper color', caption: 'Caption', captionPh: 'e.g. besties forever ♡',
    retakeAll: 'Retake all', save: 'Done ✓',
    yay: 'So cute ♡', dlStrip: 'Download photo', dlGif: 'Download GIF', makingGif: 'Making GIF',
    home: 'Back to start', backIn: s => `Back to start in ${s}s`,
    filters: { none: 'Original', soft: 'Soft', warm: 'Warm', sepia: 'Sepia', mono: 'B&W', cool: 'Cool' },
    defaultCaption: 'betbooth ♡'
  }
};
