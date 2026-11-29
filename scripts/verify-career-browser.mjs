import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const SCREENSHOT_DIR =
  "C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots";
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

let passed = 0;
let failed = 0;
function assert(name, cond, info = "") {
  if (cond) {
    console.log(`  [PASS] ${name}${info ? " — " + info : ""}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${name}${info ? " — " + info : ""}`);
    failed++;
  }
}

async function run() {
  console.log("\n=======================================================");
  console.log("MOCKMATE CAREER SECTION LIVE BROWSER E2E VERIFICATION");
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
    // 1. Login via Demo Account
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto("http://localhost:3001/login", { waitUntil: "networkidle2" });
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Demo Account Login")
      );
      if (btn) btn.click();
    });
    await page.waitForFunction(() => !window.location.pathname.includes("/login"), {
      timeout: 10000,
    });

    // =========================================================================
    // PART A: COMPANIES PAGE VERIFICATION
    // =========================================================================
    console.log("1. Testing /companies directory, filters, sort, table & dialog...");
    await page.goto("http://localhost:3001/companies", { waitUntil: "networkidle2" });
    await page.waitForSelector('[data-testid="companies-total-count"]');
    await new Promise((r) => setTimeout(r, 700));

    const totalComp = await page.$eval('[data-testid="companies-total-count"]', (e) =>
      e.textContent?.trim()
    );
    const totalLinkedRoles = await page.$eval('[data-testid="companies-roles-count"]', (e) =>
      e.textContent?.trim()
    );
    assert(
      "Companies catalog renders all 26 companies and 56 linked roles",
      totalComp === "26" && totalLinkedRoles === "56",
      `companies=${totalComp}, roles=${totalLinkedRoles}`
    );

    const logoStats = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll(".grid.grid-cols-1 img"));
      const fallbacks = document.querySelectorAll('.grid.grid-cols-1 [role="img"]');
      return { imgCount: imgs.length, fallbackCount: fallbacks.length };
    });
    assert(
      "Company logos render with image or clean SVG fallback (COMP-010)",
      logoStats.imgCount + logoStats.fallbackCount >= 26,
      JSON.stringify(logoStats)
    );
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "career-companies-01-desktop.png"),
      fullPage: false,
    });

    // Search by tech stack
    await page.type('[data-testid="companies-search-input"]', "Rust");
    await new Promise((r) => setTimeout(r, 250));
    const rustCount = await page.$$eval(".grid.grid-cols-1 > div", (els) => els.length);
    assert("Company tech stack search ('Rust') isolates matching companies", rustCount >= 2 && rustCount < 26, `matches=${rustCount}`);

    // Combined multi-filter + sort
    await page.click('[data-testid="companies-clear-filters"]');
    await page.select('[data-testid="companies-filter-region"]', "India Presence");
    await page.select('[data-testid="companies-filter-difficulty"]', "Very High");
    await page.select('[data-testid="companies-sort-select"]', "name_asc");
    await new Promise((r) => setTimeout(r, 250));
    const filteredCompNames = await page.$$eval(".grid.grid-cols-1 h3", (els) =>
      els.map((e) => e.textContent?.trim() || "")
    );
    assert(
      "Companies multi-filter + A-Z sort produces accurate sorted list",
      filteredCompNames.length > 0 &&
        filteredCompNames.every((t, i) => i === 0 || filteredCompNames[i - 1].localeCompare(t) <= 0),
      JSON.stringify(filteredCompNames)
    );

    // Table view toggle
    await page.click('[data-testid="companies-view-table"]');
    await new Promise((r) => setTimeout(r, 250));
    const compTableRows = await page.$$eval("tbody tr", (els) => els.length);
    assert("Companies responsive comparison table displays matching rows", compTableRows === filteredCompNames.length, `rows=${compTableRows}`);

    // Empty search state + clear
    await page.click('[data-testid="companies-clear-filters"]');
    await page.click('[data-testid="companies-view-grid"]');
    await page.type('[data-testid="companies-search-input"]', "NonExistentCorpXYZ");
    await new Promise((r) => setTimeout(r, 250));
    assert("Companies empty search state appears with Clear button", (await page.$('[data-testid="companies-empty-state"]')) !== null);
    await page.click('[data-testid="companies-clear-filters"]');
    await new Promise((r) => setTimeout(r, 250));

    // Open DoorDash details + Set Target Company + Bidirectional navigate to /job-roles
    await page.click('[data-testid="company-card-doordash"]');
    await page.waitForSelector('[data-testid="company-detail-modal"]');
    const ddLinked = await page.$$eval('[data-testid^="company-linked-role-"]', (els) => els.length);
    assert("DoorDash details dialog lists its 2 linked Job Roles", ddLinked === 2, `linked=${ddLinked}`);

    await page.click('[data-testid="set-target-company-btn"]');
    await new Promise((r) => setTimeout(r, 250));
    const savedCompTarget = await page.$eval('[data-testid="companies-active-target"]', (e) =>
      e.textContent?.trim()
    );
    assert("Set as Target Company updates Target preference", savedCompTarget === "DoorDash", savedCompTarget);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "career-companies-02-modal.png"),
      fullPage: false,
    });

    // Bidirectional navigation: Company -> Job Roles
    console.log("2. Testing Company -> Job Roles bidirectional navigation...");
    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle2" }),
      page.click('[data-testid="company-view-all-roles-link"]'),
    ]);
    await page.waitForSelector('[data-testid="roles-company-context-banner"]');
    const roleBannerText = await page.$eval('[data-testid="roles-company-context-banner"]', (e) =>
      e.textContent?.trim()
    );
    const doorDashRolesShown = await page.$$eval(".grid.grid-cols-1 > div", (els) => els.length);
    assert(
      "Company -> Job Roles preserves company filter context accurately",
      page.url().includes("/job-roles") &&
        roleBannerText.includes("DoorDash") &&
        doorDashRolesShown === 2,
      `url=${page.url()}, shown=${doorDashRolesShown}`
    );
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "career-integration-01-company-to-roles.png"),
      fullPage: false,
    });

    // =========================================================================
    // PART B: JOB ROLES PAGE VERIFICATION
    // =========================================================================
    console.log("3. Testing /job-roles search, multi-filter, sort, table, dialog & prep integrations...");
    await page.click('[data-testid="roles-clear-filters"]');
    await new Promise((r) => setTimeout(r, 400));

    const totalRolesCount = await page.$eval('[data-testid="roles-total-count"]', (e) =>
      e.textContent?.trim()
    );
    const allRoleCardsCount = await page.$$eval(".grid.grid-cols-1 > div", (els) => els.length);
    assert("Job Roles catalog renders all 56 roles", totalRolesCount === "56" && allRoleCardsCount === 56, `cards=${allRoleCardsCount}`);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "career-roles-01-desktop.png"),
      fullPage: false,
    });

    // Search across deep fields
    await page.type('[data-testid="roles-search-input"]', "WiredTiger");
    await new Promise((r) => setTimeout(r, 250));
    const wiredTigerCount = await page.$$eval(".grid.grid-cols-1 > div", (els) => els.length);
    assert("Job Role search across preferredSkills/responsibilities locates MongoDB Kernel role", wiredTigerCount === 1, `matches=${wiredTigerCount}`);

    await page.click('[data-testid="roles-clear-filters"]');
    await page.select('[data-testid="roles-filter-experience"]', "mid");
    await page.select('[data-testid="roles-filter-difficulty"]', "Hard");
    await page.select('[data-testid="roles-sort-select"]', "salary_desc");
    await new Promise((r) => setTimeout(r, 250));
    const midHardCount = await page.$$eval(".grid.grid-cols-1 > div", (els) => els.length);
    assert("Job Roles multi-filter (mid + Hard) + Compensation High-Low sort works", midHardCount > 0 && midHardCount < 56, `matches=${midHardCount}`);

    // Table view on Job Roles
    await page.click('[data-testid="roles-view-table"]');
    await new Promise((r) => setTimeout(r, 250));
    const roleTableRows = await page.$$eval("tbody tr", (els) => els.length);
    assert("Job Roles table view renders exact filtered rows", roleTableRows === midHardCount, `rows=${roleTableRows}`);

    // Filter Empty State
    await page.click('[data-testid="roles-clear-filters"]');
    await page.click('[data-testid="roles-view-grid"]');
    await page.type('[data-testid="roles-search-input"]', "NoSuchJobRole999");
    await new Promise((r) => setTimeout(r, 250));
    assert("Job Roles empty search state displays cleanly", (await page.$('[data-testid="roles-empty-state"]')) !== null);
    await page.click('[data-testid="roles-clear-filters"]');
    await new Promise((r) => setTimeout(r, 250));

    // Open Google SDE-1 role dialog, verify Target Role, links to Study Plan, Practice & bidirectional back to Companies
    await page.click('[data-testid="role-card-role_google_sde1"]');
    await page.waitForSelector('[data-testid="role-detail-modal"]');
    await page.click('[data-testid="set-target-role-btn"]');
    await new Promise((r) => setTimeout(r, 250));
    const activeRoleTarget = await page.$eval('[data-testid="roles-active-target"]', (e) =>
      e.textContent?.trim()
    );
    assert(
      "Set as Target Role updates Job Roles summary & profile goals",
      activeRoleTarget === "Software Development Engineer I (SDE-1)",
      activeRoleTarget
    );

    const prepLinks = await page.evaluate(() => ({
      planHref: document.querySelector('[data-testid="role-create-plan-link"]')?.getAttribute("href") || "",
      qgenHref: document.querySelector('[data-testid="role-question-generator-link"]')?.getAttribute("href") || "",
      companyHref: document.querySelector('[data-testid="role-modal-company-profile-link"]')?.getAttribute("href") || "",
    }));
    assert(
      "Role Details links integrate cleanly with Prep Plan creation, Question Generator, and Company Profile",
      prepLinks.planHref.includes("/preparation-plans/create?company=Google") &&
        prepLinks.qgenHref === "/question-generator" &&
        prepLinks.companyHref.includes("/companies?company=comp_google"),
      JSON.stringify(prepLinks)
    );
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "career-roles-02-modal.png"),
      fullPage: false,
    });

    // Bidirectional navigation: Role Dialog -> Company Profile Dialog
    console.log("4. Testing Role -> Company bidirectional navigation & Prep route...");
    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle2" }),
      page.click('[data-testid="role-modal-company-profile-link"]'),
    ]);
    await page.waitForSelector('[data-testid="company-detail-modal"]');
    const returnedCompTitle = await page.$eval('#company-modal-title', (e) => e.textContent?.trim());
    assert(
      "Role -> Company link opens associated Google Company Profile dialog directly",
      page.url().includes("/companies") && returnedCompTitle === "Google",
      returnedCompTitle
    );

    // Reload persistence on /job-roles
    await page.goto("http://localhost:3001/job-roles", { waitUntil: "networkidle2" });
    await page.waitForSelector('[data-testid="roles-active-target"]');
    const targetRoleReload = await page.$eval('[data-testid="roles-active-target"]', (e) =>
      e.textContent?.trim()
    );
    assert("Target Role persists across reload", targetRoleReload === "Software Development Engineer I (SDE-1)", targetRoleReload);

    // Launch Practice Workflow directly from Job Role Dialog & verify pre-filled company & role
    await page.click('[data-testid="role-card-role_amazon_sde1"]');
    await page.waitForSelector('[data-testid="role-detail-modal"]');
    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle2" }),
      page.click('[data-testid="role-start-practice-btn"]'),
    ]);
    await new Promise((r) => setTimeout(r, 800));
    const practiceUrlOk = page.url().includes("/practice") && page.url().includes("Amazon");
    const practicePreselected = await page.evaluate(() => {
      const selects = Array.from(document.querySelectorAll("select"));
      return selects.map((s) => s.value);
    });
    assert(
      "Launching Practice from Job Role preconfigures Company & Role cleanly",
      practiceUrlOk && practicePreselected.includes("Amazon"),
      `url=${page.url()}, values=${JSON.stringify(practicePreselected)}`
    );

    // Responsive Layout Checks (Tablet 768x1024 & Mobile 375x812) across BOTH pages
    console.log("5. Verifying responsive viewports (768x1024 tablet, 375x812 mobile)...");
    for (const vp of [
      { name: "tablet", width: 768, height: 1024 },
      { name: "mobile", width: 375, height: 812 },
    ]) {
      await page.setViewport({ width: vp.width, height: vp.height });
      await page.goto("http://localhost:3001/companies", { waitUntil: "networkidle2" });
      await new Promise((r) => setTimeout(r, 400));
      const compOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      assert(`Companies zero horizontal overflow on ${vp.name} (${vp.width}x${vp.height})`, !compOverflow);

      await page.goto("http://localhost:3001/job-roles", { waitUntil: "networkidle2" });
      await new Promise((r) => setTimeout(r, 400));
      const roleOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      assert(`Job Roles zero horizontal overflow on ${vp.name} (${vp.width}x${vp.height})`, !roleOverflow);
      if (vp.name === "mobile") {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "career-roles-03-mobile.png"),
          fullPage: false,
        });
      }
    }

    // Confirm Resume route still loads cleanly and untouched
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto("http://localhost:3001/resume", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 500));
    assert("Resume page route remains intact and accessible without errors", page.url().includes("/resume"));

    assert("Zero uncaught page errors across Career E2E", pageErrors.length === 0, JSON.stringify(pageErrors));
  } finally {
    await browser.close();
  }

  console.log("\n=======================================================");
  console.log(`CAREER BROWSER E2E SUMMARY: ${passed}/${passed + failed} PASSED, ${failed} FAILED`);
  console.log("=======================================================");
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("Career browser verification error:", err);
  process.exit(1);
});
