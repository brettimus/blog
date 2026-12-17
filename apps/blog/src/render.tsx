import { renderToStaticMarkup } from "react-dom/server";
import BaseHead from "./components/BaseHead";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { SITE_DESCRIPTION, SITE_TITLE } from "./consts";
import BlogPost from "./layouts/BlogPost";
import About from "./pages/about";
import Home from "./pages/index";
import Blog from "./pages/blog/index";
import type { Post } from "./posts";

const about = {
  title: "About",
  description:
    "About Brett Beutell - fullstack TypeScript engineer writing about AI and web development.",
  pubDate: new Date("December 13 2024"),
};

export function renderPage(path: string, posts: Post[], post?: Post): string {
  const metadata =
    post ??
    (path === "/about/"
      ? about
      : {
          title: path === "/blog/" ? `Thoughts | ${SITE_TITLE}` : SITE_TITLE,
          description: SITE_DESCRIPTION,
        });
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
              <link rel="stylesheet" href="/shelf/home.css" />
              <script
                dangerouslySetInnerHTML={{
                  __html: `
              (() => {
                const root = document.documentElement;
                const hour = new Date().getHours();
                root.dataset.shelf = hour < 6 || hour >= 18 ? "night" : "day";
                // Keep the still available if the module never arrives.
                setTimeout(() => { if (!document.querySelector("#room.ready")) delete root.dataset.shelf }, 15000);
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
          ) : path === "/about/" ? (
            <main>
              <BlogPost {...about}>
                <About />
              </BlogPost>
            </main>
          ) : path === "/blog/" ? (
            <Blog posts={posts} />
          ) : (
            <Home posts={posts.slice(0, 5)} />
          )}
          <Footer />
        </body>
      </html>,
    )
  );
}
