const items = [
  ["terminal", "Mac", "Open terminal"],
  ["trio", "Trio", "Solo cards"],
  ["chess", "Chess", "Play chess"],
  ["rollei", "Rolleicord", "Photos"],
  ["pentax", "Pentax 67", "Photos"],
  ["gold", "Kodak Gold", "Film"],
  ["portra", "Portra 800", "Film"],
  ["leica", "Leica M6", "Photos"],
  ["cinestill", "CineStill 800T", "Film"],
  ["bridge", "Monachil", "Framed print"],
];

export default function ShelfMenu() {
  return (
    <div id="explore" hidden>
      <button id="discover" aria-expanded="false" aria-controls="shelf-links">
        <svg width="32" height="32" viewBox="-16 -16 32 32" aria-hidden="true">
          <circle r="13" fill="none" stroke="currentColor" opacity=".55" />
          <path d="M0-15v5 M15 0h-5 M0 15v-5 M-15 0h5" stroke="currentColor" />
          <path
            className="needle"
            d="M0-10 2.4-2.4 9 0 2.4 2.4 0 10 -2.4 2.4 -9 0 -2.4-2.4Z"
            fill="currentColor"
          />
          <circle r="1.9" fill="#ffefbd" />
        </svg>
        <span>explore</span>
      </button>
      <div
        id="shelf-links"
        data-layout="index"
        role="group"
        aria-label="Shelf objects"
        inert
      >
        {items.map(([id, item, label]) => (
          <button key={id} data-action={id}>
            <strong>{item}</strong>
            <span>{label}</span>
            <i className="trace" aria-hidden="true" />
            <i className="trace tail" aria-hidden="true" />
            <svg width="1" height="1" aria-hidden="true">
              <circle className="bezel" r="6.5" />
              <path
                className="spark"
                d="M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8"
              />
              <circle className="target" r="17" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
