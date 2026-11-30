const assert = require('node:assert/strict');
const { firefox } = require('/opt/playwright/packages/playwright');

async function main() {
  let browser;
  try {
    browser = await firefox.launch({
      executablePath: '/work/source/obj-baseline/dist/bin/firefox',
      headless: false,
      firefoxUserPrefs: {
        'remote.experimental.dynamicstart.enabled': false,
      },
    });
    const page = await browser.newPage();
    await page.goto('data:text/html,<title>Firefox 158 baseline</title><h1 id="result">Playwright control works</h1>');
    assert.equal(await page.title(), 'Firefox 158 baseline');
    assert.equal(await page.locator('#result').textContent(), 'Playwright control works');

    const result = await page.evaluate(() => ({
      userAgent: navigator.userAgent,
      webdriver: navigator.webdriver,
      webdriverOwnProperty: Object.hasOwn(navigator, 'webdriver'),
      webdriverGetter: String(Object.getOwnPropertyDescriptor(Navigator.prototype, 'webdriver')?.get),
    }));
    assert.equal(result.webdriver, false);
    assert.equal(result.webdriverOwnProperty, false);
    assert.match(result.webdriverGetter, /\[native code\]/);
    console.log(JSON.stringify({
      browserVersion: browser.version(),
      headless: false,
      title: await page.title(),
      result,
    }, null, 2));
  } finally {
    if (browser)
      await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
