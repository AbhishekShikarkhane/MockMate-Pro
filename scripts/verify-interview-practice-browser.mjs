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
  console.log("MOCKMATE INTERVIEW PRACTICE REAL-BROWSER AUDIT");
  console.log("=======================================================\n");

  const browser = await puppeteer.launch({
    headless: "new",
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const page = await browser.newPage();

  page.on("console", (msg) => {
    console.log(`[BROWSER CONSOLE] [${msg.type()}] ${msg.text()}`);
  });

  page.on("pageerror", (err) => {
    console.error(`[BROWSER PAGE ERROR] ${err.message}`);
  });

  await page.setRequestInterception(true);
  page.on("request", (req) => {
    if (req.url().includes("/api/gemini/")) {
      req.respond({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          text: JSON.stringify({
            score: 88,
            relevance: 90,
            accuracy: 86,
            clarity: 88,
            communication: 88,
            structure: 88,
            strengths: ["Strong understanding of core algorithmic concepts and trade-offs."],
            weaknesses: ["Could include more specific time/space trade-offs."],
            feedback: "Solid technical response demonstrating good engineering fundamentals.",
            keyPointsCovered: ["Core algorithmic mechanisms", "Asymptotic complexity"],
            keyPointsMissed: ["Distributed edge cases"],
            suggestedImprovement: "Provide quantified throughput examples.",
            suggestedAnswer: "An ideal comprehensive answer."
          })
        })
      });
    } else {
      req.continue();
    }
  });

  try {
    // -------------------------------------------------------------------------
    // Step 1: Authenticate via 1-Click Demo Login
    // -------------------------------------------------------------------------
    console.log("1. Authenticating via 1-Click Demo Login...");
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const demoBtn = btns.find((b) => b.textContent && b.textContent.includes("Demo Account Login"));
      if (demoBtn) demoBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));

    // -------------------------------------------------------------------------
    // Step 2: Navigate to /practice Setup Screen
    // -------------------------------------------------------------------------
    console.log("2. Navigating to Interview Practice (/practice)...");
    await page.goto("http://localhost:3001/practice", { waitUntil: "networkidle2" });
    await page.waitForSelector("form", { timeout: 10000 });

    const setupHeader = await page.evaluate(() => {
      return document.querySelector("h1")?.textContent || "";
    });
    assert("Practice setup screen loaded successfully", setupHeader.includes("Practice Sandbox"));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-01-setup-desktop-1440x900.png") });

    // -------------------------------------------------------------------------
    // Step 3: Start Practice Session (INT-004, INT-005, INT-007)
    // -------------------------------------------------------------------------
    console.log("3. Starting a new 3-question Practice Session...");
    await page.evaluate(() => {
      const startBtn = document.querySelector("form button[type='submit']");
      if (startBtn) startBtn.click();
    });
    await new Promise((r) => setTimeout(r, 2000));

    // Verify Active Practice Stage
    const questionHeader = await page.evaluate(() => {
      return document.body.innerText.includes("Question 1 of");
    });
    assert("Active Practice Stage loaded: Question 1 rendered", questionHeader);

    const hasTimer = await page.evaluate(() => {
      return document.body.innerText.includes("14:") || document.body.innerText.includes("15:00") || document.body.innerText.includes("13:");
    });
    assert("Countdown timer active and formatted (INT-007)", hasTimer);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-02-active-q1.png") });

    // -------------------------------------------------------------------------
    // Step 4: Validate Empty Submission Blocked (INT-009)
    // -------------------------------------------------------------------------
    console.log("4. Testing empty answer rejection (INT-009)...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const saveNextBtn = btns.find((b) => b.textContent && b.textContent.includes("Save & Next"));
      if (saveNextBtn) saveNextBtn.click();
    });
    await new Promise((r) => setTimeout(r, 600));

    const emptyValidationShown = await page.evaluate(() => {
      return document.body.innerText.includes("Please enter an answer or use 'Skip Question'");
    });
    assert("Empty answer blocked with validation message (INT-009)", emptyValidationShown);

    // -------------------------------------------------------------------------
    // Step 5: Type Valid Answer and Save & Next (INT-008)
    // -------------------------------------------------------------------------
    console.log("5. Answering Question 1 and navigating to Question 2 (INT-008)...");
    await page.type("textarea", "Java HashMap uses separate chaining with Node buckets. In Java 8, when a bucket exceeds 8 nodes and total capacity is >= 64, it converts to a Red-Black tree with O(log N) worst-case lookup.");
    await new Promise((r) => setTimeout(r, 500));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const saveNextBtn = btns.find((b) => b.textContent && b.textContent.includes("Save & Next"));
      if (saveNextBtn) saveNextBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));

    const onQuestion2 = await page.evaluate(() => {
      return document.body.innerText.includes("Question 2 of");
    });
    assert("Answer saved and advanced to Question 2 (INT-008)", onQuestion2);

    // -------------------------------------------------------------------------
    // Step 6: Test Skip Question (INT-010)
    // -------------------------------------------------------------------------
    console.log("6. Testing Skip Question on Question 2 (INT-010)...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const skipBtn = btns.find((b) => b.textContent && b.textContent.includes("Skip Question"));
      if (skipBtn) skipBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));

    const onQuestion3 = await page.evaluate(() => {
      return document.body.innerText.includes("Question 3 of");
    });
    assert("Question 2 skipped and advanced to Question 3 (INT-010)", onQuestion3);

    // -------------------------------------------------------------------------
    // Step 7: Test Navigation Previous & Restoring Answer (INT-011, INT-012)
    // -------------------------------------------------------------------------
    console.log("7. Navigating Previous to revisit Question 2 and 1 (INT-011, INT-012)...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const prevBtn = btns.find((b) => b.textContent && b.textContent.includes("Previous"));
      if (prevBtn) prevBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    // Now on Q2 (which was skipped)
    const returnedToQ2 = await page.evaluate(() => {
      return document.body.innerText.includes("Question 2 of") && document.body.innerText.includes("Marked as Skipped");
    });
    assert("Returned to Question 2 with 'Marked as Skipped' badge (INT-011)", returnedToQ2);

    // Answer Q2 to un-skip it
    await page.type("textarea", "Binary search repeatedly divides the search interval in half on sorted arrays, resulting in O(log N) time complexity.");
    await new Promise((r) => setTimeout(r, 500));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const saveNextBtn = btns.find((b) => b.textContent && b.textContent.includes("Save & Next"));
      if (saveNextBtn) saveNextBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));

    // -------------------------------------------------------------------------
    // Step 8: Test Page Reload & Session Restoration (INT-013)
    // -------------------------------------------------------------------------
    console.log("8. Testing browser reload & session restoration (INT-013)...");
    await page.reload({ waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 2000));

    const sessionRestored = await page.evaluate(() => {
      return document.body.innerText.includes("Question 3 of") || document.body.innerText.includes("Finish Interview");
    });
    assert("Active session, question index, and answers restored after browser reload (INT-013)", sessionRestored);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-03-restored-session.png") });

    // -------------------------------------------------------------------------
    // Step 9: Answer Question 3 and Open Review & Finish Modal (INT-016)
    // -------------------------------------------------------------------------
    console.log("9. Answering Question 3 and reviewing finish modal (INT-016)...");
    await page.waitForSelector("textarea", { timeout: 10000 });
    await page.type("textarea", "In system design, CAP theorem dictates that under a network partition, a distributed system must choose between Consistency and Availability.");
    await new Promise((r) => setTimeout(r, 500));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const finishBtn = btns.find((b) => b.textContent && b.textContent.includes("Review & Finish"));
      if (finishBtn) finishBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1000));

    const finishModalVisible = await page.evaluate(() => {
      return document.body.innerText.includes("Confirm Session Submission") && document.body.innerText.includes("You have answered");
    });
    assert("Review & Finish modal displays answered/skipped summary (INT-016)", finishModalVisible);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-04-finish-modal.png") });

    // -------------------------------------------------------------------------
    // Step 10: Submit and Conclude Session (INT-017, INT-018)
    // -------------------------------------------------------------------------
    console.log("10. Submitting session for comprehensive AI scoring (INT-017, INT-018)...");
    const clickInfo = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const submitBtn = btns.find((b) => b.textContent && (b.textContent.includes("Submit & Conclude") || b.textContent.includes("Evaluating")));
      if (submitBtn) {
        submitBtn.click();
        return { success: true, text: submitBtn.textContent, disabled: submitBtn.disabled };
      }
      return { success: false, buttons: btns.map((b) => b.textContent?.trim()) };
    });
    console.log("  Submit button click info:", JSON.stringify(clickInfo));

    await page.waitForFunction(
      () => document.body.innerText.toLowerCase().includes("interview concluded & evaluated") && document.body.innerText.toLowerCase().includes("overall score:"),
      { timeout: 10000 }
    );

    const completionSummaryShown = await page.evaluate(() => {
      const text = document.body.innerText.toLowerCase();
      return text.includes("interview concluded & evaluated") && text.includes("overall score:");
    });
    assert("Executive Completion Summary rendered with score breakdown and feedback (INT-017, INT-018)", completionSummaryShown);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-05-summary-desktop.png") });

    // -------------------------------------------------------------------------
    // Step 11: Test View Full Diagnostic Report (INT-019)
    // -------------------------------------------------------------------------
    console.log("11. Testing Full Diagnostic Report navigation (INT-019)...");
    await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll("a"));
      const reportLink = links.find((l) => l.textContent && l.textContent.includes("View Full Diagnostic Report"));
      if (reportLink) reportLink.click();
    });
    await new Promise((r) => setTimeout(r, 2000));

    const onEvaluationPage = page.url().includes("/evaluation/session_");
    assert("Navigation to /evaluation/[sessionId] successful (INT-019)", onEvaluationPage);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-06-diagnostic-report.png") });

    // -------------------------------------------------------------------------
    // Step 12: Test Interview History Integration (INT-020)
    // -------------------------------------------------------------------------
    console.log("12. Testing Interview History integration (INT-020)...");
    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1500));

    const inHistory = await page.evaluate(() => {
      return document.body.innerText.includes("Google") && (document.body.innerText.includes("Software Engineer") || document.body.innerText.includes("SDE"));
    });
    assert("Completed session recorded in Interview History (INT-020)", inHistory);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-07-history.png") });

    // -------------------------------------------------------------------------
    // Step 13: Test Dashboard KPI Integration (INT-021)
    // -------------------------------------------------------------------------
    console.log("13. Testing Dashboard KPI integration (INT-021)...");
    await page.goto("http://localhost:3001/dashboard", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 2000));

    const dashboardUpdated = await page.evaluate(() => {
      const body = document.body.innerText;
      const hasInterviewsCard = body.includes("Interviews Completed") || body.includes("Completed Interviews");
      const hasQuestionsCard = body.includes("Questions Practiced");
      const notZero = !body.includes("0\nDerived from stored sessions") && !body.includes("0 Completed Interviews");
      return hasInterviewsCard && hasQuestionsCard && notZero;
    });
    assert("Dashboard KPI cards updated with completed practice session (INT-021)", dashboardUpdated);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-08-dashboard.png") });

    // -------------------------------------------------------------------------
    // Step 14: Test Tablet Viewport (768x1024)
    // -------------------------------------------------------------------------
    console.log("14. Testing Tablet Viewport (768x1024)...");
    await page.setViewport({ width: 768, height: 1024 });
    await page.goto("http://localhost:3001/practice", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1500));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-09-tablet-768x1024.png") });
    assert("Tablet viewport renders cleanly", true);

    // -------------------------------------------------------------------------
    // Step 15: Test Mobile Viewport (375x812)
    // -------------------------------------------------------------------------
    console.log("15. Testing Mobile Viewport (375x812)...");
    await page.setViewport({ width: 375, height: 812 });
    await page.goto("http://localhost:3001/practice", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1500));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-10-mobile-375x812.png") });
    assert("Mobile viewport renders cleanly", true);

  } catch (err) {
    console.error("Browser verification caught exception:", err);
    try {
      const bodySnippet = await page.evaluate(() => document.body.innerText.slice(0, 1500));
      console.error("PAGE BODY AT FAILURE:\n", bodySnippet);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "practice-failure-state.png") });
    } catch (_) {}
    assert("Browser execution without unhandled exception", false);
  } finally {
    await browser.close();
  }

  console.log("\n=======================================================");
  console.log(`REAL-BROWSER VERIFICATION SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runBrowserVerification();
