/* Copyright (c) 2026 The Firefox 158 Fedora contributors.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { createServer, type IncomingHttpHeaders } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { collectFingerprint, formatFingerprint, probeFonts } from './fingerprint-report.ts';
import { startTlsProbe } from './fingerprint-tls.ts';
import { firefox } from '/opt/playwright/packages/playwright/index.mjs';

let requestHeaders: IncomingHttpHeaders = {};
const server = createServer((req, res) => {
  if (req.url === '/')
    requestHeaders = req.headers;
  res.writeHead(req.url === '/' ? 200 : 404, { 'content-type': 'text/html' });
  res.end('<!doctype html><title>probe</title><body></body>');
});
await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
const probeUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;

const browser = await firefox.launch({
  executablePath: process.env.FIREFOX_BIN ?? '/work/source/obj-baseline/dist/bin/firefox',
  headless: false,
  firefoxUserPrefs: {
    'webgl.override-unmasked-vendor': 'AMD',
    'webgl.override-unmasked-renderer': 'Radeon HD 3200 Graphics, or similar',
    'intl.accept_languages': 'en-US, en',
    'remote.experimental.dynamicstart.enabled': false,
  },
});
const tls = await startTlsProbe();
try {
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
  await page.goto(probeUrl);
  const runtime = await page.evaluate(collectFingerprint, { ...probeFonts, tlsUrl: tls.url });
  const json = formatFingerprint(runtime, requestHeaders, tls.finish(), {
    headless: false,
    firefox: browser.version(),
  });
  await mkdir('/results', { recursive: true });
  await writeFile('/results/playwright-fedora45.json', `${json}\n`);
  console.log(json);
  await context.close();
} finally {
  tls.finish();
  server.close();
  await browser.close();
}
