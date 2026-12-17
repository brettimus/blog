import { scripts, shelfBundle } from "./bundle";
import { pages } from "./build";
import { readPosts } from "./posts";
import { watch } from "node:fs";
let output = pages(await readPosts());
watch("src/content", { recursive: true }, async () => {
  try {
    output = pages(await readPosts());
  } catch (error) {
    console.error(error);
  }
});
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT ?? 8007),
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (["/about", "/about/", "/blog", "/blog/"].includes(path))
      return Response.redirect(
        new URL(
          path.startsWith("/about") ? "/#intro" : "/#writing",
          request.url,
        ),
      );
    if (Object.hasOwn(scripts, path))
      return new Response(
        await shelfBundle(scripts[path as keyof typeof scripts]),
        {
          headers: { "Content-Type": "text/javascript" },
        },
      );
    if (output.has(path + "/"))
      return Response.redirect(new URL(path + "/", request.url));
    const body = output.get(path);
    if (body)
      return new Response(body, {
        headers: {
          "Content-Type":
            (path.endsWith("/") ? "text/html" : "application/xml") +
            "; charset=utf-8",
        },
      });
    const asset = Bun.file(
      path === "/global.css" ? "src/styles/global.css" : "public" + path,
    );
    return (await asset.exists())
      ? new Response(asset)
      : new Response("Not found", { status: 404 });
  },
});
console.log(server.url.href);
