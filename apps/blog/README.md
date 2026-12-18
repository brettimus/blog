# boots.lol

Run from the repository root with Bun 1.4.5. Use Node 24 for Cloudflare and Playwright tooling.

```sh
bun install --frozen-lockfile
bun --cwd apps/blog run playwright install chromium
bun run dev
```

Open http://127.0.0.1:8007. Set PORT to change it. Refresh the browser after edits.
The local server excludes drafts. Run these checks from a second terminal.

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
React renders static HTML at build time. The homepage uses a Three.js module for the shelf and a separate gallery script. Writing and Projects are sections on the homepage. Old section URLs redirect via public/_redirects.
For interactive features, add a browser entry point with Bun.build and mount it only where needed.
Consider a client router if several screens need shared state across navigations.

See the [design system](docs/DESIGN_SYSTEM.md) and [migration report](docs/MIGRATION.md).

## Project cards

The project links in `src/pages/index.tsx` work without JavaScript. Hover or use Tab to preview the objects. The animations in `public/shelf/projects.css` respect reduced motion.

The *Stick* card loops one second of *The Stick and the Leg* starting at 00:09. The WebP strip contains twelve 448 × 336 crops. Keep its frame count in sync with the handwritten numbers in `Flipbook.tsx`. To compare two more concepts, open [Film alternatives](docs/Film-Alternatives.html) locally. Switch between Super 8 and Clapperboard, then tap the artwork to replay it.

The flipbook, record and handheld each use a separate drawing layer. The paper and plastic share a small texture in `public/projects/grain.webp`. To check scrolling in WebKit, leave the pointer still over the left column. Scroll slowly in both directions so the pointer crosses each card. Repeat over the record and check keyboard focus with Tab.

The handheld shows a scene assembled from the blops village tiles, a pink character and the player sprite. The CSS moves the player separately from the village.

## Shelf prototype

Run `bun run dev` here. The homepage loads Three.js through a separate browser bundle. The clock follows the visitor’s local time with a fixed daily light cycle. Select the time to scrub through a day. Local time clears the lamp override. The wall shader uses a canvas texture to suggest diffused window light. The room has no geographic or seasonal model.

The loader gives way to a day or night preview after three seconds if the first frame is still pending. Explore works as soon as the module starts. The 3D shelf fades in when it is ready. The preview also covers WebGL context loss. Keep `public/shelf/still.jpg` and `night.jpg` in the same 3:2 framing with the controls hidden.

With the local preview running on port 8894, run `bun scripts/shelf-startup.ts 8894` for Chromium and `bun scripts/shelf-startup.ts 8894 webkit` for WebKit. These checks hold the shelf model and simulate a graphics driver that never signals completion. The regular smoke test also covers a missing shelf module.

Explore projects ten labels onto the wall. The layout in `src/shelf/atlas.ts` uses the 3D positions in `src/shelf/main.ts`. Short screens and browsers without WebGL get a compact grid. To compare the other two designs, open [Explore alternatives](docs/Explore-Alternatives.html) locally. This offline preview uses still images. Its buttons preview the labels without opening the terminal, Trio, chess or the gallery.

The model uses centimeters, Y up, Z toward the viewer. To rebuild the wood geometry, run `blender -b --factory-startup -P scripts/shelf.py` here. The checked-in GLB lets the site build without Blender. The props are in `src/shelf`. The framed print is a scan from Monachil. It opens the On film gallery. Only publish the selected, metadata-free web copies in public/film.

Use the same Blender command with `scripts/pentax.py` for the grip and focus sleeve. Blender Cycles generates separate occlusion maps for the wall and three shelf surfaces. With the local server running, run `bun scripts/export-shelf.ts /path/to/scene.glb` in apps/blog. Set PORT if the server uses a port other than 8007. Run `blender -b --factory-startup -P scripts/bake.py -- /path/to/scene.glb` with a Y-up shelf scene in centimeters, without the wall or lights. Add `reference` after the path for a studio render. Without a GLB, the bake script uses simpler shapes. The runtime generates wood and plaster textures from seeded noise.

For shared chess, use the Cloudflare preview. The static development server has no WebSocket endpoints. See the [shelf review procedure](docs/REALISM.md).
