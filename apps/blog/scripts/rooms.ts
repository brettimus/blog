// Local-only browser test. This sends a message and moves a piece.
// Start against fresh local Cloudflare storage, never the deployed site.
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
  await explore(b, "chat");
  for (const page of [a, b])
    await page.waitForSelector("#boots-chat[data-online=true]");
  await a.fill("#boots-chat input[name=text]", "/user visitor");
  await a.press("#boots-chat input[name=text]", "Enter");
  assert.equal(await a.inputValue("#boots-chat input[name=nick]"), "visitor");
  const text = "hello from the shelf <3";
  await a.fill("#boots-chat input[name=text]", text);
  await a.press("#boots-chat input[name=text]", "Enter");
  await b
    .locator("#chat-log")
    .getByText(text, { exact: false })
    .last()
    .waitFor();
  await pause(b, "chat-phone");
  await pause(a, "chat");
  await a.fill("#boots-chat input[name=text]", "/quit");
  await a.press("#boots-chat input[name=text]", "Enter");
  await b.click("#chat-exit");
  await a.waitForTimeout(700);
  await a.mouse.move(650, 145);
  await pause(a, "hover-chess");
  await a.mouse.click(650, 145);
  await explore(b, "chess");
  for (const page of [a, b])
    await page.waitForSelector("#chess[data-online=true]", {
      state: "attached",
    });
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
  for (const id of ["leica", "pentax", "portra", "cinestill", "gold"]) {
    await explore(b, id);
    await b.waitForSelector("#filter-" + id + " a");
  }
  await explore(b, "bridge");
  await b.waitForSelector("#viewer[open]");
  await b.keyboard.press("Escape");
  await pause(a, "returned");
  assert.deepEqual(errors, []);
  console.log(
    "Two sessions passed chat, chess, camera and stock filters, bridge, and exit.",
  );
  await Promise.all([a.close(), b.close()]);
} finally {
  await browser.close();
}
