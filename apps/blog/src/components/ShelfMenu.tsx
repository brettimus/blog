const items = [
  ["chat", "Mac", "Open chat"],
  ["chess", "Chess", "Play together"],
  ["pentax", "Pentax 67", "Photos"],
  ["rollei", "Rolleicord III", "Photos"],
  ["leica", "Leica M6", "Photos"],
  ["portra", "Portra 800", "Film"],
  ["gold", "Kodak Gold", "Film"],
  ["cinestill", "CineStill 800T", "Film"],
  ["bridge", "Monachil", "Framed print"],
];

export default function ShelfMenu() {
  return (
    <div id="explore" hidden>
      <button id="discover" aria-expanded="false" aria-controls="shelf-links">
        <svg
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="8" />
          <path d="M6 14l2-6 6-2-2 6z" />
        </svg>
        explore
      </button>
      <div id="shelf-links" hidden>
        {items.map(([id, item, label]) => (
          <button key={id} data-action={id}>
            {item}
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
