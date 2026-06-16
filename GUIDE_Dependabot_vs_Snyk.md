# Dependabot vs Snyk — คู่มือ Dependency Scanning ฉบับเข้าใจง่าย (2026)

> เอกสารนี้อธิบายว่าทั้งสองเครื่องมือคืออะไร ทำงานยังไง ต่างกันตรงไหน เลือกตัวไหน
> และมาพร้อม PoC ที่รันได้จริง (ดูในโฟลเดอร์เดียวกัน)

---

## 1. ปูพื้นก่อน: ทำไมต้องสแกน dependency?

ทุกวันนี้โค้ดที่เราเขียนเองมักเป็นแค่ส่วนน้อย ที่เหลือ 80–90% คือ **library ของคนอื่น**
ที่เราดึงเข้ามา (open-source dependencies) และ library พวกนั้นก็ดึง library อื่นต่อ ๆ กันไปอีก
เรียกว่า **transitive dependencies** (dependency ของ dependency)

ปัญหาคือ ถ้า library ตัวใดตัวหนึ่งลึก ๆ มีช่องโหว่ (vulnerability) เราก็ได้รับช่องโหว่นั้นมาด้วย
โดยไม่รู้ตัว เครื่องมือกลุ่มนี้เรียกว่า **SCA (Software Composition Analysis)** — มีหน้าที่:

1. ทำรายการ dependency ทั้งหมด (ทั้งทางตรงและ transitive)
2. เทียบกับฐานข้อมูลช่องโหว่ที่รู้จัก (เช่น CVE, GitHub Advisory, ฐานข้อมูลของ vendor เอง)
3. แจ้งเตือน และถ้าทำได้ ก็ช่วยแก้ให้ (อัปเกรดเป็นเวอร์ชันที่ปลอดภัย)

Dependabot และ Snyk คือเครื่องมือสองตัวที่นิยมที่สุดในงานนี้

---

## 2. Dependabot คืออะไร

Dependabot คือเครื่องมือด้านความปลอดภัยของ dependency ที่ **GitHub สร้างมาให้ในตัว**
ฟรีสำหรับทุก repository ไม่ว่าจะ public หรือ private และไม่ต้องใช้ service ภายนอกหรือ API token ใด ๆ

Dependabot ทำงาน **3 ชั้น**:

| ชั้น | ชื่อ | ทำอะไร |
|---|---|---|
| 1 | **Dependabot alerts** | แจ้งเตือนเมื่อ dependency มีช่องโหว่ที่รู้จัก |
| 2 | **Dependabot security updates** | เปิด Pull Request อัตโนมัติเพื่อแก้ช่องโหว่ |
| 3 | **Dependabot version updates** | คอยอัปเดต dependency ให้ทันสมัยเสมอ (ตั้งค่าผ่าน `dependabot.yml`) |

**วิธีทำงาน:** Dependabot สแกน default branch ของ repo แล้วส่ง alert เมื่อ (ก) มีช่องโหว่ใหม่ถูกเพิ่มเข้า
GitHub Advisory Database หรือ (ข) dependency graph ของเราเปลี่ยน (เช่น push commit ที่อัปเดต package)

**จุดที่ควรรู้ (ข้อจำกัด):**
- สแกนเฉพาะ default branch และ **ไม่สแกน repository ที่ archive ไว้**
- เฉพาะ advisory ที่ GitHub review แล้วเท่านั้นที่ทำให้เกิด alert
- ช่องโหว่ใหม่อาจใช้เวลาสักพักกว่าจะเข้าฐานข้อมูลและ trigger alert
- สำหรับ GitHub Actions จะเตือนเฉพาะ action ที่ใช้ semantic versioning ไม่ใช่ SHA

**รองรับ ecosystem 30+ ตัว** เช่น npm, pip, Maven, Gradle, Bundler, Cargo, Composer,
Docker, Go modules, NuGet, Terraform, GitHub Actions, pnpm, Bun, Helm, Swift, Pub, uv และอื่น ๆ

**ของใหม่ปี 2026:**
- รองรับ dependency graph ของ Python ที่ละเอียดขึ้น (ผ่าน resolver ของ Dependabot รองรับ pip, uv, Poetry)
- ตั้ง private registry ได้หลายตัวต่อหนึ่ง ecosystem ในระดับ organization + รองรับ OIDC authentication
- มีการสแกน dependency ผ่าน GitHub MCP Server (public preview) ให้ AI coding agent
  ตรวจช่องโหว่ได้ตั้งแต่ตอนเขียนโค้ดก่อน commit

---

## 3. Snyk คืออะไร

Snyk คือ **แพลตฟอร์มความปลอดภัยแบบ developer-first** ที่ออกแบบมาให้ใช้ "ระหว่างเขียนโค้ด"
ไม่ใช่ตรวจหลังพัฒนาเสร็จ มันเป็นบริษัท/ผลิตภัณฑ์อิสระ (ไม่ผูกกับ GitHub) จึงใช้ได้กับ
GitHub, GitLab, Bitbucket, Azure Repos ฯลฯ

Snyk มี **4 ผลิตภัณฑ์หลัก** (ครอบคลุมกว่าแค่ dependency):

| ผลิตภัณฑ์ | ตรวจอะไร |
|---|---|
| **Snyk Open Source (SCA)** | ช่องโหว่ใน dependency / library — *ตรงกับงานเดียวกับ Dependabot* |
| **Snyk Code (SAST)** | ช่องโหว่ในโค้ดที่เราเขียนเอง (ขับเคลื่อนด้วย DeepCode AI) |
| **Snyk Container** | ช่องโหว่ใน container image (Docker/OCI) + แนะนำ base image |
| **Snyk IaC** | misconfiguration ใน Terraform, Kubernetes, CloudFormation, ARM |

**จุดเด่นเฉพาะตัว:**
- มี **ฐานข้อมูลช่องโหว่ของตัวเอง** ที่ทีมวิจัยดูแล ครอบคลุม CVE แต่เพิ่ม disclosure
  ที่ Snyk ค้นพบเองด้วย — มักเจอช่องโหว่ก่อนฐานข้อมูลสาธารณะ
- **Reachability analysis** — บอกว่าช่องโหว่ใน dependency ลึก ๆ นั้น *โค้ดเราเรียกใช้จริงไหม*
  ช่วยจัดลำดับความสำคัญ ไม่ให้ถูก alert ท่วม (ปี 2026 มี "Transitive AI Reachability")
- **Dependency path** — บอกชัดว่าช่องโหว่เข้ามาผ่าน dependency เส้นทางไหน
- มี **IDE plugin** (VS Code, JetBrains, Eclipse, Vim/Neovim) สแกนแบบ real-time ขณะพิมพ์โค้ด
- ผสานกับ CI/CD ได้หลายเจ้า (GitHub Actions, GitLab CI, Jenkins, CircleCI, Azure Pipelines ฯลฯ)
  โดยมักเพิ่มแค่ขั้นตอน `snyk test` แล้วให้ build fail ถ้าเจอช่องโหว่ระดับวิกฤต

**ภาษา/ecosystem:** รองรับ 16+ ภาษา (Java, Kotlin, JS/TS, .NET, Python, Go, Ruby, Rust, PHP,
Swift, Scala ฯลฯ) ฝั่ง Open Source ครอบคลุม npm, Maven, Gradle, pip, Go modules, NuGet,
RubyGems, Composer, Cocoapods, Cargo, Hex

---

## 4. ตารางเปรียบเทียบแบบเคลียร์

| หัวข้อ | Dependabot | Snyk |
|---|---|---|
| **ผู้สร้าง** | GitHub (Microsoft) | Snyk (บริษัทอิสระ) |
| **ขอบเขต** | เฉพาะ dependency (SCA) | SCA + SAST (โค้ดเอง) + Container + IaC |
| **ใช้กับ platform** | GitHub เท่านั้น | GitHub, GitLab, Bitbucket, Azure ฯลฯ |
| **ราคา** | **ฟรีทุก repo** | Free (จำกัดจำนวน test/เดือน) → จ่ายต่อ developer |
| **ฐานข้อมูลช่องโหว่** | GitHub Advisory Database | ฐานข้อมูล Snyk เอง (CVE + งานวิจัยเพิ่ม) |
| **เปิด PR แก้ให้อัตโนมัติ** | ✅ (จุดแข็งหลัก) | ✅ (`snyk fix` / PR — แผน Team ขึ้นไป) |
| **Reachability analysis** | ❌ | ✅ |
| **บอก dependency path** | จำกัด | ✅ ละเอียด |
| **IDE real-time scan** | ผ่าน MCP (preview) | ✅ plugin ครบ |
| **CI/CD นอก GitHub** | ❌ | ✅ |
| **เหมาะกับ** | ทีมที่อยู่บน GitHub อยากได้ของฟรีที่ตั้งแล้วลืมได้ | องค์กรที่ต้องการความครอบคลุม + จัดลำดับความเสี่ยง |

### เรื่องราคา (อ้างอิงปี 2026 — ราคาเปลี่ยนได้ ควรเช็คหน้าเว็บทางการก่อนตัดสินใจ)

- **Dependabot:** ฟรี 100% ทุก repository ไม่มีลิมิตการสแกน
- **Snyk Free:** $0 — developer ไม่จำกัดจำนวน แต่จำกัดจำนวน test ต่อเดือนต่อผลิตภัณฑ์
  (เช่น SCA ~200 test/เดือน, SAST ~100 test/เดือน) และ **ฟรีไม่จำกัดสำหรับ public/open-source repo**
- **Snyk Team/Business:** คิดต่อ "contributing developer" (คนที่ commit เข้า private repo ใน 90 วัน)
  ราคาที่พบในตลาดอยู่ราว ~$25 ถึง ~$98+ ต่อ dev/เดือน แล้วแต่ tier และ bundle
  (ตัวเลขจากแหล่งภายนอกต่างกันพอควร ขึ้นกับการต่อรองและแพ็กเกจ)

---

## 5. แล้วควรเลือกตัวไหน?

**คำแนะนำที่พบบ่อยและสมเหตุสมผลที่สุด:** ไม่ใช่เลือกอย่างใดอย่างหนึ่ง แต่ **ใช้คู่กัน**

> ใช้ **Dependabot เป็นฐาน** (เพราะฟรีและเปิด PR แก้ให้อัตโนมัติ) แล้ว **เสริมด้วย Snyk**
> สำหรับการวิเคราะห์ที่ลึกกว่า, จัดลำดับความเสี่ยง (reachability), และครอบคลุม
> SAST/Container/IaC รวมถึง platform ที่ไม่ใช่ GitHub

แนวทางเลือกตามสถานการณ์:

- **อยู่บน GitHub + งบจำกัด + อยากได้แค่ดูแล dependency** → Dependabot พอ
- **ต้องการสแกนโค้ดเอง + container + IaC ในที่เดียว** → Snyk
- **ใช้ GitLab/Bitbucket หรือ multi-platform** → Snyk (Dependabot ใช้ไม่ได้)
- **มี alert ท่วมจนเลือกไม่ถูกว่าตัวไหนสำคัญ** → Snyk (reachability ช่วยกรอง)
- **องค์กรขนาดใหญ่ที่ต้องการ compliance/license + dashboard รวม** → Snyk

---

## 6. PoC ที่แนบมาให้

ในโฟลเดอร์เดียวกันนี้มีโปรเจกต์ Node.js ที่ **จงใจใช้ dependency เวอร์ชันที่มีช่องโหว่จริง**
เพื่อให้ทดลองได้ทั้งสามเครื่องมือ:

```
package.json                  → dependency ที่มีช่องโหว่ (lodash, axios, minimist ฯลฯ)
.github/dependabot.yml        → config Dependabot พร้อมใช้
.github/workflows/snyk.yml    → CI รัน Snyk อัตโนมัติ
.snyk                         → policy ไฟล์ของ Snyk
README.md                     → ขั้นตอนรัน PoC ทั้ง 3 แบบ
EXPECTED_FINDINGS.md          → ตารางช่องโหว่ที่ควรตรวจเจอ (ดู offline ได้)
```

**ทางลัดที่เร็วที่สุดในการเห็นผล** (ใช้ฐานข้อมูลเดียวกับ Dependabot):

```bash
npm install
npm audit          # จะเห็นรายการช่องโหว่ทันที
```

แล้วค่อยต่อยอดไป push ขึ้น GitHub เพื่อดู Dependabot เปิด PR หรือสมัคร Snyk เพื่อ `snyk test`
รายละเอียดครบใน `README.md`

---

## 7. สรุปสั้น ๆ

- **Dependabot** = ของฟรีในตัวของ GitHub ดูแล dependency + เปิด PR แก้ให้อัตโนมัติ ตั้งแล้วลืมได้
- **Snyk** = แพลตฟอร์มความปลอดภัยครบวงจร (dependency + โค้ด + container + IaC) ลึกกว่า ฉลาดกว่า
  แต่มีค่าใช้จ่ายเมื่อใช้จริงจัง
- **Best practice** = ใช้ Dependabot เป็นด่านแรกที่ฟรี แล้วเสริม Snyk สำหรับความลึกและความครอบคลุม

> หมายเหตุเรื่องข้อมูล: รายละเอียดฟีเจอร์และราคาอ้างอิงข้อมูลช่วงต้นปี 2026 ซึ่งเปลี่ยนแปลงได้
> ก่อนตัดสินใจเชิงงบประมาณ ควรตรวจสอบหน้า pricing ทางการของแต่ละเจ้าอีกครั้ง
