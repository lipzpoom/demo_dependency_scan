// src/index.js
// แอป Express เล็ก ๆ ที่เรียกใช้ dependency หลายตัว (ซึ่งจงใจเลือกเวอร์ชันที่มีช่องโหว่)
// จุดประสงค์: ให้ scanner (Dependabot / Snyk / npm audit) มีอะไรให้ตรวจเจอ

const express = require('express');
const _ = require('lodash');
const minimist = require('minimist');

const app = express();
const args = minimist(process.argv.slice(2));
const port = args.port || 3000;

app.get('/', (req, res) => {
  // ใช้ lodash แบบไม่อันตราย เพื่อให้ dependency ถูก "ใช้งานจริง"
  const data = _.merge({ app: 'poc' }, { status: 'ok' });
  res.json(data);
});

app.listen(port, () => {
  console.log(`PoC app กำลังรันที่ http://localhost:${port}`);
});
