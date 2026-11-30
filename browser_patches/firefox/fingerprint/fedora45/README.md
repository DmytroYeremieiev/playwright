# Fedora 45 verification results

These reports record the custom Firefox 158 build on Fedora 45 x86_64. The packaged browser used for the final captures had SHA-256:

`022bd709b4d7e0d06c6cca0fdf9a434b7fe967848efa373b8bc8bf505eadebb6`

## Fingerprint comparison

- Direct Firefox and Playwright-controlled Firefox each have zero unresolved differences from their reference reports.
- Both sessions report `navigator.webdriver === false`, a native getter, and no own property.
- TLS signature algorithms 515 and 513 are absent.
- The approved DPR tolerance and outer-window differences are recorded separately in `comparison-fedora45.json`.
- Timestamps, loopback ports, and the unstable canvas hash are excluded.

Files:

- `linux-native-fedora45.json`: direct-launch report.
- `playwright-fedora45.json`: Playwright-controlled report.
- `comparison-fedora45.json`: comparison with the supplied Fedora references.

## WebGL scene

Direct and Playwright frames are identical: 0 of 98,304 pixels differ. Their shared RGBA hash differs from the AMD reference and matches the previously recorded Mesa output. The approved first-version scope requires matching WebGL strings, not matching rendered pixels.

Files:

- `webgl-direct.json`
- `webgl-playwright.json`
- `webgl-comparison-fedora45.json`

Raw `.rgba` files are not stored. They can be regenerated with the verification configuration in `browser_patches/firefox/fedora/`.

## Public website workflow

`website-workflow.json` records a one-tab Financial Times check:

- Homepage returned HTTP 200 with expected content and no challenge.
- One public article returned HTTP 200 with no challenge.
- The article showed the subscription prompt because no authenticated session was used.
- `navigator.webdriver` was false.

This check does not verify authenticated article access.
