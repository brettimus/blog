export default function Flipbook() {
  return (
    <div className="flipbook" aria-hidden="true">
      <div className="flipbook-pad">
        <div className="flipbook-leaf" />
        <div className="flipbook-leaf" />
        <div className="flipbook-leaf">
          <div className="flipbook-action">
            <img
              src="/projects/flipbook.webp"
              width="5376"
              height="336"
              loading="lazy"
              alt=""
            />
          </div>
          <div className="flipbook-folio">
            {/* Hand-numbered sheets, one 24-unit row per frame. */}
            <svg
              viewBox="0 0 32 288"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 9l6-5-2 15M11 20l10-2" />
              <path d="M11 33c3-8 17-8 3 6l-4 4 12-1" />
              <path d="M10 55l11-2-8 7c14-4 6 13-4 6" />
              <path d="M17 76l-8 11 14-1M19 80l-2 12" />
              <path d="M22 100l-10 1-2 7c15-7 12 11 0 6" />
              <path d="M21 124c-9 4-14 17-6 16 6-1 8-12-4-7" />
              <path d="M11 151l12-2-10 15m-1-8 9-1" />
              <path d="M16 180c-13 6 4 11 5 4 0-5-11-6-9-10 4-6 16-2 4 6" />
              <path d="M21 201c-2-10-15 2-9 4 2 1 7-1 9-5l-7 12" />
              <path d="M4 226l6-5-2 14m16-14c-6-3-13 17-5 14 6-2 9-14 4-14" />
              <path d="M5 250l6-5-2 15m8-11 6-5-3 15" />
              <path d="M4 274l6-5-2 14m9-10c6-11 15-2-2 11l11-2" />
            </svg>
          </div>
        </div>
        <div className="flipbook-binding" />
      </div>
    </div>
  );
}
