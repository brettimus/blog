import EmptyBlog from "../../components/EmptyBlog";
import FormattedDate from "../../components/FormattedDate";
import type { Post } from "../../posts";
export default function Blog({ posts }: { posts: Post[] }) {
  return (
    <main className="blog">
      <div className="page-title">
        <h1>Thoughts</h1>
      </div>
      {posts.length === 0 ? (
        <EmptyBlog />
      ) : (
        <ul className="post-list">
          {posts.map((post) => (
            <li key={post.id} className="post-item">
              <a href={`/blog/${post.id}/`} className="post-link">
                <h2 className="post-title">{post.title}</h2>
                {post.description && (
                  <p className="post-description">{post.description}</p>
                )}
                <p className="post-date">
                  <FormattedDate date={post.pubDate} />
                </p>
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
