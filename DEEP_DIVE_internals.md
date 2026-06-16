# คู่มือเชิงลึก — กลไกเบื้องหลัง Dependency Scanning

> เอกสารนี้ต่อยอดจาก `GUIDE_Dependabot_vs_Snyk.md` โดยเจาะ "ของจริงเบื้องหลัง"
> ที่คู่มือเล่มแรกยังไม่ได้ลงรายละเอียด

---

## 1. scanner ตรวจเจอช่องโหว่ได้ "ยังไง" จริง ๆ

หลายคนเข้าใจว่า scanner "อ่านโค้ดแล้วหาบั๊ก" — ไม่ใช่ทั้งหมด ขั้นตอนจริงคือ:

1. **สร้าง dependency graph** — อ่าน manifest (`package.json`) + lockfile (`package-lock.json`)
   เพื่อรู้ว่ามี package อะไรบ้าง เวอร์ชันไหน รวมถึง transitive dependency ทุกชั้น
   → lockfile สำคัญมาก เพราะมันบอก "เวอร์ชันที่ติดตั้งจริง" ไม่ใช่แค่ช่วงเวอร์ชันที่ยอมรับได้
2. **จับคู่กับฐานข้อมูลช่องโหว่** — เอาแต่ละ package@version ไปเทียบกับ advisory
   (Dependabot ใช้ GitHub Advisory Database / Snyk ใช้ฐานข้อมูลของตัวเอง)
   advisory แต่ละตัวระบุว่า "package X เวอร์ชัน >=a และ <b มีช่องโหว่ Y"
3. **คำนวณ remediation** — หาเวอร์ชันที่แก้แล้วที่ใกล้ที่สุดและเข้ากันได้ (ดู semver)
4. **(เฉพาะ Snyk) reachability** — วิเคราะห์ต่อว่าโค้ดเราเรียก "ฟังก์ชันที่มีช่องโหว่" จริงไหม

ประเด็นสำคัญ: scanner ส่วนใหญ่ทำงานแบบ **known vulnerabilities** — รู้เฉพาะช่องโหว่ที่มีคนค้นพบ
และบันทึกไว้แล้ว มันจึง **ไม่ได้** หาช่องโหว่ใหม่ที่ยังไม่มีใครรู้ (zero-day) ใน dependency

---

## 2. ทำไม "lockfile" ถึงเป็นพระเอก

```
package.json:        "lodash": "^4.17.0"   ← ช่วงที่ยอมรับ (4.17.0 ถึง <5.0.0)
package-lock.json:   "lodash": "4.17.4"    ← ตัวที่ติดตั้งจริง
```

- ถ้าดูแค่ `package.json` จะไม่รู้ว่าจริง ๆ ติดตั้ง 4.17.4 (ซึ่งมีช่องโหว่) หรือ 4.17.21 (ปลอดภัย)
- ดังนั้น **ควร commit lockfile เข้า git เสมอ** — ทั้งเพื่อ build ที่ทำซ้ำได้ และเพื่อให้ scanner แม่นยำ
- Dependabot อ่าน lockfile ได้ และจะอัปเดตทั้ง manifest + lockfile ใน PR เดียว

---

## 3. ระดับความรุนแรง: CVSS ไม่ใช่ทุกอย่าง

| ตัวชี้วัด | คืออะไร | ใช้ยังไง |
|---|---|---|
| **CVSS** (0–10) | คะแนน "ความรุนแรงทางเทคนิค" | บอกว่าถ้าโดนโจมตีสำเร็จจะแย่แค่ไหน |
| **EPSS** (0–100%) | ความน่าจะเป็นที่จะถูกโจมตีจริงใน 30 วัน | ช่วยจัดลำดับ "ตัวไหนควรรีบแก้" |
| **Reachability** | โค้ดเราเรียกฟังก์ชันที่มีช่องโหว่ไหม | กรองตัวที่ "มีแต่ไม่ได้ใช้" ออก |

ข้อผิดพลาดที่พบบ่อยคือ "ไล่แก้ตาม CVSS สูงสุดก่อน" ทั้งที่บางตัว CVSS 9.8 แต่ EPSS ต่ำมาก
และโค้ดเราไม่ได้เรียกใช้เลย → จริง ๆ ควรแก้ตัว CVSS 6 ที่ reachable และ EPSS สูงก่อน
นี่คือจุดที่ Snyk (reachability) ช่วยได้มากเมื่อ alert เยอะ

---

## 4. ภัยที่ scanner ทั่วไป "ไม่ค่อยจับ": Supply Chain Attack

dependency scanning เน้น "ช่องโหว่ที่รู้แล้ว" แต่ยังมีภัยอีกกลุ่มที่อันตรายและต่างออกไป:

- **Typosquatting** — ผู้โจมตีตั้งชื่อ package ใกล้เคียงของจริง (เช่น `lodahs` แทน `lodash`)
  หวังให้พิมพ์ผิดแล้วติดตั้งของปลอมที่ฝัง malware
- **Dependency confusion** — ดันชื่อ package ภายในองค์กรขึ้น registry สาธารณะด้วยเวอร์ชันสูงกว่า
  เพื่อให้ระบบ build ดึงตัวสาธารณะ (ปลอม) มาแทน
- **Compromised maintainer** — บัญชีผู้ดูแล package ถูกแฮ็ก แล้วปล่อยเวอร์ชันใหม่ที่ฝังโค้ดร้าย
  (เคสจริงเช่น `event-stream`, `ua-parser-js`)

ป้องกันเพิ่มเติม: pin เวอร์ชันด้วย lockfile + hash, ใช้ `npm ci` แทน `npm install` ใน CI,
เปิด registry ภายใน, ตรวจสอบ SBOM, จำกัด lifecycle scripts (`--ignore-scripts`)

---

## 5. SBOM คืออะไร แล้วเกี่ยวยังไง

**SBOM (Software Bill of Materials)** = "รายการส่วนผสม" ของซอฟต์แวร์ บอกว่าในระบบมี
component อะไรบ้าง เวอร์ชันไหน license อะไร รูปแบบมาตรฐานคือ **SPDX** และ **CycloneDX**

- ใช้ตอบคำถามแบบ "ตอน Log4Shell ระบาด เรามี log4j เวอร์ชันเสี่ยงอยู่ในระบบไหน บ้าง?"
  ได้ภายในไม่กี่นาทีแทนที่จะต้องไล่ทุก repo
- GitHub สร้าง SBOM (SPDX) ให้จาก dependency graph ได้ และปี 2026 Dependabot
  สร้าง dependency graph ของ Python ได้ละเอียดขึ้น ทำให้ SBOM แม่นขึ้น
- Snyk ก็ export SBOM ได้ (`snyk sbom`) และนำ SBOM กลับมา monitor หาช่องโหว่ได้

---

## 6. Dependabot ขั้นใช้งานจริง: Auto-merge

ปัญหาที่พบบ่อยคือ Dependabot เปิด PR เยอะจน reviewer ตามไม่ไหว ทางแก้คือตั้ง **auto-merge**
ให้ PR ที่ปลอดภัย (เช่น patch/minor ที่ test ผ่าน) merge เองอัตโนมัติ

```yaml
# .github/workflows/dependabot-auto-merge.yml
name: Dependabot auto-merge
on: pull_request

permissions:
  contents: write
  pull-requests: write

jobs:
  auto-merge:
    runs-on: ubuntu-latest
    if: github.actor == 'dependabot[bot]'
    steps:
      - name: ดึง metadata ของ PR
        id: meta
        uses: dependabot/fetch-metadata@v2
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}

      - name: auto-merge เฉพาะ patch และ minor
        if: steps.meta.outputs.update-type == 'version-update:semver-patch' || steps.meta.outputs.update-type == 'version-update:semver-minor'
        run: gh pr merge --auto --squash "$PR_URL"
        env:
          PR_URL: ${{ github.event.pull_request.html_url }}
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

หลักการ: ให้ patch/minor ที่ test ผ่าน merge เอง แต่ **major ให้คนรีวิวเสมอ**
(เพราะ major มักมี breaking change)

---

## 7. เทียบผลลัพธ์ที่เห็นจริงของแต่ละเครื่องมือ

สมมติ `axios 0.21.0` มีช่องโหว่ SSRF — สิ่งที่แต่ละเครื่องมือแสดงต่างกันคร่าว ๆ:

- **`npm audit`** → ลิสต์ช่องโหว่ + ระดับ + "fix available via npm audit fix" บอกเวอร์ชันเป้าหมาย
- **Dependabot** → สร้าง alert ในแท็บ Security + เปิด PR `Bump axios from 0.21.0 to 0.21.x`
  พร้อม changelog และ compatibility score
- **Snyk** → แสดงช่องโหว่ + **dependency path** (มาจากตัวไหน) + "upgrade axios แก้ได้ N ช่องโหว่"
  + บอกว่า reachable หรือไม่ + ให้กด fix PR

ทั้งสามตัวมักเจอ "ตัวเดียวกัน" สำหรับช่องโหว่ดัง ๆ เพราะฐานข้อมูลทับซ้อนกันเยอะ
ความต่างอยู่ที่ **บริบท** (path, reachability) และ **ขอบเขต** (Snyk ตรวจโค้ด/container/IaC เพิ่ม)

---

## 8. Checklist สำหรับใช้งานจริง

```
[ ] commit lockfile (package-lock.json / yarn.lock / pnpm-lock.yaml) เข้า git
[ ] เปิด Dependabot alerts + security updates ทุก repo (ฟรี)
[ ] วาง .github/dependabot.yml ตั้ง version updates + grouping ลด noise
[ ] ตั้ง auto-merge เฉพาะ patch/minor ที่ test ผ่าน ส่วน major ให้คนรีวิว
[ ] ใน CI ใช้ `npm ci` (ไม่ใช่ npm install) เพื่อยึดตาม lockfile เป๊ะ
[ ] เสริม Snyk ถ้าต้องการ reachability / สแกนโค้ด-container-IaC / ใช้นอก GitHub
[ ] ตั้ง severity-threshold ใน CI ให้ fail เฉพาะ high ขึ้นไป กันบล็อกงานเกินจำเป็น
[ ] export SBOM ไว้ เพื่อค้นหาช่องโหว่ย้อนหลังได้เร็วเวลามีช่องโหว่ใหญ่ระบาด
[ ] review major upgrade เสมอ และอ่าน changelog ก่อน merge
[ ] อย่าไล่แก้ตาม CVSS อย่างเดียว — ดู reachability + EPSS ประกอบ
```

---

## 9. เดโมที่รันได้จริง (ดูช่องโหว่ทำงานสด)

ไฟล์ `demo/prototype_pollution_live.js` รันได้ทันทีโดยไม่ต้องต่อเน็ต:

```bash
node demo/prototype_pollution_live.js
```

มันสาธิตช่องโหว่ **Prototype Pollution** (คลาสเดียวกับ lodash CVE-2019-10744 และ
minimist CVE-2020-7598) ทำงานจริง: object ที่ไม่เกี่ยวข้องกันถูกแก้ให้เป็น `isAdmin: true` ได้
แล้วโชว์เวอร์ชันที่ patch แล้วซึ่งบล็อกการโจมตี — เพื่อให้เห็นว่า "ทำไม scanner ถึงเตือน"
ไม่ใช่แค่ทฤษฎี
