import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readPosts, site } from "./posts";
import { pages } from "./build";

test("Production publishes Markdown and MDX and excludes drafts everywhere", async () => {
  const dir = await mkdtemp(join(tmpdir(), "boots-"));
  try {
    const header =
      '---\ntitle: "Links & notes"\ndescription: "A < B"\npubDate: "2026-01-01"\n';
    await Bun.write(
      join(dir, "hidden.md"),
      header + "draft: true\n---\nprivate",
    );
    await Bun.write(
      join(dir, "example.mdx"),
      header + "heroImage: /photo.jpg\n---\n<strong>{2+2}</strong>",
    );
    await Bun.write(
      join(dir, "notes.md"),
      header + "---\n## Hello\n\n![Photo](/photo.jpg)",
    );
    const output = pages(await readPosts(false, dir));
    expect(output.get("/blog/example/")).toContain("<strong>4</strong>");
    expect(output.get("/blog/example/")).toContain(site + "/photo.jpg");
    expect(output.get("/blog/notes/")).toContain('id="hello"');
    expect(output.get("/blog/notes/")).toContain('src="/photo.jpg"');
    expect(output.get("/rss.xml")).toContain("Links &amp; notes");
    expect(output.get("/sitemap-0.xml")).toContain(site + "/blog/notes/");
    expect([...output.entries()].flat().join("")).not.toContain(
      "/blog/hidden/",
    );
    expect((await readPosts(true, dir)).length).toBe(3);
  } finally {
    await rm(dir, { recursive: true });
  }
});
