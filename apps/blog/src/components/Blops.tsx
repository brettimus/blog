export default function Blops() {
  return (
    <div className="project-handheld" aria-hidden="true">
      <div className="bl-shell">
        <div className="bl-shoulder" />
        <div className="bl-shoulder bl-right" />
        <div className="bl-face">
          <div className="bl-power" />
          <div className="bl-pad">
            <svg viewBox="0 0 64 64" fill="none">
              <defs>
                <linearGradient id="bl-rubber" x2=".22" y2="1">
                  <stop stopColor="#585864" />
                  <stop offset="1" stopColor="#272635" />
                </linearGradient>
              </defs>
              <path
                d="M22 4Q22 2 24 2H40Q42 2 42 4V22H60Q62 22 62 24V40Q62 42 60 42H42V60Q42 62 40 62H24Q22 62 22 60V42H4Q2 42 2 40V24Q2 22 4 22H22Z"
                fill="url(#bl-rubber)"
                stroke="#24212c"
                strokeWidth="1.5"
              />
              <path d="M23 22V4H41M4 40V24H22M43 24H60" stroke="#ffffff55" />
              <circle cx="32" cy="32" r="7" fill="#22212a" stroke="#64606a" />
              <path
                d="M27 13l5-6 5 6M27 51l5 6 5-6M13 27l-6 5 6 5M51 27l6 5-6 5"
                fill="#191922"
              />
            </svg>
          </div>
          <div className="bl-switches">
            <i />
            <i />
          </div>
          <div className="bl-glass">
            <b className="bl-relief">blops</b>
            <div className="bl-game">
              <div className="bl-scene">
                <img
                  src="/projects/blops-village.png"
                  alt=""
                  width="96"
                  height="72"
                  loading="lazy"
                />
                <img
                  className="bl-player"
                  src="/projects/blops-player.png"
                  alt=""
                  width="16"
                  height="16"
                  loading="lazy"
                />
                <i className="bl-heart" />
              </div>
            </div>
          </div>
          <div className="bl-buttons">
            <i>B</i>
            <i>A</i>
          </div>
          <div className="bl-grille">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
