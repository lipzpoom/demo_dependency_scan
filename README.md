# PoC: Dependabot vs Snyk Dependency Scanning

โปรเจกต์ตัวอย่างนี้จงใจใช้ dependency เวอร์ชันเก่าที่ **มีช่องโหว่จริง** เพื่อให้เครื่องมือสแกน
(Dependabot / Snyk / `npm audit`) ตรวจเจอและสาธิตการทำงานได้

> ⚠️ อย่านำ dependency เวอร์ชันในไฟล์นี้ไปใช้กับงานจริง — มันมีช่องโหว่โดยตั้งใจ

---

## โครงสร้างไฟล์

```
dependency_scaning/
├── package.json                  # dependency ที่มีช่องโหว่จริง
├── package-lock.json             # lockfile สำหรับ scanner + npm ci
├── src/index.js                  # โค้ดตัวอย่างที่เรียกใช้ dependency
├── demo/
│   └── prototype_pollution_live.js  # เดโมช่องโหว่ทำงานสด (รันได้เลย ไม่ต้องต่อเน็ต)
├── .snyk                         # policy ของ Snyk (ignore/patch)
├── EXPECTED_FINDINGS.md          # ตารางช่องโหว่ที่ควรตรวจเจอ (ดูได้โดยไม่ต้องรัน)
├── GUIDE_Dependabot_vs_Snyk.md   # คู่มือเปรียบเทียบฉบับเข้าใจง่าย
├── DEEP_DIVE_internals.md        # คู่มือเชิงลึก กลไกเบื้องหลัง
└── .github/
    ├── dependabot.yml            # config ของ Dependabot
    └── workflows/
        ├── snyk.yml              # CI ที่รัน Snyk อัตโนมัติ
        └── dependabot-auto-merge.yml  # auto-merge PR ของ Dependabot
```

---

## วิธีทดสอบ — Track 0: เดโมช่องโหว่ทำงานสด (เร็วสุด รันได้เลย)

ไม่ต้องต่อเน็ต ไม่ต้อง npm install — แค่มี Node:

```bash
node demo/prototype_pollution_live.js
```

จะเห็นช่องโหว่ Prototype Pollution (คลาสเดียวกับ lodash/minimist CVE) ทำงานจริง
แล้วเห็นเวอร์ชันที่ patch แล้วบล็อกได้ — เข้าใจว่า "ทำไม scanner ถึงเตือน" แบบเห็นภาพ

---

## วิธีทดสอบ — Track A: npm audit (เร็วสุด ไม่ต้องสมัครอะไร)

```bash
npm install
npm audit              # แสดงช่องโหว่
npm audit fix          # ลองให้แก้อัตโนมัติ
```

`npm audit` ใช้ฐานข้อมูลเดียวกับ GitHub Advisory Database (ตัวเดียวกับที่ Dependabot ใช้)
จึงเป็นวิธีดูตัวอย่างผลลัพธ์ของ Dependabot แบบ local ได้เร็วที่สุด

---

## วิธีทดสอบ — Track B: Dependabot (ต้องมี GitHub repo)

1. push โฟลเดอร์นี้ขึ้น GitHub repo
2. ไปที่ **Settings → Code security** เปิด:
   - Dependabot alerts
   - Dependabot security updates
3. ไฟล์ `.github/dependabot.yml` จะถูกอ่านอัตโนมัติ
4. รอสักครู่ → ดูผลที่แท็บ **Security → Dependabot**
5. Dependabot จะ **เปิด Pull Request ให้อัตโนมัติ** เพื่ออัปเดตเวอร์ชันที่ปลอดภัย

ไม่ต้องติดตั้งอะไรเพิ่ม ไม่ต้องมี token — ฟรีสำหรับทุก repo

---

## วิธีทดสอบ — Track C: Snyk (ครบเครื่องที่สุด)

```bash
# 1. ติดตั้ง CLI
npm install -g snyk

# 2. ล็อกอิน (เปิด browser ให้ยืนยัน) — สมัครฟรีที่ snyk.io
snyk auth

# 3. ติดตั้ง dependency ของโปรเจกต์ก่อน
npm install

# 4. สแกน
snyk test                        # แสดงช่องโหว่ + เส้นทาง (path) ที่ถูกดึงเข้ามา
snyk test --severity-threshold=high   # กรองเฉพาะ high ขึ้นไป
snyk test --json > report.json   # ออกเป็น JSON

# 5. ส่งผลขึ้น dashboard เพื่อ monitor ต่อเนื่อง
snyk monitor

# 6. ให้ Snyk ลองแก้ให้ (เปิด PR fix)
snyk fix
```

จุดเด่นที่จะเห็นต่างจาก Dependabot:
- บอก **dependency path** (ช่องโหว่มาจาก transitive dependency ตัวไหน)
- บอกว่า **upgrade ตัวไหนแก้ได้กี่ช่องโหว่พร้อมกัน**
- สแกน **Code (SAST), Container, IaC** ได้ด้วยคำสั่งเดียวกัน (`snyk code test`, `snyk container test`, `snyk iac test`)

---

## ดูผลโดยไม่ต้องรันอะไรเลย

เปิดไฟล์ [`EXPECTED_FINDINGS.md`](./EXPECTED_FINDINGS.md) — เป็นตารางสรุปว่าแต่ละ dependency
มีช่องโหว่อะไร (CVE / ระดับความรุนแรง / เวอร์ชันที่แก้แล้ว) ที่ scanner ควรจะตรวจเจอ
