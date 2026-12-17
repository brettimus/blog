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
    for (const target of ["/", "/blog", "/about"]) {
      assert(await page.locator(`nav a[href="${target}"]`).count(), target);
    }
    assert(
      await page.evaluate(() =>
        Array.from(document.images).every((image) => image.naturalWidth > 0),
      ),
      "Broken image on " + path,
    );
  }
  for (const path of ["/", "/about", "/blog"]) {
    await visit(path);
    assert(
      sitemap.includes(path + "/</loc>") || sitemap.includes(path + "</loc>"),
      path,
    );
  }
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
    const visible = values.dev || !draft;
    assert.equal(listing.includes(path), visible, path);
    if (!values.dev) {
      assert.equal(feed.includes(path), visible, "RSS " + path);
      assert.equal(sitemap.includes(path), visible, "Sitemap " + path);
    }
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
