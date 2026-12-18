import { renderToStaticMarkup } from "react-dom/server";
import BaseHead from "./components/BaseHead";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { SITE_DESCRIPTION, SITE_TITLE } from "./consts";
import BlogPost from "./layouts/BlogPost";
import Home from "./pages/index";
import type { Post } from "./posts";

export function renderPage(path: string, posts: Post[], post?: Post): string {
  const metadata = post ?? { title: SITE_TITLE, description: SITE_DESCRIPTION };
  return (
    "<!doctype html>" +
    renderToStaticMarkup(
      <html lang="en">
        <head>
          <BaseHead
            path={path}
            title={metadata.title}
            description={metadata.description}
            image={post?.heroImage}
          />
          {path === "/" && (
            <>
              <link rel="modulepreload" href="/shelf.js" />
              <link rel="stylesheet" href="/shelf/home.css" />
              <link rel="stylesheet" href="/shelf/projects.css" />
              <link rel="stylesheet" href="/shelf/loader.css" />
              <link rel="stylesheet" href="/shelf/terminal.css" />
              <link rel="stylesheet" href="/shelf/trio.css" />
              <link rel="stylesheet" href="/shelf/chess.css" />
              <script
                dangerouslySetInnerHTML={{
                  __html: `
              (() => {
                const root = document.documentElement;
                const hour = new Date().getHours();
                root.dataset.shelf = hour < 6 || hour >= 18 ? "night" : "day";
                // Independent of the module, the clock and the rendering loop.
                setTimeout(() => {
                  if (!document.querySelector("#room.ready")) root.dataset.shelfPreview = "";
                }, 3000);
              })();
            `,
                }}
              />
            </>
          )}
        </head>
        <body>
          {path !== "/" && <Header path={path} />}
          {post ? (
            <main>
              <BlogPost {...post}>
                <div dangerouslySetInnerHTML={{ __html: post.html }} />
              </BlogPost>
            </main>
          ) : (
            <Home posts={posts} />
          )}
          <Footer />
        </body>
      </html>,
    )
  );
}
