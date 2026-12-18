// Run against a local build with bun scripts/shelf-startup.ts [port] [webkit].
import { strict as assert } from "node:assert";
import { chromium, webkit } from "@playwright/test";

const safari = process.argv[3] === "webkit";
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // A slow file followed by a driver that never signals its first fence.
  // Wait for the preview before releasing the file. The loader must not restart.
  const gate = Promise.withResolvers<void>();
  let requests = 0;
  await page.route("**/shelf/pi.glb", async (route) => {
    requests++;
    await gate.promise;
    await route.continue();
  });
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.clientWaitSync = function () {
      return this.TIMEOUT_EXPIRED;
    };
  });
  await page.goto("http://127.0.0.1:" + Number(process.argv[2] || 8894), {
    waitUntil: "domcontentloaded",
  });
  const loader = page.locator("#room .loading");
  const ready = page.locator("#room.ready");
  await loader.waitFor({ state: "hidden", timeout: 6000 });
  assert.equal(await ready.count(), 0);
  assert.match(
    await page
      .locator("#room")
      .evaluate((el) => getComputedStyle(el, "::before").backgroundImage),
    /\/(still|night)\.jpg/,
  );
  await page.locator("#discover").tap();
  await page
    .locator('#shelf-links[data-layout="index"]:not([inert])')
    .waitFor();
  await loader.evaluate((el) => {
    new MutationObserver(() => {
      if (getComputedStyle(el).visibility === "visible")
        el.setAttribute("data-restarted", "");
    }).observe(document.documentElement, { attributes: true });
  });
  gate.resolve();
  await ready.waitFor({ timeout: 20000 });
  assert.equal(requests, 1);
  assert.equal(await loader.getAttribute("data-restarted"), null);
  await page
    .locator('#shelf-links[data-layout="portrait"]:not([inert])')
    .waitFor();
  await page.locator("#discover").tap();
  await page.locator("#time").tap();
  assert(await page.locator("#panel input").isVisible());
  assert.deepEqual(errors, []);
  console.log("Slow shelf recovery passed in", browser.browserType().name());
} finally {
  await browser.close();
}
