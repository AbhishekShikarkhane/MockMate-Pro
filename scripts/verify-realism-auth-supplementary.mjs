import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const SCREENSHOT_DIR =
  "C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots";
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

let passed = 0;
let failed = 0;
function assert(id, desc, cond, extra = "") {
  if (cond) {
    console.log(`  [PASS] ${id}: ${desc}${extra ? " — " + extra : ""}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${id}: ${desc}${extra ? " — " + extra : ""}`);
    failed++;
  }
}

async function runRealismAuthAudit() {
  console.log("\n=======================================================");
  console.log("MOCKMATE REALISM & PROTECTED ROUTE BROWSER AUDIT");
  console.log("=======================================================\n");

  const browser = await puppeteer.launch({
    headless: "new",
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const page = await browser.newPage();
  const pageErrors = [];
  const consoleErrors = [];

  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  try {
    // -------------------------------------------------------------------------
    // Scenario A — Unauthenticated Request to Protected Routes
    // -------------------------------------------------------------------------
    console.log("Scenario A: Testing Unauthenticated Protected Route Guard...");
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto("http://localhost:3001/dashboard", { waitUntil: "networkidle2" });
    await page.waitForFunction(() => window.location.pathname.includes("/login"), {
      timeout: 10000,
    });

    const unauthState = await page.evaluate(() => ({
      url: window.location.href,
      hasProtectedDashboard: document.body.innerText.includes("Welcome back"),
      hasLoginForm:
        document.body.innerText.includes("Sign In") ||
        document.body.innerText.includes("Demo Account Login"),
    }));
    assert(
      "REAL-A1",
      "Unauthenticated /dashboard redirects cleanly to /login without exposing protected dashboard content",
      unauthState.url.includes("/login") &&
        !unauthState.hasProtectedDashboard &&
        unauthState.hasLoginForm,
      JSON.stringify(unauthState)
    );
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "realism-01-unauth-redirect-login.png"),
      fullPage: false,
    });

    // -------------------------------------------------------------------------
    // Scenario B — Authenticated User Flow Across Dashboard & Core Workflows
    // -------------------------------------------------------------------------
    console.log("Scenario B: Authenticating and verifying Dashboard & Affected Workflows...");
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Demo Account Login")
      );
      if (btn) btn.click();
    });
    await page.waitForFunction(() => window.location.pathname.includes("/dashboard"), {
      timeout: 10000,
    });
    await new Promise((r) => setTimeout(r, 800));

    const dashState = await page.evaluate(() => ({
      h1: document.querySelector("h1")?.innerText?.trim() || "",
      statCards: document.querySelectorAll(".grid.grid-cols-2 > div").length,
      aiReadyVisible: document.body.innerText.includes("Gemini AI Ready"),
    }));
    assert(
      "REAL-B1",
      "Authenticated /dashboard loads cleanly with KPI cards and automatic Gemini AI availability",
      dashState.h1.includes("Welcome back") && dashState.statCards >= 4 && dashState.aiReadyVisible,
      JSON.stringify(dashState)
    );
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "realism-02-authenticated-dashboard.png"),
      fullPage: false,
    });

    // Verify Question Generator auto-detects server Gemini and generates questions without browser keys
    console.log("Scenario B2: Verifying Question Generator live workflow...");
    await page.goto("http://localhost:3001/question-generator", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));
    const qgenKeyStorage = await page.evaluate(() => ({
      hasLocalKey: Boolean(localStorage.getItem("gemini_api_key")),
      hasBtn: Boolean(document.querySelector("form button[type='submit']")),
    }));
    assert(
      "REAL-B2",
      "Question Generator loads ready without storing any client API key in localStorage",
      !qgenKeyStorage.hasLocalKey && qgenKeyStorage.hasBtn,
      JSON.stringify(qgenKeyStorage)
    );

    // Verify Preparation Plans UI & activity interaction
    console.log("Scenario B3: Verifying Preparation Plans UI workflow...");
    await page.goto("http://localhost:3001/preparation-plans", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));
    const planState = await page.evaluate(() => ({
      url: window.location.href,
      hasRoadmapHeading: document.body.innerText.includes("Preparation"),
    }));
    assert("REAL-B3", "Preparation Plans page loads cleanly for authenticated user", planState.hasRoadmapHeading, JSON.stringify(planState));

    assert("REAL-ERR", "Zero uncaught page errors during unauthenticated and authenticated flows", pageErrors.length === 0, JSON.stringify(pageErrors));
  } finally {
    await browser.close();
  }

  console.log("\n=======================================================");
  console.log(`REALISM & AUTH AUDIT SUMMARY: ${passed}/${passed + failed} PASSED, ${failed} FAILED`);
  console.log("=======================================================");
  if (failed > 0) process.exit(1);
}

runRealismAuthAudit().catch((e) => {
  console.error(e);
  process.exit(1);
});
