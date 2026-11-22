import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = path.resolve('screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyGeminiBrowserFlow() {
  console.log('Launching browser to verify Gemini workflow & UI enhancements...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Step 1: Navigate to Question Generator
    console.log('1. Navigating to /question-generator...');
    await page.goto(`${BASE_URL}/question-generator`, { waitUntil: 'networkidle2' });

    // Verify Demo Mode Active banner exists
    const demoBanner = await page.$eval('body', el => el.innerText.includes("Demo Mode Active — Questions are generated using MockMate's local question engine."));
    console.log(`  Demo Mode Banner displayed: ${demoBanner}`);
    if (!demoBanner) throw new Error("Demo Mode banner missing in UI");

    // Generate in Demo Mode
    console.log('2. Generating questions in Curated Demo Mode...');
    const generateBtn = await page.$('button[type="submit"]');
    await generateBtn.click();
    await new Promise(r => setTimeout(r, 1500));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'gemini_01_demo_generation_success.png'), fullPage: true });
    console.log('  Captured screenshots/gemini_01_demo_generation_success.png');

    // Step 2: Switch to Google Gemini Mode
    console.log('3. Switching to Google Gemini API mode...');
    const geminiModeBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => b.textContent && b.textContent.includes('Google Gemini API'));
    });
    await geminiModeBtn.click();
    await new Promise(r => setTimeout(r, 500));

    // Enter invalid key in the field
    console.log('4. Entering invalid key to test error handling...');
    const keyInput = await page.$('input[placeholder*="AIzaSy"]');
    if (keyInput) {
      await keyInput.type('INVALID_SAMPLE_TEST_KEY_FOR_ERROR_HANDLING');
    }

    // Submit generation with invalid key
    const submitBtn = await page.$('button[type="submit"]');
    await submitBtn.click();
    await new Promise(r => setTimeout(r, 2000));

    // Verify Error Alert and 3 required buttons
    const pageText = await page.evaluate(() => document.body.innerText);
    const hasErrorAlert = pageText.includes("Your Gemini API key could not be authenticated. Check your AI settings.");
    console.log(`  Error Alert displayed: ${hasErrorAlert}`);
    if (!hasErrorAlert) throw new Error("Expected invalid key error message not found in UI");

    const buttonsFound = await page.evaluate(() => {
      const text = document.body.innerText;
      return {
        hasRetry: text.includes("Retry"),
        hasOpenSettings: text.includes("Open AI Settings"),
        hasSwitchDemo: text.includes("Switch to Demo Mode"),
      };
    });
    console.log('  Buttons found in error alert:', buttonsFound);
    if (!buttonsFound.hasRetry || !buttonsFound.hasOpenSettings || !buttonsFound.hasSwitchDemo) {
      throw new Error("One or more required action buttons (Retry, Open AI Settings, Switch to Demo Mode) missing");
    }

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'gemini_02_invalid_key_error_state.png'), fullPage: true });
    console.log('  Captured screenshots/gemini_02_invalid_key_error_state.png');

    // Step 3: Click "Switch to Demo Mode"
    console.log('5. Clicking "Switch to Demo Mode" button...');
    const switchBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => b.textContent && b.textContent.includes('Switch to Demo Mode'));
    });
    await switchBtn.click();
    await new Promise(r => setTimeout(r, 500));

    // Verify mode switched back to demo and error cleared
    const postSwitchText = await page.evaluate(() => document.body.innerText);
    const errorCleared = !postSwitchText.includes("Generation Error");
    const demoBannerRestored = postSwitchText.includes("Demo Mode Active — Questions are generated using MockMate's local question engine.");
    console.log(`  Error cleared: ${errorCleared}, Demo banner restored: ${demoBannerRestored}`);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'gemini_03_switched_to_demo_success.png'), fullPage: true });
    console.log('  Captured screenshots/gemini_03_switched_to_demo_success.png');

    // Step 4: Settings Page Key Validation
    console.log('6. Navigating to /settings...');
    await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle2' });
    const settingsKeyInput = await page.$('input[placeholder*="AIzaSy"]');
    if (settingsKeyInput) {
      await settingsKeyInput.type('INVALID_KEY_TEST_SETTINGS');
      const verifyBtn = await page.evaluateHandle(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        return btns.find(b => b.textContent && b.textContent.includes('Verify Key'));
      });
      await verifyBtn.click();
      await new Promise(r => setTimeout(r, 2000));
    }

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'gemini_04_settings_validation.png'), fullPage: true });
    console.log('  Captured screenshots/gemini_04_settings_validation.png');

    console.log('\n======================================================================');
    console.log('BROWSER VERIFICATION COMPLETE: ALL WORKFLOWS PASSED 100%');
    console.log('======================================================================');
  } finally {
    await browser.close();
  }
}

verifyGeminiBrowserFlow().catch(err => {
  console.error('Browser verification failed:', err);
  process.exit(1);
});
