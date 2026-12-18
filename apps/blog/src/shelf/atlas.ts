// The same ten buttons use the wall beside the shelf, or the space above
// and below it on a phone. Portrait coordinates are [width fraction, row].
const portrait = {
  terminal: [0.19, 0],
  trio: [0.49, 0],
  chess: [0.8, 0],
  rollei: [0.415, 1],
  pentax: [0.835, 1],
  gold: [0.16, 2],
  portra: [0.3, 3],
  leica: [0.51, 2],
  cinestill: [0.7, 3],
  bridge: [0.84, 2],
} as const;
const lower = ["gold", "portra", "leica", "cinestill", "bridge"];

export type Marker = keyof typeof portrait;
type Frame = (zoom: number) => Promise<void>;
type Project = (id: Marker) => { x: number; y: number };

export function atlas(list: HTMLElement) {
  const points = Array.from(list.querySelectorAll("button"), (button, i) => {
    button.style.setProperty("--delay", i * 10 + "ms");
    return {
      button,
      id: button.dataset.action as Marker,
      line: button.querySelector<HTMLElement>(".trace")!,
      tail: button.querySelector<HTMLElement>(".tail")!,
      star: button.querySelector("svg")!,
      hit: button.querySelector(".target")!,
    };
  });

  let frame: Frame | undefined;
  let zoom = 1;
  let settled = Promise.resolve();
  function fit(scale: number) {
    if (!frame || zoom === scale) return;
    zoom = scale;
    settled = frame(scale);
  }

  let project: Project | undefined;
  let scale = 1;
  // The camera is fixed at rest. Prepare the guides on resize, so a click
  // never reads layout after changing the menu text and visibility.
  function layout(w: number, h: number) {
    // Match the scene's centimetre scale. Reserve room for navigation and
    // controls. A short screen or the static fallback gets a compact index.
    const unit = Math.min(w / 118, h / 160);
    const across = (w / 2 - 150) / (unit * 54),
      down = (h - 366) / (unit * 120);
    const stacked = w < 900 || (across < 1 && down > across);
    scale = Math.min(1, stacked ? down : across);
    const locate = project;
    if (!locate || h < 510 || w < 310 || scale < 0.54) {
      list.dataset.layout = "index";
      scale = 1;
      if (!list.inert) fit(1);
      return;
    }
    list.dataset.layout = stacked ? "portrait" : "wide";
    if (!list.inert) fit(scale);
    const span = unit * scale;
    const edge = Math.min(w / 2 - 146, 61 * span + 45);
    const gap = Math.min((w - 350) / 4, Math.max(124, span * 26), 200);
    const top = h / 2 - span * 60 - 35,
      bottom = h / 2 + span * 56 + 34;
    const rows = [top - 51, top, bottom, bottom + 51];

    const markers = points.map((point) => {
      const p = locate(point.id);
      return {
        ...point,
        x: ((1 + p.x * scale) * w) / 2,
        y: ((1 - p.y * scale) * h) / 2,
      };
    });
    for (const marker of markers) {
      const { id, button, line, tail, star, hit } = marker;
      const [column, row] = portrait[id];
      let x: number, y: number, edgeName: string;
      if (stacked) {
        x = w * column;
        y = rows[row];
        edgeName = row < 2 ? "top" : "bottom";
      } else if (row >= 2) {
        x = w / 2 + (lower.indexOf(id) - 2) * gap;
        y = h * 0.898;
        edgeName = "bottom";
      } else {
        const left = id === "terminal" || id === "trio";
        x = w / 2 + (left ? -edge : edge);
        y =
          h *
          (id === "trio"
            ? 0.105
            : row === 0
              ? 0.22
              : id === "rollei"
                ? 0.372
                : 0.515);
        edgeName = left ? "left" : "right";
      }
      button.dataset.edge = edgeName;
      button.style.left = x + "px";
      button.style.top = y + "px";
      // Draw from the object to the inner edge of its label. Side labels
      // have a short horizontal tail. Scale the lines without repainting SVG.
      const dx = marker.x - x,
        dy = marker.y - y;
      const endY = edgeName === "top" ? 23 : edgeName === "bottom" ? -23 : 0;
      const endX = endY ? 0 : Math.sign(dx) * Math.min(78, Math.abs(dx) * 0.32);
      star.style.translate = line.style.translate = `${dx}px ${dy}px`;
      line.style.width = Math.hypot(endX - dx, endY - dy) + "px";
      line.style.rotate = Math.atan2(endY - dy, endX - dx) + "rad";
      tail.style.translate = endX + "px";
      tail.style.width = Math.abs(endX) + "px";
      tail.style.rotate = endX > 0 ? "180deg" : "0deg";
      // A film roll and its neighbour can be fewer than 10px apart. Never
      // let one star take another's tap. Labels remain full-sized targets.
      let radius = 20;
      for (const other of markers) {
        if (marker !== other)
          radius = Math.min(
            radius,
            Math.hypot(marker.x - other.x, marker.y - other.y) / 2 - 0.5,
          );
      }
      hit.setAttribute("r", String(Math.max(3, radius)));
    }
  }
  return {
    connect(fn: Project, resize: Frame) {
      frame = resize;
      project = fn;
    },
    disconnect() {
      frame = undefined;
      project = undefined;
      zoom = 1;
      list.dataset.layout = "index";
    },
    layout,
    toggle(open: boolean) {
      list.inert = !open;
      fit(open ? scale : 1);
    },
    // Finish pulling back to the normal framing before measuring the chess grid.
    settle: () => settled,
  };
}
