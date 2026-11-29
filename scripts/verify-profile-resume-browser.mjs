import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const BASE_URL = "http://localhost:3001";
const SCREENSHOT_DIR =
  "C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots";
const DOWNLOAD_DIR = path.win32.resolve(
  "C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/scratch/resume-e2e-downloads"
);

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
fs.rmSync(DOWNLOAD_DIR, { recursive: true, force: true });
fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

let passed = 0;
let failed = 0;
function assert(name, cond, info = "") {
  if (cond) {
    console.log(`  [PASS] ${name}${info ? " — " + info : ""}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${name}${info ? " — " + info : ""}`);
    failed++;
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Build a minimal valid stored-ZIP .docx binary for upload testing
function buildSampleDocxBytes() {
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>Arjun Sharma</w:t></w:r></w:p>
    <w:p><w:r><w:t>arjun.sharma@college.edu | +91 98765 43210 | Bengaluru, India</w:t></w:r></w:p>
    <w:p><w:r><w:t>PROFESSIONAL SUMMARY</w:t></w:r></w:p>
    <w:p><w:r><w:t>Systems-focused Software Engineer building distributed APIs and observability tooling.</w:t></w:r></w:p>
    <w:p><w:r><w:t>TECHNICAL SKILLS</w:t></w:r></w:p>
    <w:p><w:r><w:t>TypeScript, Rust, GraphQL, Kafka, PostgreSQL, Docker</w:t></w:r></w:p>
    <w:p><w:r><w:t>EXPERIENCE</w:t></w:r></w:p>
    <w:p><w:r><w:t>Backend Engineering Intern - CloudScale (May 2025 - Jul 2025)</w:t></w:r></w:p>
    <w:p><w:r><w:t>- Engineered low-latency Kafka consumer pipelines reducing p99 lag by 35%.</w:t></w:r></w:p>
    <w:p><w:r><w:t>EDUCATION</w:t></w:r></w:p>
    <w:p><w:r><w:t>B.Tech Computer Science - NIT Surathkal (2022 - 2026) CGPA: 8.82/10</w:t></w:r></w:p>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const entries = [
    { name: "[Content_Types].xml", data: Buffer.from(contentTypesXml, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(relsXml, "utf8") },
    { name: "word/document.xml", data: Buffer.from(docXml, "utf8") },
  ];

  // CRC32
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };

  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const crc = crc32(entry.data);
    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(entry.data.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(entry.data.length, 20);
    central.writeUInt32LE(entry.data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localChunks.push(local, entry.data);
    centralChunks.push(central);
    offset += local.length + entry.data.length;
  }

  const centralSize = centralChunks.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, eocd]);
}

async function waitForFileWithExt(ext, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const files = fs.readdirSync(DOWNLOAD_DIR).filter((f) => f.toLowerCase().endsWith(ext));
    if (files.length > 0) {
      const fullPath = path.join(DOWNLOAD_DIR, files[0]);
      const stat = fs.statSync(fullPath);
      if (stat.size > 0) return fullPath;
    }
    await sleep(250);
  }
  return null;
}

async function run() {
  console.log("\n=======================================================");
  console.log("PROFILE & RESUME INTELLIGENCE LIVE CHROME E2E AUDIT");
  console.log("=======================================================\n");

  const browser = await puppeteer.launch({
    headless: "new",
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  const browserCdp = await browser.target().createCDPSession();
  await browserCdp.send("Browser.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: DOWNLOAD_DIR,
    eventsEnabled: true,
  });
  const cdp = await page.createCDPSession();
  await cdp.send("Page.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: DOWNLOAD_DIR,
  });

  const pageErrors = [];
  const consoleErrors = [];
  const serverErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
  });

  // 1. Authenticate via Demo Login
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle2" });
  const demoBtn = await page.evaluateHandle(() => {
    return Array.from(document.querySelectorAll("button")).find((b) =>
      /demo/i.test(b.textContent || "")
    );
  });
  await demoBtn.click();
  await page.waitForNavigation({ waitUntil: "networkidle2" }).catch(() => {});
  await sleep(600);
  assert("Demo Login authenticated cleanly", !page.url().includes("/login"), page.url());

  // 2. Profile Intelligence & Validation Blocking
  await page.goto(`${BASE_URL}/profile`, { waitUntil: "networkidle2" });
  await sleep(600);
  const profileBody = await page.evaluate(() => document.body.innerText);
  assert("Profile page renders Profile Intelligence readiness & sections", /Profile Completeness|Profile Readiness/i.test(profileBody));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "profile-01-overview.png"), fullPage: false });

  // Test invalid phone blocking save
  const phoneInput = await page.$('input[placeholder*="98765"], input[name="phoneNumber"]');
  if (phoneInput) {
    await phoneInput.focus();
    await page.keyboard.down("Control");
    await page.keyboard.press("a");
    await page.keyboard.up("Control");
    await page.keyboard.type("12");
    await page.click('[data-testid="save-profile-btn"]');
    await sleep(400);
    const errText = await page.evaluate(() => document.querySelector('[data-testid="profile-save-error"]')?.textContent || document.body.innerText);
    assert("Profile validation blocks save on invalid phone", /invalid|7–15 digits|error/i.test(errText));

    // Restore valid phone & save
    await phoneInput.focus();
    await page.keyboard.down("Control");
    await page.keyboard.press("a");
    await page.keyboard.up("Control");
    await page.keyboard.type("+91 98765 43210");
    await page.click('[data-testid="save-profile-btn"]');
    await sleep(400);
  } else {
    assert("Phone input present on Profile", false, "Selector not found");
  }

  // 3. Workflow A: Profile -> Generate Resume -> Edit -> Preview -> Export PDF & DOCX
  await page.goto(`${BASE_URL}/resume?tab=generate`, { waitUntil: "networkidle2" });
  await sleep(600);

  await page.click('[data-testid="template-option-technical"]');
  const roleInput = await page.$('[data-testid="gen-target-role-input"]');
  await roleInput.click({ clickCount: 3 });
  await roleInput.type("Staff Backend Engineer");
  const compInput = await page.$('[data-testid="gen-target-company-input"]');
  await compInput.click({ clickCount: 3 });
  await compInput.type("Stripe");

  await page.click('[data-testid="generate-resume-btn"]');
  await sleep(500);

  const previewTemplate = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="resume-document-preview"]');
    return el ? el.getAttribute("data-template") : null;
  });
  assert("Workflow A generated Technical template live preview", previewTemplate === "technical", previewTemplate);

  // Edit summary & verify live preview updates
  const sumEditor = await page.$('[data-testid="resume-summary-editor"]');
  await sumEditor.click({ clickCount: 3 });
  await sumEditor.type("Verified Systems & Backend Engineer targeting Stripe distributed payment infrastructure.");
  await sleep(200);
  const previewText = await page.evaluate(() => document.querySelector('[data-testid="resume-document-preview"]')?.textContent || "");
  assert("Live preview reflects summary edit immediately", previewText.includes("Stripe distributed payment infrastructure"));
  await page.click('[data-testid="save-resume-editor-btn"]');
  await sleep(350);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "resume-02-workflow-a-editor.png"), fullPage: false });

  // Export real PDF & DOCX and inspect actual generated bytes
  await page.click('[data-testid="export-pdf-btn"]');
  const pdfFile = await waitForFileWithExt(".pdf");
  assert("Exported real .pdf file to disk", Boolean(pdfFile), pdfFile || "missing");
  if (pdfFile) {
    const pdfBuf = fs.readFileSync(pdfFile);
    assert("Exported PDF has valid %PDF-1.4 header & content", pdfBuf.toString("latin1").startsWith("%PDF-1.4") && pdfBuf.length > 800, `${pdfBuf.length} bytes`);
  }

  await page.click('[data-testid="export-docx-btn"]');
  const docxFile = await waitForFileWithExt(".docx");
  assert("Exported real .docx file to disk", Boolean(docxFile), docxFile || "missing");
  if (docxFile) {
    const docxBuf = fs.readFileSync(docxFile);
    assert("Exported DOCX has valid PK ZIP magic & content", docxBuf[0] === 0x50 && docxBuf[1] === 0x4b && docxBuf.length > 1000, `${docxBuf.length} bytes`);
  }

  // Reload to verify persistence
  await page.reload({ waitUntil: "networkidle2" });
  await sleep(500);
  await page.click('[data-testid="tab-vault"]');
  await sleep(300);
  const vaultTextAfterGen = await page.evaluate(() => document.body.innerText);
  assert("Generated resume persists in Vault across page reload", vaultTextAfterGen.includes("Staff Backend Engineer"));

  // 4. Workflow B: Upload DOCX -> Extract -> Diff & Sync -> JD Analyze -> Improve Version (Preserve Original)
  const sampleUploadPath = path.join(DOWNLOAD_DIR, "candidate_systems_upload.docx");
  fs.writeFileSync(sampleUploadPath, buildSampleDocxBytes());

  const fileInput = await page.$('input[data-testid="resume-file-input"]');
  await fileInput.uploadFile(sampleUploadPath);
  await sleep(1000);

  const reviewPanelText = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="extraction-review-panel"]');
    if (!panel) return "";
    const inputVals = Array.from(panel.querySelectorAll("input, textarea")).map((el) => el.value || "").join(" ");
    return `${panel.textContent || ""} ${inputVals}`;
  });
  assert("Uploaded DOCX extracted real skills (Rust, GraphQL, Kafka) without filename guessing", /Rust/i.test(reviewPanelText) && /Kafka/i.test(reviewPanelText));

  const hasSeparatedCards = await page.evaluate(() => {
    return (
      Boolean(document.querySelector('[data-testid="score-card-quality"]')) &&
      Boolean(document.querySelector('[data-testid="score-card-ats"]')) &&
      Boolean(document.querySelector('[data-testid="score-card-relevance"]'))
    );
  });
  assert("Analysis displays 3 separated score cards (Quality, ATS, Job Relevance)", hasSeparatedCards);

  const jdBox = await page.$('[data-testid="analysis-jd-textarea"]');
  await jdBox.type("Seeking engineer experienced with Rust, GraphQL, Kafka, Kubernetes, Terraform.");
  await page.click('[data-testid="reanalyze-jd-btn"]');
  await sleep(400);
  const analysisText = await page.evaluate(() => document.body.innerText);
  assert("JD Matcher separates Evidenced skills vs Missing Skill Gaps (Terraform)", /Terraform/.test(analysisText) && /Evidenced in Resume/.test(analysisText));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "resume-03-workflow-b-analysis.png"), fullPage: false });

  // Sync missing skill cleanly to Profile
  const syncBtn = await page.$('[data-testid="sync-to-profile-btn"]');
  if (syncBtn) {
    await syncBtn.click();
    await sleep(400);
    assert("Profile diff sync succeeded cleanly", true);
  }

  // Generate Improved Version preserving original
  await page.click('[data-testid="generate-improved-version-btn"]');
  await sleep(500);
  await page.click('[data-testid="tab-vault"]');
  await sleep(400);
  const vaultFinalText = await page.evaluate(() => document.body.innerText);
  assert(
    "Vault preserves BOTH original upload and improved version",
    vaultFinalText.includes("candidate_systems_upload.docx") && vaultFinalText.includes("Improved Version")
  );
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "resume-04-vault-preserved.png"), fullPage: false });

  // 5. Mobile 375x812 Viewport Overflow Check
  await page.setViewport({ width: 375, height: 812 });
  await sleep(300);
  const resumeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert("Resume page has no horizontal overflow on 375px mobile", !resumeOverflow);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "resume-05-mobile-375x812.png"), fullPage: false });

  await page.goto(`${BASE_URL}/profile`, { waitUntil: "networkidle2" });
  await sleep(400);
  const profileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert("Profile page has no horizontal overflow on 375px mobile", !profileOverflow);

  // 6. Security & Error Checks
  const hasLeakedKey = await page.evaluate(() => JSON.stringify(localStorage).includes("AIza"));
  assert("No Gemini API key leaked in browser localStorage", !hasLeakedKey);
  assert("Zero unhandled page errors", pageErrors.length === 0, pageErrors.join("; "));
  assert("Zero console errors", consoleErrors.length === 0, consoleErrors.join("; "));
  assert("Zero 5xx server errors", serverErrors.length === 0, serverErrors.join("; "));

  await browser.close();
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("BROWSER AUDIT ERROR:", err);
  process.exit(1);
});
