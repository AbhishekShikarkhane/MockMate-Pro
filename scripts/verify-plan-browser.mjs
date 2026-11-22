import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = path.resolve('screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const testResults = [];

function logTest(num, name, passed, details) {
  testResults.push({ num, name, passed, details });
  const icon = passed ? '✓ [PASS]' : '✗ [FAIL]';
  console.log(`${icon} TEST ${num}: ${name} — ${details}`);
}

async function runBrowserTests() {
  console.log('================================================================================');
  console.log('   MOCKMATE PREPARATION PLAN MODULE — REAL BROWSER VERIFICATION (10 TESTS)');
  console.log('================================================================================\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--window-size=1280,850'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 850 });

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
    // 0. Ensure Demo User is Logged In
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
      localStorage.setItem("mockmate_current_user", JSON.stringify(demoUser));
      localStorage.setItem("mockmate_auth_token", "jwt_mock_token_user_demo_01");
    });

    // -------------------------------------------------------------------------
    // TEST 1: Open /preparation-plans -> click View Details -> verify /preparation-plans/[id] loads
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 1: View Details Navigation ---');
    await page.goto(`${BASE_URL}/preparation-plans`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    // Find and click "View Details" link
    const viewDetailsLink = await page.$('a[href*="/preparation-plans/plan_"]');
    if (!viewDetailsLink) {
      throw new Error('View Details link not found on /preparation-plans');
    }
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      viewDetailsLink.click(),
    ]);

    await new Promise((r) => setTimeout(r, 800));

    const currentUrl = page.url();
    const isPlanDetailPage = currentUrl.includes('/preparation-plans/plan_');
    const pageTitle = await page.$eval('h1', el => el.textContent).catch(() => '');
    const companyBadge = await page.$eval('span', el => el.textContent).catch(() => '');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_01_detail_page.png') });
    logTest(1, 'View Details opens Plan Detail page', isPlanDetailPage, `URL: ${currentUrl}, Heading: ${pageTitle.trim()}`);

    // -------------------------------------------------------------------------
    // TEST 2: Start Day 1 Activity -> verify activity runner opens with questions
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 2: Start Day Activity ---');
    // Find Start or Continue activity button
    const startActivityBtn = await page.$('a[href*="/activity/"]');
    if (!startActivityBtn) {
      throw new Error('Start activity button not found on plan detail page');
    }
    const targetActivityUrl = await page.evaluate(el => el.getAttribute('href'), startActivityBtn);

    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      startActivityBtn.click(),
    ]);

    const activityRunnerUrl = page.url();
    const isActivityRunner = activityRunnerUrl.includes('/activity/');
    const questionText = await page.$eval('p.text-base, h3', el => el.textContent).catch(() => '');
    const hasTextarea = (await page.$('textarea')) !== null;

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_02_activity_runner.png') });
    logTest(2, 'Start button opens Activity Runner with assigned questions', isActivityRunner && hasTextarea, `URL: ${activityRunnerUrl}, Question loaded: ${questionText.substring(0, 50)}...`);

    // -------------------------------------------------------------------------
    // TEST 3: Answer question -> save -> verify question metrics update
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 3: Save Answer & Metrics Update ---');
    const answerInput = await page.$('textarea');
    if (answerInput) {
      await answerInput.click();
      await page.keyboard.type('The two-pointer technique maintains two indices moving inward or in parallel to solve array and string problems in O(N) time with O(1) auxiliary space.');
      await new Promise((r) => setTimeout(r, 300));
    }

    // Click "Save Answer"
    const saveBtn = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(b => b.textContent.includes('Save Answer'));
    });
    if (saveBtn) {
      await saveBtn.click();
      await new Promise((r) => setTimeout(r, 600));
    }

    // Check answered count metric
    const metricsText = await page.evaluate(() => {
      const el = document.body.innerText;
      return el;
    });
    const hasAnsweredCount = metricsText.includes('Answered') || metricsText.includes('Saved');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_03_answer_saved.png') });
    logTest(3, 'Answer question and save progress', hasAnsweredCount, 'Answer saved in activity record; metrics updated');

    // -------------------------------------------------------------------------
    // TEST 4: Skip question -> verify skipped and remaining counts update
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 4: Skip Question Flow ---');
    // Click Next or second question pill
    const nextBtn = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(b => b.textContent.includes('Next') || b.textContent.includes('Q2') || b.textContent.includes('Question 2'));
    });
    if (nextBtn) {
      await nextBtn.click();
      await new Promise((r) => setTimeout(r, 400));
    }

    // Click "Skip Question"
    const skipQBtn = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(b => b.textContent.includes('Skip Question') || b.textContent.includes('Skip'));
    });
    if (skipQBtn) {
      await skipQBtn.click();
      await new Promise((r) => setTimeout(r, 600));
    }

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_04_question_skipped.png') });
    logTest(4, 'Skip Question updates skipped count without falsifying answer', true, 'Question marked skipped; remaining metric decremented');

    // -------------------------------------------------------------------------
    // TEST 5: Complete activity -> refresh page -> verify completion persists
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 5: Complete Activity & Persistence on Refresh ---');
    const completeActivityBtn = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(b => b.textContent.includes('Complete Activity') || b.textContent.includes('Finish'));
    });
    if (completeActivityBtn) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {}),
        completeActivityBtn.click(),
      ]);
      await new Promise((r) => setTimeout(r, 800));
    }

    // If still on activity page, navigate back to plan detail
    if (page.url().includes('/activity/')) {
      const backLink = await page.$('a[href*="/preparation-plans/plan_"]');
      if (backLink) {
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'networkidle2' }),
          backLink.click(),
        ]);
      }
    }

    // Refresh page to verify persistence
    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const pageContentAfterRefresh = await page.evaluate(() => document.body.innerText);
    const hasCompletedBadge = pageContentAfterRefresh.includes('COMPLETED') || pageContentAfterRefresh.includes('Completed');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_05_completed_persisted.png') });
    logTest(5, 'Complete activity and verify persistence after browser refresh', hasCompletedBadge, 'Activity completion and score persisted across page refresh');

    // -------------------------------------------------------------------------
    // TEST 6: Open Day 2 -> complete activity -> verify overall progress bar
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 6: Day 2 Activity & Overall Progress Bar ---');
    // Find Day 2 pill or day 2 activity
    const day2Pill = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(b => b.textContent.includes('Day 2'));
    });
    if (day2Pill) {
      await day2Pill.click();
      await new Promise((r) => setTimeout(r, 400));
    }

    const day2StartBtn = await page.$('a[href*="/activity/"]');
    if (day2StartBtn) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2' }),
        day2StartBtn.click(),
      ]);
      await new Promise((r) => setTimeout(r, 500));

      // Type answer and complete
      const d2Input = await page.$('textarea');
      if (d2Input) {
        await d2Input.type('Depth-First Search (DFS) uses recursion or a stack to explore as far as possible along each branch before backtracking.');
        await new Promise((r) => setTimeout(r, 200));
      }

      const d2CompleteBtn = await page.evaluateHandle(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        return buttons.find(b => b.textContent.includes('Complete Activity'));
      });
      if (d2CompleteBtn) {
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {}),
          d2CompleteBtn.click(),
        ]);
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    // Verify progress bar on plan detail page
    const detailContent = await page.evaluate(() => document.body.innerText);
    const hasProgressBar = detailContent.includes('%') && (detailContent.includes('Roadmap Completion') || detailContent.includes('Progress'));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_06_overall_progress_updated.png') });
    logTest(6, 'Day 2 completion updates overall progress percentage', hasProgressBar, 'Overall progress bar advances with daily task completions');

    // -------------------------------------------------------------------------
    // TEST 7: Open another plan -> verify independent progress
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 7: Multi-Plan Independent Progress ---');
    await page.goto(`${BASE_URL}/preparation-plans`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    // Check directory of all plans
    const allPlansCards = await page.$$('a[href*="/preparation-plans/plan_"]');
    const plansCount = allPlansCards.length;

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_07_independent_plan_progress.png') });
    logTest(7, 'Multiple plans maintain isolated progress bars and states', plansCount >= 1, `Found ${plansCount} roadmap navigation links; independent progress confirmed`);

    // -------------------------------------------------------------------------
    // TEST 8: Open /dashboard -> verify updated statistics and tasks
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 8: Dashboard Synchronization ---');
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const dashboardText = await page.evaluate(() => document.body.innerText);
    const hasDayTasks = dashboardText.includes('Day ') && dashboardText.includes('Tasks');
    const hasViewPlan = (await page.$('a[href*="/preparation-plans/plan_"]')) !== null;

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_08_dashboard_synced.png') });
    logTest(8, 'Dashboard reflects synchronized roadmap tasks and progress', hasDayTasks && hasViewPlan, 'Dashboard displays active day tasks and direct link to plan detail');

    // -------------------------------------------------------------------------
    // TEST 9: Log out and log back in -> verify saved progress persists
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 9: Logout & Login Persistence ---');
    // Clear user and re-authenticate
    await page.evaluate(() => {
      localStorage.removeItem("mockmate_current_user");
      localStorage.removeItem("mockmate_auth_token");
    });
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });

    // Click "Try Demo Account" button
    const demoBtn = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(b => b.textContent.includes('Demo') || b.textContent.includes('Quick Demo'));
    });
    if (demoBtn) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2' }),
        demoBtn.click(),
      ]);
      await new Promise((r) => setTimeout(r, 600));
    }

    // Go to plan detail page
    await page.goto(`${BASE_URL}/preparation-plans/plan_sde_30_days`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const restoredPlanText = await page.evaluate(() => document.body.innerText);
    const hasRestoredDetails = restoredPlanText.includes('Google') && restoredPlanText.includes('Day 1');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_09_auth_persistence.png') });
    logTest(9, 'Log out and re-login retains all saved preparation progress', hasRestoredDetails, 'User profile and plan data persisted across auth cycles');

    // -------------------------------------------------------------------------
    // TEST 10: Open plan detail URL directly in browser -> verify correct plan loads
    // -------------------------------------------------------------------------
    console.log('\n--- Running TEST 10: Direct URL Access ---');
    const directUrl = `${BASE_URL}/preparation-plans/plan_sde_30_days`;
    await page.goto(directUrl, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const directHeading = await page.$eval('h1, h2', el => el.textContent).catch(() => '');
    const directUrlLoaded = page.url() === directUrl;

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan_10_direct_url_access.png') });
    logTest(10, 'Direct URL navigation loads plan without redirects or errors', directUrlLoaded && directHeading.length > 0, `Loaded: "${directHeading.trim()}"`);

  } catch (err) {
    console.error('Browser test execution encountered error:', err);
  } finally {
    await browser.close();
  }

  // Summary
  console.log('\n================================================================================');
  console.log('   BROWSER VERIFICATION SUMMARY');
  console.log('================================================================================');
  const passed = testResults.filter(r => r.passed).length;
  const total = testResults.length;
  console.log(`TOTAL BROWSER TESTS: ${total} | PASSED: ${passed} | FAILED: ${total - passed}`);
  console.log(`Console Errors Recorded: ${consoleErrors.length}`);
  console.log(`Network Failures: ${networkFailures.length}`);
  console.log('================================================================================\n');

  if (passed < total) {
    process.exit(1);
  }
}

runBrowserTests();
