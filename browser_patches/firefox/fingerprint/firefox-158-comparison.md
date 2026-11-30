# Firefox 158 fingerprint comparison

The three Fedora host captures used the installed Firefox 158.0 on the same Fedora x64 host. The native desktop session opened the probe manually. Playwright launched the same Firefox executable once with a visible window and once headlessly.

**The only navigator field that distinguished the manual session from both Playwright sessions was `navigator.webdriver`.** Headed Playwright matched the native desktop’s display resolution, scaling, dark-mode preference, and pointer capabilities. Headless Playwright reported different values for all four. The audio, WebRTC, WebGL, and TLS measurements matched across all three.

## Browser measurements that differed on Fedora

| Measurement | Native desktop | Playwright headed | Playwright headless |
|---|---:|---:|---:|
| WebDriver active | No | Yes | Yes |
| Screen and available area | 2432 × 1368 | 2432 × 1368 | 1366 × 768 |
| Page viewport | 1547 × 1138 | 1280 × 955 | 1366 × 682 |
| Outer window | 1638 × 1314 | 1371 × 1131 | 1366 × 768 |
| Device pixel ratio (rounded) | 1.579 | 1.579 | 1 |
| Prefers dark color scheme | Yes | Yes | No |
| Primary pointer supports hover | Yes | Yes | No |
| Primary pointer is fine | Yes | Yes | No |
| Canvas hash | `1a94f52e817a14cb` | `168aef22737b7202` | `4a6a281fa99def0f` |

The probe flagged `navigator.webdriver=true` in both Playwright reports. The native report had an empty flag list. This records the same WebDriver observation twice.

## What the canvas restart test showed

The canvas hash changed on every fresh launch even when Firefox reused the same profile and loopback URL. Direct Firefox and Playwright each produced **14 distinct hashes in 14 launches** with a reused profile (seven headed and seven headless per launcher). Two redraws within the same session matched in all 28 launches. A restart with the mode held constant was enough to produce a different hash, so the three hash values above cannot identify the launch mode.

## WebGL scene and pixel hashes

**All three Firefox 158 modes rendered this scene identically on the Fedora host.** Each mode ran in three fresh profiles and drew the scene twice per launch. All 18 reads of the 384 × 256 framebuffer produced the same SHA-256 hash.

![Three shaded spheres on a checkerboard floor, rendered in Firefox 158](webgl-158/scene.png)

| First capture from each mode | Differing pixels out of 98,304 | Largest RGBA channel difference (0–255) |
|---|---:|---:|
| Native desktop vs. Playwright headed | 0 | 0 |
| Native desktop vs. Playwright headless | 0 | 0 |
| Playwright headed vs. Playwright headless | 0 | 0 |

The shared pixel hash was `e62559bd7a7cdb027269e584933c4a04f6a9fd4a847aaea7df244599a7be8b93`. The probe hashed raw RGBA bytes in WebGL `readPixels()` row order. The earlier 2D canvas test hashed the encoded `toDataURL()` output from a different drawing. [Original scene source](webgl-158/scene.html) · [Per-draw hashes and pixel comparisons](webgl-158/results.json)

## Measurements that matched across the three Fedora runs

- **Network.** The recorded TLS ClientHello fields matched, including the order of cipher suites and extensions, supported versions and groups, signature algorithms, and ALPN (`h2`, `http/1.1`). All captured HTTP header values matched apart from the temporary port in `Host`. These measurements came from the loopback probe.
- **Media and rendering.** All three produced the same offline audio hash at 44.1 kHz over 4,096 frames. They reported the same WebRTC receive codecs and parameters, completed ICE gathering with the same candidate types, and returned the same WebGL renderer string, `Radeon HD 3200 Graphics, or similar`, with AMD as the unmasked vendor.
- **Browser and locale.** The user agent, language list, `en-US` locale, `Europe/Istanbul` timezone, and detected fonts matched. Each session reported an enabled PDF viewer, five plugins, 24-bit color depth, and no reduced-motion preference.

## Headless Playwright in Docker

Both Docker captures used Mozilla Firefox 158.0 and Playwright 1.63.0 in temporary Debian 12 BuildKit containers with loopback-only networking. Firefox ran headlessly with default graphics preferences in both. The second container supplied an Xvfb display for the Mesa software renderer.

| Measurement | Fedora headless | Docker without a display | Docker with Xvfb |
|---|---:|---:|---:|
| WebGL renderer reported | Radeon HD 3200 Graphics, or similar | Context unavailable | llvmpipe, or similar |
| 2D canvas hash | `4a6a281fa99def0f` | `4e533109858abad8` | `b7d79384670f55fb` |
| Timezone | Europe/Istanbul | UTC | UTC |
| Reported logical processors | 32 | 16 | 16 |
| WebRTC video codec entries | 10 | 6 | 10 |
| ICE gathering | Complete | Timed out | Timed out |

All three headless captures had the same screen geometry and offline audio hash. Both containers offered two additional TLS signature algorithms (registry IDs 515 and 513) and reported no local ICE candidate types before the probe timed out.

### Docker WebGL pixels compared with Fedora

The display-free capture produced a 2D canvas hash, but WebGL context creation failed before the scene could render. With Xvfb, Firefox rendered the same 384 × 256 scene twice. Both RGBA readbacks had SHA-256 `7ee1fdb171bceb3e2139b3a9a1ff61e85a04e52fcdd422c37fb88ea432c30ab8`.

Compared with the shared Fedora framebuffer above, **25,765 of 98,304 pixels differed (26.21%)**. The largest absolute difference in any RGBA channel was **8 on a 0–255 scale**. These figures describe this scene on the two recorded graphics configurations.

![The WebGL scene rendered in headless Docker Firefox using Xvfb and Mesa](webgl-158/docker-headless-xvfb.png)

## Source captures

Each JSON file records a different timestamp and loopback port. The desktop probe records `host.headless` as `null` because it cannot read the launch setting. Playwright records the setting it used.

| Capture (November 29, 2026) | Time (UTC) | Loopback port | `host.headless` | Source |
|---|---|---:|---|---|
| Native desktop | 20:43:50.002 | 39403 | `null` | [linux-native.json](linux-native.json) |
| Playwright headed | 20:51:06.022 | 33611 | `false` | [playwright-linux-native.json](playwright-linux-native.json) |
| Playwright headless | 20:56:32.449 | 33779 | `true` | [playwright-linux-native-headless.json](playwright-linux-native-headless.json) |
| Docker headless, no display | 21:29:06.970 | 43095 | `true` | [playwright-docker-headless.json](playwright-docker-headless.json) |
| Docker headless, Xvfb | 21:30:37.948 | 40495 | `true` | [playwright-docker-headless-xvfb.json](playwright-docker-headless-xvfb.json) |
