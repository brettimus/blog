// Run with bun scripts/explore.ts [port] against a local Cloudflare preview.
// Connect to chess without moving a piece.
import { strict as assert } from "node:assert";
import { chromium } from "@playwright/test";

const portrait = { width: 375, height: 667 };
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:" + Number(process.argv[2] || 8894),
    viewport: portrait,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    reducedMotion: "no-preference",
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const trigger = page.locator("#discover");
  const links = page.locator("#shelf-links");

  async function check(layout: "portrait" | "index") {
    await page
      .locator(`#shelf-links[data-layout=${layout}]:not([inert])`)
      .waitFor();
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    const actions = await links.evaluate(async (list, markers) => {
      const animations = list.getAnimations({ subtree: true });
      if (
        matchMedia("(prefers-reduced-motion: reduce)").matches &&
        animations.length
      )
        throw new Error("Explore animated with reduced motion");
      await Promise.allSettled(
        animations.map((animation) => animation.finished),
      );
      // Check real touch locations. The film rolls can be only a few pixels apart.
      function hit(node: Element, name: string) {
        const { x, y, width, height } = node.getBoundingClientRect();
        const target = document.elementFromPoint(x + width / 2, y + height / 2);
        if (!width || !height || !node.contains(target))
          throw new Error(`${name} center is blocked by ${target?.tagName}`);
      }
      for (const control of document.querySelectorAll(
        "#discover, #time, #room nav a",
      ))
        hit(control, control.id || control.textContent);
      return Array.from(
        list.querySelectorAll<HTMLElement>("[data-action]"),
        (button) => {
          const action = button.dataset.action!;
          hit(button, action);
          if (markers)
            hit(button.querySelector(".target")!, action + " marker");
          return action;
        },
      );
    }, layout === "portrait");
    assert.equal(actions.length, 10);
    assert.equal(new Set(actions).size, 10);
    return actions;
  }

  await page.goto("/");
  await page.locator("#room.ready").waitFor({ timeout: 60000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await trigger.press("Enter");
  for (const action of await check("portrait")) {
    await page.keyboard.press("Tab");
    assert.equal(
      await links.locator(":focus").getAttribute("data-action"),
      action,
    );
  }
  await page.keyboard.press("Escape");
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  assert(await trigger.evaluate((el) => document.activeElement === el));
  await links.waitFor({ state: "hidden" });

  // Reopen at the same size, then rotate twice with the menu still open.
  await trigger.tap();
  await check("portrait");
  await page.setViewportSize({ width: 667, height: 375 });
  await check("index");
  await page.setViewportSize(portrait);
  await check("portrait");
  await trigger.tap();
  // A tap can leave :hover active on a touchscreen. The compass must reset.
  await page.waitForFunction(() => {
    const compass = document.querySelector("#discover svg")!;
    const canvas = document.querySelector<HTMLCanvasElement>("#room canvas")!;
    return (
      getComputedStyle(compass).transform === "none" && !canvas.style.scale
    );
  });

  // Pick chess before the phone's zoom finishes. Escape during the transition.
  await trigger.tap();
  await links.locator('[data-action="chess"] .target').tap();
  await page.locator('#chess[open][data-online="true"]').waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#chess").waitFor({ state: "detached" });
  assert.equal(await page.locator("#room[data-playing]").count(), 0);
  assert.equal(
    await page.locator("#room canvas").evaluate((el) => el.style.scale),
    "",
  );

  await page.emulateMedia({ reducedMotion: "reduce" });
  await trigger.tap();
  await check("portrait");
  await page.locator("#time").tap();
  await links.waitFor({ state: "hidden" });
  await page.locator("#panel input").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#time:focus").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Mobile Explore passed keyboard, touch, rotation, chess and reduced motion.",
  );
} finally {
  await browser.close();
}
