# Desktop Firefox with Playwright

This build combines Mozilla's desktop browser with Juggler, the protocol used by
`playwright.firefox`. It uses Firefox's desktop preferences for the new-tab page,
PDF viewer, add-ons, and saved logins. The build also uses Mozilla's Remote
Settings and enterprise policy providers.

## Configuration for review

| Area | Behavior |
| --- | --- |
| Desktop features | Firefox supplies the defaults for the home page, PDF viewer, add-ons, saved logins, translations, and local machine learning. The build does not install Playwright's test preference file. |
| Firefox services | Firefox Sync, WebRTC, crash reporting, and data-reporting support are enabled in the macOS configuration. Service availability and data submission depend on runtime settings. |
| Branding and updates | The app uses Mozilla's unofficial Nightly branding. Automatic browser updates are disabled. The build owner must provide security updates. |
| Playwright sessions | The native control pipe activates Juggler. Cross-site subframes use the page's process and permissions are isolated per browser context. |
| Automation reporting | `navigator.webdriver` is false on an ordinary desktop launch and when Playwright controls Firefox. Firefox can still report true when its native WebDriver services are active. |
| Native patches in every session | Playwright patches change window focus behavior and permit privileged browser code to request certificate overrides. Ordinary HTTPS validation stays enabled by default. |
| Build options | The build omits Mozilla's test harness and debug symbols. Playwright tests run separately against the executable. |

## Build on macOS

Install the prerequisites for a **full desktop build**, including Xcode command
line tools and Rust. See [Building Firefox on macOS](https://firefox-source-docs.mozilla.org/setup/macos_build.html).
Run the build script from the Playwright repository root.

```bash
bash browser_patches/firefox/build-desktop.sh
```

The script fetches the Mozilla revision pinned in `UPSTREAM_CONFIG.sh`, adds the
matching native patches and Juggler sources, then runs `mach build` and
`mach package`. Build products go under `firefox/source/obj-desktop/dist/`.
To use another disk, pass the path to a build directory as the first argument.
Rerun the same command to resume a build.

The development app is `Nightly.app`. Keep it with its object directory, or
extract the archive from `dist/` for a self-contained copy. Install a new build
when updating Playwright or applying Firefox security updates.

## Launch from the AI project

Use the Playwright client from this checkout. Pass the path to the executable
inside the app bundle and a dedicated profile directory. This example uses
Node.js and runs from the repository root after `npm ci` and `npm run build`.

```js
const { firefox } = require('playwright');
const path = require('node:path');

async function main() {
  const context = await firefox.launchPersistentContext(path.resolve('firefox/ai-profile'), {
    executablePath: path.resolve('firefox/source/obj-desktop/dist/Nightly.app/Contents/MacOS/firefox'),
    headless: false,
    viewport: null,
    colorScheme: 'no-override',
  });
  try {
    const page = context.pages()[0] || await context.newPage();
    await page.goto('about:newtab');
    // Run your project's page actions here. Close the tab to exit this example.
    await page.waitForEvent('close', { timeout: 0 });
  } finally {
    await context.close();
  }
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
```

The profile keeps cookies, extensions, and preferences across launches. Opening
the app directly gives you the desktop UI. When Playwright starts the app,
Juggler uses the page's process for cross-site subframes so that frame locators
can reach their content. A direct launch uses Firefox's normal site isolation.

Set `FFPATH` to run the Firefox interaction tests against this build.

```bash
FFPATH="$PWD/firefox/source/obj-desktop/dist/Nightly.app/Contents/MacOS/firefox" \
  npm run ftest -- tests/page/locator-click.spec.ts tests/page/locator-frame.spec.ts \
    tests/page/page-fill.spec.ts tests/page/page-set-input-files.spec.ts
```
