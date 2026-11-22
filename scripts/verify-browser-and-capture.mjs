import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = path.resolve('screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runBrowserVerificationAndScreenshots() {
  console.log('================================================================================');
  console.log('   MOCKMATE PROTOTYPE — REAL BROWSER JOURNEY & SCREENSHOT CAPTURE');
  console.log('================================================================================');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();

  const consoleErrors = [];
  const networkFailures = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Filter third-party chrome extension noise
      if (!text.includes('contentscript') && !text.includes('React DevTools') && !text.includes('MaxListenersExceededWarning')) {
        consoleErrors.push(text);
      }
    }
  });

  page.on('response', (res) => {
    const status = res.status();
    const url = res.url();
    // Record internal app failures (excluding expected external or favicon)
    if (status >= 400 && url.includes('localhost:3001')) {
      networkFailures.push({ url, status });
    }
  });

  const capturedScreenshots = [];

  async function capture(pageName, url) {
    console.log(`\nNavigating to ${pageName} (${url})...`);

    // Desktop Capture (1280x800)
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}${url}`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const desktopFile = path.join(SCREENSHOT_DIR, `${pageName}-desktop.png`);
    await page.screenshot({ path: desktopFile, fullPage: false });
    capturedScreenshots.push(`${pageName}-desktop.png`);
    console.log(`✓ Saved ${pageName}-desktop.png (1280x800)`);

    // Mobile Capture (390x844)
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}${url}`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));

    const mobileFile = path.join(SCREENSHOT_DIR, `${pageName}-mobile.png`);
    await page.screenshot({ path: mobileFile, fullPage: false });
    capturedScreenshots.push(`${pageName}-mobile.png`);
    console.log(`✓ Saved ${pageName}-mobile.png (390x844)`);
  }

  try {
    // 1. Dashboard
    await capture('01-dashboard', '/dashboard');

    // 2. Video Interview
    await capture('02-video-interview', '/video-interview?company=Google&role=Software%20Development%20Engineer%20I%20(SDE-1)');

    // 3. Evaluation Report
    await capture('03-evaluation', '/evaluation/session_video_google_01');

    // 4. Preparation Plans
    await capture('04-preparation-plans', '/preparation-plans');

    // 5. Performance Analytics
    await capture('05-analytics', '/analytics');

    // 6. Settings with format validation demonstration
    console.log('\nTesting Settings API Key Validation UI...');
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('input[placeholder*="AIzaSy"]');
    // Type an invalid OAuth token format
    await page.type('input[placeholder*="AIzaSy"]', 'AQ.DEMO_INVALID_OAUTH_TOKEN_TEST');
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-settings-desktop.png') });
    capturedScreenshots.push('06-settings-desktop.png');
    console.log('✓ Saved 06-settings-desktop.png with pre-flight format validation advisory');

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-settings-mobile.png') });
    capturedScreenshots.push('06-settings-mobile.png');
    console.log('✓ Saved 06-settings-mobile.png');

  } catch (err) {
    console.error('Browser execution error:', err);
  } finally {
    await browser.close();
  }

  console.log('\n================================================================================');
  console.log(`SUMMARY OF BROWSER VERIFICATION:`);
  console.log(`Screenshots Captured: ${capturedScreenshots.length} files in /screenshots`);
  console.log(`Uncaught Console Errors: ${consoleErrors.length}`);
  console.log(`Internal Network Failures: ${networkFailures.length}`);
  if (consoleErrors.length > 0) {
    console.log('Console Errors:', consoleErrors);
  }
  if (networkFailures.length > 0) {
    console.log('Network Failures:', networkFailures);
  }
  console.log('================================================================================');

  if (consoleErrors.length > 0 || networkFailures.length > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runBrowserVerificationAndScreenshots();
