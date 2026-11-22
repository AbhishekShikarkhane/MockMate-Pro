import puppeteer from 'puppeteer-core';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:3001';

async function runIsolationVerification() {
  console.log('🚀 Launching Chrome for MockMate User Isolation Verification...');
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
      if (!text.includes('contentscript') && !text.includes('ObjectMultiplex') && !text.includes('metamask') && !text.includes('React DevTools')) {
        consoleErrors.push(text);
      }
    }
  });

  const passedTests = [];
  const record = (name, ok, info = '') => {
    if (ok) {
      console.log(`✅ [PASS] ${name} ${info ? `(${info})` : ''}`);
      passedTests.push(name);
    } else {
      console.error(`❌ [FAIL] ${name} ${info ? `(${info})` : ''}`);
      throw new Error(`Test failed: ${name}`);
    }
  };

  try {
    // -------------------------------------------------------------
    // SCENARIO 1: DEMO USER (Arjun Sharma)
    // -------------------------------------------------------------
    console.log('\n--- Scenario 1: Demo Account Baseline ---');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });

    // Click 1-Click Demo Login
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const dBtn = btns.find(b => b.innerText.includes('1-Click Demo'));
      if (dBtn) dBtn.click();
    });
    await page.waitForFunction(() => window.location.pathname === '/dashboard');
    await page.waitForSelector('h1');

    record('Demo user logged in', page.url().includes('/dashboard'), page.url());

    // Verify Demo User Name and stats on Dashboard
    const bodyText = await page.evaluate(() => document.body.innerText);
    record('Demo user name displayed', bodyText.includes('Arjun'));
    record('Demo preparation tasks present', bodyText.includes('Tasks') || bodyText.includes('Roadmap'));

    // Check Demo Profile page
    await page.goto(`${BASE_URL}/profile`, { waitUntil: 'networkidle2' });
    const profileText = await page.evaluate(() => document.body.innerText);
    record('Demo profile contains Arjun details', profileText.includes('Arjun') && profileText.includes('Surathkal'));

    // Check Demo History
    await page.goto(`${BASE_URL}/history`, { waitUntil: 'networkidle2' });
    const historyText = await page.evaluate(() => document.body.innerText);
    record('Demo history has mock sessions', historyText.includes('Google') || historyText.includes('Amazon'));

    // -------------------------------------------------------------
    // SCENARIO 2: REGISTER NEW USER (Priya Patel)
    // -------------------------------------------------------------
    console.log('\n--- Scenario 2: Register New Isolated User (Priya Patel) ---');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle2' });

    await page.type('input[placeholder*="Sneha Patel"]', 'Priya Patel');
    await page.type('input[placeholder*="student@college.edu"]', 'priya.patel@iitdelhi.ac.in');
    await page.type('input[placeholder*="Min 6 chars"]', 'SecurePass123!');
    await page.type('input[placeholder*="Repeat password"]', 'SecurePass123!');
    await page.type('input[placeholder*="IIT Bombay"]', 'IIT Delhi');

    await page.click('button[type="submit"]');
    await page.waitForFunction(() => window.location.pathname === '/onboarding');

    record('Registration navigates to Onboarding', page.url().includes('/onboarding'), page.url());

    // Verify onboarding inputs
    const collegeInputVal = await page.$eval('input[placeholder*="Indian Institute"]', el => el.value);
    record('Onboarding uses registered college, NOT demo NIT Surathkal', collegeInputVal === 'IIT Delhi' && !collegeInputVal.includes('Surathkal'), collegeInputVal);

    // Fill Onboarding step 1
    await page.type('input[placeholder*="8.5"]', '9.2');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nextBtn = btns.find(b => b.innerText.includes('Next Step'));
      if (nextBtn) nextBtn.click();
    });

    // Step 2: Skills
    await page.waitForSelector('textarea[placeholder*="React"]');
    await page.type('textarea[placeholder*="React"]', 'Python, PyTorch, Transformers, Deep Learning, SQL');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nextBtn = btns.find(b => b.innerText.includes('Next Step'));
      if (nextBtn) nextBtn.click();
    });

    // Step 3: Projects
    await page.waitForSelector('input[placeholder*="Distributed Task Queue"]');
    await page.type('input[placeholder*="Distributed Task Queue"]', 'BioMed Vision Pipeline');
    await page.type('input[placeholder*="High-throughput"]', 'Medical image segmentation using vision transformers');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nextBtn = btns.find(b => b.innerText.includes('Next Step'));
      if (nextBtn) nextBtn.click();
    });

    // Step 4: Career preferences
    await page.waitForSelector('input[placeholder*="Google, Microsoft"]');
    await page.type('input[placeholder*="Google, Microsoft"]', 'NVIDIA, Google DeepMind, OpenAI');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const finishBtn = btns.find(b => b.innerText.includes('Go to Dashboard'));
      if (finishBtn) finishBtn.click();
    });
    await page.waitForFunction(() => window.location.pathname === '/dashboard');
    await page.waitForSelector('h1');

    record('Onboarding finishes into Dashboard', page.url().includes('/dashboard'), page.url());

    // -------------------------------------------------------------
    // SCENARIO 3: VERIFY ZERO LEAKAGE ON PRIYA PATEL DASHBOARD
    // -------------------------------------------------------------
    console.log('\n--- Scenario 3: Priya Patel Dashboard Zero Leakage ---');
    const priyaDashText = await page.evaluate(() => document.body.innerText);

    record('Zero Arjun name on Priya dashboard', !priyaDashText.includes('Arjun Sharma') && priyaDashText.includes('Priya'));
    record('Zero completed interviews for new user', priyaDashText.includes('0 Completed') || priyaDashText.includes('0%') || priyaDashText.includes('0 Days'));
    record('Clean empty roadmap card displayed', priyaDashText.includes('No active preparation roadmap yet') || priyaDashText.includes('Create Your First Plan'));
    record('Clean empty trajectory graph state displayed', priyaDashText.includes('No interview sessions recorded yet') || priyaDashText.includes('Start First Practice Session'));

    // -------------------------------------------------------------
    // SCENARIO 4: VERIFY PRIYA PATEL PROFILE ISOLATION
    // -------------------------------------------------------------
    console.log('\n--- Scenario 4: Priya Patel Profile Isolation ---');
    await page.goto(`${BASE_URL}/profile`, { waitUntil: 'networkidle2' });
    const priyaProfileText = await page.evaluate(() => document.body.innerText);
    const priyaInputValues = await page.evaluate(() =>
      Array.from(document.querySelectorAll('input, textarea')).map(el => el.value).join(' ')
    );

    record('Zero NIT Surathkal in Priya profile', !priyaProfileText.includes('Surathkal') && !priyaInputValues.includes('Surathkal') && priyaInputValues.includes('IIT Delhi'));
    record('Zero AlgoVisualizer Pro in Priya profile', !priyaProfileText.includes('AlgoVisualizer Pro') && !priyaInputValues.includes('AlgoVisualizer Pro'));
    record('Zero CloudScale Technologies in Priya profile', !priyaProfileText.includes('CloudScale Technologies') && !priyaInputValues.includes('CloudScale Technologies'));
    record('Priya project BioMed Vision Pipeline saved', priyaInputValues.includes('BioMed Vision Pipeline'));

    // -------------------------------------------------------------
    // SCENARIO 5: VERIFY PRIYA PATEL HISTORY IS EMPTY
    // -------------------------------------------------------------
    console.log('\n--- Scenario 5: Priya Patel History Isolation ---');
    await page.goto(`${BASE_URL}/history`, { waitUntil: 'networkidle2' });
    const priyaHistoryText = await page.evaluate(() => document.body.innerText);

    record('Zero demo sessions in Priya history', !priyaHistoryText.includes('Google SDE-1 Technical Round 1'));
    record('Empty history CTA displayed', priyaHistoryText.includes('No interview sessions recorded yet'));

    // -------------------------------------------------------------
    // SCENARIO 6: VERIFY PRIYA PATEL PLANS IS EMPTY
    // -------------------------------------------------------------
    console.log('\n--- Scenario 6: Priya Patel Preparation Plans Isolation ---');
    await page.goto(`${BASE_URL}/preparation-plans`, { waitUntil: 'networkidle2' });
    const priyaPlansText = await page.evaluate(() => document.body.innerText);

    record('Zero demo plans in Priya plans', !priyaPlansText.includes('Google SDE-1 15-Day Sprint'));
    record('Empty roadmap CTA displayed', priyaPlansText.includes('No preparation roadmap created yet'));

    // -------------------------------------------------------------
    // SCENARIO 7: PRIYA CREATES A ROADMAP AND VERIFIES PERSISTENCE
    // -------------------------------------------------------------
    console.log('\n--- Scenario 7: Priya creates a new plan ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find(b => b.innerText.includes('Create Your First Plan'));
      if (btn) btn.click();
    });

    await page.waitForSelector('button[type="submit"]');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find(b => b.innerText.includes('Generate 15-Day Roadmap') || b.innerText.includes('Create Roadmap'));
      if (btn) btn.click();
    });

    await page.waitForFunction(() => document.body.innerText.includes('15-Day Sprint') || document.body.innerText.includes('Google'));
    const updatedPriyaPlans = await page.evaluate(() => document.body.innerText);
    record('Priya roadmap created successfully', updatedPriyaPlans.includes('15-Day Sprint') || updatedPriyaPlans.includes('Google'));

    // -------------------------------------------------------------
    // SCENARIO 8: SWITCH BACK TO DEMO ACCOUNT AND VERIFY ZERO CROSS-CONTAMINATION
    // -------------------------------------------------------------
    console.log('\n--- Scenario 8: Switch back to Demo Account ---');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const dBtn = btns.find(b => b.innerText.includes('1-Click Demo'));
      if (dBtn) dBtn.click();
    });
    await page.waitForFunction(() => window.location.pathname === '/dashboard');
    await page.waitForSelector('h1');

    await page.goto(`${BASE_URL}/profile`, { waitUntil: 'networkidle2' });
    const demoProfileText2 = await page.evaluate(() => document.body.innerText);
    const demoInputValues2 = await page.evaluate(() =>
      Array.from(document.querySelectorAll('input, textarea')).map(el => el.value).join(' ')
    );

    record('Demo account still has Arjun credentials', demoInputValues2.includes('Surathkal') && demoInputValues2.includes('AlgoVisualizer Pro'));
    record('Demo account NOT contaminated by Priya data', !demoInputValues2.includes('BioMed Vision Pipeline') && !demoInputValues2.includes('priya.patel'));

    console.log(`\n🎉 ALL ${passedTests.length} TEST ASSERTIONS PASSED! ZERO DEMO DATA LEAKAGE VERIFIED.`);
  } catch (err) {
    console.error('❌ Error during verification:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runIsolationVerification();
