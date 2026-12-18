export type BoardSource = {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
  closeUp: (
    targetX: number,
    targetY: number,
    size: number,
  ) => HTMLCanvasElement | undefined;
};

// All zoom keyframes end before the dissolve on this shared timeline.
// The full game and its background are one layer above the stationary canvas.
export function presentBoard(
  dialog: HTMLDialogElement,
  grid: HTMLElement,
  locate?: () => BoardSource,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const room = document.getElementById("room")!;
  const tracks: Animation[] = [];
  const frame = grid.parentElement!;
  const moving = (active: boolean) => {
    frame.inert = active;
    dialog.toggleAttribute("data-moving", active);
  };
  let leaving = false;
  let detail: HTMLCanvasElement | undefined;
  dialog.showModal();
  const source =
    !reduced.matches && room.classList.contains("ready")
      ? locate?.()
      : undefined;
  const zoom = source ? 590 : 0;
  const duration = zoom + 330;
  const cut = zoom / duration;
  const timing: KeyframeAnimationOptions = { duration, fill: "both" };
  if (source) {
    const { canvas, x, y, width, height } = source;
    const rect = canvas.getBoundingClientRect();
    const target = grid.getBoundingClientRect();
    const sx = target.width / width,
      sy = target.height / height;
    const tx = target.x + target.width / 2 - rect.x;
    const ty = target.y + target.height / 2 - rect.y;
    const dx = tx - rect.width / 2 - x * sx,
      dy = ty - rect.height / 2 - y * sy;
    // The detail layer starts at its exact footprint on the shelf. Both
    // layers move together, so no additional WebGL draws are needed.
    const transform = (x: number, y: number, w: number, h: number) =>
      `translate(${x}px,${y}px) scale(${w},${h})`;
    const still = transform(0, 0, 1, 1);
    const move = (layer: HTMLElement, from: string, to: string) =>
      layer.animate(
        [
          { transform: from, easing: "cubic-bezier(.54,0,.33,1)" },
          { transform: to, offset: cut },
          { transform: to },
        ],
        timing,
      );
    detail = source.closeUp(tx, ty, target.width);
    if (detail) {
      detail.id = "chess-detail";
      detail.setAttribute("aria-hidden", "true");
      canvas.after(detail);
      tracks.push(
        move(detail, transform(-dx / sx, -dy / sy, 1 / sx, 1 / sy), still),
        detail.animate(
          [
            { opacity: 0 },
            { opacity: 0, offset: cut * 0.16 },
            { opacity: 1, offset: cut * 0.65 },
            { opacity: 1 },
          ],
          timing,
        ),
      );
    }
    tracks.push(move(canvas, still, transform(dx, dy, sx, sy)));
    room.dataset.playing = "";
  }
  if (!reduced.matches) {
    moving(true);
    const fade = dialog.animate(
      [
        { opacity: 0 },
        { opacity: 0, offset: cut, easing: "ease-in-out" },
        { opacity: 1 },
      ],
      timing,
    );
    tracks.push(fade);
    void fade.finished.then(
      () => {
        if (!leaving) moving(false);
      },
      () => {},
    );
  }
  // A change in viewport or motion preference invalidates the captured
  // geometry. Drop it behind the game and use a simple fade on exit.
  function invalidate() {
    clean();
    moving(false);
  }
  window.addEventListener("resize", invalidate);
  reduced.addEventListener("change", invalidate);
  function clean() {
    window.removeEventListener("resize", invalidate);
    reduced.removeEventListener("change", invalidate);
    for (const a of tracks.splice(0)) a.cancel();
    detail?.remove();
    detail = undefined;
    delete room.dataset.playing;
  }
  dialog.addEventListener("close", clean, { once: true });
  async function leave() {
    if (leaving) return;
    leaving = true;
    moving(true);
    if (!reduced.matches) {
      if (tracks.length) {
        // Reverse from the current frame, including an early Escape.
        for (const a of tracks) {
          a.reverse();
          // Return faster without changing the order or the registration.
          a.updatePlaybackRate(-1.4);
        }
      } else {
        tracks.push(
          dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 240,
            fill: "both",
          }),
        );
      }
      await Promise.allSettled(tracks.map((a) => a.finished));
    }
    clean();
    dialog.close();
  }
  dialog.oncancel = (event) => {
    event.preventDefault();
    void leave();
  };
  dialog.onclick = (event) => {
    if (event.target === dialog) void leave();
  };
  return leave;
}
