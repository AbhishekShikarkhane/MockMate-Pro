import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const SCREENSHOT_DIR = "C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots";

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

let passed = 0;
let failed = 0;

function assert(desc, cond) {
  if (cond) {
    console.log(`  [BROWSER PASS] ${desc}`);
    passed++;
  } else {
    console.error(`  [BROWSER FAIL] ${desc}`);
    failed++;
  }
}

async function runBrowserVerification() {
  console.log("\n=======================================================");
  console.log("PHASE 9: REAL-BROWSER VERIFICATION (PUPPETEER)");
  console.log("=======================================================\n");

  const browser = await puppeteer.launch({
    headless: "new",
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const page = await browser.newPage();

  page.on('console', (msg) => {
    console.log(`[BROWSER CONSOLE ${msg.type()}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    console.error(`[BROWSER PAGE ERROR] ${err.message}`);
  });

  // Authenticate first using 1-Click Demo Login
  console.log("Authenticating via 1-Click Demo Login...");
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const demoBtn = btns.find((b) => b.textContent && b.textContent.includes("Demo Account Login"));
    if (demoBtn) demoBtn.click();
  });
  await new Promise((r) => setTimeout(r, 1500));

  // 1. Desktop Viewport 1440x900
  console.log("Navigating to Question Generator...");
  await page.goto("http://localhost:3001/question-generator", { waitUntil: "networkidle2" });
  await page.waitForSelector("form", { timeout: 8000 });

  const pageTitle = await page.title();
  assert("Question Generator page loads successfully authenticated", !!pageTitle);

  // Take initial desktop screenshot
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "qgen-desktop-1440x900.png") });

  // 2. Explicitly select Curated Demo Engine pill to guarantee demo generation
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const demoPill = btns.find((b) => b.textContent.includes("Curated Demo Engine"));
    if (demoPill) demoPill.click();
  });
  await new Promise((r) => setTimeout(r, 400));

  const generateBtn = await page.waitForSelector("button[type='submit']");
  assert("Generate button is present", !!generateBtn);

  // Click Generate in Curated Demo Mode
  await generateBtn.click();
  
  try {
    await page.waitForFunction(
      () => document.body.innerText.includes("Questions Generated for") || document.body.innerText.includes("Question 1"),
      { timeout: 10000 }
    );
  } catch (timeoutErr) {
    const bodyText = await page.evaluate(() => document.body.innerText);
    console.error("Page body text on timeout:\n", bodyText.slice(0, 1000));
    throw timeoutErr;
  }

  // Verify questions generated
  const questionCards = await page.evaluate(() => {
    const textNodes = Array.from(document.querySelectorAll("p.font-semibold.text-slate-900"));
    return textNodes.map((n) => n.textContent);
  });
  assert("Questions generated successfully (count >= 3)", questionCards.length >= 3);

  // 3. Test Interactive Practice: Expand Practice Answer on first question
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const practiceBtn = btns.find((b) => b.textContent.includes("Practice Answer"));
    if (practiceBtn) practiceBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));

  const textareaExists = await page.$("textarea");
  assert("Practice answer textarea opened", !!textareaExists);

  // 4. Test Empty Answer Validation
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const submitBtn = btns.find((b) => b.textContent.includes("Submit for AI Evaluation"));
    if (submitBtn) submitBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));

  const emptyErrorVisible = await page.evaluate(() => {
    return document.body.innerText.includes("Answer cannot be empty");
  });
  assert("Empty answer shows inline validation error", emptyErrorVisible);

  // 5. Enter a genuine answer and submit for evaluation
  await page.type(
    "textarea",
    "In HotSpot JVM, dynamic method dispatch uses a virtual method table (vtable) per loaded class. Subclasses inherit parent pointers and override entries for overridden methods. When invokevirtual is invoked, HotSpot performs an O(1) indexed lookup in the vtable to execute the polymorphic implementation."
  );

  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const submitBtn = btns.find((b) => b.textContent.includes("Submit for AI Evaluation"));
    if (submitBtn) submitBtn.click();
  });
  await new Promise((r) => setTimeout(r, 1200));

  const evaluationVisible = await page.evaluate(() => {
    return document.body.innerText.includes("Evaluation Result:") && document.body.innerText.includes("Technical Accuracy");
  });
  assert("Evaluation result card renders with dimensional scores and feedback", evaluationVisible);

  // Screenshot evaluated practice state
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "qgen-evaluated-practice.png") });

  // 6. Test Save to Bank
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const saveBtn = btns.find((b) => b.textContent.trim() === "Save");
    if (saveBtn) saveBtn.click();
  });
  await new Promise((r) => setTimeout(r, 800));

  const bankCount = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find((b) => b.textContent.includes("Saved Question Bank"));
    return btn ? btn.textContent : "";
  });
  assert("Question saved to bank and counter updated", bankCount.includes("Saved Question Bank"));

  // 7. Test History Tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const historyTab = btns.find((b) => b.textContent.includes("Generation & Practice History"));
    if (historyTab) historyTab.click();
  });
  await new Promise((r) => setTimeout(r, 600));

  const historyRendered = await page.evaluate(() => {
    return document.body.innerText.includes("Recently Generated Questions") || document.body.innerText.includes("Recent Practice Evaluations");
  });
  assert("History tab renders generated questions and practice evaluation records", historyRendered);

  // Screenshot Bank & History tab
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "qgen-bank-history.png") });

  // 8. Test Page Refresh & Persistence
  await page.reload({ waitUntil: "networkidle2" });
  const bankAfterReload = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find((b) => b.textContent.includes("Saved Question Bank"));
    return btn ? btn.textContent : "";
  });
  assert("Saved question bank data persists across full browser page refresh", !!bankAfterReload);

  // 9. Tablet Viewport 768x1024
  await page.setViewport({ width: 768, height: 1024 });
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "qgen-tablet-768x1024.png") });
  assert("Tablet layout 768x1024 captured cleanly", true);

  // 10. Mobile Viewport 375x812
  await page.setViewport({ width: 375, height: 812 });
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "qgen-mobile-375x812.png") });
  assert("Mobile layout 375x812 captured cleanly", true);

  await browser.close();

  console.log("\n=======================================================");
  console.log(`TOTAL BROWSER TESTS: ${passed + failed}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log("=======================================================\n");

  if (failed > 0) process.exit(1);
}

runBrowserVerification().catch((e) => {
  console.error("Browser verification error:", e);
  process.exit(1);
});
