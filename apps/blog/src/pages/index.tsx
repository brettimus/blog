import ShelfMenu from "../components/ShelfMenu";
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
  kind: "film" | "band" | "game";
  writeupId?: string;
}[] = [
  {
    title: "The Stick and the Leg",
    url: "https://stick.boots.lol/",
    image: "happy-pup.png",
    kind: "film",
    description:
      "a short film about a dog with a stick and a man with one leg.",
  },
  {
    title: "Vista Boyz",
    url: "https://vistaboyz.party/",
    image: "aegean-blues.webp",
    kind: "band",
    description: "a real website for a fictional band.",
  },
  {
    title: "Blops",
    url: "https://blops.boots.lol/",
    image: "blops.svg",
    kind: "game",
    description:
      "a little game about what you say to the neighbours in a mossy village.",
  },
];

export default function Home({ posts }: { posts: Post[] }) {
  return (
    <>
      <section id="room" aria-label="Brett’s shelf">
        <BookendLoader />
        <canvas aria-hidden="true" />
        <nav>
          <NeonLink href="#room" label="boots.lol" />
          <NeonLink href="#writing" label="writing" />
          <NeonLink href="#projects" label="projects" />
        </nav>
        <ShelfMenu />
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
          <img
            className="portrait"
            src="/boots.svg"
            width="1220"
            height="768"
            loading="lazy"
            decoding="async"
            alt="Brett in a green sweater looking over his laptop"
          />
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
                <article key={project.url} data-kind={project.kind}>
                  <a className="project-card" href={project.url}>
                    <div className="project-stage">
                      <div
                        className={
                          project.kind === "band"
                            ? "project-lp"
                            : "project-surface"
                        }
                      >
                        {project.kind === "film" && (
                          <div className="project-pegbar" aria-hidden="true">
                            <span className="peg peg-slot" />
                            <span className="peg peg-round" />
                            <span className="peg peg-slot" />
                          </div>
                        )}
                        {project.kind === "band" ? (
                          <div className="record">
                            <span className="record-disc" aria-hidden="true" />
                            <div className="record-jacket">
                              <img
                                src={"/projects/" + project.image}
                                width="1000"
                                height="1000"
                                loading="lazy"
                                alt="Aegean Blues album cover"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="project-frame">
                            <img src={"/projects/" + project.image} alt="" />
                          </div>
                        )}
                        <div className="project-body">
                          <h3>
                            <span>{project.title}</span>
                            {project.kind === "band" && (
                              <span
                                className="record-imprint"
                                aria-hidden="true"
                              >
                                VBZ-001 · STEREO
                              </span>
                            )}
                            <span className="project-arrow" aria-hidden="true">
                              ↗
                            </span>
                          </h3>
                          <p>{project.description}</p>
                        </div>
                      </div>
                    </div>
                  </a>
                  {writeup && (
                    <a
                      className="project-writeup"
                      href={"/blog/" + writeup.id + "/"}
                    >
                      read the writeup
                    </a>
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
