# Cloudflare deployment

Use the repository Bun version and Node 24.22.1 for the Cloudflare CLI.
Run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun run preview
```

Preview builds production files and starts a local server. No login is necessary.
To select another port after the build, run
`cd apps/blog && bun run cf dev --port 8895` from the root.
Use `bun run cf build` inside the blog directory to check asset packaging without publishing.

## Account selection

Keep the personal account separate from work accounts. For a new checkout,
copy the root `.envrc.example` to `.envrc` if the latter does not exist.
Set the personal `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` there.
Review the file before you run `direnv allow`. Keep both values private.
Check the account before release. Avoid global login changes and app-level
credential files. See [Cloudflare authentication](https://developers.cloudflare.com/cf/get-started/).

Only for an approved production release, run `bun --filter brett-blog deploy`.
This replaces the service named `brett-blog`. Check its domain assignments
in the personal account first. The repository does not manage DNS or domain routes.

## Migration notes

The [Cloudflare migration guide](https://developers.cloudflare.com/cf/wrangler/migrate/)
describes the two configuration files. We tested the migration on a clean
copy of the static configuration after removing the Astro entry point.

- `cloudflare.config.ts` keeps the service name and observability setting.
  The compatibility date advances from 2025-12-13 to 2026-12-01.
- `wrangler.config.ts` selects `dist` for [static assets](https://developers.cloudflare.com/workers/static-assets/).
  The CLI still calls Wrangler for development and packaging. Keep both
  dependencies. Check the experimental Wrangler configuration API on upgrades.
- Static files require no Worker code, Node compatibility flags or asset binding.
  Type generation is off. If you add Worker code, review the date and bindings,
  enable type generation and include the generated declarations in TypeScript.

## Public URLs

On 2026-12-17, https://boots.lol/ returned 200. Its canonical link,
RSS links and sitemap index referenced blog.boots.lol. That host did
not resolve from the test network, so we could not verify a redirect.
Use https://boots.lol for generated links. Keep the existing paths,
including the trailing slash on article pages. Local Cloudflare preview
redirects /blog to /#writing and /about to /#intro. The same rules apply to both URLs with a trailing slash.
