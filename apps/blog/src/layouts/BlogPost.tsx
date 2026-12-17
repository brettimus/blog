import FormattedDate from "../components/FormattedDate";
import type { Post } from "../posts";
import type { ReactNode } from "react";
export default function BlogPost({
  title,
  pubDate,
  updatedDate,
  heroImage,
  children,
}: Pick<Post, "title" | "pubDate" | "updatedDate" | "heroImage"> & {
  children: ReactNode;
}) {
  return (
    <article>
      <header className="article-header">
        <p className="article-date">
          <FormattedDate date={pubDate} />
          {updatedDate && (
            <span className="updated">
              (Updated: <FormattedDate date={updatedDate} />)
            </span>
          )}
        </p>
        <h1 className="article-title">{title}</h1>
      </header>
      <div className="prose">
        {heroImage && (
          <div className="hero-image">
            <img src={heroImage} alt="" width={480} />
          </div>
        )}
        {children}
      </div>
    </article>
  );
}
