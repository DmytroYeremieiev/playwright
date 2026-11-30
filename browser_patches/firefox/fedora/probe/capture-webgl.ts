/* Copyright (c) 2026 The Firefox 158 Fedora contributors.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { firefox } from '/opt/playwright/packages/playwright/index.mjs';

const mode = process.argv[2];
assert.ok(mode === 'direct' || mode === 'playwright', 'Usage: capture-webgl.ts <direct|playwright>');
const scene = await readFile('/reference/webgl-158/scene.html', 'utf8');
let resolveCapture: ((value: { report: unknown; firstFrame: Buffer }) => void) | undefined;
const capturePromise = new Promise<{ report: unknown; firstFrame: Buffer }>(resolve => { resolveCapture = resolve; });
let failure: Error | undefined;

const server = createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(scene);
    return;
  }
  if (req.method === 'POST' && req.url === '/frames') {
    const chunks: Buffer[] = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      try {
        const report = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        assert.equal(report.w, 384);
        assert.equal(report.h, 256);
        assert.equal(report.frames.length, 2);
        const frames = report.frames.map((frame: string) => Buffer.from(frame, 'base64'));
        assert.equal(frames[0].length, 384 * 256 * 4);
        assert.equal(frames[1].length, 384 * 256 * 4);
        const hashes = frames.map(frame => createHash('sha256').update(frame).digest('hex'));
        const result = {
          mode: mode === 'direct' ? 'native-desktop' : 'playwright-headed',
          width: report.w,
          height: report.h,
          userAgent: report.ua,
          webdriver: report.webdriver,
          renderer: report.renderer,
          attributes: report.attributes,
          hashes,
          redrawsMatch: hashes[0] === hashes[1],
        };
        res.writeHead(204);
        res.end();
        resolveCapture?.({ report: result, firstFrame: frames[0] });
      } catch (error) {
        failure = error instanceof Error ? error : new Error(String(error));
        res.writeHead(400);
        res.end(String(error));
        resolveCapture?.({ report: null, firstFrame: Buffer.alloc(0) });
      }
    });
    return;
  }
  if (req.method === 'POST' && req.url === '/failure') {
    res.writeHead(204);
    res.end();
    return;
  }
  res.writeHead(404);
  res.end();
});
server.listen(0, '127.0.0.1');
await new Promise<void>(resolve => server.once('listening', resolve));
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;

let browser: Awaited<ReturnType<typeof firefox.launch>> | undefined;
let directFirefox: ChildProcess | undefined;
try {
  if (mode === 'playwright') {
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
    await page.goto(url);
  } else {
    const profile = mkdtempSync(join(tmpdir(), 'firefox-webgl-'));
    writeFileSync(join(profile, 'user.js'), [
      'user_pref("layout.css.devPixelsPerPx", "1.5789473684210527");',
      'user_pref("ui.systemUsesDarkTheme", 1);',
      'user_pref("webgl.override-unmasked-vendor", "AMD");',
      'user_pref("webgl.override-unmasked-renderer", "Radeon HD 3200 Graphics, or similar");',
      'user_pref("intl.accept_languages", "en-US, en");',
      'user_pref("remote.experimental.dynamicstart.enabled", false);',
      '',
    ].join('\n'));
    directFirefox = spawn('/work/source/obj-baseline/dist/bin/firefox', [
      '--no-remote', '--profile', profile, url,
    ], { env: process.env, stdio: ['ignore', 'inherit', 'inherit'] });
  }

  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('WebGL capture timed out')), 60000));
  const { report, firstFrame } = await Promise.race([capturePromise, timeout]);
  if (failure)
    throw failure;
  assert.ok(report);
  assert.equal(report.redrawsMatch, true);
  assert.equal(report.webdriver, false);
  await writeFile(`/results/webgl-${mode}.json`, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(`/results/webgl-${mode}.rgba`, firstFrame);
  console.log(JSON.stringify(report, null, 2));
} finally {
  server.close();
  if (browser)
    await browser.close();
  if (directFirefox && directFirefox.exitCode === null && directFirefox.signalCode === null)
    directFirefox.kill('SIGTERM');
}
