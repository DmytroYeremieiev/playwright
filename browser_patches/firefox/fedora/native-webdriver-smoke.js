const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const mode = process.argv[2];
if (!['direct', 'marionette', 'bidi'].includes(mode))
  throw new Error('Usage: native-webdriver-smoke.js <direct|marionette|bidi>');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(callback, timeout = 45000) {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      return await callback();
    } catch (error) {
      lastError = error;
      await delay(250);
    }
  }
  throw lastError || new Error('Timed out');
}

async function checkMarionette() {
  return waitFor(async () => {
    const socket = net.connect(2828, '127.0.0.1');
    try {
      const data = await Promise.race([
        once(socket, 'data').then(([buffer]) => buffer.toString()),
        once(socket, 'error').then(([error]) => { throw error; }),
        delay(2000).then(() => { throw new Error('Marionette handshake timed out'); }),
      ]);
      assert.match(data, /marionetteProtocol/);
      return data;
    } finally {
      socket.destroy();
    }
  });
}

async function checkBidi() {
  return waitFor(async () => {
    const socket = new WebSocket('ws://127.0.0.1:9222/session');
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        socket.close();
        reject(new Error('WebDriver BiDi session timed out'));
      }, 5000);
      socket.onopen = () => {
        socket.send(JSON.stringify({ id: 1, method: 'session.new', params: { capabilities: {} } }));
      };
      socket.onerror = () => {
        clearTimeout(timer);
        reject(new Error('WebDriver BiDi connection failed'));
      };
      socket.onmessage = event => {
        const message = JSON.parse(event.data);
        if (message.id !== 1)
          return;
        clearTimeout(timer);
        socket.close();
        if (message.error)
          reject(new Error(JSON.stringify(message)));
        else
          resolve(message.result);
      };
    });
  });
}

async function main() {
  let resolveReport;
  const reportPromise = new Promise(resolve => { resolveReport = resolve; });
  const server = http.createServer((request, response) => {
    if (request.url === '/probe') {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end(`<!doctype html><title>Native WebDriver probe</title><script>
        const descriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, 'webdriver');
        const report = {
          userAgent: navigator.userAgent,
          webdriver: navigator.webdriver,
          webdriverOwnProperty: Object.hasOwn(navigator, 'webdriver'),
          webdriverGetter: String(descriptor && descriptor.get),
        };
        fetch('/result', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(report),
        });
      </script>`);
      return;
    }
    if (request.url === '/result' && request.method === 'POST') {
      let body = '';
      request.on('data', chunk => { body += chunk; });
      request.on('end', () => {
        resolveReport(JSON.parse(body));
        response.writeHead(204);
        response.end();
      });
      return;
    }
    response.writeHead(404);
    response.end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `firefox-${mode}-`));
  const url = `http://127.0.0.1:${server.address().port}/probe`;
  const args = ['--no-remote', '--profile', profile];
  const env = { ...process.env };
  if (mode === 'marionette') {
    args.push('--marionette');
    env.MOZ_MARIONETTE = '1';
  } else if (mode === 'bidi') {
    args.push('--remote-debugging-port', '9222');
  }
  args.push(url);

  const firefox = spawn('/work/source/obj-baseline/dist/bin/firefox', args, {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  firefox.stdout.on('data', chunk => { output += chunk; });
  firefox.stderr.on('data', chunk => { output += chunk; });

  try {
    const [report, service] = await Promise.all([
      reportPromise,
      mode === 'marionette' ? checkMarionette() : mode === 'bidi' ? checkBidi() : Promise.resolve(null),
    ]);
    assert.equal(report.webdriver, false);
    assert.equal(report.webdriverOwnProperty, false);
    assert.match(report.webdriverGetter, /\[native code\]/);
    console.log(JSON.stringify({ mode, serviceActive: mode === 'direct' ? null : true, report }, null, 2));
  } catch (error) {
    console.error(output);
    throw error;
  } finally {
    if (firefox.exitCode === null && firefox.signalCode === null) {
      firefox.kill('SIGTERM');
      await Promise.race([once(firefox, 'exit'), delay(5000)]);
    }
    if (firefox.exitCode === null && firefox.signalCode === null)
      firefox.kill('SIGKILL');
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
