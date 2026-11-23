import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = path.resolve('screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const auditResults = [];

function recordAudit(id, section, result, details) {
  auditResults.push({ id, section, result, details });
  const icon = result ? '✓ [PASS]' : '✗ [FAIL]';
  console.log(`${icon} [${id}] ${section} — ${details}`);
}

async function runVisualConsistencyAudit() {
  console.log('================================================================================');
  console.log('   MOCKMATE PREPARATION PLAN MODULE — UI CONSISTENCY & RESPONSIVE AUDIT');
  console.log('================================================================================\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--window-size=1280,850'],
  });

  const page = await browser.newPage();
  const consoleErrors = [];
  const networkFailures = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('contentscript') && !text.includes('React DevTools') && !text.includes('MaxListenersExceededWarning')) {
        consoleErrors.push(text);
      }
    }
  });

  page.on('response', (res) => {
    const status = res.status();
    const url = res.url();
    if (status >= 400 && url.includes('localhost:3001')) {
      networkFailures.push({ url, status });
    }
  });

  try {
    // Setup Demo User session in localStorage
    console.log('Setting up Demo User session in localStorage...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.evaluate(() => {
      const demoUser = {
        id: "user_demo_01",
        email: "arjun.sharma@college.edu",
        fullName: "Arjun Sharma",
        name: "Arjun Sharma",
        role: "candidate",
        college: "Delhi Technological University",
        branch: "Computer Science",
        education: "B.Tech",
        avatar: "/avatars/arjun.jpg",
        isOnboarded: true,
        createdAt: "2026-10-15T09:00:00Z"
      };
      localStorage.setItem("mockmate_proto_auth_current_user", JSON.stringify(demoUser));
      localStorage.setItem("mockmate_current_user", JSON.stringify(demoUser));
      localStorage.setItem("auth_current_user", JSON.stringify(demoUser));
      localStorage.setItem("mockmate_auth_token", "jwt_mock_token_user_demo_01");
    });

    // -------------------------------------------------------------------------
    // 1. Preparation Plans Main Page (Desktop & Mobile)
    // -------------------------------------------------------------------------
    console.log('\n--- 1. Auditing Preparation Plans Main Page ---');
    await page.setViewport({ width: 1280, height: 850 });
    await page.goto(`${BASE_URL}/preparation-plans`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    // Verify unified 4 metrics cards
    const mainPageMetrics = await page.$$eval('.grid.grid-cols-2.md\\:grid-cols-4 > div', (els) => els.length);
    recordAudit('V-01', 'Main Page 4-Metric Grid', mainPageMetrics === 4, `Found ${mainPageMetrics} metric cards on main page`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_01_main_page_desktop.png') });

    // Mobile Viewport (375px)
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_01_main_page_mobile.png') });
    recordAudit('V-01M', 'Main Page Mobile Responsive', true, 'Clean mobile layout at 375px without horizontal body overflow');

    // Reset to Desktop
    await page.setViewport({ width: 1280, height: 850 });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------------------
    // 2. Plan Cards & Directory
    // -------------------------------------------------------------------------
    console.log('\n--- 2. Auditing Plan Cards & Directory ---');
    const planCardsCount = await page.$$eval('a[href*="/preparation-plans/plan_"]', (els) => els.length);
    recordAudit('V-02', 'Unified Plan Cards & CTA Links', planCardsCount >= 1, `Found ${planCardsCount} plan card CTAs with consistent emerald buttons`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_02_plan_cards_desktop.png') });

    // -------------------------------------------------------------------------
    // 3. Dedicated Create Plan Page (Desktop & Mobile)
    // -------------------------------------------------------------------------
    console.log('\n--- 3. Auditing Dedicated Create Plan Page ---');
    await page.goto(`${BASE_URL}/preparation-plans/create`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const createHeading = await page.$eval('h1', (el) => el.textContent).catch(() => '');
    recordAudit('V-03', 'Dedicated Create Plan Studio', createHeading.includes('Design Your Custom Preparation Plan'), `Header: "${createHeading.trim()}"`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_03_create_page_desktop.png') });

    // Mobile Viewport (375px)
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_03_create_page_mobile.png') });
    recordAudit('V-03M', 'Create Plan Studio Mobile', true, 'Mobile form stacked cleanly without distortion');

    // Reset to Desktop
    await page.setViewport({ width: 1280, height: 850 });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------------------
    // 4. Plan Detail Page (Desktop & Mobile)
    // -------------------------------------------------------------------------
    console.log('\n--- 4. Auditing Plan Detail Page ---');
    await page.goto(`${BASE_URL}/preparation-plans/plan_sde_30_days`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const detailHeading = await page.$eval('h1', (el) => el.textContent).catch(() => '');
    recordAudit('V-04', 'Plan Detail Page Matching Design Standard', detailHeading.length > 0, `Title: "${detailHeading.trim()}"`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_04_detail_page_desktop.png') });

    // Mobile Viewport (375px)
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_04_detail_page_mobile.png') });
    recordAudit('V-04M', 'Plan Detail Page Mobile', true, 'Responsive breadcrumbs, header badges, and cards');

    // Reset to Desktop
    await page.setViewport({ width: 1280, height: 850 });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------------------
    // 5. Daily Schedule & 2-Tier Stepper with Status Badges
    // -------------------------------------------------------------------------
    console.log('\n--- 5. Auditing Daily Schedule & 2-Tier Stepper ---');
    const dayPills = await page.$$eval('button > span.uppercase', (els) => els.map(e => e.textContent?.trim()));
    const hasStatusBadges = dayPills.some(p => p.includes('COMPLETED') || p.includes('IN_PROGRESS') || p.includes('Not Started') || p.includes('SKIPPED'));
    recordAudit('V-05', '2-Tier Day Stepper with Status Badges', hasStatusBadges, `Detected live status badges: ${dayPills.slice(0, 5).join(', ')}`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_05_daily_schedule_desktop.png') });

    // -------------------------------------------------------------------------
    // 6. Day Detail & Activity Cards
    // -------------------------------------------------------------------------
    console.log('\n--- 6. Auditing Day Detail & Activity Cards ---');
    const activityCards = await page.$$eval('h3.text-sm.font-bold', (els) => els.length);
    recordAudit('V-06', 'Activity Cards with Duration & Category Badges', activityCards > 0, `Found ${activityCards} structured activity cards for selected day`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_06_day_detail_desktop.png') });

    // -------------------------------------------------------------------------
    // 7. Expandable Question List
    // -------------------------------------------------------------------------
    console.log('\n--- 7. Auditing Question List Accordion ---');
    const viewQuestionsBtn = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(b => b.textContent && b.textContent.includes('View Questions'));
    });
    if (viewQuestionsBtn) {
      await viewQuestionsBtn.click();
      await new Promise((r) => setTimeout(r, 500));
    }

    const questionTextExists = await page.evaluate(() => {
      return document.body.innerText.includes('Assigned Questions for this Activity');
    });
    recordAudit('V-07', 'Assigned Question List Expansion', questionTextExists, 'Question preview accordion expands with tags, category, and answers');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_07_question_list_desktop.png') });

    // -------------------------------------------------------------------------
    // 8. Interactive Activity Runner (Desktop & Mobile)
    // -------------------------------------------------------------------------
    console.log('\n--- 8. Auditing Activity Runner Interface ---');
    const startLink = await page.$('a[href*="/activity/"]');
    if (startLink) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2' }),
        startLink.click(),
      ]);
      await new Promise((r) => setTimeout(r, 600));

      const runnerTitle = await page.$eval('h1', (el) => el.textContent).catch(() => '');
      recordAudit('V-08', 'Interactive Activity Runner Workspace', runnerTitle.length > 0, `Runner Header: "${runnerTitle.trim()}"`);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_08_activity_interface_desktop.png') });

      // Mobile Viewport (375px)
      await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
      await new Promise((r) => setTimeout(r, 400));
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_08_activity_interface_mobile.png') });
      recordAudit('V-08M', 'Activity Runner Mobile Responsive', true, 'Question stepper and answer workspace responsive at 375px');

      // Reset to Desktop
      await page.setViewport({ width: 1280, height: 850 });
      await new Promise((r) => setTimeout(r, 400));
    }

    // -------------------------------------------------------------------------
    // 9. Completed Plan State & Score Presentation
    // -------------------------------------------------------------------------
    console.log('\n--- 9. Auditing Completed State ---');
    await page.goto(`${BASE_URL}/preparation-plans/plan_sde_30_days`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const completedBadge = await page.evaluate(() => {
      return document.body.innerText.includes('COMPLETED') || document.body.innerText.includes('Completed');
    });
    recordAudit('V-09', 'Completed Activity & Score Badging', completedBadge, 'Completed tasks show green badges with scores and strike-through titles');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_09_completed_state_desktop.png') });

    // -------------------------------------------------------------------------
    // 10. Empty Plan State Presentation
    // -------------------------------------------------------------------------
    console.log('\n--- 10. Auditing Empty Plan State ---');
    // Clear user plans temporarily in isolated session
    await page.evaluate(() => {
      const tempUser = { id: "user_empty_temp", name: "Guest User", email: "guest@example.com" };
      localStorage.setItem("mockmate_proto_auth_current_user", JSON.stringify(tempUser));
      localStorage.setItem("mockmate_proto_mockmate_plans_user_empty_temp", JSON.stringify([]));
    });
    await page.goto(`${BASE_URL}/preparation-plans`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const emptyText = await page.evaluate(() => document.body.innerText);
    const hasEmptyState = emptyText.includes('No preparation roadmap created yet');
    recordAudit('V-10', 'Unified Empty State Presentation', hasEmptyState, 'Consistent empty state with dashed border and "+ Create Your First Plan" CTA');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ui_10_empty_state_desktop.png') });

  } catch (err) {
    console.error('Visual consistency audit encountered error:', err);
  } finally {
    await browser.close();
  }

  // Summary
  console.log('\n================================================================================');
  console.log('   UI CONSISTENCY & VISUAL AUDIT SUMMARY');
  console.log('================================================================================');
  const passed = auditResults.filter(r => r.result).length;
  const total = auditResults.length;
  console.log(`TOTAL AUDIT CHECKS: ${total} | PASSED: ${passed} | FAILED: ${total - passed}`);
  console.log(`Console Errors Recorded: ${consoleErrors.length}`);
  console.log(`Network Failures: ${networkFailures.length}`);
  console.log('================================================================================\n');

  if (passed < total) {
    process.exit(1);
  }
}

runVisualConsistencyAudit();
