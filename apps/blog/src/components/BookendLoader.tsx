/** A miniature of the bronze bookend on the middle shelf, drawn as ten
 * stop-motion poses. Each pose occupies one 72-unit cell of a vertical strip.
 * The feet, the baseline and the bottom of the book stay registered. */

type P = readonly [number, number];

interface Pose {
  /** Book tilt in degrees. Positive tips the book onto the man. */
  book: number;
  hip: P;
  shoulder: P;
  head: P;
  /** Heights where the far and near hands touch the cover. */
  grip: readonly [number, number];
  /** A free near arm (elbow, hand) replaces the near grip. */
  wipe?: readonly [P, P];
  drop?: boolean;
}

const poses: Pose[] = [
  // Rest, tip, strain, push past vertical, settle.
  {
    book: 0,
    hip: [48, 45],
    shoulder: [39, 31.5],
    head: [35.4, 25.6],
    grip: [29, 33],
  },
  {
    book: 12,
    hip: [49.6, 45.6],
    shoulder: [42.4, 32.6],
    head: [39.4, 26.8],
    grip: [30, 34],
  },
  {
    book: 12,
    hip: [50.2, 46.8],
    shoulder: [43.6, 34.6],
    head: [41, 29],
    grip: [32, 36],
  },
  {
    book: -3,
    hip: [46.5, 44.6],
    shoulder: [37, 31.2],
    head: [33.2, 25.6],
    grip: [29, 33],
  },
  {
    book: 0,
    hip: [47.4, 44.4],
    shoulder: [40, 30],
    head: [37.2, 24.2],
    grip: [29, 33],
  },
  // Lift, wipe across the brow, finish the wipe, flick back, phew.
  {
    book: 0,
    hip: [47.4, 44.4],
    shoulder: [40.4, 30],
    head: [37.8, 24.2],
    grip: [29, 33],
    wipe: [
      [37.4, 35.6],
      [33.4, 26.4],
    ],
  },
  {
    book: 0,
    hip: [47.4, 44.4],
    shoulder: [40.4, 30.2],
    head: [37.6, 24.8],
    grip: [29, 33],
    wipe: [
      [46.4, 16.8],
      [35.2, 23.4],
    ],
  },
  {
    book: 0,
    hip: [47.4, 44.4],
    shoulder: [40.4, 30.2],
    head: [37.6, 24.8],
    grip: [29, 33],
    wipe: [
      [48.5, 22.5],
      [41.5, 19.6],
    ],
  },
  {
    book: 0,
    hip: [47.4, 44.4],
    shoulder: [40.4, 30],
    head: [37.6, 24.4],
    grip: [29, 33],
    wipe: [
      [46.5, 37],
      [53.5, 41.5],
    ],
    drop: true,
  },
  {
    book: 0,
    hip: [47.8, 45.6],
    shoulder: [40, 32.4],
    head: [36.4, 26.8],
    grip: [30, 34],
  },
];

const BASE = 59;
const FEET = { back: [61, 57.6] as P, front: [41, 57.6] as P };

const f = (n: number) => +n.toFixed(2);

/** Where the cover's right edge is at height y, for a book tilted by deg. */
function cover(deg: number, y: number): P {
  const a = (deg * Math.PI) / 180;
  const [px, py] = deg < 0 ? [12, BASE] : [28, BASE];
  const rot = ([x, yy]: P): P => [
    px + (x - px) * Math.cos(a) - (yy - py) * Math.sin(a),
    py + (x - px) * Math.sin(a) + (yy - py) * Math.cos(a),
  ];
  // Walk up the edge until the rotated point reaches the requested height.
  let lo = 0,
    hi = 50;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (rot([28, BASE - mid])[1] > y) lo = mid;
    else hi = mid;
  }
  const [x] = rot([28, BASE - lo]);
  return [x + 0.6, y];
}

/** Two-bone joint. The knee or elbow points forward (left) and down. */
function joint(a: P, b: P, l1: number, l2: number, prefer: "left" | "down"): P {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.05);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const ux = dx / Math.hypot(dx, dy),
    uy = dy / Math.hypot(dx, dy);
  const m: P = [a[0] + ux * along, a[1] + uy * along];
  const c1: P = [m[0] - uy * h, m[1] + ux * h];
  const c2: P = [m[0] + uy * h, m[1] - ux * h];
  if (prefer === "left") return c1[0] < c2[0] ? c1 : c2;
  return c1[1] > c2[1] ? c1 : c2;
}

/** A tapered limb with round ends, from radius ra at a to radius rb at b. */
function limb(a: P, b: P, ra: number, rb: number): string {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / len,
    ny = (b[0] - a[0]) / len;
  const pt = (p: P, r: number, s: number) =>
    `${f(p[0] + nx * r * s)} ${f(p[1] + ny * r * s)}`;
  return (
    `M${pt(a, ra, 1)}L${pt(b, rb, 1)}A${rb} ${rb} 0 0 0 ${pt(b, rb, -1)}` +
    `L${pt(a, ra, -1)}A${ra} ${ra} 0 0 0 ${pt(a, ra, 1)}Z`
  );
}

function chain(points: P[], radii: number[]): string {
  return points
    .slice(1)
    .map((p, i) => limb(points[i], p, radii[i], radii[i + 1]))
    .join("");
}

function Figure({ pose }: { pose: Pose }) {
  const { hip, shoulder, head, grip, wipe } = pose;
  const farHand = cover(pose.book, grip[0]);
  const nearHand = cover(pose.book, grip[1]);
  const farElbow = joint(shoulder, farHand, 6.6, 6.4, "down");
  const [nearElbow, nearTip] = wipe ?? [
    joint(shoulder, nearHand, 6.6, 6.4, "down"),
    nearHand,
  ];
  // The back leg stays almost straight: it is the brace.
  const reach = Math.hypot(FEET.back[0] - hip[0], FEET.back[1] - hip[1]);
  const backKnee = joint(
    hip,
    FEET.back,
    reach / 2 + 0.3,
    reach / 2 + 0.3,
    "left",
  );
  const frontKnee = joint(hip, FEET.front, 8.2, 8.4, "left");
  const crossesHead = !!wipe && nearTip[1] < head[1];
  const lean =
    (Math.atan2(shoulder[0] - hip[0], hip[1] - shoulder[1]) * 180) / Math.PI;
  const neck: P = [
    shoulder[0] + (head[0] - shoulder[0]) * 0.55,
    shoulder[1] + (head[1] - shoulder[1]) * 0.55,
  ];
  const foot = (ankle: P): string =>
    limb(ankle, [ankle[0] - 3.2, BASE - 0.9], 1.05, 0.85);

  return (
    <>
      {/* Far side: arm and back leg, one tone darker for depth. */}
      <path
        fill="var(--bronze-far, #3e2617)"
        d={
          chain([shoulder, farElbow, farHand], [1.25, 1.05, 0.95]) +
          chain([hip, backKnee, FEET.back], [1.75, 1.2, 1.05]) +
          foot(FEET.back)
        }
      />
      <path
        fill="var(--bronze)"
        d={
          limb(hip, shoulder, 2.15, 2.85) +
          limb(shoulder, neck, 1.15, 1.15) +
          chain([hip, frontKnee, FEET.front], [1.85, 1.25, 1.05]) +
          foot(FEET.front)
        }
      />
      <ellipse
        cx={f(head[0])}
        cy={f(head[1])}
        rx="3.15"
        ry="3.7"
        fill="var(--bronze)"
        transform={`rotate(${f(lean * 0.6)} ${f(head[0])} ${f(head[1])})`}
      />
      {/* The near arm is cut out from what it crosses by a wall keyline. */}
      <path
        className="near"
        fill="var(--bronze)"
        stroke="var(--wall)"
        strokeWidth={crossesHead ? 0.9 : 0}
        paintOrder="stroke"
        d={chain([shoulder, nearElbow, nearTip], [1.3, 1.05, 0.95])}
      />
      {pose.drop && (
        <path
          d="M59.8 44.6q2.8 1 2 2.5t-2-2.5Z"
          fill="var(--print, #fbf0d9)"
          stroke="currentColor"
          strokeWidth=".7"
        />
      )}
    </>
  );
}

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
            <g id="sage-book">
              <rect
                x="12.5"
                y="15.5"
                width="15.5"
                height="43.5"
                rx=".9"
                fill="var(--cover, #3f5c48)"
                stroke="currentColor"
                strokeWidth=".9"
              />
              <path
                d="M13.4 16.6h2.1v41.3h-2.1z"
                fill="var(--print, #fbf0d9)"
              />
              <path
                d="M18.6 20.5h6.8m-6.8 2.2h6.8m-6.8 30.8h6.8"
                stroke="var(--gilt, #c9a55f)"
                strokeWidth=".75"
                strokeLinecap="butt"
              />
            </g>
          </defs>
          {poses.map((pose, i) => (
            <g key={i} transform={`translate(0 ${72 * i})`}>
              <path
                className="ground"
                d="M9.5 59.5h54"
                stroke="currentColor"
                strokeWidth="1"
              />
              <use
                href="#sage-book"
                transform={
                  pose.book < 0
                    ? `rotate(${pose.book} 12 ${BASE})`
                    : `rotate(${pose.book} 28 ${BASE})`
                }
              />
              <Figure pose={pose} />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
