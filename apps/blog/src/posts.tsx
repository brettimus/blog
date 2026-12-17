import smartypants from "remark-smartypants";
import { evaluate } from "@mdx-js/mdx";
import shiki from "@shikijs/rehype";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import slug from "rehype-slug";
import gfm from "remark-gfm";
import { z } from "zod";

export const site = "https://boots.lol";
const metadata = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  heroImage: z.string().optional(),
  draft: z.boolean().default(false),
});
export type Post = z.infer<typeof metadata> & { id: string; html: string };

export async function readPosts(
  dev = false,
  directory = "src/content/blog",
): Promise<Post[]> {
  const posts: Post[] = [];
  for await (const file of new Bun.Glob("**/*.{md,mdx}").scan(directory)) {
    const source = Bun.file(directory + "/" + file);
    const text = await source.text();
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    if (!match) throw Error("Missing frontmatter in " + file);
    const data = metadata.parse(Bun.YAML.parse(match[1]!));
    if (data.draft && !dev) continue;
    const id = file.replace(/\.mdx?$/, "");
    if (!/^[\w-]+(\/[\w-]+)*$/.test(id) || posts.some((p) => p.id === id))
      throw Error("Invalid or duplicate slug: " + file);
    const { default: Content } = await evaluate(text.slice(match[0].length), {
      ...runtime,
      baseUrl: Bun.pathToFileURL(directory + "/" + file),
      format: file.endsWith(".mdx") ? "mdx" : "md",
      remarkPlugins: [gfm, smartypants],
      rehypePlugins: [slug, [shiki, { theme: "github-dark" }]],
    });
    posts.push({ ...data, id, html: renderToStaticMarkup(<Content />) });
  }
  return posts.sort((a, b) => +b.pubDate - +a.pubDate);
}
