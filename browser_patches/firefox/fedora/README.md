# Firefox 158 on Fedora 45 x86_64

This directory contains the Fedora build, runtime, and verification configuration used for the custom Firefox 158 browser. It preserves desktop Firefox behavior, native `navigator.webdriver === false`, and the planned Playwright settings. It does not inject JavaScript property overrides.

## Requirements

- An x86_64 Linux host.
- Podman or Docker with `linux/amd64` support.
- At least 32 logical processors available to the container for the reference CPU count.
- Enough disk space for the Firefox source, build tools, and object directory.

The commands below use `podman` and run from the Playwright repository root. Replace `podman` with `docker` where Docker is available.

## Build images

```bash
fedora_dir=browser_patches/firefox/fedora
podman build --platform linux/amd64 \
  -t localhost/firefox-158-fedora45-baseline:latest \
  -f "$fedora_dir/Dockerfile.build" "$fedora_dir"
podman build --platform linux/amd64 \
  -t localhost/firefox-158-fedora45-runtime:latest \
  -f "$fedora_dir/Dockerfile.runtime" "$fedora_dir"
podman build --platform linux/amd64 \
  -t localhost/firefox-158-fedora45-playwright:latest \
  -f "$fedora_dir/Dockerfile.playwright" "$fedora_dir"
podman build --platform linux/amd64 \
  -t localhost/firefox-158-fedora45-fingerprint:latest \
  -f "$fedora_dir/Dockerfile.fingerprint" "$fedora_dir"
```

The build image uses Python 3.14 because this Firefox revision does not support Fedora 45's default Python 3.15. The fingerprint image includes Node.js, the reference fonts, `Europe/Istanbul`, and the probe dependencies.

## Build and package Firefox

Use a separate build root. The repository's `/firefox/` directory is ignored by Git.

```bash
mkdir -p firefox/fedora45/{work,mozbuild,cargo,rustup,results}
podman run --rm --platform linux/amd64 --cpus 32 --shm-size 2g \
  -v "$PWD:/opt/playwright:ro,Z" \
  -v "$PWD/$fedora_dir/build-baseline.sh:/opt/build/build-baseline.sh:ro,Z" \
  -v "$PWD/$fedora_dir/baseline.mozconfig:/opt/build/baseline.mozconfig:ro,Z" \
  -v "$PWD/firefox/fedora45/work:/work:Z" \
  -v "$PWD/firefox/fedora45/mozbuild:/root/.mozbuild:Z" \
  -v "$PWD/firefox/fedora45/cargo:/root/.cargo:Z" \
  -v "$PWD/firefox/fedora45/rustup:/root/.rustup:Z" \
  localhost/firefox-158-fedora45-baseline:latest \
  bash /opt/build/build-baseline.sh
```

For an incremental rebuild after bootstrap has succeeded, add `--env SKIP_BOOTSTRAP=1` to the run command.

The package is written to:

```text
firefox/fedora45/work/source/obj-baseline/dist/firefox-158.0.en-US.linux-x86_64.tar.xz
```

## Direct-launch smoke test

```bash
podman run --rm --platform linux/amd64 --cpus 32 --shm-size 2g \
  -v "$PWD/firefox/fedora45/work:/work:Z" \
  -v "$PWD/$fedora_dir/smoke-baseline.sh:/opt/runtime/smoke-baseline.sh:ro,Z" \
  localhost/firefox-158-fedora45-runtime:latest \
  bash /opt/runtime/smoke-baseline.sh
```

This starts Xvfb and Openbox, launches Firefox without headless mode, and requires a visible browser window.

## Fingerprint captures

The reference reports belong in `browser_patches/firefox/fingerprint/`. Store new output in `firefox/fedora45/results/`.

```bash
podman run --rm --platform linux/amd64 --cpus 32 --shm-size 2g \
  -v "$PWD:/opt/playwright:ro,Z" \
  -v "$PWD/browser_patches/firefox/fingerprint:/reference:ro,Z" \
  -v "$PWD/firefox/fedora45/work:/work:ro,Z" \
  -v "$PWD/$fedora_dir/probe:/opt/probe:ro,Z" \
  -v "$PWD/firefox/fedora45/results:/results:Z" \
  -v "$PWD/$fedora_dir/run-probe.sh:/opt/runtime/run-probe.sh:ro,Z" \
  localhost/firefox-158-fedora45-fingerprint:latest \
  bash /opt/runtime/run-probe.sh playwright
```

Use `direct` instead of `playwright` for the direct-launch capture. Use `webgl-direct` and `webgl-playwright` for the separate WebGL scene captures.

The direct capture uses a `3840x2160x24` Xvfb display because its DPR preference scales the logical screen to `2432x1368`. The Playwright capture uses `2432x1368x24` directly.

## Comparisons

```bash
podman run --rm --platform linux/amd64 \
  -v "$PWD/browser_patches/firefox/fingerprint:/reference:ro,Z" \
  -v "$PWD/$fedora_dir/probe:/opt/probe:ro,Z" \
  -v "$PWD/firefox/fedora45/results:/results:Z" \
  localhost/firefox-158-fedora45-fingerprint:latest \
  node /opt/probe/compare.mjs
```

Run `node /opt/probe/compare-webgl.mjs` for the WebGL comparison. The comparison excludes timestamps, loopback ports, and the canvas hash. It records the approved DPR tolerance and outer-window differences separately.

## Other verification scripts

- `playwright-smoke.js`: Playwright launch and native WebDriver property checks.
- `playwright-functional-smoke.js`: click, fill, navigation, cross-site frame, single-file, and directory-input checks.
- `native-webdriver-smoke.js`: direct, Marionette, and WebDriver BiDi checks.
- `website-workflow.js`: one-tab public Financial Times homepage and article workflow.

These scripts use the same `/opt/playwright`, `/work`, `/opt/probe`, and `/results` mounts shown above. They do not change `navigator.webdriver` or HTTP headers.
