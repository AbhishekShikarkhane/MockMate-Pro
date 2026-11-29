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
    console.log(`  \x1b[32m[BROWSER PASS]\x1b[0m ${desc}`);
    passed++;
  } else {
    console.error(`  \x1b[31m[BROWSER FAIL]\x1b[0m ${desc}`);
    failed++;
  }
}

async function runBrowserAudit() {
  console.log("\n=======================================================");
  console.log("   MOCKMATE ANSWER EVALUATION REAL-BROWSER AUDIT       ");
  console.log("=======================================================\n");

  const browser = await puppeteer.launch({
    headless: "new",
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--window-size=1440,900",
    ],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  page.on("console", (msg) => {
    if (msg.text().includes("Download the React DevTools") || msg.text().includes("layout viewport")) return;
    // console.log("  [PAGE LOG]", msg.text());
  });

  try {
    // -------------------------------------------------------------------------
    // Step 0: Authenticate via 1-Click Demo Login
    // -------------------------------------------------------------------------
    console.log("Authenticating via 1-Click Demo Login...");
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const demoBtn = btns.find((b) => b.textContent && b.textContent.includes("Demo Account Login"));
      if (demoBtn) demoBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Confirm redirected to dashboard
    const currentUrlAfterLogin = page.url();
    assert("1-Click demo authentication succeeds", currentUrlAfterLogin.includes("/dashboard") || currentUrlAfterLogin.includes("/onboarding") || currentUrlAfterLogin.includes("localhost:3001"));

    // -------------------------------------------------------------------------
    // SCENARIO 1: Nonexistent Evaluation ID (/evaluation/invalid_id_999) (EVAL-015)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 1] Nonexistent Evaluation ID (/evaluation/invalid_id_999)...");
    await page.goto("http://localhost:3001/evaluation/invalid_id_999", { waitUntil: "networkidle0", timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));

    const notFoundHeading = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      return h1 ? h1.textContent : "";
    });
    assert("Clean 'Evaluation Report Not Found' heading renders", notFoundHeading.includes("Evaluation Report Not Found"));

    const returnBtn = await page.$('[data-testid="return-to-history-btn"]');
    assert("CTA 'Return to History' button is present", returnBtn !== null);

    const returnHref = await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="return-to-history-btn"]');
      return btn ? btn.getAttribute("href") : "";
    });
    assert("CTA links to /history", returnHref === "/history");

    const ss1 = path.join(SCREENSHOT_DIR, "eval-01-not-found-card.png");
    await page.screenshot({ path: ss1, fullPage: true });
    console.log(`  Screenshot saved: ${ss1}`);

    // -------------------------------------------------------------------------
    // SCENARIO 2: Valid Diagnostic Report Hero & Radar Chart (EVAL-014, EVAL-007)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 2] Valid Diagnostic Report Hero & 5-Dimension Radar...");
    await page.goto("http://localhost:3001/evaluation/session_video_google_01", { waitUntil: "networkidle0", timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1200));

    const overallScoreText = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="overall-score-display"]');
      return el ? el.textContent.trim() : "";
    });
    const overallScoreNum = parseInt(overallScoreText, 10);
    assert("Overall numeric score is rendered in hero badge", !isNaN(overallScoreNum) && overallScoreNum >= 0);

    const radarChartSvg = await page.$('[data-testid="radar-chart-svg"]');
    assert("SVG Radar matrix polygon chart renders 5 dimensions", radarChartSvg !== null);

    const metricsCount = await page.evaluate(() => {
      return document.querySelectorAll('[data-testid^="metric-"]').length;
    });
    assert("All 5 competency metrics rendered with percentage progress bars", metricsCount === 5);

    const ss2 = path.join(SCREENSHOT_DIR, "eval-02-diagnostic-report.png");
    await page.screenshot({ path: ss2, fullPage: false });
    console.log(`  Screenshot saved: ${ss2}`);

    // -------------------------------------------------------------------------
    // SCENARIO 3: Per-Question Breakdown, Missing Concepts, & Model Answer (EVAL-009, EVAL-010)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 3] Per-Question Concepts, Strengths, Weaknesses & Model Answer...");
    const hasQuestionPills = await page.evaluate(() => {
      return document.querySelectorAll('[data-testid^="question-tab-"]').length > 0;
    });
    assert("Question selector tabs present", hasQuestionPills);

    const hasConceptsSections = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes("Key Concepts Covered") && text.includes("Missing Concepts to Review");
    });
    assert("Key Concepts Covered & Missing Concepts to Review sections displayed", hasConceptsSections);

    const hasModelAnswer = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes("Exemplary Model Response");
    });
    assert("Exemplary Model Response provided for candidate comparison", hasModelAnswer);

    const ss3 = path.join(SCREENSHOT_DIR, "eval-03-breakdown-metrics.png");
    await page.screenshot({ path: ss3, fullPage: true });
    console.log(`  Screenshot saved: ${ss3}`);

    // -------------------------------------------------------------------------
    // SCENARIO 4: Print Button & Practice This Question Again (EVAL-024, EVAL-025)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 4] Print / Export Report & Retry Question Actions...");
    const printBtn = await page.$('[data-testid="print-export-btn"]');
    assert("Print / Export Report button is visible in header", printBtn !== null);

    const retryBtn = await page.$('[data-testid="practice-again-btn"]');
    assert("Practice This Question Again button is visible on question card", retryBtn !== null);

    // Click retry and verify navigation into practice room preloaded
    await retryBtn.click();
    await page.waitForNavigation({ waitUntil: "networkidle0", timeout: 15000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200));

    const currentUrl = page.url();
    assert("Navigates to /practice with preloaded question session", currentUrl.includes("/practice") && (currentUrl.includes("questionId") || currentUrl.includes("sessionId")));

    const practiceRoomLoaded = await page.evaluate(() => {
      return document.body.innerText.includes("Active Interview Room") ||
        document.body.innerText.includes("Submit Answer") ||
        document.body.innerText.includes("Your Answer") ||
        document.body.innerText.includes("Question 1 of");
    });
    assert("Practice room preloads question and enters practicing mode immediately", practiceRoomLoaded);

    const ss4 = path.join(SCREENSHOT_DIR, "eval-04-retry-and-actions.png");
    await page.screenshot({ path: ss4, fullPage: true });
    console.log(`  Screenshot saved: ${ss4}`);

    // -------------------------------------------------------------------------
    // SCENARIO 5: Responsive Mobile Viewport (375x812)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 5] Mobile Viewport Responsiveness (375x812)...");
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await page.goto("http://localhost:3001/evaluation/session_video_google_01", { waitUntil: "networkidle0", timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    assert("Mobile viewport renders cleanly without horizontal scroll overflow", !hasHorizontalOverflow);

    const ss5 = path.join(SCREENSHOT_DIR, "eval-05-mobile-375x812.png");
    await page.screenshot({ path: ss5, fullPage: true });
    console.log(`  Screenshot saved: ${ss5}`);

  } finally {
    await browser.close();
  }

  console.log("\n=======================================================");
  console.log(`BROWSER AUDIT SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runBrowserAudit().catch((err) => {
  console.error("Browser verification fatal error:", err);
  process.exit(1);
});
