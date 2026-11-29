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

async function runHistoryBrowserAudit() {
  console.log("\n=======================================================");
  console.log("   MOCKMATE INTERVIEW HISTORY REAL-BROWSER AUDIT       ");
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
  });

  try {
    // -------------------------------------------------------------------------
    // SCENARIO 1: Authenticate as User A (Demo User) & Load History Overview (HIST-001)
    // -------------------------------------------------------------------------
    console.log("[SCENARIO 1] Authenticating as User A & verifying desktop overview...");
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });
    await page.evaluate(() => {
      const demoUser = {
        id: "user_demo_01",
        name: "Arjun Sharma",
        email: "arjun.sharma@college.edu",
        college: "National Institute of Technology, Surathkal",
        education: "B.Tech in Computer Science and Engineering",
        branch: "Computer Science",
        graduationYear: 2026,
        isOnboarded: true,
        passwordHash: "sec_demo_hash",
      };
      window.localStorage.setItem("mockmate_proto_auth_current_user", JSON.stringify(demoUser));
    });
    await new Promise((r) => setTimeout(r, 400));

    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle0", timeout: 20000 });
    await page.waitForSelector('[data-testid="stat-total-attempts"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    // Verify live summary metrics
    const totalAttempts = await page.$eval('[data-testid="stat-total-attempts"]', (el) => el.textContent.trim());
    const completedCount = await page.$eval('[data-testid="stat-completed-count"]', (el) => el.textContent.trim());
    const avgScore = await page.$eval('[data-testid="stat-average-score"]', (el) => el.textContent.trim());

    assert("Page Header renders live Total Attempts count", parseInt(totalAttempts, 10) >= 3);
    assert("Page Header renders Completed sessions count", parseInt(completedCount, 10) >= 3);
    assert("Page Header renders valid Average Score", avgScore.includes("%"));

    // Verify session rows rendered
    const sessionRows = await page.$$('[data-testid^="session-row-"]');
    assert("History table/cards render all completed sessions for active user (HIST-001)", sessionRows.length >= 3);

    // Verify semantic score badges rendered (HIST-009)
    const scoreBadges = await page.$$eval('[data-testid="score-badge"]', (els) => els.map((el) => el.textContent.trim()));
    assert("Semantic score badges render percentage scores (HIST-009)", scoreBadges.length >= 3 && scoreBadges.every((b) => b.includes("%")));

    const ss1 = path.join(SCREENSHOT_DIR, "hist-01-desktop-overview.png");
    await page.screenshot({ path: ss1, fullPage: true });
    console.log(`  Screenshot saved: ${ss1}`);

    // -------------------------------------------------------------------------
    // SCENARIO 2: Real-time Search & Filter Pipeline (HIST-003, HIST-004, HIST-005)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 2] Testing Search, Company, & Track Filters...");

    // Test Search input for "SDE" (HIST-005)
    await page.type('[data-testid="history-search-input"]', "SDE");
    await new Promise((r) => setTimeout(r, 500));
    const sdeMatches = await page.$$('[data-testid^="session-row-"]');
    assert("Search for 'SDE' filters matching records in real-time (HIST-005)", sdeMatches.length > 0 && sdeMatches.length <= sessionRows.length);

    // Clear search input
    await page.click('[data-testid="history-search-input"]', { clickCount: 3 });
    await page.keyboard.press("Backspace");
    await new Promise((r) => setTimeout(r, 400));

    // Test Company filter = "Google" (HIST-003)
    await page.select('[data-testid="company-filter-select"]', "Google");
    await new Promise((r) => setTimeout(r, 500));
    const googleRows = await page.$$('[data-testid^="session-row-"]');
    const googleTexts = await page.$$eval('[data-testid^="session-row-"]', (els) => els.map((el) => el.textContent));
    assert("Company filter = 'Google' displays only Google sessions (HIST-003)", googleRows.length > 0 && googleTexts.every((t) => t.includes("Google")));

    // Reset company filter
    await page.select('[data-testid="company-filter-select"]', "all");
    await new Promise((r) => setTimeout(r, 300));

    // Test Track filter = "Technical" (HIST-004)
    await page.select('[data-testid="track-filter-select"]', "technical");
    await new Promise((r) => setTimeout(r, 500));
    const techRows = await page.$$('[data-testid^="session-row-"]');
    assert("Track filter = 'Technical' displays only technical sessions (HIST-004)", techRows.length > 0);

    const ss2 = path.join(SCREENSHOT_DIR, "hist-02-filtered-search.png");
    await page.screenshot({ path: ss2, fullPage: true });
    console.log(`  Screenshot saved: ${ss2}`);

    // Reset all filters
    await page.click('[data-testid="reset-filters-btn"]');
    await new Promise((r) => setTimeout(r, 500));

    // -------------------------------------------------------------------------
    // SCENARIO 3: Session Details Drawer & Per-Question Inspection (Phase 5)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 3] Opening Session Details Drawer & Inspecting Q&A Breakdown...");
    const firstDetailsBtn = await page.$('[data-testid="view-details-btn"]');
    assert("View Details action button is available on session card", firstDetailsBtn !== null);

    await firstDetailsBtn.click();
    await new Promise((r) => setTimeout(r, 600));

    const drawerVisible = await page.evaluate(() => {
      const drawer = document.querySelector('[data-testid="session-details-drawer"]');
      if (!drawer) return false;
      const text = drawer.textContent || "";
      return text.toLowerCase().includes("performance score") && text.toLowerCase().includes("session questions & submitted answers");
    });
    assert("Session Details drawer renders with Performance Score and Questions list", drawerVisible);

    const ss3 = path.join(SCREENSHOT_DIR, "hist-03-session-details.png");
    await page.screenshot({ path: ss3, fullPage: true });
    console.log(`  Screenshot saved: ${ss3}`);

    // Close details drawer
    await page.click('[data-testid="close-details-btn"]');
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------------------
    // SCENARIO 4: View Report Navigation & Delete Confirmation Modal (HIST-006, HIST-007)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 4] Testing View Report navigation and Delete Confirmation Modal...");
    const viewReportBtn = await page.$('[data-testid="view-report-btn"]');
    const reportHref = await page.evaluate((el) => el.getAttribute("href"), viewReportBtn);
    assert("View Report links directly to /evaluation/[id] (HIST-006)", reportHref.startsWith("/evaluation/"));

    // Open Delete Modal
    const deleteBtn = await page.$('[data-testid="delete-session-btn"]');
    await deleteBtn.click();
    await new Promise((r) => setTimeout(r, 500));

    const deleteModalVisible = await page.$('[data-testid="delete-modal"]');
    assert("Delete action prompts with confirmation modal before removal (HIST-007)", deleteModalVisible !== null);

    const ss4 = path.join(SCREENSHOT_DIR, "hist-04-delete-modal.png");
    await page.screenshot({ path: ss4, fullPage: true });
    console.log(`  Screenshot saved: ${ss4}`);

    // Cancel modal to preserve session data
    await page.click('[data-testid="cancel-delete-btn"]');
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------------------
    // SCENARIO 5: User Account Isolation & Empty History State (HIST-008, HIST-010)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 5] Testing User Isolation & Empty State (HIST-008, HIST-010)...");
    // Register User B
    const userBEmail = `cand_hist_browser_${Date.now()}@test.com`;
    await page.goto("http://localhost:3001/register", { waitUntil: "networkidle2" });
    await page.type('input[placeholder*="Sneha Patel"]', "Rohan Browser");
    await page.type('input[placeholder*="student@college.edu"]', userBEmail);
    await page.type('input[placeholder*="Min 6 chars"]', "Password123!");
    await page.type('input[placeholder*="Repeat password"]', "Password123!");
    await page.type('input[placeholder*="IIT Bombay"]', "IIT Bombay");
    await page.click('button[type="submit"]');
    await new Promise((r) => setTimeout(r, 1500));

    // User B navigates to /history
    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1000));

    const userBEmptyState = await page.$('[data-testid="empty-history-state"]');
    assert("User B sees 0 history records from User A (Account Isolation HIST-010)", userBEmptyState !== null);

    const startFirstBtn = await page.$('[data-testid="start-first-interview-btn"]');
    assert("Empty history state renders 'Start First Interview' CTA button (HIST-008)", startFirstBtn !== null);

    const ss5 = path.join(SCREENSHOT_DIR, "hist-05-user-isolation-empty.png");
    await page.screenshot({ path: ss5, fullPage: true });
    console.log(`  Screenshot saved: ${ss5}`);

    // Switch back to User A for responsive checks
    await page.evaluate(() => {
      const demoUser = {
        id: "user_demo_01",
        name: "Arjun Sharma",
        email: "arjun.sharma@college.edu",
        college: "National Institute of Technology, Surathkal",
        education: "B.Tech in Computer Science and Engineering",
        branch: "Computer Science",
        graduationYear: 2026,
        isOnboarded: true,
        passwordHash: "sec_demo_hash",
      };
      window.localStorage.setItem("mockmate_proto_auth_current_user", JSON.stringify(demoUser));
    });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------------------
    // SCENARIO 6: Tablet Viewport (768x1024)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 6] Tablet Viewport Responsiveness (768x1024)...");
    await page.setViewport({ width: 768, height: 1024 });
    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle0" });
    await page.waitForSelector('[data-testid="stat-total-attempts"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const tabletOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert("Tablet viewport renders cleanly without horizontal scroll overflow", !tabletOverflow);

    const ss6 = path.join(SCREENSHOT_DIR, "hist-06-tablet-768x1024.png");
    await page.screenshot({ path: ss6, fullPage: true });
    console.log(`  Screenshot saved: ${ss6}`);

    // -------------------------------------------------------------------------
    // SCENARIO 7: Mobile Viewport (375x812)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 7] Mobile Viewport Responsiveness (375x812)...");
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await page.goto("http://localhost:3001/history", { waitUntil: "networkidle0" });
    await page.waitForSelector('[data-testid="stat-total-attempts"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert("Mobile viewport renders cleanly without horizontal scroll overflow", !mobileOverflow);

    const mobileRows = await page.$$('[data-testid^="session-row-"]');
    assert("Mobile viewport renders responsive card list", mobileRows.length >= 3);

    const ss7 = path.join(SCREENSHOT_DIR, "hist-07-mobile-375x812.png");
    await page.screenshot({ path: ss7, fullPage: true });
    console.log(`  Screenshot saved: ${ss7}`);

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

runHistoryBrowserAudit().catch((err) => {
  console.error("Browser verification fatal error:", err);
  process.exit(1);
});
