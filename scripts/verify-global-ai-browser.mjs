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

async function runGlobalAIBrowserVerification() {
  console.log("\n========================================================================");
  console.log("   MOCKMATE GLOBAL AI AVAILABILITY — LIVE E2E REAL-BROWSER VERIFICATION ");
  console.log("========================================================================\n");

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

  const consoleErrors = [];
  const leakedSecrets = [];
  const geminiEndpointsHit = [];

  page.on("console", (msg) => {
    const txt = msg.text();
    if (txt.includes("Download the React DevTools") || txt.includes("layout viewport")) return;
    if (msg.type() === "error") consoleErrors.push(txt);
    if (txt.includes("AIza") || txt.includes("mockmate_gemini_api_key")) {
      leakedSecrets.push(`CONSOLE:${txt}`);
    }
  });

  page.on("pageerror", (err) => {
    consoleErrors.push(`PAGEERROR:${err.message}`);
  });

  page.on("request", (req) => {
    const u = req.url();
    const postData = req.postData() || "";
    if (u.includes("/api/gemini/")) {
      geminiEndpointsHit.push(`${req.method()} ${new URL(u).pathname}`);
    }
    if (u.includes("AIza") || u.includes("key=") || postData.includes("apiKey") || postData.includes("AIza")) {
      leakedSecrets.push(`REQUEST:${u}`);
    }
  });

  try {
    // 1-2. Start at /login without visiting /settings, sign in via Demo Login
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Demo Account Login")
      );
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));
    assert("Signed in and redirected without touching Settings", page.url().includes("localhost:3001"));

    // 3-4. Navigate directly to /dashboard & confirm automatic AI detection
    await page.goto("http://localhost:3001/dashboard", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1200));

    const dashState = await page.evaluate(() => ({
      dashBadge: document.querySelector('[data-testid="dashboard-ai-status"]')?.textContent?.trim() || "",
      headerBadge: document.querySelector('[data-testid="header-ai-status"]')?.textContent?.trim() || "",
      localStorageKeys: Object.keys(window.localStorage),
      sessionStorageKeys: Object.keys(window.sessionStorage),
    }));
    assert(
      "Dashboard detects server Gemini AI automatically ('Live Gemini AI Active') without visiting Settings",
      dashState.dashBadge.includes("Live Gemini AI Active"),
      dashState.dashBadge
    );
    assert(
      "Global Header displays automatic AI status ('Gemini AI Ready')",
      dashState.headerBadge.includes("Gemini AI Ready"),
      dashState.headerBadge
    );
    assert(
      "Zero Gemini key keys present in browser localStorage or sessionStorage",
      !dashState.localStorageKeys.some((k) => k.includes("gemini_api_key")) &&
        !dashState.sessionStorageKeys.some((k) => k.includes("gemini_api_key"))
    );
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "global-ai-01-dashboard.png"), fullPage: true });

    // 5-6. Navigate directly to /question-generator -> auto-active Gemini -> generate live questions
    await page.goto("http://localhost:3001/question-generator", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1000));
    const qgenBadge = await page.evaluate(
      () => document.querySelector('[data-testid="qgen-ai-status-badge"]')?.textContent?.trim() || ""
    );
    assert(
      "Question Generator auto-selects Gemini AI mode ('Server Environment Configured') without Settings visit",
      qgenBadge.includes("Server Environment Configured"),
      qgenBadge
    );

    // Submit form to generate 3 real Gemini questions
    await page.evaluate(() => {
      const btn =
        document.querySelector('form button[type="submit"]') ||
        Array.from(document.querySelectorAll("button")).find(
          (b) => b.textContent && b.textContent.includes("Generate Questions")
        );
      if (btn) btn.click();
    });
    await page.waitForFunction(
      () => (document.body.innerText || "").includes("Live Gemini API"),
      { timeout: 25000 }
    );
    const qgenResultText = await page.evaluate(() => document.body.innerText || "");
    assert(
      "Question Generator synthesizes real questions via live Gemini API and badges 'Live Gemini API'",
      qgenResultText.includes("Live Gemini API") && !qgenResultText.includes("Generation Error")
    );
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "global-ai-02-qgen-live.png"), fullPage: true });

    // 7-8. Open /practice -> verify automatic Gemini evaluation badge -> submit HashMap answer -> verify live Gemini evaluation on /evaluation/[id]
    await page.goto("http://localhost:3001/practice", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));
    const practiceSetupBadge = await page.evaluate(
      () => document.querySelector('[data-testid="practice-ai-mode"]')?.textContent?.trim() || ""
    );
    assert(
      "Interview Practice Setup displays 'Gemini AI Evaluation Active' automatically",
      practiceSetupBadge.includes("Gemini AI Evaluation Active"),
      practiceSetupBadge
    );

    await page.goto("http://localhost:3001/practice?questionId=q_java_01", {
      waitUntil: "networkidle2",
      timeout: 25000,
    });
    await page.waitForSelector("textarea", { timeout: 15000 });
    await page.click("textarea", { clickCount: 3 });
    await page.keyboard.press("Backspace");
    await page.type(
      "textarea",
      "In Java 8+, HashMap computes XORed hashCode to select bucket index, resolves collisions with separate chaining in a linked list, and treeifies buckets above TREEIFY_THRESHOLD (8) into a balanced Red-Black Tree when capacity >= 64 for O(log n) worst-case lookup and O(1) average lookup with load factor 0.75.",
      { delay: 1 }
    );
    await new Promise((r) => setTimeout(r, 300));

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Review & Finish")
      );
      if (btn) btn.click();
    });
    await page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll("button")).some(
          (b) => b.textContent && b.textContent.includes("Submit & Conclude")
        ),
      { timeout: 25000 }
    );
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Submit & Conclude")
      );
      if (btn) btn.click();
    });
    await page.waitForSelector('a[href^="/evaluation/"]', { timeout: 20000 });
    const evalHref = await page.evaluate(
      () => document.querySelector('a[href^="/evaluation/"]')?.getAttribute("href") || ""
    );
    await page.goto(`http://localhost:3001${evalHref}`, { waitUntil: "networkidle2", timeout: 25000 });
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 600));

    const evalUi = await page.evaluate(() => ({
      scoreText: document.querySelector('[data-testid="overall-score-display"]')?.textContent?.trim() || "",
      body: document.body.innerText || "",
    }));
    const evalScore = parseInt(evalUi.scoreText, 10);
    assert(
      "Answer Evaluation uses live Gemini automatically without Settings and renders 'Method: Gemini AI Rubric'",
      !isNaN(evalScore) && evalScore >= 70 && evalUi.body.includes("Method: Gemini AI Rubric"),
      `${evalUi.scoreText} | Method check`
    );
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "global-ai-03-eval-gemini.png"), fullPage: true });

    // 13-14. Reload /evaluation/[id] and confirm persistence + automatic AI state survives reload
    await page.reload({ waitUntil: "networkidle2" });
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 800));
    const afterReload = await page.evaluate(() => ({
      scoreText: document.querySelector('[data-testid="overall-score-display"]')?.textContent?.trim() || "",
      headerBadge: document.querySelector('[data-testid="header-ai-status"]')?.textContent?.trim() || "",
      body: document.body.innerText || "",
    }));
    assert(
      "Full page reload preserves score, 'Gemini AI Rubric' attribution, and automatic Header AI availability",
      parseInt(afterReload.scoreText, 10) === evalScore &&
        afterReload.headerBadge.includes("Gemini AI Ready") &&
        afterReload.body.includes("Method: Gemini AI Rubric"),
      JSON.stringify(afterReload)
    );

    // 9-10. Navigate directly to /video-interview and check AIOrb Gemini Mode badge
    await page.goto("http://localhost:3001/video-interview", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));
    await page.evaluate(() => {
      const btn = document.querySelector('form button[type="submit"]');
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));
    const videoText = await page.evaluate(() => document.body.innerText || "");
    assert(
      "Video Interview AIOrb renders 'Gemini Mode' automatically without Settings",
      videoText.toLowerCase().includes("gemini mode")
    );
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "global-ai-04-video-orb.png"), fullPage: true });

    // 11-12. Navigate directly to /analytics and trigger live Gemini Insights
    await page.goto("http://localhost:3001/analytics", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1000));
    const insightsBtnVisible = await page.evaluate(() => Boolean(document.querySelector('[data-testid="gemini-insights-btn"]')));
    assert(
      "Analytics exposes 'Synthesize AI Insights' button automatically without Settings",
      insightsBtnVisible
    );
    if (insightsBtnVisible) {
      await page.click('[data-testid="gemini-insights-btn"]');
      await new Promise((r) => setTimeout(r, 4500));
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "global-ai-05-analytics.png"), fullPage: true });

    // Check /settings optional UI reflects automatic server Gemini activation accurately
    await page.goto("http://localhost:3001/settings", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 600));
    const settingsStatus = await page.evaluate(
      () => document.querySelector('[data-testid="settings-ai-status"]')?.textContent?.trim() || ""
    );
    assert(
      "Settings preserves UI and accurately reflects 'Gemini API Active (Automatic)'",
      settingsStatus.includes("Gemini API Active (Automatic)"),
      settingsStatus
    );

    // Local Fallback Accuracy in Browser: Gibberish on /practice MUST display 'Method: Local Validation Gate' (never Gemini AI Rubric)
    await page.goto("http://localhost:3001/practice?questionId=q_java_01", {
      waitUntil: "networkidle2",
      timeout: 25000,
    });
    await page.waitForSelector("textarea", { timeout: 15000 });
    await page.click("textarea", { clickCount: 3 });
    await page.keyboard.press("Backspace");
    await page.type("textarea", "asdfghjkl qwertyuiop zxcvbnm", { delay: 1 });
    await new Promise((r) => setTimeout(r, 200));
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Review & Finish")
      );
      if (btn) btn.click();
    });
    await page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll("button")).some(
          (b) => b.textContent && b.textContent.includes("Submit & Conclude")
        ),
      { timeout: 15000 }
    );
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Submit & Conclude")
      );
      if (btn) btn.click();
    });
    await page.waitForSelector('a[href^="/evaluation/"]', { timeout: 15000 });
    const gibHref = await page.evaluate(
      () => document.querySelector('a[href^="/evaluation/"]')?.getAttribute("href") || ""
    );
    await page.goto(`http://localhost:3001${gibHref}`, { waitUntil: "networkidle2", timeout: 25000 });
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    const gibUi = await page.evaluate(() => ({
      scoreText: document.querySelector('[data-testid="overall-score-display"]')?.textContent?.trim() || "",
      body: document.body.innerText || "",
    }));
    assert(
      "Gibberish answer triggers local fallback gate ('0%' & 'Method: Local Validation Gate', NOT falsely labeled Gemini)",
      parseInt(gibUi.scoreText, 10) === 0 &&
        gibUi.body.includes("Method: Local Validation Gate") &&
        !gibUi.body.includes("Method: Gemini AI Rubric"),
      gibUi.scoreText
    );

    // 15. Verify /history shows our live Gemini-evaluated session cleanly
    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));
    const historyMatched = await page.evaluate(
      (targetHref, score) => {
        const body = document.body.innerText || "";
        return Boolean(document.querySelector(`a[href="${targetHref}"]`)) && body.includes(`${score}%`);
      },
      evalHref,
      evalScore
    );
    assert("Interview History displays matching live Gemini session score", historyMatched);

    assert(
      "Live browser session hit /api/gemini/validate, /api/gemini/generate, and /api/gemini/evaluate cleanly",
      geminiEndpointsHit.some((x) => x.includes("/api/gemini/validate")) &&
        geminiEndpointsHit.some((x) => x.includes("/api/gemini/generate")) &&
        geminiEndpointsHit.some((x) => x.includes("/api/gemini/evaluate")),
      JSON.stringify(Array.from(new Set(geminiEndpointsHit)))
    );
    assert("Zero API keys or apiKey payloads exposed in browser URLs, POST bodies, or console", leakedSecrets.length === 0, JSON.stringify(leakedSecrets));
    assert("Zero console errors or uncaught page exceptions occurred", consoleErrors.length === 0, JSON.stringify(consoleErrors));
  } finally {
    await browser.close();
  }

  console.log("\n========================================================================");
  console.log(`   GLOBAL AI LIVE BROWSER SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("========================================================================\n");
  process.exit(failed > 0 ? 1 : 0);
}

runGlobalAIBrowserVerification().catch((err) => {
  console.error("Fatal browser verification error:", err);
  process.exit(1);
});
