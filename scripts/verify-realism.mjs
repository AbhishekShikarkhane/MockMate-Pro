import puppeteer from 'puppeteer-core';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:3001';

async function runVerification() {
  console.log('🚀 Launching Chrome for MockMate Automated Realism Verification...');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore chrome extension contentscript errors if any
      if (!text.includes('contentscript') && !text.includes('React DevTools')) {
        consoleErrors.push(text);
      }
    }
  });

  const results = [];

  const recordResult = (stepName, passed, details = '') => {
    results.push({ stepName, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark} | ${stepName} ${details ? `(${details})` : ''}`);
  };

  try {
    // STEP 1: Dashboard
    console.log('\n--- Step 1: Dashboard Verification ---');
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    const welcomeText = await page.$eval('h1', (el) => el.innerText).catch(() => '');
    const statCards = await page.$$eval('.grid.grid-cols-2 > div', (els) => els.length).catch(() => 0);
    recordResult('Dashboard loaded', welcomeText.includes('Welcome back'), `H1: ${welcomeText}, Stat cards: ${statCards}`);

    // STEP 2: Companies Directory
    console.log('\n--- Step 2: Companies Directory (26 Companies Across 10 Industries) ---');
    await page.goto(`${BASE_URL}/companies`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.grid.grid-cols-1 > div');
    const companyCount = await page.$$eval('.grid.grid-cols-1 > div', (els) => els.length).catch(() => 0);
    recordResult('Companies Count >= 25', companyCount >= 25, `Found ${companyCount} companies`);

    // Test Search Filter
    await page.type('input[placeholder*="Search companies"]', 'Stripe');
    await new Promise((r) => setTimeout(r, 400));
    const filteredCompCount = await page.$$eval('.grid.grid-cols-1 > div', (els) => els.length).catch(() => 0);
    recordResult('Company Search Filter', filteredCompCount >= 1, `Found ${filteredCompCount} companies for 'Stripe'`);

    // Clear search
    await page.click('input[placeholder*="Search companies"]', { clickCount: 3 });
    await page.keyboard.press('Backspace');
    await new Promise((r) => setTimeout(r, 400));

    // Open Company Details Modal
    const firstCompanyCard = await page.$('.grid.grid-cols-1 > div');
    if (firstCompanyCard) {
      await firstCompanyCard.click();
      await new Promise((r) => setTimeout(r, 500));
      const modalH3 = await page.$eval('.fixed.inset-0 h3', (el) => el.innerText).catch(() => '');
      recordResult('Company Modal Opens with Details', modalH3.length > 0, `Modal Title: ${modalH3}`);
      // Close modal
      const closeBtn = await page.$('.fixed.inset-0 button');
      if (closeBtn) await closeBtn.click();
      await new Promise((r) => setTimeout(r, 300));
    }

    // STEP 3: Job Roles Catalog (40 Roles)
    console.log('\n--- Step 3: Job Roles Catalog (40 Roles Across 7 Categories) ---');
    await page.goto(`${BASE_URL}/job-roles`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.grid.grid-cols-1 > div');
    const roleCount = await page.$$eval('.grid.grid-cols-1 > div', (els) => els.length).catch(() => 0);
    recordResult('Job Roles Count >= 35', roleCount >= 35, `Found ${roleCount} roles`);

    // Test Category Filter
    const catButtons = await page.$$('button');
    let clickedCat = false;
    for (const b of catButtons) {
      const text = await page.evaluate((el) => el.innerText, b);
      if (text.includes('Data Science') || text.includes('Cloud')) {
        await b.click();
        clickedCat = true;
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 400));
    const catFilteredCount = await page.$$eval('.grid.grid-cols-1 > div', (els) => els.length).catch(() => 0);
    recordResult('Job Role Category Filter', clickedCat && catFilteredCount > 0, `Filtered count: ${catFilteredCount}`);

    // STEP 4: Context-Aware Question Engine
    console.log('\n--- Step 4: Context-Aware Question Synthesis ---');
    await page.goto(`${BASE_URL}/question-generator`, { waitUntil: 'networkidle2' });

    // Click Generate Questions (Default: Google SDE-1 Technical)
    const genBtn = await page.$('button[type="submit"]');
    if (genBtn) {
      await genBtn.click();
      await new Promise((r) => setTimeout(r, 1200));
      const generatedCards = await page.$$eval('.space-y-4 > div', (els) => els.length).catch(() => 0);
      recordResult('Contextual Question Generation', generatedCards > 0, `Generated ${generatedCards} questions`);
    }

    // STEP 5: Practice Sandbox
    console.log('\n--- Step 5: Practice Sandbox ---');
    await page.goto(`${BASE_URL}/practice`, { waitUntil: 'networkidle2' });
    const startPracticeBtn = await page.$('button');
    // Find "Begin Practice Session"
    const allButtons = await page.$$('button');
    for (const b of allButtons) {
      const text = await page.evaluate((el) => el.innerText, b);
      if (text.includes('Begin Practice Session')) {
        await b.click();
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 600));
    const textarea = await page.$('textarea');
    if (textarea) {
      await textarea.type('To optimize state and prevent re-renders, we use React.memo, useCallback for stable references, and atomic state stores. Time complexity is O(N) and space is O(1).');
      recordResult('Practice Session Started & Answer Entered', true);

      // Click Finish Session
      const actionButtons = await page.$$('button');
      for (const b of actionButtons) {
        const text = await page.evaluate((el) => el.innerText, b);
        if (text.includes('Finish Session') || text.includes('Finish & View')) {
          await b.click();
          break;
        }
      }
      await new Promise((r) => setTimeout(r, 1200));
      const scoreHeading = await page.$eval('h2', (el) => el.innerText).catch(() => '');
      recordResult('Practice Session Evaluated', scoreHeading.includes('Score:'), `Score result: ${scoreHeading}`);
    }

    // STEP 6: Video Interview
    console.log('\n--- Step 6: Video Interview Navigation ---');
    await page.goto(`${BASE_URL}/video-interview?company=Microsoft&role=Software%20Engineer%20(Azure%20Core)`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    const sessionHeading = await page.$eval('h1', (el) => el.innerText).catch(() => '');
    recordResult('Video Interview Room Loaded for Microsoft', sessionHeading.includes('Microsoft'), `H1: ${sessionHeading}`);

    // End Interview to trigger evaluation
    const endBtn = await page.$('button[type="button"]');
    const vButtons = await page.$$('button');
    for (const b of vButtons) {
      const text = await page.evaluate((el) => el.innerText, b);
      if (text.includes('End Interview')) {
        await b.click();
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 500));
    // Confirm End
    const modalButtons = await page.$$('.fixed.inset-0 button');
    for (const b of modalButtons) {
      const text = await page.evaluate((el) => el.innerText, b);
      if (text.includes('Generate Evaluation')) {
        await b.click();
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 1500));
    const evalUrl = page.url();
    recordResult('Interview Evaluation Page Generated', evalUrl.includes('/evaluation/'), `URL: ${evalUrl}`);

    // STEP 7: Preparation Plans
    console.log('\n--- Step 7: Preparation Plans ---');
    await page.goto(`${BASE_URL}/preparation-plans`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 800));
    const planTitle = await page.$eval('h1, h2, h3', (el) => el.innerText).catch(() => '');
    recordResult('Preparation Plans Page Loaded', planTitle.length > 0, `Title: ${planTitle}`);

    // STEP 8: Settings & Verification
    console.log('\n--- Step 8: Settings Verification ---');
    await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle2' });
    const settingsH1 = await page.$eval('h1', (el) => el.innerText).catch(() => '');
    recordResult('Settings Page Loaded', settingsH1.includes('Application Settings'), `H1: ${settingsH1}`);

    // Check Console Errors
    console.log('\n--- Console Errors Check ---');
    const filteredErrors = consoleErrors.filter(e => !e.includes('net::ERR_NETWORK_CHANGED') && !e.includes('contentscript'));
    recordResult('Zero Application Console Errors', filteredErrors.length === 0, `Error count: ${filteredErrors.length}`);
    if (filteredErrors.length > 0) {
      console.log('Console errors found:', filteredErrors);
    }

  } catch (err) {
    console.error('Test execution error:', err);
    recordResult('Test Suite Execution', false, err.message);
  } finally {
    await browser.close();
    console.log('\n=======================================');
    console.log(`VERIFICATION SUMMARY: ${results.filter(r => r.passed).length}/${results.length} PASSED`);
    console.log('=======================================\n');
  }
}

runVerification();
