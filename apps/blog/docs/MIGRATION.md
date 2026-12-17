# Technology refresh · 2026-12-17

The starting point was e6c879f. Versions below use the original lockfile and the npm registry latest tags at review time. Removed packages refer to direct blog dependencies.

| Package | Before | Stable at review | After |
|---|---|---|---|
| Bun | unpinned | 1.4.5 | 1.4.5 |
| astro | 5.16.5 | 7.5.2 | removed |
| @astrojs/cloudflare | 12.6.12 | 15.0.0 | removed |
| @astrojs/mdx | 4.3.13 | 8.2.0 | @mdx-js/mdx 3.1.1 |
| @astrojs/rss | 4.0.14 | 4.0.20 | static XML |
| @astrojs/sitemap | 3.6.0 | 3.7.8 | static XML |
| sharp | 0.34.5 | 0.35.6 | removed |
| @types/node | 25.0.1 | 26.6.12 | @types/bun 1.4.5 |
| @playwright/test | 1.57.0 | 1.66.0 | 1.66.0 |
| wrangler | 4.136.0 | 4.175.0 | 4.175.0 |
| cf | — | 1.1.0 | 1.1.0 |
| react and react-dom | — | 19.3.1 | 19.3.1 |
| oxlint | — | 1.98.0 | 1.98.0 |

The existing [Bun workspace](https://bun.com/docs/pm/workspaces) keeps one lockfile. Root checks target the blog. The Slidev app uses Biome and Wrangler. The other two apps use Wrangler. Their manifests are unchanged.
Bun handles formatting, type checks and tests. The installed 1.4.5 binary returned “Script not found” for the [documented linter](https://bun.com/docs/lint) outside the workspace. The lint script runs pinned Oxlint through Bun.

[Static React rendering](https://react.dev/reference/react-dom/server/renderToStaticMarkup) and [MDX](https://mdxjs.com/packages/mdx/) replace Astro. No current article needs image transformations. Prepare images before adding them to public. See [Cloudflare migration and domain checks](DEPLOY.md).

Both production builds passed. The old RSS included all three drafts. The replacement excludes them from HTML, RSS and sitemap. Publication tests use temporary Markdown and MDX files with image references. Browser checks cover navigation, article pages, favicon, XML and missing draft URLs.
Desktop and mobile captures of home, blog, about and a development article retained their dimensions. The three public desktop captures matched exactly. Minor differences remain on mobile and in the highlighted article.
