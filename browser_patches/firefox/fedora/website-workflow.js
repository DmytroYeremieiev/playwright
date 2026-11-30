const assert = require('node:assert/strict');
const { firefox } = require('/opt/playwright/packages/playwright');

const challengeTitles = [
  'just a moment...',
  'attention required! | cloudflare',
  'security check',
  'access denied',
  'cloudflare',
  'robot or human?',
];

async function inspectPage(page, response) {
  const title = await page.title();
  const lowerTitle = title.toLowerCase();
  const challengeMarkers = await page.locator('#challenge-running, #challenge-stage, .cf-browser-verification, #cf-wrapper').count();
  const challengeTitle = challengeTitles.some(value => lowerTitle.includes(value));
  const status = response ? response.status() : null;
  const hasSiteContent = await page.locator('#site-content').count() > 0;
  const result = {
    status,
    finalUrl: page.url(),
    title,
    hasSiteContent,
    challengeDetected: challengeMarkers > 0 || challengeTitle || ([403, 429, 503].includes(status) && !hasSiteContent),
  };
  assert.equal(result.challengeDetected, false, `Website challenge detected: ${JSON.stringify(result)}`);
  return result;
}

async function main() {
  let browser;
  try {
    browser = await firefox.launch({
      executablePath: '/work/source/obj-baseline/dist/bin/firefox',
      headless: false,
      firefoxUserPrefs: {
        'webgl.override-unmasked-vendor': 'AMD',
        'webgl.override-unmasked-renderer': 'Radeon HD 3200 Graphics, or similar',
        'intl.accept_languages': 'en-US, en',
        'remote.experimental.dynamicstart.enabled': false,
      },
    });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 955 },
      screen: { width: 2432, height: 1368 },
      deviceScaleFactor: 1.5789473684210527,
      timezoneId: 'Europe/Istanbul',
      colorScheme: 'dark',
      reducedMotion: 'no-preference',
      hasTouch: false,
    });
    const page = await context.newPage();
    const homeResponse = await page.goto('https://www.ft.com', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    const home = await inspectPage(page, homeResponse);

    const articleUrl = await page.locator('a[href*="/content/"]').first().getAttribute('href');
    assert.ok(articleUrl, 'No article link was found on the Financial Times homepage');
    const resolvedArticleUrl = new URL(articleUrl, page.url()).href;
    const articleResponse = await page.goto(resolvedArticleUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    const article = await inspectPage(page, articleResponse);
    const webdriver = await page.evaluate(() => navigator.webdriver);
    assert.equal(webdriver, false);

    console.log(JSON.stringify({ home, article, webdriver, tabs: context.pages().length }, null, 2));
    await context.close();
  } finally {
    if (browser)
      await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
