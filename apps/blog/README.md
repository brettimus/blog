# boots.lol

Run from the repository root with Bun 1.4.5. Use Node 24 for Cloudflare and Playwright tooling.

```sh
bun install --frozen-lockfile
bun --cwd apps/blog run playwright install chromium
bun run dev
```

Open http://127.0.0.1:8007. Set PORT to change it. Refresh the browser after edits.
The local server includes drafts. Run these checks from a second terminal.

```sh
bun --filter brett-blog smoke --dev
bun --filter brett-blog screenshot --all --mobile --port=8007
bun run format
bun run verify
```

Verification runs format checks, lint, type checks, Bun tests, a clean production build and Chromium checks against dist on a temporary local port.
For a [local Cloudflare preview](docs/DEPLOY.md), run `bun run preview` and then `bun --filter brett-blog smoke --port=8894` in another terminal.

## Publishing

Add trusted Markdown or MDX in src/content/blog. MDX can execute code during the build.
Use letters, digits, hyphens and underscores in each file stem. The path under this directory becomes the article path under /blog/.
Put images in public and use root-relative URLs. The build copies assets unchanged.

```md
---
title: "A short note"
description: "A useful link"
pubDate: "2026-12-17"
draft: true
---
```

Optional fields include updatedDate and heroImage. Remove draft or set it to false to publish.
Run `bun run build` to replace apps/blog/dist. The build selects posts once for HTML, RSS and sitemaps.

## Creative refresh

Start with src/pages/index.tsx and src/styles/global.css. Shared components live in src/components.
src/render.tsx assembles the document. src/build.ts lists the routes and generates XML.
React renders static HTML at build time. The browser receives no application JavaScript.
For interactive features, add a browser entry point with Bun.build and mount it only where needed.
Consider a client router if several screens need shared state across navigations.

See the [design system](docs/DESIGN_SYSTEM.md) and [migration report](docs/MIGRATION.md).
