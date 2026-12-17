import BookendLoader from "../components/BookendLoader";
import NeonLink from "../components/NeonLink";

import FormattedDate from "../components/FormattedDate";
import type { Post } from "../posts";
const projects: {
  title: string;
  url: string;
  image: string;
  description: string;
  writeupId?: string;
}[] = [
  {
    title: "The Stick and the Leg",
    url: "https://stick.boots.lol/",
    image: "stick",
    description:
      "a short film about a dog with a stick and a man with one leg.",
  },
  {
    title: "Vista Boyz",
    url: "https://vistaboyz.party/",
    image: "vista",
    description: "a real website for a fictional band.",
  },
];

export default function Home({ posts }: { posts: Post[] }) {
  return (
    <>
      <section id="room" aria-label="Brett’s shelf">
        <BookendLoader />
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
          <h1>people call me boots</h1>
          <p>
            i work at a developer tooling startup (
            <a href="https://fiberplane.com">Fiberplane</a>)
          </p>

          <p>
            i'm pretty friendly! feel free to say hi on{" "}
            <a href="https://twitter.com/lastgoodhandle">twitter</a>
          </p>
        </section>

        <section id="projects">
          <h2>Projects</h2>
          <div className="prints">
            {projects.map((project) => {
              const writeup = posts.find(
                (post) => post.id === project.writeupId,
              );
              return (
                <article key={project.url}>
                  <a href={project.url}>
                    <img src={"/projects/" + project.image + ".jpg"} alt="" />
                    <h3>
                      {project.title} <span aria-hidden="true">↗</span>
                    </h3>
                  </a>
                  <p>{project.description}</p>
                  {writeup && (
                    <a href={"/blog/" + writeup.id + "/"}>read the writeup</a>
                  )}
                </article>
              );
            })}
          </div>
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
