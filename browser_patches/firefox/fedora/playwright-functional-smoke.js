const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const { firefox } = require('/opt/playwright/packages/playwright');

async function main() {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end(`<!doctype html>
        <title>Functional smoke</title>
        <input id="name">
        <button id="button" onclick="document.querySelector('#result').textContent = 'clicked'">Click</button>
        <span id="result"></span>
        <iframe src="http://localhost:${server.address().port}/frame"></iframe>
        <input id="file" type="file">
        <input id="directory" type="file" webkitdirectory>`);
      return;
    }
    if (url.pathname === '/second') {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end('<!doctype html><title>Second page</title><h1 id="second">Navigation passed</h1>');
      return;
    }
    if (url.pathname === '/frame') {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end('<!doctype html><title>Frame</title><span id="frame-result">Cross-site frame passed</span>');
      return;
    }
    response.writeHead(404);
    response.end();
  });
  server.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));

  fs.writeFileSync('/tmp/playwright-single-file.txt', 'single file content');
  fs.mkdirSync('/tmp/playwright-upload-dir', { recursive: true });
  fs.writeFileSync('/tmp/playwright-upload-dir/nested.txt', 'directory file content');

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
    const prefix = `http://127.0.0.1:${server.address().port}`;

    await page.goto(`${prefix}/second`);
    assert.equal(await page.locator('#second').textContent(), 'Navigation passed');
    await page.goto(prefix);
    assert.equal(await page.title(), 'Functional smoke');

    await page.locator('#name').fill('Playwright');
    assert.equal(await page.locator('#name').inputValue(), 'Playwright');

    await page.locator('#button').click();
    assert.equal(await page.locator('#result').textContent(), 'clicked');

    assert.equal(
      await page.frameLocator('iframe').locator('#frame-result').textContent(),
      'Cross-site frame passed',
    );

    await page.locator('#file').setInputFiles('/tmp/playwright-single-file.txt');
    const singleFile = await page.locator('#file').evaluate(async input => ({
      name: input.files[0].name,
      content: await input.files[0].text(),
    }));
    assert.deepEqual(singleFile, { name: 'playwright-single-file.txt', content: 'single file content' });

    await page.locator('#directory').setInputFiles('/tmp/playwright-upload-dir');
    const directoryFile = await page.locator('#directory').evaluate(async input => ({
      name: input.files[0].name,
      relativePath: input.files[0].webkitRelativePath,
      content: await input.files[0].text(),
    }));
    assert.deepEqual(directoryFile, {
      name: 'nested.txt',
      relativePath: 'playwright-upload-dir/nested.txt',
      content: 'directory file content',
    });

    const webdriver = await page.evaluate(() => navigator.webdriver);
    assert.equal(webdriver, false);
    console.log(JSON.stringify({
      click: 'passed',
      fill: 'passed',
      navigation: 'passed',
      crossSiteFrame: 'passed',
      singleFileInput: 'passed',
      directoryFileInput: 'passed',
      webdriver,
    }, null, 2));
  } finally {
    if (browser)
      await browser.close();
    server.close();
    fs.rmSync('/tmp/playwright-single-file.txt', { force: true });
    fs.rmSync('/tmp/playwright-upload-dir', { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
