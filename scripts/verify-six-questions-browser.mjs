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

async function submitQuestionInPracticeUI(page, questionId, answerText) {
  await page.goto(`http://localhost:3001/practice?questionId=${questionId}`, {
    waitUntil: "networkidle2",
    timeout: 25000,
  });
  await page.waitForSelector("textarea", { timeout: 15000 });
  await page.click("textarea", { clickCount: 3 });
  await page.keyboard.press("Backspace");
  await page.type("textarea", answerText, { delay: 1 });
  await new Promise((r) => setTimeout(r, 200));

  const reviewed = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Review & Finish")
    );
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!reviewed) throw new Error(`Missing Review & Finish for ${questionId}`);

  await new Promise((r) => setTimeout(r, 300));
  const concluded = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Submit & Conclude")
    );
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!concluded) throw new Error(`Missing Submit & Conclude modal button for ${questionId}`);

  await page.waitForSelector('a[href^="/evaluation/"]', { timeout: 15000 });
  const evalHref = await page.evaluate(() => {
    const a = document.querySelector('a[href^="/evaluation/"]');
    return a ? a.getAttribute("href") : null;
  });
  if (!evalHref) throw new Error(`Missing evaluation link for ${questionId}`);

  await page.goto(`http://localhost:3001${evalHref}`, {
    waitUntil: "networkidle2",
    timeout: 25000,
  });
  await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 400));

  const metrics = await page.evaluate(() => {
    const t = (sel) => document.querySelector(sel)?.textContent?.trim() || "";
    return {
      score: parseInt(t('[data-testid="overall-score-display"]'), 10),
      scoreOutOf10: t('[data-testid="eval-score-out-of-10"]'),
      relevance: t('[data-testid="eval-relevance-badge"]'),
      correctness: t('[data-testid="eval-correctness-badge"]'),
      method: t('[data-testid="eval-method-badge"]'),
      explanation: t('[data-testid="eval-feedback-explanation"]'),
      incorrect: t('[data-testid="eval-incorrect-statements"]'),
    };
  });

  return { evalHref, metrics };
}

async function runSixQuestionsBrowserAudit() {
  console.log("\n=================================================================");
  console.log("  MOCKMATE 6-QUESTION REAL-BROWSER END-TO-END UI AUDIT");
  console.log("=================================================================\n");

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
    if (msg.type() === "error" && !msg.text().includes("DevTools") && !msg.text().includes("favicon")) {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("requestfailed", (req) =>
    failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText || "failed"})`)
  );

  try {
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2", timeout: 25000 });
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Demo Account Login")
      );
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 1400));
    assert("Demo login succeeds", page.url().includes("localhost:3001"));

    // 1. Q_JAVA_01 (Case 04 domain): Correct + Template Rejection
    console.log("\n[1/6] Java HashMap (q_java_01) — Alternative Correct & Synthetic Template...");
    const jAlt = await submitQuestionInPracticeUI(
      page,
      "q_java_01",
      "Java HashMap maps bit-spread key.hashCode() to Node bucket indices. Collisions chain in linked lists and convert to Red-Black Trees after TREEIFY_THRESHOLD 8 and capacity >= 64 for O(log n) worst-case search vs O(n). Contrast with ConcurrentHashMap CAS/bin locking."
    );
    assert("Java HashMap alternative/complete answer scores >= 75%", jAlt.metrics.score >= 75, String(jAlt.metrics.score));
    assert("Java HashMap marks Relevant & Technically Sound", jAlt.metrics.relevance.includes("Relevant") && jAlt.metrics.correctness.includes("Technically Sound"));

    const jTemplate = await submitQuestionInPracticeUI(
      page,
      "q_java_01",
      "It uses Java to store and process data in memory."
    );
    assert("Java synthetic filler 'It uses Java to store and process data in memory.' scores exact 0%", jTemplate.metrics.score === 0, String(jTemplate.metrics.score));
    assert("Java synthetic filler marked Off-Topic / Irrelevant", jTemplate.metrics.relevance.includes("Off-Topic"));

    // 2. Q_REACT_03 (Case 14 domain): JS Event Loop Correct & Partial
    console.log("\n[2/6] JS Event Loop (q_react_03) — Complete Answer & Template Rejection...");
    const jsCorrect = await submitQuestionInPracticeUI(
      page,
      "q_react_03",
      "Synchronous code runs on the Call Stack while Web APIs handle async I/O. Completed Promises queue in the Microtask queue and drain completely after the stack clears before the Event Loop dequeues the next setTimeout Macrotask."
    );
    assert("JS Event Loop complete answer scores >= 75%", jsCorrect.metrics.score >= 75, String(jsCorrect.metrics.score));

    const jsTemplate = await submitQuestionInPracticeUI(
      page,
      "q_react_03",
      "It uses JavaScript to store and process data in memory."
    );
    assert("JS synthetic filler scores exact 0%", jsTemplate.metrics.score === 0, String(jsTemplate.metrics.score));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "six-q-js-irrelevant.png"), fullPage: true });

    // 3. Q_REACT_01 (Case 19 domain): React Fiber Partial & Misconception
    console.log("\n[3/6] React Fiber (q_react_01) — Partial Answer & Misconception Deduction...");
    const reactPartial = await submitQuestionInPracticeUI(
      page,
      "q_react_01",
      "React uses a Virtual DOM diffing algorithm during reconciliation to determine minimal DOM updates before updating the screen."
    );
    assert("React partial answer gets partial marks (35..79%)", reactPartial.metrics.score >= 35 && reactPartial.metrics.score <= 79, String(reactPartial.metrics.score));

    const reactWrong = await submitQuestionInPracticeUI(
      page,
      "q_react_01",
      "Fiber uses multithreading in the browser because Virtual DOM is faster than real DOM in every scenario."
    );
    assert("React incorrect misconception answer penalized (<= 40%) & Needs Correction", reactWrong.metrics.score <= 40 && reactWrong.metrics.correctness.includes("Needs Correction"), `${reactWrong.metrics.score} / ${reactWrong.metrics.correctness}`);

    // 4. Q_CODE_04 (Trees / BST — Case 24 Data Structures domain)
    console.log("\n[4/6] Data Structures / BST (q_code_04) — Paraphrased Correct Answer...");
    const treeCorrect = await submitQuestionInPracticeUI(
      page,
      "q_code_04",
      "Checking only local left and right children misses nodes deeper in the right subtree that could be smaller than an ancestor. Pass recursive (min, max) value bounds down each branch in O(n) time or verify strictly increasing In-Order traversal."
    );
    assert("BST question paraphrased explanation scores >= 70%", treeCorrect.metrics.score >= 70, String(treeCorrect.metrics.score));

    // 5. Q_JAVA_09 (Transactions / DB — Case 29 DBMS domain)
    console.log("\n[5/6] Database Transactions (q_java_09) — Correct Answer & Gibberish...");
    const dbCorrect = await submitQuestionInPracticeUI(
      page,
      "q_java_09",
      "@Transactional wraps methods in a proxy transaction boundary. By default, Spring rolls back on unchecked RuntimeExceptions and commits on checked exceptions unless rollbackFor is explicitly configured."
    );
    assert("DB Transaction answer scores >= 70%", dbCorrect.metrics.score >= 70, String(dbCorrect.metrics.score));

    const dbGibberish = await submitQuestionInPracticeUI(page, "q_java_09", "qwerty asdfg zxcvb 12345");
    assert("Gibberish returns exact 0% via validation gate", dbGibberish.metrics.score === 0 && dbGibberish.metrics.method.includes("Local Validation Gate"));

    // 6. Q_PY_05 (SQL Window Functions — Case 39 domain)
    console.log("\n[6/6] SQL Window Functions (q_py_05) — Complete Answer, Persistence & History...");
    const sqlCorrect = await submitQuestionInPracticeUI(
      page,
      "q_py_05",
      "Window functions compute rankings across rows using OVER (PARTITION BY dept ORDER BY salary DESC) without collapsing rows like GROUP BY. ROW_NUMBER produces unique sequential ranks, RANK skips numbers on ties (1,2,2,4), DENSE_RANK keeps consecutive ranks (1,2,2,3), and LEAD/LAG peek at adjacent rows. Example: SELECT name, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk FROM employees WHERE rnk <= 3."
    );
    assert("SQL Window Functions complete answer scores >= 75%", sqlCorrect.metrics.score >= 75, String(sqlCorrect.metrics.score));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "six-q-sql-correct.png"), fullPage: true });

    // Reload persistence + /history score match
    await page.reload({ waitUntil: "networkidle2", timeout: 25000 });
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    const reloadedScore = await page.evaluate(() =>
      parseInt(document.querySelector('[data-testid="overall-score-display"]')?.textContent || "-1", 10)
    );
    assert("Saved SQL evaluation score persists across page reload", reloadedScore === sqlCorrect.metrics.score, `${reloadedScore} vs ${sqlCorrect.metrics.score}`);

    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle2", timeout: 25000 });
    await page.waitForSelector(`a[href="${sqlCorrect.evalHref}"]`, { timeout: 15000 });
    const historyCardText = await page.evaluate((href) => {
      const a = document.querySelector(`a[href="${href}"]`);
      const card = a?.closest("div.rounded-2xl, div.border, article, li") || a?.parentElement?.parentElement;
      return card ? card.textContent : "";
    }, sqlCorrect.evalHref);
    assert("Interview History displays matching session and score", historyCardText.includes(`${sqlCorrect.metrics.score}`), historyCardText?.slice(0, 120));

    assert("Zero browser console errors", consoleErrors.length === 0, consoleErrors.join(" | "));
    assert("Zero uncaught page exceptions", pageErrors.length === 0, pageErrors.join(" | "));
    assert("Zero failed network requests", failedRequests.length === 0, failedRequests.join(" | "));
  } finally {
    await browser.close();
  }

  console.log("\n=================================================================");
  console.log(`6-QUESTION REAL-BROWSER AUDIT: ${passed} PASSED | ${failed} FAILED`);
  console.log("=================================================================\n");

  if (failed > 0) process.exit(1);
}

runSixQuestionsBrowserAudit().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
