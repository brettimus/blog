import Photography from "../components/Photography";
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
          <NeonLink href="/" label="boots.lol" />
          <NeonLink href="#writing" label="writing" />
          <NeonLink href="#projects" label="projects" />
        </nav>
        <div id="clock" hidden>
          <div id="panel" hidden>
            <input type="range" min="0" max="1439" aria-label="Time of day" />
            <button
              id="reset"
              hidden
              aria-label="Reset to local time"
              title="Reset to local time"
            >
              ↺
            </button>
          </div>
          <button id="time" aria-expanded="false" aria-controls="panel" />
        </div>
        <div id="hint" hidden />
      </section>
      <script type="module" src="/shelf.js" />
      <main className="home">
        <section className="intro" id="intro">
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
        <Photography />
        <section id="writing">
          <h2>Writing</h2>
          {posts.length === 0 ? (
            <p>
              nothing published yet. <a href="/rss.xml">follow along via RSS</a>
            </p>
          ) : (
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
          )}
        </section>
      </main>
    </>
  );
}
