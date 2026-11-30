/* Copyright (c) 2026 The Firefox 158 Fedora contributors.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectFingerprint, formatFingerprint, probeFonts } from './fingerprint-report.ts';
import { startTlsProbe } from './fingerprint-tls.ts';

const pagePath = `/${randomUUID()}`;
let capture: { path: string; headers: IncomingHttpHeaders; firefox: string; tls: Awaited<ReturnType<typeof startTlsProbe>> } | undefined;
let firefox: ChildProcess | undefined;
let finished = false;

const reportHeaders = new Set([
  'host', 'user-agent', 'accept', 'accept-language', 'accept-encoding', 'connection',
  'upgrade-insecure-requests', 'priority', 'dnt', 'sec-gpc',
  'sec-fetch-dest', 'sec-fetch-mode', 'sec-fetch-site', 'sec-fetch-user',
]);

function capturePage(savePath: string, tlsUrl: string) {
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Desktop Firefox fingerprint</title>
<body><pre id="status">Collecting the report…</pre><script type="module">
  try {
    const runtime = await (${collectFingerprint.toString()})(${JSON.stringify({ ...probeFonts, tlsUrl })});
    const response = await fetch(${JSON.stringify(savePath)}, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(runtime)
    });
    if (!response.ok) throw new Error(await response.text());
    document.querySelector('#status').textContent = 'Saved';
  } catch (error) {
    document.querySelector('#status').textContent = 'Capture failed. ' + error.message;
  }
</script></body></html>`;
}

function stopFirefox() {
  if (firefox && firefox.exitCode === null && firefox.signalCode === null)
    firefox.kill('SIGTERM');
}

const server = createServer(async (req, res) => {
  const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  if (req.headers.host !== host) {
    res.writeHead(403).end();
    return;
  }
  if (req.method === 'GET' && req.url === pagePath) {
    const version = req.headers['user-agent']?.match(/Firefox\/([\d.]+)/);
    if (!version) {
      res.writeHead(400).end('Open this URL in desktop Firefox.');
      return;
    }
    let tls: Awaited<ReturnType<typeof startTlsProbe>>;
    try {
      tls = await startTlsProbe();
    } catch (error) {
      console.error(error);
      res.writeHead(500).end('Could not start the loopback TLS measurement.');
      return;
    }
    capture?.tls.finish();
    capture = {
      tls,
      path: `${pagePath}/${randomUUID()}`,
      headers: Object.fromEntries(Object.entries(req.headers).filter(([name]) => reportHeaders.has(name))),
      firefox: version[1],
    };
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(capturePage(capture.path, tls.url));
    return;
  }
  if (!capture || req.method !== 'POST' || req.url !== capture.path) {
    res.writeHead(404).end();
    return;
  }
  if (req.headers.origin !== `http://${host}` || req.headers['content-type'] !== 'application/json') {
    res.writeHead(403).end();
    return;
  }

  const { headers, firefox: version } = capture;
  const tls = capture.tls.finish();
  capture = undefined;
  try {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 1024 * 1024) {
        res.writeHead(413).end('Report is too large.');
        return;
      }
      chunks.push(chunk);
    }
    const runtime = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const json = formatFingerprint(runtime, headers, tls, { headless: null, firefox: version });
    await mkdir('/results', { recursive: true });
    await writeFile('/results/linux-native-fedora45.json', `${json}\n`);
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(json + '\n');
    console.log(json);
    finished = true;
    server.close();
    stopFirefox();
  } catch (error) {
    console.error(error);
    res.writeHead(500).end('Could not save the report.');
    server.close();
    stopFirefox();
  }
});

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address() as AddressInfo;
  const profile = mkdtempSync(join(tmpdir(), 'firefox-direct-fingerprint-'));
  writeFileSync(join(profile, 'user.js'), [
    'user_pref("layout.css.devPixelsPerPx", "1.5789473684210527");',
    'user_pref("ui.systemUsesDarkTheme", 1);',
    'user_pref("webgl.override-unmasked-vendor", "AMD");',
    'user_pref("webgl.override-unmasked-renderer", "Radeon HD 3200 Graphics, or similar");',
    'user_pref("remote.experimental.dynamicstart.enabled", false);',
    '',
  ].join('\n'));
  firefox = spawn(process.env.FIREFOX_BIN ?? '/work/source/obj-baseline/dist/bin/firefox', [
    '--no-remote', '--profile', profile,
    '--width', '1547', '--height', '1223',
    `http://127.0.0.1:${port}${pagePath}`,
  ], { env: process.env, stdio: ['ignore', 'inherit', 'inherit'] });
  firefox.once('error', error => {
    console.error(error);
    server.close();
    process.exitCode = 1;
  });
  firefox.once('exit', code => {
    if (!finished && code !== 0) {
      console.error(`Firefox exited before capture with code ${code}`);
      server.close();
      process.exitCode = 1;
    }
  });
});

setTimeout(() => {
  if (!finished) {
    console.error('Direct fingerprint capture timed out');
    capture?.tls.finish();
    server.close();
    stopFirefox();
    process.exitCode = 1;
  }
}, 90000).unref();
