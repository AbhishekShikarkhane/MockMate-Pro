import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const SCREENSHOT_DIR =
  "C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots";

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

let passed = 0;
let failed = 0;

function assert(desc, cond, extra = "") {
  if (cond) {
    console.log(`  [BROWSER PASS] ${desc}${extra ? ` — ${extra}` : ""}`);
    passed++;
  } else {
    console.error(`  [BROWSER FAIL] ${desc}${extra ? ` — ${extra}` : ""}`);
    failed++;
  }
}

async function runBrowserVerification() {
  console.log("\n=======================================================");
  console.log("MOCKMATE SKIPPED QUESTION LIVE BROWSER E2E AUDIT");
  console.log("=======================================================\n");

  const browser = await puppeteer.launch({
    headless: "new",
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const page = await browser.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const geminiRequests = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
    console.error(`[BROWSER PAGE ERROR] ${err.message}`);
  });

  page.on("request", (req) => {
    const url = req.url();
    if (url.includes("/api/gemini/evaluate")) {
      geminiRequests.push({
        url,
        method: req.method(),
        timestamp: Date.now(),
      });
      console.log(`  [NETWORK] -> ${req.method()} ${url}`);
    }
  });

  try {
    // -------------------------------------------------------------------------
    // Step 1: Login via Demo Account on clean incognito browser
    // -------------------------------------------------------------------------
    console.log("1. Logging in via Demo Account...");
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const demoBtn = btns.find((b) => b.textContent && b.textContent.includes("Demo Account Login"));
      if (demoBtn) demoBtn.click();
    });
    await page.waitForFunction(() => !window.location.pathname.includes("/login"), { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 800));

    // Read baseline analytics before our mixed-skip session
    await page.goto("http://localhost:3001/analytics", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1200));
    const beforeAnalytics = await page.evaluate(() => ({
      answered: Number(document.querySelector('[data-testid="kpi-total-questions"]')?.textContent?.trim() || "0"),
      streakText: document.querySelector('[data-testid="kpi-practice-streak"]')?.textContent || "",
    }));
    console.log("  Analytics before session:", JSON.stringify(beforeAnalytics));

    // -------------------------------------------------------------------------
    // Step 2: Start 5-question Practice Session
    // -------------------------------------------------------------------------
    console.log("2. Starting 5-question Practice Session...");
    await page.goto("http://localhost:3001/practice", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1000));

    // Abandon any leftover in-progress session if present
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const abandonBtn = btns.find((b) => b.textContent && b.textContent.includes("Abandon & Start New"));
      if (abandonBtn) abandonBtn.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    // Set question count to 5
    await page.evaluate(() => {
      const selects = Array.from(document.querySelectorAll("select"));
      const countSelect = selects.find((s) => Array.from(s.options).some((o) => o.value === "5"));
      if (countSelect) {
        countSelect.value = "5";
        countSelect.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 300));

    await page.evaluate(() => {
      const startBtn = document.querySelector("form button[type='submit']");
      if (startBtn) startBtn.click();
    });
    await page.waitForFunction(() => document.body.innerText.includes("Question 1 of 5"), { timeout: 10000 });
    assert("Started 5-question Practice Session (Question 1 of 5)", true);

    // -------------------------------------------------------------------------
    // Step 3: Answer Q1 strongly, Skip Q2 & Q3, Answer Q4, Skip Q5
    // -------------------------------------------------------------------------
    console.log("3. Answering Q1 and verifying Gemini/local evaluation flow...");
    const q1Text = await page.evaluate(() => document.body.innerText);
    const strongQ1Answer =
      "To solve this reliably in production, we analyze the core data structures, asymptotic time and space complexity O(n) or O(log n), " +
      "memory/concurrency tradeoffs, collision or edge-case handling for empty inputs and lock contention, and monitor throughput and p99 latency under load.";

    await page.type("textarea", strongQ1Answer);
    await new Promise((r) => setTimeout(r, 300));
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const saveNext = btns.find((b) => b.textContent && b.textContent.includes("Save & Next"));
      if (saveNext) saveNext.click();
    });
    await page.waitForFunction(() => document.body.innerText.includes("Question 2 of 5"), { timeout: 15000 });
    assert("Q1 submitted and advanced to Q2", true);

    // Skip Q2 - verify 0 Gemini requests
    console.log("4. Skipping Q2 and asserting ZERO Gemini API evaluate calls...");
    const geminiBeforeSkip2 = geminiRequests.length;
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const skipBtn = btns.find((b) => b.textContent && b.textContent.includes("Skip Question"));
      if (skipBtn) skipBtn.click();
    });
    await page.waitForFunction(() => document.body.innerText.includes("Question 3 of 5"), { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 800));
    assert(
      "Skipping Q2 triggered ZERO /api/gemini/evaluate requests",
      geminiRequests.length === geminiBeforeSkip2,
      `before=${geminiBeforeSkip2}, after=${geminiRequests.length}`
    );

    // Skip Q3 - verify 0 Gemini requests
    console.log("5. Skipping Q3 and asserting ZERO Gemini API evaluate calls...");
    const geminiBeforeSkip3 = geminiRequests.length;
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const skipBtn = btns.find((b) => b.textContent && b.textContent.includes("Skip Question"));
      if (skipBtn) skipBtn.click();
    });
    await page.waitForFunction(() => document.body.innerText.includes("Question 4 of 5"), { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 800));
    assert(
      "Skipping Q3 triggered ZERO /api/gemini/evaluate requests",
      geminiRequests.length === geminiBeforeSkip3,
      `before=${geminiBeforeSkip3}, after=${geminiRequests.length}`
    );

    // Answer Q4
    console.log("6. Answering Q4 strongly...");
    await page.type(
      "textarea",
      "For distributed scalability and fault tolerance, we partition state with consistent hashing, enforce idempotency keys on retries, use replication with quorum guarantees, and bound tail latency via circuit breakers."
    );
    await new Promise((r) => setTimeout(r, 300));
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const saveNext = btns.find((b) => b.textContent && b.textContent.includes("Save & Next"));
      if (saveNext) saveNext.click();
    });
    await page.waitForFunction(() => document.body.innerText.includes("Question 5 of 5"), { timeout: 15000 });
    assert("Q4 submitted and advanced to Q5", true);

    // Skip Q5 (opens finish modal)
    console.log("7. Skipping Q5 and concluding interview...");
    const geminiBeforeSkip5 = geminiRequests.length;
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const skipBtn = btns.find((b) => b.textContent && b.textContent.includes("Skip Question"));
      if (skipBtn) skipBtn.click();
    });
    await page.waitForFunction(
      () => document.body.innerText.includes("Confirm Session Submission"),
      { timeout: 8000 }
    );
    await new Promise((r) => setTimeout(r, 500));
    assert(
      "Skipping Q5 triggered ZERO /api/gemini/evaluate requests",
      geminiRequests.length === geminiBeforeSkip5,
      `before=${geminiBeforeSkip5}, after=${geminiRequests.length}`
    );

    const geminiBeforeFinish = geminiRequests.length;
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const submitBtn = btns.find((b) => b.textContent && b.textContent.includes("Submit & Conclude"));
      if (submitBtn) submitBtn.click();
    });
    await page.waitForFunction(
      () => document.body.innerText.toLowerCase().includes("interview concluded & evaluated"),
      { timeout: 15000 }
    );
    assert(
      "Finishing session triggered ZERO Gemini evaluate calls for skipped Q2/Q3/Q5",
      geminiRequests.length === geminiBeforeFinish,
      `before=${geminiBeforeFinish}, after=${geminiRequests.length}`
    );

    // Navigate to Evaluation Report
    await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll("a"));
      const reportLink = links.find((l) => l.textContent && l.textContent.includes("View Full Diagnostic Report"));
      if (reportLink) reportLink.click();
    });
    await page.waitForFunction(() => window.location.pathname.startsWith("/evaluation/"), { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 1200));

    const evalUrl = page.url();
    const sessionId = evalUrl.split("/evaluation/")[1]?.split("?")[0];
    console.log("  Opened Evaluation Report for session:", sessionId);

    // -------------------------------------------------------------------------
    // Step 4: Inspect Evaluation Page Tabs & Skipped Detail Panel
    // -------------------------------------------------------------------------
    const evalState = await page.evaluate(() => {
      const tabs = [0, 1, 2, 3, 4].map((i) => document.querySelector(`[data-testid="question-tab-${i}"]`)?.textContent?.trim() || "");
      const heroCounts = document.querySelector('[data-testid="hero-question-counts"]')?.textContent?.trim() || "";
      const overallScoreText = document.querySelector('[data-testid="overall-score-display"]')?.textContent?.trim() || "";
      return { tabs, heroCounts, overallScoreText };
    });

    console.log("  Eval tabs:", JSON.stringify(evalState));
    assert(
      "Hero question counts accurately show 2 answered & 3 skipped",
      evalState.heroCounts.includes("2 answered") && evalState.heroCounts.includes("3 skipped"),
      evalState.heroCounts
    );
    assert(
      "Skipped tabs Q2, Q3, Q5 display '(Skipped)' without any percentage score",
      evalState.tabs[1] === "Q2 (Skipped)" &&
        evalState.tabs[2] === "Q3 (Skipped)" &&
        evalState.tabs[4] === "Q5 (Skipped)" &&
        /^Q1 \(\d+%\)$/.test(evalState.tabs[0]) &&
        /^Q4 \(\d+%\)$/.test(evalState.tabs[3]),
      JSON.stringify(evalState.tabs)
    );

    // Click Q2 (Skipped)
    await page.click('[data-testid="question-tab-1"]');
    await new Promise((r) => setTimeout(r, 400));

    const q2Panel = await page.evaluate(() => {
      const badge = document.querySelector('[data-testid="eval-skipped-badge"]')?.textContent?.trim() || "";
      const panelText = document.querySelector('[data-testid="eval-skipped-panel"]')?.textContent?.trim() || "";
      const scoreBadge = document.querySelector('[data-testid="eval-score-out-of-10"]')?.textContent || null;
      const relBadge = document.querySelector('[data-testid="eval-relevance-badge"]')?.textContent || null;
      const corrBadge = document.querySelector('[data-testid="eval-correctness-badge"]')?.textContent || null;
      return { badge, panelText, scoreBadge, relBadge, corrBadge };
    });
    assert(
      "Q2 Skipped detail displays 'Status: Skipped' & excludes score/evaluation badges",
      q2Panel.badge === "Status: Skipped" &&
        q2Panel.panelText.includes("Not Evaluated") &&
        q2Panel.scoreBadge === null &&
        q2Panel.relBadge === null &&
        q2Panel.corrBadge === null,
      JSON.stringify(q2Panel)
    );
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "skipped-01-eval-q2-skipped.png"), fullPage: true });

    // Click Q3 (Skipped)
    await page.click('[data-testid="question-tab-2"]');
    await new Promise((r) => setTimeout(r, 300));
    const q3Badge = await page.evaluate(
      () => document.querySelector('[data-testid="eval-skipped-badge"]')?.textContent?.trim() || ""
    );
    assert("Q3 Skipped detail displays 'Status: Skipped'", q3Badge === "Status: Skipped", q3Badge);

    // Click Q1 (Answered) to confirm answered report works cleanly
    await page.click('[data-testid="question-tab-0"]');
    await new Promise((r) => setTimeout(r, 300));
    const q1ScoreText = await page.evaluate(
      () => document.querySelector('[data-testid="eval-score-out-of-10"]')?.textContent?.trim() || ""
    );
    assert("Q1 Answered detail shows numeric rubric score", /^Score: .+ \/ 10 \(\d+%\)$/.test(q1ScoreText), q1ScoreText);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "skipped-02-eval-q1-answered.png"), fullPage: true });

    // Check persisted localStorage payload directly across all session storage keys
    const storedCheck = await page.evaluate((sid) => {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || (!key.includes("user_sessions_") && !key.includes("interview_sessions_"))) continue;
        try {
          const parsed = JSON.parse(localStorage.getItem(key) || "[]");
          const sess = Array.isArray(parsed) ? parsed.find((s) => s.id === sid) : null;
          if (sess) {
            return {
              storageKey: key,
              answeredCount: sess.answeredCount,
              skippedCount: sess.skippedCount,
              overallScore: sess.overallScore,
              answers: sess.answers.map((a) => ({
                qId: a.questionId,
                skipped: a.skipped,
                status: a.status,
                score: a.score,
                hasAiEval: Boolean(a.aiEvaluation),
              })),
            };
          }
        } catch {
          // ignore malformed non-array key
        }
      }
      return null;
    }, sessionId);
    console.log("  Persisted session record:", JSON.stringify(storedCheck));

    const skippedInStorage = storedCheck?.answers?.filter((a) => a.skipped) || [];
    const answeredInStorage = storedCheck?.answers?.filter((a) => !a.skipped) || [];
    const expectedMean =
      answeredInStorage.length > 0
        ? Math.round(answeredInStorage.reduce((acc, a) => acc + a.score, 0) / answeredInStorage.length)
        : 0;
    assert(
      "Storage persists skipped questions with status='SKIPPED', score=null, hasAiEval=false & excludes from overallScore",
      storedCheck !== null &&
        skippedInStorage.length === 3 &&
        answeredInStorage.length === 2 &&
        skippedInStorage.every((a) => a.status === "SKIPPED" && a.score === null && a.hasAiEval === false) &&
        storedCheck.overallScore === expectedMean,
      `expectedMean=${expectedMean}, actualOverall=${storedCheck?.overallScore}`
    );

    // Reload /evaluation/[id] and re-check Q2 persistence
    await page.reload({ waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));
    await page.click('[data-testid="question-tab-1"]');
    await new Promise((r) => setTimeout(r, 300));
    const q2AfterReload = await page.evaluate(
      () => document.querySelector('[data-testid="eval-skipped-badge"]')?.textContent?.trim() || ""
    );
    assert("Reloading /evaluation/[id] preserves 'Status: Skipped' on Q2", q2AfterReload === "Status: Skipped", q2AfterReload);

    // -------------------------------------------------------------------------
    // Step 5: Verify History Drawer UI
    // -------------------------------------------------------------------------
    console.log("8. Inspecting /history slide-over details drawer...");
    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1200));

    await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="view-details-btn"]');
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 600));

    const historyBadges = await page.evaluate(() => {
      return [0, 1, 2, 3, 4].map(
        (i) => document.querySelector(`[data-testid="history-question-badge-${i}"]`)?.textContent?.trim() || ""
      );
    });
    console.log("  History drawer badges:", JSON.stringify(historyBadges));
    assert(
      "History drawer displays 'Status: Skipped' (never 'Skipped (0%)' or '88%') for Q2, Q3, Q5",
      historyBadges[1] === "Status: Skipped" &&
        historyBadges[2] === "Status: Skipped" &&
        historyBadges[4] === "Status: Skipped" &&
        /^\d+%$/.test(historyBadges[0]) &&
        /^\d+%$/.test(historyBadges[3]),
      JSON.stringify(historyBadges)
    );
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "skipped-03-history-drawer.png"), fullPage: true });

    // -------------------------------------------------------------------------
    // Step 6: Verify Analytics Counts After Mixed Session
    // -------------------------------------------------------------------------
    console.log("9. Inspecting /analytics KPI separation...");
    await page.goto("http://localhost:3001/analytics", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1200));

    const afterAnalytics = await page.evaluate(() => ({
      answered: Number(document.querySelector('[data-testid="kpi-total-questions"]')?.textContent?.trim() || "0"),
      streakText: document.querySelector('[data-testid="kpi-practice-streak"]')?.textContent || "",
    }));
    console.log("  Analytics after session:", JSON.stringify(afterAnalytics));
    assert(
      "Analytics increments evaluated questions by +2 ONLY (excludes 3 skipped) and displays '3 skipped'",
      afterAnalytics.answered === beforeAnalytics.answered + 2 &&
        afterAnalytics.streakText.includes("3 skipped"),
      `before=${beforeAnalytics.answered}, after=${afterAnalytics.answered}, text="${afterAnalytics.streakText}"`
    );
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "skipped-04-analytics.png"), fullPage: true });

    assert("Zero uncaught browser page errors during full skipped E2E flow", pageErrors.length === 0, `pageErrors=${pageErrors.length}`);
  } finally {
    await browser.close();
  }

  console.log("\n=======================================================");
  console.log(`BROWSER SUMMARY: ${passed}/${passed + failed} PASSED, ${failed} FAILED`);
  console.log("=======================================================");
  if (failed > 0) process.exit(1);
}

runBrowserVerification().catch((err) => {
  console.error("Browser audit crashed:", err);
  process.exit(1);
});
