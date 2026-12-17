import BootIcon from "../components/BootIcon";
import FormattedDate from "../components/FormattedDate";
import type { Post } from "../posts";
export default function Home({ posts }: { posts: Post[] }) {
  return (
    <main className="home">
      <section className="intro">
        <div className="hero-boot">
          <BootIcon size={120} />
        </div>
        <h1>people call me boots</h1>
        <p>
          i work at a developer tooling startup (
          <a href="https://fiberplane.com">Fiberplane</a>)
        </p>
        <p>i wrote some blog stuff below if you wanna read it</p>
        <p>
          i'm pretty friendly! feel free to say hi on{" "}
          <a href="https://twitter.com/lastgoodhandle">twitter</a>
        </p>
      </section>

      {posts.length > 0 && (
        <section className="section">
          <h2 className="section-title">Recent Posts</h2>
          <ul className="post-list">
            {posts.map((post) => (
              <li key={post.id} className="post-item">
                <a href={`/blog/${post.id}/`} className="post-link">
                  <span className="post-title">{post.title}</span>
                  <span className="post-date">
                    <FormattedDate date={post.pubDate} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <a href="/blog" className="view-all">
            View all posts &rarr;
          </a>
        </section>
      )}
    </main>
  );
}
