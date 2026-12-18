// Local-only browser test. This moves a piece.
// Start against fresh local Cloudflare storage, never the deployed site.
import { solution } from "../src/trio/rules";
import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "@playwright/test";

const baseURL = "http://127.0.0.1:" + Number(process.argv[2] || 8931);
const dir = process.argv[3];
if (dir) await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const errors: string[] = [];
async function visit(mobile: boolean) {
  const viewport = mobile
    ? { width: 390, height: 844 }
    : { width: 1080, height: 720 };
  const page = await browser.newPage({
    baseURL,
    viewport,
    hasTouch: mobile,
    reducedMotion: mobile ? "reduce" : "no-preference",
    recordVideo: dir ? { dir, size: viewport } : undefined,
  });
  page.setDefaultTimeout(25000);
  page.on("pageerror", (error) => errors.push(error.message));
  // The second visitor uses keyboard-accessible controls without WebGL.
  if (mobile)
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = new Proxy(
        HTMLCanvasElement.prototype.getContext,
        {
          apply(target, context, args) {
            return args[0] === "webgl2"
              ? null
              : Reflect.apply(target, context, args);
          },
        },
      );
    });
  await page.goto("/");
  if (!mobile) await page.waitForSelector("#room.ready", { timeout: 60000 });
  return page;
}
async function explore(page: Page, action: string) {
  await page.locator("#discover").click();
  await page.locator('[data-action="' + action + '"]').click();
}
async function pause(page: Page, name: string) {
  if (!dir) return;
  await page.waitForTimeout(500);
  await page.screenshot({ path: dir + "/" + name + ".jpg", quality: 94 });
}
// Sample in the page so browser round trips cannot skip the dissolve.
async function watchBoard(page: Page) {
  return page.evaluateHandle(() => {
    const canvas = document.querySelector("#room canvas")!;
    const visibleTransforms = new Set<string>();
    const phases: string[] = [];
    let closing = false;
    let frame = 0;
    function sample() {
      frame = requestAnimationFrame(sample);
      const dialog = document.querySelector("#chess[open]");
      if (!dialog) return;
      const opacity = Number(getComputedStyle(dialog).opacity);
      const transform = getComputedStyle(canvas).transform;
      if (opacity > 0) visibleTransforms.add(transform);
      if (opacity === 1 || transform === "none") return;
      const phase = opacity > 0 ? "fade" : "zoom";
      const step = phase + (closing ? " out" : " in");
      if (phases.at(-1) !== step) phases.push(step);
    }
    sample();
    return {
      opened() {
        closing = true;
        const grid = document
          .querySelector(".game-grid")!
          .getBoundingClientRect();
        const box = canvas.getBoundingClientRect();
        const sx = box.width / canvas.clientWidth;
        const sy = box.height / canvas.clientHeight;
        // Printed squares at the 1080 × 720 shelf pose, before the zoom.
        return {
          opacity: getComputedStyle(document.querySelector("#chess")!).opacity,
          transform: getComputedStyle(canvas).transform,
          errors: {
            x: box.x + 648.8 * sx - (grid.x + grid.width / 2),
            y: box.y + 158.4 * sy - (grid.y + grid.height / 2),
            width: 89.9 * sx - grid.width,
            height: 84.2 * sy - grid.height,
          },
        };
      },
      finish() {
        cancelAnimationFrame(frame);
        return {
          phases,
          transforms: [...visibleTransforms],
          returned: getComputedStyle(canvas).transform,
        };
      },
    };
  });
}
try {
  const [a, b] = await Promise.all([visit(false), visit(true)]);
  await a.click("#time");
  await a.fill("#panel input", "540");
  await a.click("#time");
  await pause(a, "room");
  await a.mouse.move(370, 151);
  await a.waitForSelector("#hint:not([hidden])");
  await pause(a, "hover");
  await a.mouse.click(370, 151);
  await explore(b, "terminal");
  for (const page of [a, b]) {
    await page.waitForSelector("#boots-terminal[open]");
    await page.fill("#boots-terminal input[name=command]", "github");
    await page.press("#boots-terminal input[name=command]", "Enter");
    await page
      .locator('#boots-terminal a[href*="github.com/brettimus"]')
      .last()
      .waitFor();
  }
  await pause(b, "terminal-phone");
  await pause(a, "terminal");
  await a.keyboard.press("Escape");
  await b.click("#terminal-exit");
  await a.waitForTimeout(700);
  await explore(b, "trio");
  await b.click("#trio .hint");
  const hand = await b
    .locator("#trio .tiles button")
    .evaluateAll((tiles) => tiles.map((tile) => Number(tile.dataset.id)));
  const trio = solution(hand)!;
  await b.click(
    '#trio [data-id="' + hand.find((id) => !trio.includes(id)) + '"]',
  );
  await b.waitForSelector("#trio [data-result=miss]");
  await b.waitForSelector("#trio [data-result=miss]", { state: "hidden" });
  for (const id of trio) await b.click('#trio [data-id="' + id + '"]');
  await b.waitForSelector('#trio .found:text("1 found")');
  await pause(b, "trio-phone");
  await b.keyboard.press("Escape");
  await b.waitForSelector("#trio", { state: "hidden" });
  await a.mouse.move(650, 145);
  await pause(a, "hover-chess");
  const motion = await watchBoard(a);
  await a.mouse.click(650, 145);
  await explore(b, "chess");
  for (const page of [a, b])
    await page.waitForSelector(
      "#chess[open][data-online=true]:not([data-moving])",
    );
  const board = await motion.evaluate((m) => m.opened());
  assert.equal(board.opacity, "1");
  for (const [dimension, error] of Object.entries(board.errors))
    assert(Math.abs(error) < 5, `Chess grid ${dimension} off by ${error}px`);
  assert.equal(
    await b.locator("#chess").evaluate((d) => d.getAnimations().length),
    0,
  );
  const turn = await b.locator(".game-turn").innerText();
  await a.locator(".game-grid .movable").first().click();
  await a.locator(".game-grid .target").first().click();
  for (const page of [a, b])
    await page.waitForFunction((old) => {
      const t = document.querySelector(".game-turn")?.textContent;
      return t && t !== old && t.includes("to move");
    }, turn);
  assert.equal(
    await a.locator(".game-turn").innerText(),
    await b.locator(".game-turn").innerText(),
  );
  await pause(a, "board");
  await pause(b, "board-phone");
  await a.click(".game-close");
  await b.keyboard.press("Escape");
  for (const page of [a, b])
    await page.waitForSelector("#chess", { state: "detached" });
  const result = await motion.evaluate((m) => m.finish());
  assert.deepEqual(result.phases, [
    "zoom in",
    "fade in",
    "fade out",
    "zoom out",
  ]);
  assert.deepEqual(
    result.transforms,
    [board.transform],
    "Shelf moved during dissolve",
  );
  assert.equal(result.returned, "none");
  for (const id of [
    "leica",
    "pentax",
    "rollei",
    "portra",
    "cinestill",
    "gold",
  ]) {
    await explore(b, id);
    await b.waitForSelector("#filter-" + id + " a");
  }
  await explore(b, "bridge");
  await b.waitForSelector("#viewer[open]");
  await b.keyboard.press("Escape");
  await pause(a, "returned");
  assert.deepEqual(errors, []);
  console.log(
    "Two sessions passed terminal, Trio, chess, camera and stock filters, bridge, and exit.",
  );
  await Promise.all([a.close(), b.close()]);
} finally {
  await browser.close();
}
