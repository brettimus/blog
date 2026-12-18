import { strict as assert } from "node:assert";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";

const { values } = parseArgs({
  options: { dev: { type: "boolean" }, port: { type: "string" } },
});
const browser = await chromium.launch();
const server =
  values.port || values.dev
    ? undefined
    : Bun.serve({
        hostname: "127.0.0.1",
        port: 0,
        async fetch(request) {
          const path = new URL(request.url).pathname;
          const asset = Bun.file("dist" + path);
          if (await asset.exists()) return new Response(asset);
          const index = Bun.file("dist" + path + "/index.html");
          if (await index.exists()) return new Response(index);
          return new Response("Not found", { status: 404 });
        },
      });
const baseURL =
  server?.url.href ?? "http://127.0.0.1:" + (values.port ?? "8007");
try {
  const page = await browser.newPage({ baseURL });
  const get = async (path: string) => {
    const response = await page.request.get(path);
    assert(response.ok(), path + " HTTP " + response.status());
    return response.text();
  };
  const xml = async (path: string, root: string) => {
    const source = await get(path);
    const tag = await page.evaluate(
      (text) =>
        new DOMParser().parseFromString(text, "application/xml").documentElement
          .localName,
      source,
    );
    assert.equal(tag, root, path);
    return source;
  };
  const feed = await xml("/rss.xml", "rss");
  const index = await xml("/sitemap-index.xml", "sitemapindex");
  assert(index.includes("/sitemap-0.xml"));
  const sitemap = await xml("/sitemap-0.xml", "urlset");
  assert((await get("/favicon.svg")).includes("<svg"));
  async function visit(path: string) {
    assert((await page.goto(path))?.ok(), path);
    await page.locator("main").waitFor();
    for (const target of [
      path === "/" ? "#room" : "/",
      path === "/" ? "#writing" : "/#writing",
      path === "/" ? "#projects" : "/#projects",
    ]) {
      assert(await page.locator(`nav a[href="${target}"]`).count(), target);
    }
    assert(
      await page.evaluate(() =>
        Array.from(
          document.querySelectorAll<HTMLImageElement>(
            "img[src]:not([loading=lazy])",
          ),
        ).every((image) => image.naturalWidth > 0),
      ),
      "Broken image on " + path,
    );
  }
  // Inspect the loader independently of hardware speed or WebGL support.
  const loading = await browser.newPage({
    baseURL,
    reducedMotion: "no-preference",
  });
  await loading.route("**/shelf.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  await loading.goto("/");
  const poses = await loading.locator(".drawings").evaluate((strip) => {
    const animation = strip.getAnimations()[0];
    animation.pause();
    const duration = Number(animation.effect!.getComputedTiming().duration);
    return [0, 0.2, 0.66].map((phase) => {
      animation.currentTime = duration * phase;
      return Math.round(
        strip.getBoundingClientRect().top -
          strip.parentElement!.getBoundingClientRect().top,
      );
    });
  });
  assert.deepEqual(poses, [0, -144, -504]);
  // Both flipbook strips must expose exactly one frame at a time.
  const projects = loading.locator("#projects");
  await projects.scrollIntoViewIfNeeded();
  await projects
    .locator("img")
    .evaluateAll((images) =>
      Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
    );
  const frames = await projects
    .locator(".flipbook-action img, .flipbook-folio svg")
    .evaluateAll((strips) =>
      strips.map((strip) => {
        const axis = strip instanceof SVGElement ? "height" : "width";
        const size = (el: Element) => parseFloat(getComputedStyle(el)[axis]);
        return Math.round(size(strip) / size(strip.parentElement!));
      }),
    );
  assert.deepEqual(frames, [12, 12]);
  // Seek past the old three-loop cutoff and across a page-number reset.
  const film = projects.locator('[data-kind="film"] .project-card');
  await film.hover();
  const pages = await film
    .locator(".flipbook-action img, .flipbook-folio svg")
    .evaluateAll((strips) =>
      strips.map((strip) => {
        const animation = strip.getAnimations()[0];
        animation.pause();
        const vertical = strip instanceof SVGElement;
        const frame = parseFloat(
          getComputedStyle(strip.parentElement!)[vertical ? "height" : "width"],
        );
        return [3540, 3960, 4040].map((time) => {
          animation.currentTime = time;
          const matrix = new DOMMatrix(getComputedStyle(strip).transform);
          return 1 - Math.round((vertical ? matrix.f : matrix.e) / frame);
        });
      }),
    );
  assert.deepEqual(pages, [
    [7, 12, 1],
    [7, 12, 1],
  ]);
  // The head script must retire the loader even if shelf.js never runs.
  await loading
    .locator("#room .loading")
    .waitFor({ state: "hidden", timeout: 6000 });
  assert.equal(await loading.locator("#room.ready").count(), 0);
  assert.match(
    await loading
      .locator("#room")
      .evaluate((el) => getComputedStyle(el, "::before").backgroundImage),
    /\/(still|night)\.jpg/,
  );
  await loading.close();
  await visit("/");
  for (const id of ["writing", "projects", "intro"])
    assert.equal(await page.locator("#" + id).count(), 1);
  // The wordmark should keep this document and its WebGL context alive.
  const shelf = await page.locator("#room canvas").first().elementHandle();
  await page.evaluate(() => window.scrollTo({ top: 24, behavior: "instant" }));
  await page.locator('nav a[href="#room"]').click();
  await page.waitForFunction(() => window.scrollY === 0);
  assert(await shelf.evaluate((canvas) => canvas.isConnected));
  const explore = page.locator("#discover");
  await explore.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#shelf-links button:visible").count(), 10);
  await page.keyboard.press("Tab");
  assert.equal(
    await page.locator("#shelf-links :focus").getAttribute("data-action"),
    "terminal",
  );
  await page.keyboard.press("Escape");
  assert.equal(await explore.getAttribute("aria-expanded"), "false");
  assert(await explore.evaluate((el) => document.activeElement === el));
  assert(sitemap.includes("/</loc>"));
  assert(!sitemap.includes("/about/"));
  const gallery = page.locator("#photography a");
  const count = await page.locator("#album-selected a").count();
  assert(count > 0);
  const published = await page
    .locator("#photography .negatives:not(#album-all) a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  const all = await page
    .locator("#album-all a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  assert.deepEqual(all, [...new Set(published)]);
  const assets = await gallery.evaluateAll((links) =>
    links.flatMap((link) => [
      link.getAttribute("href"),
      link.querySelector("img")?.getAttribute("src"),
    ]),
  );
  for (const src of new Set(assets)) {
    assert(src);
    const response = await page.request.get(src);
    assert(
      response.ok() && response.headers()["content-type"]?.startsWith("image/"),
      src,
    );
  }
  await gallery.first().click();
  const viewer = page.getByRole("dialog");
  await viewer.waitFor({ timeout: 5000 });
  assert.equal(
    await viewer.locator("img").getAttribute("src"),
    await gallery.first().evaluate((a) => (a as HTMLAnchorElement).href),
  );
  await page.keyboard.press("ArrowLeft");
  assert.equal(
    await viewer.locator("output").textContent(),
    count + " / " + count,
  );
  await page.keyboard.press("Escape");
  assert(!(await viewer.isVisible()));
  const more = page.locator(".more-albums > button");
  const extra = page.locator("#other-albums");
  assert.equal(await page.locator(".albums > button").count(), 5);
  assert.equal(
    await extra.locator("button").last().getAttribute("aria-controls"),
    "album-all",
  );
  assert(!(await extra.isVisible()));
  await more.click();
  await page.keyboard.press("Escape");
  assert(!(await extra.isVisible()));
  for (const album of await page
    .locator(".albums button[aria-pressed]")
    .all()) {
    const secondary = !(await album.isVisible());
    if (secondary) await more.click();
    await album.click();
    assert(!(await extra.isVisible()));
    if (secondary)
      assert.equal(await more.textContent(), await album.textContent());
    const active = page.locator(".negatives:visible");
    assert.equal(
      await active.getAttribute("id"),
      await album.getAttribute("aria-controls"),
    );
    const links = active.locator("a");
    await links.first().click();
    await page.keyboard.press("ArrowLeft");
    assert.equal(
      await viewer.locator("img").getAttribute("src"),
      await links.last().evaluate((a) => (a as HTMLAnchorElement).href),
    );
    await viewer.locator("img").waitFor({ state: "visible", timeout: 5000 });
    await page.keyboard.press("Escape");
  }
  await page.locator(".albums button").first().click();
  const listing = await page.content();
  const dir = "src/content/blog";
  for await (const name of new Bun.Glob("**/*.{md,mdx}").scan(dir)) {
    const source = await Bun.file(dir + "/" + name).text();
    const frontmatter = source.split(/^---\s*$/m)[1];
    assert(frontmatter, name);
    const { draft, title } = Bun.YAML.parse(frontmatter) as {
      draft?: boolean;
      title: string;
    };
    const path = "/blog/" + name.replace(/\.mdx?$/, "");
    const visible = !draft;
    assert.equal(listing.includes(path), visible, path);
    assert.equal(feed.includes(path), visible, "RSS " + path);
    assert.equal(sitemap.includes(path), visible, "Sitemap " + path);
    if (visible) {
      await visit(path);
      assert.equal(
        (await page.locator("article h1").first().innerText()).trim(),
        title,
      );
      assert((await page.locator("article p").count()) > 1, path);
    } else {
      assert.equal((await page.request.get(path)).status(), 404, path);
    }
  }
  console.log("Blog smoke checks passed on " + baseURL);
} finally {
  server?.stop(true);
  await browser.close();
}
