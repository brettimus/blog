import NeonLink from "../components/NeonLink";
import BootIcon from "../components/BootIcon";
import FormattedDate from "../components/FormattedDate";
import type { Post } from "../posts";
export default function Home({ posts }: { posts: Post[] }) {
  return (
    <>
      <section id="room" aria-label="Brett’s shelf">
        <div className="loading" role="status" aria-label="Loading">
          <svg
            width="84"
            height="84"
            viewBox="0 0 84 84"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <g className="rays">
              <path d="M42 14v-7M21 21l-5-5M63 21l5-5M13 39H6M71 39h7" />
            </g>
            <path d="M37 41v14q0 4-6 6v2h22v-2q-6-2-6-6V41" fill="#46624e" />
            <path
              className="cap"
              d="M24 39a18 18 0 0 1 36 0q0 2-2 2H26q-2 0-2-2Z"
              fill="#fff1d2"
            />
            <path d="M19 64h46" />
          </svg>
        </div>
        <canvas aria-hidden="true" />
        <nav>
          <a href="/">boots.lol</a>
          <NeonLink href="/blog" label="writing" />
          <NeonLink href="#projects" label="projects" />
          <NeonLink href="/about" label="about" />
        </nav>
        <div id="clock" hidden>
          <div id="panel" hidden>
            <input type="range" min="0" max="1439" aria-label="Time of day" />
            <button id="reset">local time</button>
            <button id="light">lamp</button>
          </div>
          <button id="time" aria-expanded="false" aria-controls="panel" />
        </div>
        <div id="hint" hidden />
      </section>
      <script type="module" src="/shelf.js" />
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

        <section id="projects">
          <h2>Projects</h2>
          <a href="https://stick.boots.lol/">The Stick and the Leg</a> · a short
          animated film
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
    </>
  );
}
