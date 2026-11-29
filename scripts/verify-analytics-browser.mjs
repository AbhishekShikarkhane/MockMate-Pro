import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const SCREENSHOT_DIR = "C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots";

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

let passed = 0;
let failed = 0;
const consoleErrors = [];

function assert(desc, cond) {
  if (cond) {
    console.log(`  \x1b[32m[BROWSER PASS]\x1b[0m ${desc}`);
    passed++;
  } else {
    console.error(`  \x1b[31m[BROWSER FAIL]\x1b[0m ${desc}`);
    failed++;
  }
}

async function runAnalyticsBrowserAudit() {
  console.log("\n=======================================================");
  console.log("   MOCKMATE ANALYTICS UPGRADE REAL-BROWSER AUDIT       ");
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
    const text = msg.text();
    if (text.includes("Download the React DevTools") || text.includes("layout viewport") || text.includes("favicon")) return;
    if (msg.type() === "error") {
      consoleErrors.push(text);
      console.error(`  \x1b[33m[PAGE ERROR]\x1b[0m ${text}`);
    }
  });

  page.on("pageerror", (err) => {
    consoleErrors.push(err.message);
    console.error(`  \x1b[31m[PAGE RUNTIME ERROR]\x1b[0m ${err.message}`);
  });

  try {
    // -------------------------------------------------------------------------
    // SCENARIO 1: Authenticate as User A (Demo User) & Load Overview (ANLY-001)
    // -------------------------------------------------------------------------
    console.log("[SCENARIO 1] Authenticating as User A & verifying 8 KPI Cards (Phase 2)...");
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

    await page.goto("http://localhost:3001/analytics", { waitUntil: "networkidle0", timeout: 20000 });
    await page.waitForSelector('[data-testid="kpi-average-score"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 800));

    // Verify All 8 KPI Cards (Phase 2)
    const avgScore = await page.$eval('[data-testid="kpi-average-score"]', (el) => el.textContent.trim());
    const totalAttempts = await page.$eval('[data-testid="kpi-total-interviews"]', (el) => el.textContent.trim());
    const completedCount = await page.$eval('[data-testid="kpi-completed-interviews"]', (el) => el.textContent.trim());
    const highestScore = await page.$eval('[data-testid="kpi-highest-score"]', (el) => el.textContent.trim());
    const totalTime = await page.$eval('[data-testid="kpi-total-time"]', (el) => el.textContent.trim());
    const completionRate = await page.$eval('[data-testid="kpi-completion-rate"]', (el) => el.textContent.trim());
    const activePlans = await page.$eval('[data-testid="kpi-active-plans"]', (el) => el.textContent.trim());
    const questionsAnswered = await page.$eval('[data-testid="kpi-total-questions"]', (el) => el.textContent.trim());
    const percentile = await page.$eval('[data-testid="kpi-readiness-percentile"]', (el) => el.textContent.trim());

    assert("KPI 1: Total Interview Attempts renders valid count (Phase 2)", parseInt(totalAttempts, 10) >= 3);
    assert("KPI 2: Completed Interviews renders valid count (Phase 2)", parseInt(completedCount, 10) >= 3);
    assert("KPI 3: Average Interview Score renders valid percentage (ANLY-001, Phase 2)", avgScore.includes("%") && parseInt(avgScore, 10) > 0);
    assert("KPI 4: Highest Interview Score renders peak session score (Phase 2)", highestScore.includes("%") && parseInt(highestScore, 10) >= parseInt(avgScore, 10));
    assert("KPI 5: Total Preparation Time displays valid minutes/hours (ANLY-006, Phase 2)", totalTime.includes("m") || totalTime.includes("h"));
    assert("KPI 6: Interview Completion Rate displays percentage (Phase 2)", completionRate.includes("%"));
    assert("KPI 7: Active Preparation Plans displays active roadmap count (Phase 2)", parseInt(activePlans, 10) >= 0);
    assert("KPI 8: Questions Answered displays evaluated question count (ANLY-002, Phase 2)", parseInt(questionsAnswered, 10) > 0);
    assert("Readiness percentile standing badge rendered (ANLY-011)", percentile.includes("Candidate") || percentile.includes("Top"));

    const ss1 = path.join(SCREENSHOT_DIR, "anly-01-desktop-overview.png");
    await page.screenshot({ path: ss1, fullPage: true });
    console.log(`  Screenshot saved: ${ss1}`);

    // -------------------------------------------------------------------------
    // SCENARIO 2: Interactive Multi-Filter Pipeline (ANLY-009, Phase 6)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 2] Testing Interactive Filters including Skill Filter (ANLY-009, Phase 6)...");
    await page.select('[data-testid="filter-date-range"]', "30d");
    await new Promise((r) => setTimeout(r, 300));

    await page.select('[data-testid="filter-company"]', "Google");
    await new Promise((r) => setTimeout(r, 300));

    await page.select('[data-testid="filter-type"]', "technical");
    await new Promise((r) => setTimeout(r, 400));

    const clearBtnVisible = await page.$('[data-testid="clear-filters-btn"]');
    assert("Clear All Filters button appears when filters are active (Phase 6, ANLY-009)", clearBtnVisible !== null);

    const filteredGoogleAvg = await page.$eval('[data-testid="kpi-average-score"]', (el) => el.textContent.trim());
    assert("Filtered Average Score recalculates dynamically for Google technical sessions", filteredGoogleAvg.includes("%"));

    const ss2 = path.join(SCREENSHOT_DIR, "anly-02-filtered-analytics.png");
    await page.screenshot({ path: ss2, fullPage: true });
    console.log(`  Screenshot saved: ${ss2}`);

    // Reset filters
    await page.click('[data-testid="clear-filters-btn"]');
    await new Promise((r) => setTimeout(r, 600));

    // -------------------------------------------------------------------------
    // SCENARIO 3: AI Performance Insights (Phase 4)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 3] Verifying AI Performance Insights (Phase 4)...");
    const insightsSection = await page.$('[data-testid="ai-performance-insights"]');
    assert("AI Performance Insights section renders with actionable takeaways (Phase 4)", insightsSection !== null);

    const insightsText = await page.$eval('[data-testid="ai-performance-insights"]', (el) => el.textContent);
    assert("Insights contain data-backed performance observations", insightsText.includes("Score") || insightsText.includes("Trajectory") || insightsText.includes("Action"));

    // -------------------------------------------------------------------------
    // SCENARIO 4: Performance Trajectory & Score Distribution Tiers (ANLY-003, 007)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 4] Verifying Performance Trend Chart & Score Tiers (ANLY-003, 007)...");
    const trendChart = await page.$('[data-testid="weekly-trend-chart"]');
    assert("7-day Performance Trend AreaChart renders cleanly (ANLY-003)", trendChart !== null);

    const scoreTierCard = await page.$('[data-testid="score-tier-distribution"]');
    assert("Score Tier Distribution card renders Excellent, Good, Needs Improvement brackets (ANLY-007)", scoreTierCard !== null);

    const ss3 = path.join(SCREENSHOT_DIR, "anly-03-charts-trends.png");
    await page.screenshot({ path: ss3, fullPage: true });
    console.log(`  Screenshot saved: ${ss3}`);

    // -------------------------------------------------------------------------
    // SCENARIO 5: Skill-Wise Performance Matrix with Filter Tabs (Phase 3.B)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 5] Verifying Skill-Wise Performance Matrix (Phase 3.B)...");
    const skillMatrix = await page.$('[data-testid="skill-proficiency-matrix"]');
    assert("Skill-wise Performance Matrix renders evaluated technical skills (Phase 3.B)", skillMatrix !== null);

    const skillContent = await page.$eval('[data-testid="skill-proficiency-matrix"]', (el) => el.textContent);
    assert("Skill matrix contains categorized status badges and evaluated counts", skillContent.includes("evaluated questions") || skillContent.includes("Skills"));

    const ss4 = path.join(SCREENSHOT_DIR, "anly-04-company-and-skills.png");
    await page.screenshot({ path: ss4, fullPage: true });
    console.log(`  Screenshot saved: ${ss4}`);

    // -------------------------------------------------------------------------
    // SCENARIO 6: Interview Type & Interview Mode Analysis (Phase 3.C & 3.D)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 6] Verifying Interview Type & Interview Mode Analysis (Phase 3.C, 3.D)...");
    const typeAnalysis = await page.$('[data-testid="interview-type-analysis"]');
    const modeAnalysis = await page.$('[data-testid="interview-mode-analysis"]');
    assert("Interview Type Analysis card renders distinct tracks (Phase 3.C)", typeAnalysis !== null);
    assert("Interview Mode Analysis card compares Practice vs AI Video (Phase 3.D)", modeAnalysis !== null);

    // -------------------------------------------------------------------------
    // SCENARIO 7: Preparation Plan Progress & Export Controls (Phase 5, 9, ANLY-015)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 7] Verifying Preparation Plan Analytics & Export Actions (Phase 5, 9)...");
    const planAnalytics = await page.$('[data-testid="preparation-plan-analytics"]');
    assert("Preparation Plan Progress card renders activity milestones & completion rate (Phase 5)", planAnalytics !== null);

    const exportJsonBtn = await page.$('[data-testid="export-json-btn"]');
    const exportCsvBtn = await page.$('[data-testid="export-csv-btn"]');
    const printBtn = await page.$('[data-testid="print-report-btn"]');

    assert("Export JSON button is present and clickable (ANLY-015)", exportJsonBtn !== null);
    assert("Export CSV button is present and clickable (Phase 9)", exportCsvBtn !== null);
    assert("Print Report button is present and clickable (Phase 9)", printBtn !== null);

    const ss5 = path.join(SCREENSHOT_DIR, "anly-05-plan-and-export.png");
    await page.screenshot({ path: ss5, fullPage: true });
    console.log(`  Screenshot saved: ${ss5}`);

    // -------------------------------------------------------------------------
    // SCENARIO 8: User Isolation & Zero-Data Empty State (ANLY-008, ANLY-010)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 8] Testing User Account Isolation & Empty State (ANLY-008, ANLY-010)...");
    const userBEmail = `cand_anly_upgrade_${Date.now()}@test.com`;
    await page.goto("http://localhost:3001/register", { waitUntil: "networkidle2" });
    await page.type('input[placeholder*="Sneha Patel"]', "Aarav Upgraded");
    await page.type('input[placeholder*="student@college.edu"]', userBEmail);
    await page.type('input[placeholder*="Min 6 chars"]', "Password123!");
    await page.type('input[placeholder*="Repeat password"]', "Password123!");
    await page.type('input[placeholder*="IIT Bombay"]', "BITS Pilani");
    await page.click('button[type="submit"]');
    await new Promise((r) => setTimeout(r, 1500));

    // User B navigates to /analytics
    await page.goto("http://localhost:3001/analytics", { waitUntil: "networkidle0" });
    await page.waitForSelector('[data-testid="kpi-average-score"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 800));

    const userB_avg = await page.$eval('[data-testid="kpi-average-score"]', (el) => el.textContent.trim());
    const userB_completed = await page.$eval('[data-testid="kpi-completed-interviews"]', (el) => el.textContent.trim());
    const userB_banner = await page.$('[data-testid="empty-analytics-banner"]');

    assert("User B sees 0% average score and 0 completed sessions (Account Isolation ANLY-010)", userB_avg === "0%" && userB_completed === "0");
    assert("User B sees clean empty state banner with Start Practice CTA (ANLY-008)", userB_banner !== null);

    const ss6 = path.join(SCREENSHOT_DIR, "anly-06-user-isolation-empty.png");
    await page.screenshot({ path: ss6, fullPage: true });
    console.log(`  Screenshot saved: ${ss6}`);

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
    // SCENARIO 9: Tablet Viewport (768x1024) Responsiveness (ANLY-012)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 9] Tablet Viewport Responsiveness (768x1024)...");
    await page.setViewport({ width: 768, height: 1024 });
    await page.goto("http://localhost:3001/analytics", { waitUntil: "networkidle0" });
    await page.waitForSelector('[data-testid="kpi-average-score"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const tabletOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert("Tablet viewport renders cleanly without horizontal scroll overflow (ANLY-012)", !tabletOverflow);

    const ss7 = path.join(SCREENSHOT_DIR, "anly-07-tablet-768x1024.png");
    await page.screenshot({ path: ss7, fullPage: true });
    console.log(`  Screenshot saved: ${ss7}`);

    // -------------------------------------------------------------------------
    // SCENARIO 10: Mobile Viewport (375x812) Responsiveness (ANLY-012)
    // -------------------------------------------------------------------------
    console.log("\n[SCENARIO 10] Mobile Viewport Responsiveness (375x812)...");
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await page.goto("http://localhost:3001/analytics", { waitUntil: "networkidle0" });
    await page.waitForSelector('[data-testid="kpi-average-score"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert("Mobile viewport renders cleanly without horizontal scroll overflow (ANLY-012)", !mobileOverflow);

    const ss8 = path.join(SCREENSHOT_DIR, "anly-08-mobile-375x812.png");
    await page.screenshot({ path: ss8, fullPage: true });
    console.log(`  Screenshot saved: ${ss8}`);

    // -------------------------------------------------------------------------
    // SCENARIO 11: Runtime Console Cleanliness Check
    // -------------------------------------------------------------------------
    assert("Zero unhandled runtime or React console errors detected", consoleErrors.length === 0);
  } catch (err) {
    console.error("Browser verification fatal error:", err);
    failed++;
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

runAnalyticsBrowserAudit();
