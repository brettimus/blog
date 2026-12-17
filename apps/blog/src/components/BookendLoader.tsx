/** A miniature of the bronze bookend on the middle shelf. Each drawing
 * occupies one 72-unit cell. Feet and the bottom of the book stay registered. */
const poses = [
  // book tilt, shoulder x/y, hip x/y, near arm (elbow and hand)
  [0, 40, 32, 46, 44, "L34 36 29 32"],
  [12, 44, 32, 50, 44, "L39 32 35 32"],
  [12, 42, 36, 50, 47, "L38 35 34 34"],
  [-3, 37, 32, 44, 43, "L32 32 27.5 30"],
  [0, 42, 30, 45, 44, "L36 34 29 32"],
  [0, 42, 30, 45, 44, "L32 27 35 20"],
  [0, 42, 30, 45, 44, "L51 16 37 21"],
  [0, 42, 30, 45, 44, "L53 20 43 17"],
  [0, 42, 30, 45, 44, "L51 32 58 38"],
  [0, 42, 34, 46, 45, "L35 37 29 32"],
] as const;

export default function BookendLoader() {
  return (
    <div className="loading" role="status" aria-label="Loading">
      <div className="drawings">
        <svg
          viewBox={`0 0 72 ${poses.length * 72}`}
          width="72"
          height={poses.length * 72}
          overflow="hidden"
          aria-hidden="true"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <defs>
            <g id="sage-book" stroke="currentColor" strokeWidth="1.1">
              <rect
                x="11"
                y="13"
                width="18"
                height="46"
                rx="1"
                fill="#46624e"
              />
              <path d="M12 15h3v42h-3z" fill="#f3e5c7" stroke="none" />
              <path d="M18 18h8m-8 3h8m-8 32h8" stroke="#dac28e" />
            </g>
          </defs>

          {poses.map(([angle, x, y, hx, hy, arm], i) => {
            const palm = 29 + Math.tan((angle * Math.PI) / 180) * 32;
            return (
              <g key={i} transform={`translate(0 ${72 * i})`}>
                <path d="M9 59.5h54" stroke="currentColor" strokeWidth="1.5" />
                <use
                  href="#sage-book"
                  transform={
                    angle < 0
                      ? `rotate(${angle} 11 59)`
                      : `rotate(${angle} 29 59)`
                  }
                />
                <g stroke="var(--bronze)" fill="none" strokeWidth="4">
                  <path
                    d={`M${x} ${y} L${palm} 27 M${hx} ${hy} L59 57h-3 M${hx} ${hy} L${hx - 8} ${hy + 5} 40 57h-3`}
                  />
                  <path strokeWidth="6.5" d={`M${hx} ${hy} L${x} ${y}`} />
                  <path d={`M${x} ${y} l-1 -5`} />
                  <ellipse
                    cx={x - 2}
                    cy={y - (i === 6 || i === 7 ? 7 : 8)}
                    rx="4.3"
                    ry="4.9"
                    fill="var(--bronze)"
                    stroke="none"
                  />
                  {i >= 5 && i <= 7 && (
                    <path
                      d={`M${x} ${y} ${arm}`}
                      stroke="var(--wall)"
                      strokeWidth="5.6"
                    />
                  )}
                  <path d={`M${x} ${y} ${arm}`} strokeWidth="3.6" />
                  {i === 8 && (
                    <path
                      d="M61 40q5 .5 4 3t-4-3Z"
                      fill="#fff1d2"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                  )}
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
