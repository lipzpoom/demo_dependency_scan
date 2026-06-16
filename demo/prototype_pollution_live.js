// demo/prototype_pollution_live.js
// -------------------------------------------------------------------
// เดโม "รันจริง" ของช่องโหว่ Prototype Pollution
// นี่คือช่องโหว่คลาสเดียวกับที่ scanner จะเตือนใน:
//   - lodash 4.17.4   (CVE-2019-10744  ใน _.merge / _.defaultsDeep)
//   - minimist 1.2.0  (CVE-2020-7598   ตอน parse argument)
//
// เราจำลอง "ฟังก์ชัน merge ที่เขียนแบบไม่ระวัง" ขึ้นมาเอง
// จึงรันได้ทันทีด้วย `node demo/prototype_pollution_live.js` โดยไม่ต้อง npm install
// -------------------------------------------------------------------

console.log('==================================================');
console.log('  PoC: Prototype Pollution — ทำงานจริง');
console.log('==================================================\n');

// ---------- (1) ฟังก์ชัน merge เวอร์ชัน "เปราะ" (เหมือน lib เก่า) ----------
function vulnerableMerge(target, source) {
  for (const key in source) {
    if (typeof source[key] === 'object' && source[key] !== null) {
      if (!target[key]) target[key] = {};
      vulnerableMerge(target[key], source[key]); // recurse โดยไม่กรอง __proto__
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

// ---------- (2) input ที่ผู้โจมตีส่งมา (เช่น JSON จาก request body) ----------
const maliciousPayload = JSON.parse('{"__proto__": {"isAdmin": true}}');

console.log('[ก่อนโจมตี] object ใหม่มี isAdmin ไหม?');
const userA = {};
console.log('  userA.isAdmin =', userA.isAdmin, '\n'); // undefined

// ---------- (3) เรียก merge ที่เปราะด้วย payload ----------
vulnerableMerge({}, maliciousPayload);

// ---------- (4) ผลลัพธ์: object "ทุกตัว" ในโปรแกรมโดน pollute ----------
const userB = {}; // object ใหม่เอี่ยม ไม่เกี่ยวกับ payload เลย
console.log('[หลังโจมตี] object ที่สร้างใหม่ (ไม่เกี่ยวกับ payload):');
console.log('  userB.isAdmin =', userB.isAdmin);
console.log('  >> กลายเป็น true! ทั้งที่เราไม่เคยเซ็ตให้ userB เลย\n');

if (userB.isAdmin === true) {
  console.log('  ⚠️  ช่องโหว่ทำงานสำเร็จ — Object.prototype ถูก pollute');
  console.log('      ในระบบจริง อาจถูกใช้ bypass การเช็คสิทธิ์ / DoS / RCE ได้\n');
}

// คืนค่า prototype ให้สะอาดก่อนทดสอบเวอร์ชันที่แก้แล้ว
delete Object.prototype.isAdmin;

// ---------- (5) เวอร์ชันที่ "แก้แล้ว" (เหมือน lodash >= 4.17.12) ----------
function safeMerge(target, source) {
  for (const key in source) {
    // ป้องกัน: ข้าม key อันตราย + เช็คว่าเป็น own property
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;

    if (typeof source[key] === 'object' && source[key] !== null) {
      if (!target[key]) target[key] = {};
      safeMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

console.log('--------------------------------------------------');
console.log('  ทดสอบเวอร์ชันที่ patch แล้ว (safeMerge)');
console.log('--------------------------------------------------');
safeMerge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
const userC = {};
console.log('  userC.isAdmin =', userC.isAdmin);
console.log(userC.isAdmin === undefined
  ? '  ✅ ปลอดภัย — payload ถูกบล็อก ไม่มีการ pollute\n'
  : '  ยังโดนอยู่\n');

console.log('==================================================');
console.log('สรุป: นี่คือเหตุผลว่าทำไม Dependabot/Snyk ถึงเตือนให้');
console.log('อัปเกรด lodash 4.17.4 -> >=4.17.21 และ minimist 1.2.0 -> >=1.2.6');
console.log('==================================================');
