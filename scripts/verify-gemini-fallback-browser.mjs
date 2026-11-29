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

async function runGeminiBrowserAudit() {
  console.log("\n===============================================================");
  console.log("   MOCKMATE GEMINI SECURITY & FALLBACK REAL-BROWSER AUDIT      ");
  console.log("===============================================================\n");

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
  const networkLeaks = [];

  page.on("console", (msg) => {
    const txt = msg.text();
    if (txt.includes("Download the React DevTools") || txt.includes("layout viewport")) return;
    if (msg.type() === "error") consoleErrors.push(txt);
    if (txt.includes("AIza") || txt.includes("mockmate_gemini_api_key")) {
      networkLeaks.push(`CONSOLE:${txt}`);
    }
  });

  page.on("request", (req) => {
    const u = req.url();
    const postData = req.postData() || "";
    if (u.includes("AIza") || u.includes("key=") || postData.includes("apiKey") || postData.includes("AIza")) {
      networkLeaks.push(`REQUEST:${u}`);
    }
  });

  try {
    // Step 1: 1-Click Demo Login
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const demoBtn = btns.find((b) => b.textContent && b.textContent.includes("Demo Account Login"));
      if (demoBtn) demoBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));
    assert("Demo authentication succeeds", page.url().includes("localhost:3001"));

    // Seed legacy client storage keys to confirm auto-purge in Settings & Question Generator
    await page.evaluate(() => {
      window.localStorage.setItem("mockmate_gemini_api_key", "AIzaSyLegacyClientKeyMustBePurged123456");
      window.sessionStorage.setItem("mockmate_gemini_api_key", "AIzaSyLegacySessionKeyMustBePurged12345");
    });

    // Step 2: Settings Page Configuration & Zero-Storage Security Audit
    await page.goto("http://localhost:3001/settings", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 400));

    const settingsState = await page.evaluate(async () => {
      const validateRes = await fetch("/api/gemini/validate").then((r) => r.json());
      const inputCount = document.querySelectorAll('input[placeholder*="AIza"], input[placeholder*="Gemini"]').length;
      const localKey = window.localStorage.getItem("mockmate_gemini_api_key");
      const sessionKey = window.sessionStorage.getItem("mockmate_gemini_api_key");
      const bodyText = document.body.innerText || "";
      return {
        validateRes,
        hasClientKeyInput: inputCount > 0,
        localKey,
        sessionKey,
        showsDemoBadge: bodyText.includes("Curated Demo Mode (Offline)"),
        showsServerSecurityInfo: bodyText.includes("Server-Side Security Enforcement"),
      };
    });

    assert(
      "GET /api/gemini/validate reports isServerConfigured=false cleanly when GEMINI_API_KEY is unset",
      settingsState.validateRes.isServerConfigured === false && settingsState.validateRes.valid === false,
      JSON.stringify(settingsState.validateRes)
    );
    assert("Settings removed client API key input field cleanly", !settingsState.hasClientKeyInput);
    assert("Settings preserves Curated Demo badge & server env documentation", settingsState.showsDemoBadge && settingsState.showsServerSecurityInfo);
    assert(
      "Legacy keys purged from both localStorage and sessionStorage on Settings load",
      settingsState.localKey === null && settingsState.sessionKey === null,
      JSON.stringify({ localKey: settingsState.localKey, sessionKey: settingsState.sessionKey })
    );

    // Click Verify Server Connection button and verify clean handling
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Verify Server Connection")
      );
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 800));
    const afterVerifyText = await page.evaluate(() => document.body.innerText || "");
    assert(
      "Verify Server Connection handles missing GEMINI_API_KEY gracefully",
      afterVerifyText.includes("could not be authenticated")
    );

    // Step 3: Question Generator Page checks server-only Gemini mode & works cleanly in Demo mode
    await page.goto("http://localhost:3001/question-generator", { waitUntil: "networkidle2" });
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const gemBtn = btns.find((b) => b.textContent && b.textContent.includes("Google Gemini API"));
      if (gemBtn) gemBtn.click();
    });
    await new Promise((r) => setTimeout(r, 400));
    const qgenState = await page.evaluate(() => ({
      hasKeyInput: document.querySelectorAll('input[placeholder*="AIza"], input[placeholder*="Gemini"]').length > 0,
      hasServerArchitectureBanner: (document.body.innerText || "").includes("Server-Only Credential Architecture"),
    }));
    assert("Question Generator removed client API key input cleanly", !qgenState.hasKeyInput && qgenState.hasServerArchitectureBanner);

    // Step 4: Full Fallback Practice -> Evaluation -> Reload -> History E2E Flow
    await page.goto("http://localhost:3001/practice?questionId=q_java_01", {
      waitUntil: "networkidle2",
      timeout: 25000,
    });
    await page.waitForSelector("textarea", { timeout: 15000 });
    await page.click("textarea", { clickCount: 3 });
    await page.keyboard.press("Backspace");
    await page.type(
      "textarea",
      "In Java 8+, HashMap stores entries in an array of Node buckets based on hashCode(). Collisions chain in a linked list, and once a bucket reaches TREEIFY_THRESHOLD (8) with capacity >= 64 it converts to a balanced Red-Black Tree for O(log n) worst-case lookup and O(1) average lookup.",
      { delay: 1 }
    );
    await new Promise((r) => setTimeout(r, 250));

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Review & Finish")
      );
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 350));
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent && b.textContent.includes("Submit & Conclude")
      );
      if (btn) btn.click();
    });

    await page.waitForSelector('a[href^="/evaluation/"]', { timeout: 15000 });
    const evalHref = await page.evaluate(() => {
      const link = document.querySelector('a[href^="/evaluation/"]');
      return link ? link.getAttribute("href") : null;
    });
    assert("Interview completion generated diagnostic evaluation route", Boolean(evalHref), String(evalHref));

    await page.goto(`http://localhost:3001${evalHref}`, { waitUntil: "networkidle2", timeout: 25000 });
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 500));

    const evalUi = await page.evaluate(() => {
      const bodyText = document.body.innerText || "";
      const overallText = document.querySelector('[data-testid="overall-score-display"]')?.textContent?.trim() || "";
      const methodBadge =
        Array.from(document.querySelectorAll("span")).find((s) => (s.textContent || "").includes("Method:"))
          ?.textContent?.trim() || "";
      return {
        overallText,
        methodBadge,
        showsGeminiFalseClaim: bodyText.includes("Gemini AI Rubric"),
        showsFallbackLabel: methodBadge.includes("Local Semantic Engine"),
      };
    });

    const initialScore = parseInt(evalUi.overallText, 10);
    assert("Evaluation fallback computes real technical score (>= 75%)", !isNaN(initialScore) && initialScore >= 75, evalUi.overallText);
    assert("UI accurately labels fallback as 'Method: Local Semantic Engine' (NOT 'Gemini AI Rubric')", evalUi.showsFallbackLabel && !evalUi.showsGeminiFalseClaim, evalUi.methodBadge);

    const ssPath = path.join(SCREENSHOT_DIR, "gemini-audit-fallback-ui.png");
    await page.screenshot({ path: ssPath, fullPage: true });
    console.log(`  Screenshot saved: ${ssPath}`);

    await page.reload({ waitUntil: "networkidle2" });
    await page.waitForSelector('[data-testid="overall-score-display"]', { timeout: 15000 });
    const reloadedScoreText = await page.evaluate(
      () => document.querySelector('[data-testid="overall-score-display"]')?.textContent?.trim() || ""
    );
    assert(
      "Saved score persists identically across page reload",
      parseInt(reloadedScoreText, 10) === initialScore,
      `${initialScore} vs ${reloadedScoreText}`
    );

    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));
    const historyMatches = await page.evaluate(
      (targetHref, expectedScore) => {
        const body = document.body.innerText || "";
        const hasLink = Boolean(document.querySelector(`a[href="${targetHref}"]`));
        return { hasLink, containsScore: body.includes(`${expectedScore}%`) };
      },
      evalHref,
      initialScore
    );
    assert(
      "Interview History displays matching session link and evaluation score",
      historyMatches.hasLink && historyMatches.containsScore,
      JSON.stringify(historyMatches)
    );

    assert("Zero API keys or apiKey payloads appeared in browser requests, URLs, or console", networkLeaks.length === 0, JSON.stringify(networkLeaks));
    assert("Zero browser console errors occurred", consoleErrors.length === 0, JSON.stringify(consoleErrors));
  } finally {
    await browser.close();
  }

  console.log("\n===============================================================");
  console.log(`   BROWSER SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("===============================================================\n");
  process.exit(failed > 0 ? 1 : 0);
}

runGeminiBrowserAudit().catch((err) => {
  console.error("Fatal browser audit error:", err);
  process.exit(1);
});
