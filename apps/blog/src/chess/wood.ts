import type { Color, PieceSymbol } from "chess.js";

// Two layers of carved contours share a strip of window light on the left.
const crowns = {
  p: '<circle cx="50" cy="35" r="15"/><ellipse cx="50" cy="48" rx="15" ry="4"/>',
  b: '<path d="M47 13Q23 37 43 43H57Q73 35 54 16L45 33L42 31L51 13Z"/><circle cx="50" cy="12" r="4"/>',
  k: '<path d="M46 7H54V13H61V20H54V27H46V20H39V13H46Z"/><path d="M36 40L30 28Q29 19 50 24Q71 19 70 28L64 40Z"/>',
  q: '<path d="M36 40L27 17L41 28L40 12L50 26L60 12L59 28L73 17L64 40Z"/><circle cx="27" cy="17" r="4"/><circle cx="40" cy="12" r="4"/><circle cx="60" cy="12" r="4"/><circle cx="73" cy="17" r="4"/>',
  r: '<path d="M34 40L29 32V16H39V24H45V16H55V24H61V16H71V32L66 40Z"/><path fill="none" d="M29 32H71"/>',
  n: '<path d="M28 72Q24 62 47 45L33 48L27 54Q19 54 20 44L33 25L31 15L42 19L49 10L50 18Q80 23 73 72Z"/><path fill="none" d="M50 18Q68 35 62 63M47 45L52 39M22 50L28 48M61 27L55 29M66 34L59 36M69 42L62 44M71 51L63 53"/> <circle cx="38" cy="31" r="2" fill="currentColor"/>',
};
export function carving(kind: PieceSymbol, color: Color) {
  const light = color === "w";
  const stem = kind === "p" ? 47 : 39;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" style="color:${light ? "#6e401d" : "#100a08"}">
 <g transform="${kind === "p" ? "translate(6 10) scale(.88)" : ""}" fill="url(#lathe-${color})" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
 ${kind === "n" ? "" : `<path d="M37 ${stem}Q42 63 28 72Q50 77 72 72Q58 63 63 ${stem}Z"/>`}
 ${crowns[kind]}
 ${kind === "n" || kind === "p" ? "" : '<ellipse cx="50" cy="41" rx="18" ry="4"/>'}
 <ellipse cx="50" cy="74" rx="24" ry="5"/>
 <path d="M27 75Q50 80 73 75Q84 80 81 88Q50 98 19 88Q16 80 27 75Z"/>
 <path fill="none" d="M20 85Q50 93 80 85" />
 </g></svg>`;
}

export function veneer(frame: HTMLElement, cells: HTMLElement[]) {
  const gradients = [
    [
      "w",
      "#a46a37",
      "#ffe4af",
      "#fff9df",
      "#f0cf93",
      "#c48c50",
      "#87532a",
      "#dba86d",
    ],
    [
      "b",
      "#140f0b",
      "#584139",
      "#967466",
      "#4b3529",
      "#291d19",
      "#100b0b",
      "#624334",
    ],
  ];
  frame.insertAdjacentHTML(
    "beforeend",
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${gradients.map(([id, ...colors]) => `<linearGradient id="lathe-${id}">${colors.map((c, i) => `<stop offset="${[0, 0.15, 0.26, 0.42, 0.62, 0.87, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient>`).join("")}</defs></svg>`,
  );
  const texture = document.createElement("canvas");
  texture.width = texture.height = 640;
  const c = texture.getContext("2d")!;
  let seed = 87352;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  c.fillStyle = "#888";
  c.fillRect(0, 0, 640, 640);
  for (let i = -40; i < 680; i++) {
    c.strokeStyle = random() < 0.5 ? "white" : "black";
    c.globalAlpha = 0.04 + random() * 0.26;
    c.lineWidth = 0.25 + random() * 2;
    const bend = 18 * Math.sin(i / 77) + random() * 2;
    c.beginPath();
    c.moveTo(i, 0);
    c.bezierCurveTo(i + bend * 3, 230, i - 20, 400, i, 640);
    c.stroke();
  }
  const pixels = c.getImageData(0, 0, 640, 640);
  for (let n = 0; n < pixels.data.length; n += 4) {
    const noise = (random() - 0.5) * 68;
    for (let k = 0; k < 3; k++) pixels.data[n + k] += noise;
  }
  c.putImageData(pixels, 0, 0);
  frame.style.setProperty(
    "--grain",
    `url(${texture.toDataURL("image/jpeg", 0.87)})`,
  );
  for (const [i, cell] of cells.entries()) {
    cell.style.backgroundPosition = `${random() * 100}% ${random() * 100}%`;
    if (i % 8 === 0 || i >= 56) {
      const mark = document.createElement("span");
      mark.className = "game-mark";
      mark.setAttribute("aria-hidden", "true");
      mark.style.left = (i % 8) * 12.5 + "%";
      mark.style.top = Math.floor(i / 8) * 12.5 + "%";
      mark.dataset.rank = i % 8 === 0 ? String(8 - i / 8) : "";
      mark.dataset.file = i >= 56 ? "ABCDEFGH"[i % 8] : "";
      cell.parentElement!.append(mark);
    }
  }
}
