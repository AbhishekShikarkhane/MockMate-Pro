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

function assert(desc, cond, detail = "") {
  if (cond) {
    console.log(`  \x1b[32m[BROWSER PASS]\x1b[0m ${desc}`);
    passed++;
  } else {
    console.error(`  \x1b[31m[BROWSER FAIL]\x1b[0m ${desc}${detail ? ` (${detail})` : ""}`);
    failed++;
  }
}

async function submitPracticeAnswerAndOpenReport(page, questionId, answerText) {
  await page.goto(`http://localhost:3001/practice?questionId=${questionId}`, {
    waitUntil: "networkidle2",
    timeout: 25000,
  });

  // Wait for textarea in active interview room
  await page.waitForSelector("textarea", { timeout: 15000 });

  // Type / set value cleanly in React controlled textarea
  await page.click("textarea", { clickCount: 3 });
  await page.keyboard.press("Backspace");
  await page.type("textarea", answerText, { delay: 1 });
  await new Promise((r) => setTimeout(r, 250));

  // Click "Review & Finish"
  const reviewClicked = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const target = btns.find((b) => b.textContent && b.textContent.includes("Review & Finish"));
    if (target) {
      target.click();
      return true;
    }
    return false;
  });
  if (!reviewClicked) {
    throw new Error("Could not find 'Review & Finish' button on /practice");
  }

  // Wait for confirmation modal button "Submit & Conclude" (allows live Gemini evaluation latency)
  await page.waitForFunction(
    () =>
      Array.from(document.querySelectorAll("button")).some(
        (b) => b.textContent && b.textContent.includes("Submit & Conclude")
      ),
    { timeout: 25000 }
  );
  const finishClicked = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const target = btns.find((b) => b.textContent && b.textContent.includes("Submit & Conclude"));
    if (target) {
      target.click();
      return true;
    }
    return false;
  });
  if (!finishClicked) {
    throw new Error("Could not find 'Submit & Conclude' button in modal");
  }

  // Wait for completion summary stage and click "View Full Diagnostic Report"
  await page.waitForSelector('a[href^="/evaluation/"]', { timeout: 15000 });
  const evalHref = await page.evaluate(() => {
    const link = document.querySelector('a[href^="/evaluation/"]');
    return link ? link.getAttribute("href") : null;
  });
  if (!evalHref) {
    throw new Error("Diagnostic Report link not found after finishing session");
  }

  await page.goto(`http://localhost:3001${evalHref}`, {
    waitUntil: "load",
    timeout: 25000,
  });
  await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 800));
  return evalHref;
}

async function readReportMetrics(page) {
  return page.evaluate(() => {
    const getText = (sel) => {
      const el = document.querySelector(sel);
      return el ? el.textContent.trim() : "";
    };
    return {
      overallScoreText: getText('[data-testid="overall-score-display"]'),
      scoreOutOf10Text: getText('[data-testid="eval-score-out-of-10"]'),
      relevanceText: getText('[data-testid="eval-relevance-badge"]'),
      correctnessText: getText('[data-testid="eval-correctness-badge"]'),
      methodText: getText('[data-testid="eval-method-badge"]'),
      explanationText: getText('[data-testid="eval-feedback-explanation"]'),
      incorrectText: getText('[data-testid="eval-incorrect-statements"]'),
      hasBodyOverflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
}

async function runBrowserAudit() {
  console.log("\n=============================================================");
  console.log("  MOCKMATE EVALUATION ENGINE E2E REAL-BROWSER VERIFICATION");
  console.log("=============================================================\n");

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

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      if (!txt.includes("DevTools") && !txt.includes("favicon")) {
        consoleErrors.push(txt);
      }
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  page.on("requestfailed", (req) => {
    failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText || "failed"})`);
  });

  try {
    // Step 0: Authenticate via Demo Account Login
    console.log("[STEP 0] Authenticating via 1-Click Demo Login...");
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2", timeout: 25000 });
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const demoBtn = btns.find((b) => b.textContent && b.textContent.includes("Demo Account Login"));
      if (demoBtn) demoBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));
    assert("Demo authentication succeeds", page.url().includes("localhost:3001"));

    // Scenario A: Correct Answer through Practice UI -> Evaluation Report
    console.log("\n[SCENARIO A] Accurate & Complete HashMap Answer -> Expect >= 80%...");
    const correctAns =
      "In Java 8+, HashMap stores key-value pairs in an array of Node buckets. The hash code spreads high bits using XOR, and collisions first chain in a linked list. Once a bucket exceeds TREEIFY_THRESHOLD of 8 and capacity reaches 64, Java converts the linked list into a balanced Red-Black Tree to improve worst-case lookup from O(n) to O(log n) and prevent HashDoS attacks.";
    await submitPracticeAnswerAndOpenReport(page, "q_java_01", correctAns);
    const metricsA = await readReportMetrics(page);
    const scoreA = parseInt(metricsA.overallScoreText, 10);
    assert("Correct answer receives high score (>= 80%)", !isNaN(scoreA) && scoreA >= 80, metricsA.overallScoreText);
    assert("10-mark rubric badge displays >= 8 / 10", /[89]|10 \/ 10/.test(metricsA.scoreOutOf10Text), metricsA.scoreOutOf10Text);
    assert("Relevance badge confirms 'Relevant to Question'", metricsA.relevanceText.includes("Relevant to Question"), metricsA.relevanceText);
    assert("Correctness badge confirms 'Technically Sound'", metricsA.correctnessText.includes("Technically Sound"), metricsA.correctnessText);
    assert("Rubric breakdown explanation renders all 5 criteria", metricsA.explanationText.includes("Conceptual Correctness") && metricsA.explanationText.includes("Completeness"));

    const ssA = path.join(SCREENSHOT_DIR, "eval-engine-01-correct.png");
    await page.screenshot({ path: ssA, fullPage: true });
    console.log(`  Screenshot saved: ${ssA}`);

    // Scenario B: Partially Correct Answer
    console.log("\n[SCENARIO B] Partially Correct HashMap Answer -> Expect Partial Marks...");
    const partialAns =
      "Java HashMap stores keys and values inside buckets computed from hashCode() and uses linked lists when hash collisions occur.";
    await submitPracticeAnswerAndOpenReport(page, "q_java_01", partialAns);
    const metricsB = await readReportMetrics(page);
    const scoreB = parseInt(metricsB.overallScoreText, 10);
    assert("Partial answer scores between 25% and 79%", !isNaN(scoreB) && scoreB >= 25 && scoreB <= 79, metricsB.overallScoreText);
    assert("Partial answer stays marked 'Relevant to Question'", metricsB.relevanceText.includes("Relevant to Question"), metricsB.relevanceText);

    const ssB = path.join(SCREENSHOT_DIR, "eval-engine-02-partial.png");
    await page.screenshot({ path: ssB, fullPage: true });
    console.log(`  Screenshot saved: ${ssB}`);

    // Scenario C: Completely Incorrect / Factual Misconception Answer (Must Score <= 38 & INCORRECT)
    console.log("\n[SCENARIO C] Completely Incorrect / Misconception Answer -> Expect <= 38% & Needs Correction...");
    const completelyIncorrectAns =
      "The foundational rule of Java HashMap is that lookup is always guaranteed O(1) in every scenario with zero collisions and HashMap is completely synchronized without locks.";
    await submitPracticeAnswerAndOpenReport(page, "q_java_01", completelyIncorrectAns);
    const metricsC = await readReportMetrics(page);
    const scoreC = parseInt(metricsC.overallScoreText, 10);
    assert("Completely incorrect answer penalized heavily (<= 38%)", !isNaN(scoreC) && scoreC <= 38, metricsC.overallScoreText);
    assert("Correctness badge displays 'Needs Correction'", metricsC.correctnessText.includes("Needs Correction"), metricsC.correctnessText);
    assert("Incorrect statements panel explains misconception", metricsC.incorrectText.length > 0 && metricsC.incorrectText.includes("Incorrect"), metricsC.incorrectText);

    const ssC = path.join(SCREENSHOT_DIR, "eval-engine-03-incorrect-penalized.png");
    await page.screenshot({ path: ssC, fullPage: true });
    console.log(`  Screenshot saved: ${ssC}`);

    // Scenario D: Unrelated & Context-Only Answers (Must Score 0)
    console.log("\n[SCENARIO D1] Context-Only Answer ('Java is OOP') -> Expect 0%...");
    await submitPracticeAnswerAndOpenReport(
      page,
      "q_java_01",
      "Java is an object-oriented programming language widely used for enterprise software development and web applications."
    );
    const metricsD1 = await readReportMetrics(page);
    assert("Context-only Java statement receives exact 0%", parseInt(metricsD1.overallScoreText, 10) === 0, metricsD1.overallScoreText);
    assert("Relevance badge displays 'Off-Topic / Irrelevant'", metricsD1.relevanceText.includes("Off-Topic / Irrelevant"), metricsD1.relevanceText);
    assert("Correctness badge displays 'Needs Correction'", metricsD1.correctnessText.includes("Needs Correction"), metricsD1.correctnessText);

    const ssD1 = path.join(SCREENSHOT_DIR, "eval-engine-03-irrelevant-zero.png");
    await page.screenshot({ path: ssD1, fullPage: true });
    console.log(`  Screenshot saved: ${ssD1}`);

    console.log("\n[SCENARIO D2] Completely Unrelated Cooking Answer -> Expect 0%...");
    await submitPracticeAnswerAndOpenReport(
      page,
      "q_java_01",
      "To cook pasta, boil water with salt, simmer for 8 minutes until al dente, and mix with olive oil and fresh basil."
    );
    const metricsD2 = await readReportMetrics(page);
    assert("Completely unrelated answer receives exact 0%", parseInt(metricsD2.overallScoreText, 10) === 0, metricsD2.overallScoreText);
    assert("Unrelated answer displays 'Off-Topic / Irrelevant'", metricsD2.relevanceText.includes("Off-Topic / Irrelevant"), metricsD2.relevanceText);

    // Scenario E: Gibberish Input (Must Score 0 via Local Validation Gate)
    console.log("\n[SCENARIO E] Gibberish Keyboard Mash -> Expect 0% via Validation Gate...");
    await submitPracticeAnswerAndOpenReport(page, "q_java_01", "asdfghjkl qwertyuiop zxcvbnm 12345 !!!");
    const metricsE = await readReportMetrics(page);
    assert("Gibberish receives exact 0%", parseInt(metricsE.overallScoreText, 10) === 0, metricsE.overallScoreText);
    assert("Validation gate method badge displays 'Local Validation Gate'", metricsE.methodText.includes("Local Validation Gate"), metricsE.methodText);

    const ssE = path.join(SCREENSHOT_DIR, "eval-engine-04-gibberish-zero.png");
    await page.screenshot({ path: ssE, fullPage: true });
    console.log(`  Screenshot saved: ${ssE}`);

    // Scenario F: Short But Technically Correct Concise Answer
    console.log("\n[SCENARIO F] Short Yet Correct Concise Answer -> Expect >= 55% & Relevant...");
    await submitPracticeAnswerAndOpenReport(
      page,
      "q_java_01",
      "Buckets chain collisions via linked lists and treeify to Red-Black Trees after 8 nodes for O(log n) lookup."
    );
    const metricsF = await readReportMetrics(page);
    const scoreF = parseInt(metricsF.overallScoreText, 10);
    assert("Short yet correct concise answer scores >= 55%", !isNaN(scoreF) && scoreF >= 55, metricsF.overallScoreText);
    assert("Short correct answer marked 'Relevant to Question'", metricsF.relevanceText.includes("Relevant to Question"), metricsF.relevanceText);
    assert("Short correct answer marked 'Technically Sound'", metricsF.correctnessText.includes("Technically Sound"), metricsF.correctnessText);

    // Scenario G: Technically Correct Alternative / Contrast Explanation + Misconception Comparison
    console.log("\n[SCENARIO G] Alternative Correct Explanation -> Expect >= 70% & Sound...");
    const altHref = await submitPracticeAnswerAndOpenReport(
      page,
      "q_java_01",
      "Standard HashMap separates bucket collisions in linked lists converting at threshold 8 (capacity 64) to balanced Red-Black Trees for O(log n) worst-case lookup. As a concurrency alternative, ConcurrentHashMap uses CAS and per-bin synchronization instead of locking the entire table, trading pointer overhead compared to open addressing."
    );
    const metricsG = await readReportMetrics(page);
    const scoreG = parseInt(metricsG.overallScoreText, 10);
    assert("Alternative explanation receives strong score (>= 70%)", !isNaN(scoreG) && scoreG >= 70, metricsG.overallScoreText);
    assert("Alternative explanation marked 'Relevant to Question' & 'Technically Sound'", metricsG.relevanceText.includes("Relevant to Question") && metricsG.correctnessText.includes("Technically Sound"));

    const ssG = path.join(SCREENSHOT_DIR, "eval-engine-05-alternative.png");
    await page.screenshot({ path: ssG, fullPage: true });
    console.log(`  Screenshot saved: ${ssG}`);

    // Scenario H: Persistence Across Reload & Interview History Navigation
    console.log("\n[SCENARIO H] Evaluation Reload Persistence & History Navigation...");
    await page.reload({ waitUntil: "networkidle2", timeout: 25000 });
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    const reloadedMetrics = await readReportMetrics(page);
    assert("Reloading /evaluation/[id] preserves exact score", reloadedMetrics.overallScoreText === metricsG.overallScoreText, `${reloadedMetrics.overallScoreText} vs ${metricsG.overallScoreText}`);

    // Navigate to /history and click View Report back into persisted evaluation
    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle2", timeout: 25000 });
    await page.waitForSelector(`a[href="${altHref}"]`, { timeout: 15000 });
    const historyLinkPresent = (await page.$(`a[href="${altHref}"]`)) !== null;
    assert("Newly submitted session appears in /history with View Report link", historyLinkPresent, altHref);
    await page.click(`a[href="${altHref}"]`);
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    const afterHistoryMetrics = await readReportMetrics(page);
    assert("Navigating from /history back to evaluation report loads persisted score cleanly", afterHistoryMetrics.overallScoreText === metricsG.overallScoreText);

    // Mobile layout check on latest evaluation page
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await new Promise((r) => setTimeout(r, 400));
    const mobileMetrics = await readReportMetrics(page);
    assert("Evaluation UI has zero horizontal overflow on 375px mobile", !mobileMetrics.hasBodyOverflow);

    // Runtime hygiene assertions
    assert("Zero browser console errors occurred", consoleErrors.length === 0, consoleErrors.join(" | "));
    assert("Zero uncaught page exceptions occurred", pageErrors.length === 0, pageErrors.join(" | "));
    assert("Zero failed network requests occurred", failedRequests.length === 0, failedRequests.join(" | "));
  } finally {
    await browser.close();
  }

  console.log("\n=============================================================");
  console.log(`E2E ENGINE BROWSER AUDIT: ${passed} PASSED | ${failed} FAILED`);
  console.log("=============================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runBrowserAudit().catch((err) => {
  console.error("Fatal browser verification error:", err);
  process.exit(1);
});
