/* Copyright (c) 2026 The Firefox 158 Fedora contributors.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import type { IncomingHttpHeaders } from 'node:http';
import { hostname } from 'node:os';
import { join, resolve } from 'node:path';
import type { TlsReport } from './fingerprint-tls.ts';

// Fonts that ship with macOS only, and fonts typical of Linux distributions (incl. the Debian
// packages Playwright's `install --with-deps firefox` pulls in). Arial and the like are on neither
// list: Linux images often alias them to metric-compatible fonts, so their presence proves nothing.
const MAC_FONTS = [
  'Helvetica Neue',
  'Lucida Grande',
  'Geneva',
  'Menlo',
  'Monaco',
  'Avenir',
  'Avenir Next',
  'Futura',
  'Optima',
  'Gill Sans',
  'Hoefler Text',
  'Apple Color Emoji',
  'Apple SD Gothic Neo',
  'PingFang SC',
  'Hiragino Sans',
];
const LINUX_FONTS = [
  'DejaVu Sans',
  'DejaVu Serif',
  'Liberation Sans',
  'Liberation Serif',
  'Liberation Mono',
  'Noto Sans',
  'Noto Color Emoji',
  'FreeSans',
  'Ubuntu',
  'Cantarell',
  'WenQuanYi Zen Hei',
  'Droid Sans',
];

export const probeFonts = { macFonts: MAC_FONTS, linuxFonts: LINUX_FONTS };

// Both callers serialize this function into the page, so its browser-side helpers live inside it.
export async function collectFingerprint({ macFonts, linuxFonts, tlsUrl }: typeof probeFonts & { tlsUrl: string }) {
  async function measureAsync<T>(read: (signal: AbortSignal) => Promise<T>) {
    const signal = AbortSignal.timeout(4000);
    try {
      const value = await Promise.race([
        read(signal),
        new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true })),
      ]);
      return { status: 'measured', ...value };
    } catch (error) {
      return { status: signal.aborted ? 'timeout' : 'unavailable', error: error instanceof Error ? error.name : 'Error' };
    }
  }

  async function renderAudio() {
    const context = new OfflineAudioContext(1, 4096, 44100);
    const oscillator = context.createOscillator();
    oscillator.type = 'triangle';
    oscillator.frequency.value = 1000;
    const compressor = context.createDynamicsCompressor();
    oscillator.connect(compressor);
    compressor.connect(context.destination);
    oscillator.start();
    const rendered = await context.startRendering();
    const digest = await crypto.subtle.digest('SHA-256', rendered.getChannelData(0).slice().buffer);
    return {
      sampleRate: rendered.sampleRate,
      frames: rendered.length,
      pcmSha256: Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join(''),
    };
  }

  async function readWebRtc(signal: AbortSignal) {
    const connection = new RTCPeerConnection({ iceServers: [] });
    const close = () => connection.close();
    signal.addEventListener('abort', close, { once: true });
    let timer: number | undefined;
    const candidates = new Set<string>();
    connection.onicecandidate = ({ candidate }) => {
      if (candidate)
        candidates.add([candidate.type, candidate.protocol, candidate.tcpType].filter(Boolean).join('/'));
    };
    try {
      connection.createDataChannel('probe');
      const offer = await connection.createOffer();
      const gathered = new Promise<string>(resolve => {
        connection.onicegatheringstatechange = () => {
          if (connection.iceGatheringState === 'complete')
            resolve('complete');
        };
        timer = window.setTimeout(() => resolve('timeout'), 1500);
      });
      await connection.setLocalDescription(offer);
      const iceGathering = await gathered;
      return {
        audioCodecs: RTCRtpReceiver.getCapabilities('audio')?.codecs ?? [],
        videoCodecs: RTCRtpReceiver.getCapabilities('video')?.codecs ?? [],
        iceGathering,
        localCandidateTypes: [...candidates].sort(),
      };
    } finally {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', close);
      connection.close();
    }
  }

  const [audio, webRTC] = await Promise.all([
    measureAsync(renderAudio),
    measureAsync(readWebRtc),
    // The listener closes after reading the ClientHello, before HTTP or certificate validation.
    fetch(tlsUrl, {
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(3000),
    }).catch(() => {}),
  ]);
  // Width/height of a test string in `"<font>", <fallback>` differs from the bare fallback only
  // if the font is installed. Two fallbacks, so a font that matches one of them still counts.
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const sample = 'mmmmmmmmmmlli1WQ@#&%';
  const measure = (family: string) => {
    ctx.font = `72px ${family}`;
    const m = ctx.measureText(sample);
    return `${m.width}/${m.actualBoundingBoxAscent}/${m.actualBoundingBoxDescent}`;
  };
  const fallbacks = ['monospace', 'serif'];
  const base = fallbacks.map(measure);
  const installed = (font: string) => fallbacks.some((f, i) => measure(`"${font}", ${f}`) !== base[i]);

  const gl = document.createElement('canvas').getContext('webgl');
  const debug = gl?.getExtension('WEBGL_debug_renderer_info');
  const webgl = gl
    ? {
      vendor: gl.getParameter(gl.VENDOR),
      renderer: gl.getParameter(gl.RENDERER),
      unmaskedVendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : null,
      unmaskedRenderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
    }
    : null;

  const art = document.createElement('canvas');
  art.width = 280;
  art.height = 60;
  const a = art.getContext('2d')!;
  a.textBaseline = 'top';
  a.font = '16px sans-serif';
  a.fillStyle = '#f60';
  a.fillRect(100, 1, 62, 20);
  a.fillStyle = '#069';
  a.fillText('Fingerprint probe, 😃 Ωμέγα', 2, 15);
  a.strokeStyle = 'rgba(102, 204, 0, 0.7)';
  a.arc(50, 30, 20, 0, Math.PI * 2);
  a.stroke();

  const nav = navigator as Navigator & { oscpu?: string; buildID?: string; temp?: string };
  // A masking shim would show up as an own property or a non-native getter (docs, ADR #12).
  const webdriverGetter = Object.getOwnPropertyDescriptor(Navigator.prototype, 'webdriver')?.get;
  return {
    navigator: {
      userAgent: nav.userAgent,
      platform: nav.platform,
      oscpu: nav.oscpu ?? null,
      appVersion: nav.appVersion,
      buildID: nav.buildID ?? null,
      language: nav.language,
      languages: [...nav.languages],
      hardwareConcurrency: nav.hardwareConcurrency,
      maxTouchPoints: nav.maxTouchPoints,
      temp: nav.temp ?? null,
      webdriver: nav.webdriver,
      webdriverOwnProperty: Object.prototype.hasOwnProperty.call(nav, 'webdriver'),
      webdriverGetter: webdriverGetter ? Function.prototype.toString.call(webdriverGetter) : null,
      pdfViewerEnabled: nav.pdfViewerEnabled,
      plugins: nav.plugins.length,
    },
    screen: {
      width: screen.width,
      height: screen.height,
      availWidth: screen.availWidth,
      availHeight: screen.availHeight,
      colorDepth: screen.colorDepth,
      devicePixelRatio: window.devicePixelRatio,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      outerWidth: window.outerWidth,
      outerHeight: window.outerHeight,
    },
    intl: {
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      locale: Intl.DateTimeFormat().resolvedOptions().locale,
      timezoneOffsetMinutes: new Date().getTimezoneOffset(),
    },
    media: {
      prefersDarkScheme: matchMedia('(prefers-color-scheme: dark)').matches,
      prefersReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      hover: matchMedia('(hover: hover)').matches,
      pointerFine: matchMedia('(pointer: fine)').matches,
    },
    audio,
    webRTC,
    webgl,
    canvasDataUrl: art.toDataURL(),
    fonts: {
      mac: macFonts.filter(installed),
      linux: linuxFonts.filter(installed),
    },
  };
}

export function formatFingerprint(
  runtime: Awaited<ReturnType<typeof collectFingerprint>>,
  requestHeaders: IncomingHttpHeaders,
  tls: TlsReport,
  { headless, firefox, simulateWebdriverFalse = false }: { headless: boolean | null; firefox: string; simulateWebdriverFalse?: boolean },
) {
  const { canvasDataUrl, ...report } = runtime;
  const contradictions: string[] = [];
  // What each OS's own Firefox reports; the UA decides which one is expected.
  const OS_SIGNS = {
    macOS: { ua: /Macintosh|Mac OS X/, platform: 'Mac', oscpu: 'Mac OS X', appVersion: 'Macintosh' },
    Linux: { ua: /X11|Linux/, platform: 'Linux', oscpu: 'Linux', appVersion: 'X11' },
    Windows: { ua: /Windows/, platform: 'Win', oscpu: 'Windows', appVersion: 'Windows' },
  };
  const claimed = (Object.keys(OS_SIGNS) as (keyof typeof OS_SIGNS)[]).find(os =>
    OS_SIGNS[os].ua.test(report.navigator.userAgent),
  );
  if (claimed) {
    const signs = OS_SIGNS[claimed];
    const { platform, oscpu, appVersion } = report.navigator;
    if (!platform.startsWith(signs.platform))
      contradictions.push(`UA claims ${claimed}; navigator.platform=${platform}`);
    if (oscpu !== null && !oscpu.includes(signs.oscpu))
      contradictions.push(`UA claims ${claimed}; navigator.oscpu=${oscpu}`);
    if (!appVersion.includes(signs.appVersion))
      contradictions.push(`UA claims ${claimed}; navigator.appVersion=${appVersion}`);
    if (claimed === 'macOS' && report.fonts.mac.length === 0)
      contradictions.push('UA claims macOS; no macOS-only fonts');
    if (claimed !== 'macOS' && report.fonts.mac.length > 0)
      contradictions.push(`UA claims ${claimed}; macOS fonts installed: ${report.fonts.mac.join(', ')}`);
    if (claimed !== 'Linux' && report.fonts.linux.length > 0)
      contradictions.push(`UA claims ${claimed}; Linux fonts installed: ${report.fonts.linux.join(', ')}`);
  } else {
    contradictions.push(`UA names no known OS: ${report.navigator.userAgent}`);
  }
  // Unusual on any desktop, whatever the UA says: a machine without a GPU.
  const renderer = `${report.webgl?.renderer ?? ''} ${report.webgl?.unmaskedRenderer ?? ''}`;
  if (/llvmpipe|mesa offscreen|swiftshader|softpipe/i.test(renderer))
    contradictions.push(`software WebGL renderer=${renderer.trim()}`);
  if (!report.webgl)
    contradictions.push('WebGL unavailable');
  if (report.navigator.webdriver)
    contradictions.push('navigator.webdriver=true');
  const uaHeader = requestHeaders['user-agent'];
  if (uaHeader !== report.navigator.userAgent)
    contradictions.push(`User-Agent header differs from navigator: ${uaHeader}`);

  return JSON.stringify(
      {
        probedAt: new Date().toISOString(),
        ...(simulateWebdriverFalse && { simulatedWebdriver: false }),
        host: { os: process.platform, arch: process.arch, headless, firefox },
        ...report,
        canvasSha256: createHash('sha256').update(canvasDataUrl).digest('hex').slice(0, 16),
        requestHeaders,
        tls,
        contradictions,
      },
      null,
      2,
  );
}

export async function saveFingerprint(json: string, filename = `${hostname().replaceAll('/', '_')}.json`) {
  const directory = resolve(import.meta.dirname, '../../../../fingerprint');
  const reportPath = join(directory, filename);
  const temporaryPath = join(directory, `.${randomUUID()}.tmp`);
  await mkdir(directory, { recursive: true });
  try {
    await writeFile(temporaryPath, `${json}\n`, { flag: 'wx' });
    await rename(temporaryPath, reportPath);
  } finally {
    await rm(temporaryPath, { force: true });
  }
  return reportPath;
}
