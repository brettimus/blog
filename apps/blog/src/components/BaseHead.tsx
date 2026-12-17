import { SITE_TITLE } from "../consts";
import { site } from "../posts";
export default function BaseHead({
  path,
  title,
  description,
  image,
}: {
  path: string;
  title: string;
  description: string;
  image?: string;
}) {
  const canonicalURL = new URL(path, site).href;
  return (
    <>
      <link rel="stylesheet" href="/global.css" />
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <link rel="sitemap" href="/sitemap-index.xml" />
      <link
        rel="alternate"
        type="application/rss+xml"
        title={SITE_TITLE}
        href={new URL("rss.xml", site).href}
      />

      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=JetBrains+Mono:wght@400;500&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap"
        rel="stylesheet"
      />

      <link rel="canonical" href={canonicalURL} />

      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />

      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalURL} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {image && (
        <meta property="og:image" content={new URL(image, canonicalURL).href} />
      )}

      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={canonicalURL} />
      <meta property="twitter:title" content={title} />
      <meta property="twitter:description" content={description} />
      {image && (
        <meta
          property="twitter:image"
          content={new URL(image, canonicalURL).href}
        />
      )}
    </>
  );
}
