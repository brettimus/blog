const photos = [
  [
    "monachil",
    "Monachil",
    "T5 · Portra · 2023",
    "A walker crosses a red suspension bridge between trees and a cliff.",
  ],
  [
    "umbrellas",
    "Greece",
    "S2 · 2023",
    "Red umbrellas hang above a narrow street busy with shoppers.",
  ],
  [
    "athens",
    "Athens",
    "S2 · 2023",
    "A hill rises above the rooftops of Athens.",
  ],
  [
    "shutters",
    "Amorgos",
    "S2 · 2023",
    "Faded blue paint peels from wooden shutters.",
  ],
  [
    "cat",
    "Athens",
    "S2 · 2023",
    "A tortoiseshell cat looks up through the railings.",
  ],
  ["shore", "Ikaria", "S2 · 2023", "Sunlight on the water below a rocky path."],
  [
    "steps",
    "Málaga",
    "Mamiya 7 · Ektachrome · 2023",
    "A staircase between two palms on the seafront.",
  ],
  [
    "repair",
    "Roadside repair",
    "Mamiya · Portra 800 · 2023",
    "Two people work on a red van against a red wall.",
  ],
  [
    "palms",
    "Palms",
    "M6 · Lomo 400 · 2023",
    "Palm branches against blue sky and curved white ribs.",
  ],
  [
    "ella",
    "Ella",
    "M6 · Portra 800 · 2024",
    "Ella as a puppy, sitting on a low wall.",
  ],
  [
    "stick",
    "Ella and the stick",
    "Aria · 2024",
    "Ella chews a long stick beside a bicycle wheel.",
  ],
  [
    "pasture",
    "Ella",
    "M6 · Portra 800 · 2025",
    "Ella sits in a green field in front of a white fence.",
  ],
  [
    "green-dots",
    "Ella in green",
    "Aria · 2024",
    "Ella holds a twig in her mouth amid glowing green dots.",
  ],
];

export default function Photography() {
  return (
    <section id="photography">
      <h2>On film</h2>
      <div className="negatives">
        {photos.map(([id, title, stock, alt], i) => (
          <a
            key={id}
            href={`/film/${id}.webp`}
            data-title={title}
            data-stock={stock}
            aria-haspopup="dialog"
          >
            <img src={`/film/${id}-sm.webp`} loading="lazy" alt={alt} />
            <span>
              {String(i + 1).padStart(2, "0")} <span>{title}</span>
            </span>
          </a>
        ))}
      </div>
      <dialog id="viewer" aria-label="Film photographs">
        <button aria-label="Close photograph" className="close">
          ×
        </button>
        <figure>
          <img alt="" />
          <figcaption aria-live="polite" />
        </figure>
        <div className="controls">
          <button aria-label="Previous photograph">←</button>
          <output />
          <button aria-label="Next photograph">→</button>
        </div>
      </dialog>
      <script type="module" src="/film.js" />
    </section>
  );
}
