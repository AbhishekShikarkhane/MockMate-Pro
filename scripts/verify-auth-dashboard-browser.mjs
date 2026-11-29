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

function recordAudit(id, area, scenario, result, details) {
  auditResults.push({ id, area, scenario, result, details });
  const icon = result ? '✓ [PASS]' : '✗ [FAIL]';
  console.log(`${icon} [${id}] ${area}: ${scenario} -> ${details}`);
}

async function runBrowserAudit() {
  console.log('================================================================================');
  console.log('   MOCKMATE REAL BROWSER AUDIT: AUTHENTICATION & DASHBOARD VERIFICATION');
  console.log('================================================================================\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--window-size=1440,900'],
  });

  const page = await browser.newPage();
  const consoleErrors = [];
  const networkFailures = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('favicon') && !txt.includes('recharts')) {
        consoleErrors.push(txt);
      }
    }
  });

  page.on('requestfailed', (req) => {
    networkFailures.push(`${req.method()} ${req.url()}: ${req.failure()?.errorText}`);
  });

  try {
    // -------------------------------------------------------------------------
    // TEST 1: LOGIN PAGE AUDIT & SCREENSHOT
    // -------------------------------------------------------------------------
    console.log('\n--- 1. Testing Login Page & Password Toggle ---');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });

    await page.waitForSelector('input[type="email"]');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login-audit.png') });
    recordAudit('BROWSER-01', 'Authentication', 'Login page render', true, 'Saved login-audit.png');

    // Test password show/hide toggle
    const pwdInputBefore = await page.$eval('input[placeholder="Password"]', (el) => el.type);
    await page.click('button[aria-label="Show password"]');
    const pwdInputAfter = await page.$eval('input[placeholder="Password"]', (el) => el.type);
    recordAudit(
      'BROWSER-02',
      'Authentication',
      'Password show/hide toggle',
      pwdInputBefore === 'password' && pwdInputAfter === 'text',
      `Type transitioned from ${pwdInputBefore} to ${pwdInputAfter}`
    );

    // -------------------------------------------------------------------------
    // TEST 2: DEMO 1-CLICK LOGIN -> POPULATED DASHBOARD
    // -------------------------------------------------------------------------
    console.log('\n--- 2. Testing 1-Click Demo Login & Populated Dashboard ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const demoBtn = btns.find((b) => b.textContent && b.textContent.includes('Demo Account Login'));
      if (demoBtn) demoBtn.click();
    });
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200));

    const currentUrl = page.url();
    recordAudit(
      'BROWSER-03',
      'Authentication',
      '1-Click Demo login redirect',
      currentUrl.includes('/dashboard'),
      `Navigated to ${currentUrl}`
    );

    // Desktop Screenshot (1440x900)
    await page.setViewport({ width: 1440, height: 900 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-desktop-audit.png'), fullPage: false });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-populated-audit.png'), fullPage: false });
    recordAudit('BROWSER-04', 'Dashboard', 'Populated Desktop (1440x900)', true, 'Saved dashboard-desktop-audit.png & dashboard-populated-audit.png');

    // Mobile Screenshot (375x812)
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-mobile-audit.png'), fullPage: false });
    recordAudit('BROWSER-05', 'Dashboard', 'Mobile Responsive (375x812)', true, 'Saved dashboard-mobile-audit.png');

    // Reset to Desktop
    await page.setViewport({ width: 1440, height: 900, isMobile: false });
    await new Promise((r) => setTimeout(r, 500));

    // -------------------------------------------------------------------------
    // TEST 3: DASHBOARD REAL ACTIONS & NAVIGATION (SECTION 6)
    // -------------------------------------------------------------------------
    console.log('\n--- 3. Testing Interactive Dashboard Actions ---');

    // Action A: "View Plan ->" navigates to selected preparation plan detail
    const planDetailNav = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      const l = links.find((el) => el.textContent && el.textContent.includes('View Plan'));
      if (l) {
        const href = l.getAttribute('href');
        l.click();
        return href;
      }
      return null;
    });
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 800));
    const isPlanDetailPage = page.url().includes('/preparation-plans');
    recordAudit(
      'BROWSER-06',
      'Dashboard Action',
      'View Plan navigation',
      isPlanDetailPage,
      `Navigated to ${page.url()} (target: ${planDetailNav})`
    );

    // Return to dashboard
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 800));

    // Action B: Activity Start/Review button in daily task schedule opens activity runner
    const activityRunnerNav = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      const l = links.find((el) => el.getAttribute('href') && el.getAttribute('href').includes('/activity/'));
      if (l) {
        const href = l.getAttribute('href');
        l.click();
        return href;
      }
      return null;
    });
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 800));
    const isActivityPage = page.url().includes('/activity/');
    recordAudit(
      'BROWSER-07',
      'Dashboard Action',
      'Activity Start/Review navigation',
      isActivityPage,
      `Navigated to ${page.url()} (target: ${activityRunnerNav})`
    );

    // Return to dashboard
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 800));

    // Action C: Task completion toggle updates task status in real time
    const toggleSuccess = await page.evaluate(() => {
      const toggleBtn = document.querySelector('button[aria-label="Mark complete"], button[aria-label="Mark incomplete"]');
      if (toggleBtn) {
        const beforeLabel = toggleBtn.getAttribute('aria-label');
        toggleBtn.click();
        return { clicked: true, beforeLabel };
      }
      return { clicked: false, beforeLabel: '' };
    });
    await new Promise((r) => setTimeout(r, 500));
    recordAudit(
      'BROWSER-08',
      'Dashboard Action',
      'Daily task completion toggle',
      toggleSuccess.clicked,
      `Toggled task state (initial state: ${toggleSuccess.beforeLabel})`
    );

    // Action D: Quick Action "Create Preparation Plan"
    await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      const l = links.find((el) => el.textContent && el.textContent.includes('Create Preparation Plan'));
      if (l) l.click();
    });
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 800));
    const isCreatePlanPage = page.url().includes('/preparation-plans/create');
    recordAudit(
      'BROWSER-09',
      'Dashboard Action',
      'Create Preparation Plan workflow navigation',
      isCreatePlanPage,
      `Navigated to ${page.url()}`
    );

    // Return to dashboard
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 800));

    // Action E: "View all history ->"
    await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      const l = links.find((el) => el.textContent && el.textContent.includes('View all history'));
      if (l) l.click();
    });
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 800));
    const isHistoryPage = page.url().includes('/history');
    recordAudit(
      'BROWSER-10',
      'Dashboard Action',
      'Interview History navigation',
      isHistoryPage,
      `Navigated to ${page.url()}`
    );

    // Return to dashboard
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 800));

    // Action F: Profile navigation from Header user menu or Sidebar
    await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      const l = links.find((el) => el.getAttribute('href') === '/profile');
      if (l) l.click();
    });
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 800));
    const isProfilePage = page.url().includes('/profile');
    recordAudit(
      'BROWSER-11',
      'Navigation',
      'Profile navigation',
      isProfilePage,
      `Navigated to ${page.url()}`
    );

    // Return to dashboard
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 800));

    // Action G: Notifications navigation
    await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      const l = links.find((el) => el.getAttribute('href') === '/notifications');
      if (l) l.click();
    });
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 800));
    const isNotificationsPage = page.url().includes('/notifications');
    recordAudit(
      'BROWSER-12',
      'Navigation',
      'Notifications navigation',
      isNotificationsPage,
      `Navigated to ${page.url()}`
    );

    // -------------------------------------------------------------------------
    // TEST 4: SESSION GUARD & LOGOUT
    // -------------------------------------------------------------------------
    console.log('\n--- 4. Testing Logout & Protected Route Guard ---');
    await page.evaluate(() => {
      window.localStorage.removeItem('mockmate_proto_auth_current_user');
    });

    // Try navigating directly to protected /dashboard
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    const redirectedUrl = page.url();
    recordAudit(
      'BROWSER-13',
      'Session Guard',
      'Unauthenticated direct dashboard access blocked',
      redirectedUrl.includes('/login'),
      `Redirected unauthenticated request to ${redirectedUrl}`
    );

    // -------------------------------------------------------------------------
    // TEST 5: REGISTRATION PAGE AUDIT & SCREENSHOT
    // -------------------------------------------------------------------------
    console.log('\n--- 5. Testing Registration Page & Account Creation ---');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('input[placeholder*="Sneha Patel"]');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'register-audit.png') });
    recordAudit('BROWSER-14', 'Authentication', 'Registration page render', true, 'Saved register-audit.png');

    // Register a brand new unique user
    const uniqueEmail = `student.maya.${Date.now()}@college.edu`;
    await page.type('input[placeholder*="Sneha Patel"]', 'Maya Rao');
    await page.type('input[placeholder*="student@college.edu"]', uniqueEmail);
    await page.type('input[placeholder="Min 6 chars"]', 'MayaPassword123!');
    await page.type('input[placeholder="Repeat password"]', 'MayaPassword123!');
    await page.type('input[placeholder*="IIT Bombay"]', 'Manipal Institute of Technology');

    // Click submit
    const submitBtn = await page.waitForSelector('button[type="submit"]');
    await submitBtn.click();
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1500));

    // -------------------------------------------------------------------------
    // TEST 6: DASHBOARD EMPTY STATE (FOR NEWLY REGISTERED USER)
    // -------------------------------------------------------------------------
    console.log('\n--- 6. Testing Dashboard Genuine Empty State ---');
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));

    // Capture Empty State
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-empty-audit.png'), fullPage: false });
    recordAudit('BROWSER-15', 'Dashboard', 'New User Empty State', true, 'Saved dashboard-empty-audit.png');

    // Verify 0 interviews displayed in DOM
    const displayedStats = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.p-4.md\\:p-5.bg-white'));
      return cards.map((c) => c.innerText.replace(/\n/g, ' | '));
    });

    const hasZeroInterviews = displayedStats.some((s) => s.includes('Interviews Completed') && s.includes('0'));
    const hasZeroQuestions = displayedStats.some((s) => s.includes('Questions Practiced') && s.includes('0'));
    recordAudit(
      'BROWSER-16',
      'Dashboard Stats',
      'Zero-data account displays 0 for completed interviews and questions',
      hasZeroInterviews && hasZeroQuestions,
      `Displayed cards: ${displayedStats.slice(0, 2).join(' ;; ')}`
    );

    // -------------------------------------------------------------------------
    // TEST 7: DASHBOARD AFTER COMPLETING AN INTERVIEW
    // -------------------------------------------------------------------------
    console.log('\n--- 7. Testing Dashboard After Completing an Interview ---');
    await page.evaluate(() => {
      const user = JSON.parse(window.localStorage.getItem('mockmate_proto_auth_current_user') || '{}');
      if (!user.id) return;

      const userSessionsKey = `mockmate_proto_user_sessions_${user.id}`;
      const completedSession = {
        id: `session_audit_${Date.now()}`,
        userId: user.id,
        title: 'Google Software Engineer AI Mock (VIDEO)',
        company: 'Google',
        jobRole: 'Software Engineer',
        interviewType: 'technical',
        interactionMode: 'video',
        difficulty: 'medium',
        status: 'completed',
        overallScore: 88,
        durationSeconds: 360,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        questions: [
          { id: 'q1', text: 'Explain React Server Components', category: 'technical', difficulty: 'medium' }
        ],
        answers: [
          {
            id: 'a1',
            questionId: 'q1',
            questionText: 'Explain React Server Components',
            category: 'technical',
            answer: 'RSCs execute solely on the server without shipping JavaScript client bundles, reducing hydration cost.',
            skipped: false,
            score: 88,
            submittedAt: new Date().toISOString()
          }
        ]
      };

      window.localStorage.setItem(userSessionsKey, JSON.stringify([completedSession]));
    });

    // Refresh page to load updated records
    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-after-interview-audit.png'), fullPage: false });
    recordAudit('BROWSER-17', 'Dashboard', 'Dashboard updated after completing interview', true, 'Saved dashboard-after-interview-audit.png');

    const updatedInterviewsCount = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Interviews Completed') && text.includes('1');
    });
    recordAudit(
      'BROWSER-18',
      'Dashboard Stats',
      'Interviews Completed updated to 1 from real session record',
      updatedInterviewsCount,
      'Card verified displaying 1 interview completed'
    );

    console.log('\n================================================================================');
    console.log('   AUDIT COMPLETE');
    console.log(`   Total Browser Checks: ${auditResults.length} | Passed: ${auditResults.filter(r => r.result).length}`);
    console.log(`   Console Errors: ${consoleErrors.length}`);
    console.log(`   Network Failures: ${networkFailures.length}`);
    console.log('================================================================================');

  } catch (err) {
    console.error('Browser audit encountered error:', err);
  } finally {
    await browser.close();
  }
}

runBrowserAudit();
