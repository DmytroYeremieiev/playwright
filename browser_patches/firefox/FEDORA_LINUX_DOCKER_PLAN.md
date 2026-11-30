# Fedora Linux x86_64 Docker build plan

Status: **Draft for owner review**. This document does not authorize a build or implementation.

## Objective

Produce a custom Firefox 158 build for Fedora Linux x86_64 and run it in a local Fedora Docker container with:

- `headless: false` and Xvfb.
- One website in one tab.
- A fingerprint based on the supplied `playwright-linux-native.json` report.
- `navigator.webdriver === false` in Playwright-controlled Juggler sessions.
- Native browser APIs, without JavaScript property overrides.

The scope is the measured fingerprint. This plan does not guarantee that every automation detector will accept the browser.

## Baseline and version

The reference report uses Firefox 158 on Fedora Linux x86_64. The current `my-build` checkout uses Firefox 160.

Do not build Firefox 160 and change only its user agent. Browser behavior, TLS, codecs, and other version-dependent values would remain at 160.

Use the Firefox 158-compatible Playwright revision:

- Playwright browser revision: `1564`.
- Firefox source revision: `3c71aeacdb296402e41fb2084b13e797d1770642`.
- Playwright commit containing that pin: `41e6a18b3`.

Use the matching Firefox 158 Juggler sources and port the custom desktop changes onto them. Do not apply the current Firefox 160 patch file unchanged to Firefox 158.

## Responsibility by layer

| Values | Owner | Planned action |
| --- | --- | --- |
| `navigator.webdriver` | Native Firefox build | Remove the Juggler reporting patch. |
| Native WebDriver getter and property ownership | Native Firefox build | Keep the native implementation; do not inject JavaScript. |
| User agent, platform, `oscpu`, and `appVersion` | Native Firefox build | Build actual Firefox 158; do not override these values. |
| PDF viewer and five plugins | Native Firefox build | Keep desktop defaults and do not install `playwright.cfg`. |
| HTTP headers | Native Firefox build | Let Firefox generate them; do not use header overrides. |
| WebGL vendor and renderer strings | Playwright launch settings | Use Firefox's existing WebGL override preferences. |
| Viewport, screen, and device pixel ratio | Playwright launch settings | Use `viewport`, `screen`, and `deviceScaleFactor`. |
| Dark scheme and reduced motion | Playwright launch settings | Use `colorScheme` and `reducedMotion`. |
| Hover and fine pointer | Headed Firefox under Xvfb | Measure them; do not hardcode them. |
| Timezone | Fedora container and Playwright | Set the system timezone and a matching context setting. |
| Locale and languages | Playwright launch settings | Use `locale: 'en-US'`. |
| CPU count | Docker configuration | Give the container access to 32 logical processors. |
| Fonts and font rendering | Fedora container | Install the reference font packages and measure the result. |
| Audio and WebRTC codecs | Native build and Fedora libraries | Keep native implementations and compare measurements. |
| WebRTC connectivity | Docker networking | Enable networking; do not hardcode candidates. |
| TLS ClientHello | Firefox/NSS build and Fedora crypto policy | Measure first; use system NSS or a native change only if required. |
| Canvas and audio hashes | Native browser | Do not hardcode hashes. |
| WebGL rendered pixels | Graphics environment | Do not expect renderer-string preferences to change rendered output. |

## Playwright launch settings

Use these per-session values as the starting point:

```js
{
  headless: false,
  viewport: { width: 1280, height: 955 },
  screen: { width: 2432, height: 1368 },
  deviceScaleFactor: 1.5789473684210527,
  locale: 'en-US',
  timezoneId: 'Europe/Istanbul',
  colorScheme: 'dark',
  reducedMotion: 'no-preference',
  hasTouch: false,
  firefoxUserPrefs: {
    'webgl.override-unmasked-vendor': 'AMD',
    'webgl.override-unmasked-renderer':
      'Radeon HD 3200 Graphics, or similar',
    'remote.experimental.dynamicstart.enabled': false,
  },
}
```

Do not add a user-agent override, platform override, extra HTTP headers, CSP bypass, or HTTPS-error bypass.

Do not also set `layout.css.devPixelsPerPx` when using Playwright's `deviceScaleFactor`, because that can apply scaling twice.

## Fedora build plan

1. Preserve the custom changes on `my-build`.
2. Establish a Firefox 158 source and Juggler baseline using the revisions above.
3. Port the desktop build configuration and Juggler compatibility changes to that baseline.
4. Remove the Juggler-specific `Navigator::Webdriver()` result so Juggler sessions return `false`.
5. Keep the desktop PDF viewer and plugin behavior.
6. Do not add native overrides for screen, CPU, timezone, locale, fonts, WebGL, hashes, or HTTP headers.
7. Use a separate Firefox source and object directory from the existing macOS Firefox 160 checkout.
8. Build and package Firefox inside a Fedora x86_64 environment after this plan is approved.

A macOS host can host the Fedora environment through Docker or a virtual machine. On Apple Silicon, use `linux/amd64` emulation or, preferably, an x86_64 Linux builder for this large build.

## Fedora runtime container

Use the same Fedora release for the build and runtime environments where practical.

Configure:

- Xvfb with a `2432x1368x24` display.
- A basic window manager.
- `DISPLAY` pointing to Xvfb.
- `TZ=Europe/Istanbul` and the required timezone data.
- The font families in the reference report.
- Access to 32 logical processors.
- Normal container networking.
- No `MOZ_MARIONETTE` environment variable.
- No `--marionette` or `--remote-debugging-port` arguments.

Run Firefox with `headless: false`. Starting Xvfb while Firefox remains headless does not meet the requirement.

## TLS approach

The reference Fedora capture does not offer SHA-1 signature algorithms 515 and 513, while the tested Mozilla Linux Docker builds do.

TLS belongs to the NSS and crypto-policy layer, not Playwright.

1. Build custom Firefox 158 without a special TLS change.
2. Capture its ClientHello in the Fedora container.
3. If algorithms 515 and 513 remain, test Fedora's system NSS and crypto policy.
4. Add a native TLS change only if system configuration cannot reproduce the target.

Do not hardcode the recorded TLS arrays in JavaScript.

## WebGL limitation

The proposed preferences can reproduce these strings:

```text
vendor:            Mozilla
renderer:          Radeon HD 3200 Graphics, or similar
unmaskedVendor:    AMD
unmaskedRenderer:  Radeon HD 3200 Graphics, or similar
```

They cannot make Mesa llvmpipe produce the same pixels as the reference AMD graphics environment. The recorded pixel difference can remain.

The owner must decide whether the first version only needs matching WebGL strings or also needs matching rendered output. Matching output requires a compatible GPU and driver setup and may not be achievable with Xvfb alone.

## Verification

1. Capture a direct-launch report from the custom Fedora build.
2. Capture a Playwright-controlled report from the same executable and container.
3. Compare both reports with `playwright-linux-native.json`.
4. Require `navigator.webdriver === false`, a native getter, and `webdriverOwnProperty === false`.
5. Require the target screen, viewport, DPR, locale, timezone, media, PDF, plugin, font, header, codec, and TLS values.
6. Compare WebGL rendered pixels separately from the reported strings.
7. Run basic Playwright click, fill, navigation, and frame tests.
8. Test the intended website workflow.

Exclude timestamps, loopback ports, and the recorded canvas hash from exact matching. The supplied comparison shows that the canvas hash changes between fresh launches.

## Implementation order

1. Prepare the Firefox 158 source and Juggler baseline.
2. Port the desktop changes and the native WebDriver reporting change.
3. Add the Fedora x86_64 build and packaging configuration.
4. Add the Fedora Xvfb runtime image.
5. Add the Playwright launch settings.
6. Capture and compare fingerprints.
7. Address only measured differences, with separate owner review for TLS or GPU changes.

## Owner decisions

- Approve Firefox 158 as the baseline instead of recapturing the reference with Firefox 160.
- Approve Fedora x86_64 as both the build and runtime environment.
- Decide whether WebGL string matching is sufficient for the first version.
- Review any later NSS or GPU changes separately.
