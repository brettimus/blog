import { scripts, shelfBundle } from "./bundle";
import { cp, rm } from "node:fs/promises";
import { SITE_TITLE, SITE_DESCRIPTION } from "./consts";
import { readPosts, site, type Post } from "./posts";
import { renderPage } from "./render";

const xml = Bun.escapeHTML;
const prolog = '<?xml version="1.0" encoding="UTF-8"?>';
const route = (post: Post) => "/blog/" + post.id + "/";

export function pages(posts: Post[]) {
  const output = new Map<string, string>();
  output.set("/", renderPage("/", posts));
  for (const post of posts)
    output.set(route(post), renderPage(route(post), posts, post));
  const urls = Array.from(
    output.keys(),
    (path) => `<url><loc>${site}${path}</loc></url>`,
  ).join("");
  const ns = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
  output.set("/sitemap-0.xml", prolog + `<urlset ${ns}>${urls}</urlset>`);
  output.set(
    "/sitemap-index.xml",
    prolog +
      `<sitemapindex ${ns}><sitemap><loc>${site}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
  );
  const items = posts
    .map((post) => {
      const url = site + route(post);
      return `<item><title>${xml(post.title)}</title><description>${xml(post.description)}</description><link>${url}</link><guid>${url}</guid><pubDate>${post.pubDate.toUTCString()}</pubDate></item>`;
    })
    .join("");
  output.set(
    "/rss.xml",
    prolog +
      `<rss version="2.0"><channel><title>${xml(SITE_TITLE)}</title><description>${xml(SITE_DESCRIPTION)}</description><link>${site}/</link>${items}</channel></rss>`,
  );
  return output;
}
if (import.meta.main) {
  const output = pages(await readPosts());
  await rm("dist", { recursive: true, force: true });
  await cp("public", "dist", { recursive: true });
  for (const [path, source] of Object.entries(scripts))
    await Bun.write("dist" + path, await shelfBundle(source));
  await cp("src/styles/global.css", "dist/global.css");
  for (const [path, body] of output)
    await Bun.write(
      "dist" + path + (path.endsWith("/") ? "index.html" : ""),
      body,
    );
}
