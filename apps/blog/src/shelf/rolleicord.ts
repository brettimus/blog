import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function texture(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const sheet = document.createElement("canvas");
  sheet.width = w;
  sheet.height = h;
  paint(sheet.getContext("2d")!);
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// The curved nickel surround, stippled leather and figure-eight lens plate
// follow the front elevation in Brett's photograph "A Gift".
function panel(c: CanvasRenderingContext2D) {
  c.fillStyle = "#151513";
  c.fillRect(0, 0, 480, 684);
  let seed = 28;
  const rand = () => (seed = (16807 * seed) % 2147483647) / 2147483647;
  for (let i = 0; i < 16500; i++) {
    const x = 480 * rand(),
      y = 684 * rand();
    c.fillStyle = "#47453e";
    c.fillRect(x, y, 4, 3);
    c.fillStyle = "#090909";
    c.fillRect(x, y + 2, 5, 4);
  }
  const trim = c.createLinearGradient(0, 0, 440, 360);
  for (const [offset, color] of [
    [0, "#948772"],
    [0.28, "#fffde8"],
    [0.66, "#aaa89c"],
    [1, "#e2dfca"],
  ] as const)
    trim.addColorStop(offset, color);
  c.beginPath();
  c.moveTo(12, 56);
  c.quadraticCurveTo(240, -17, 468, 56);
  c.lineTo(468, 646);
  c.quadraticCurveTo(240, 698, 12, 646);
  c.closePath();
  c.strokeStyle = trim;
  c.lineWidth = 7;
  c.stroke();
  c.fillStyle = trim;
  c.beginPath();
  c.moveTo(18, 8);
  c.lineTo(462, 8);
  c.lineTo(462, 50);
  c.quadraticCurveTo(240, -20, 18, 50);
  c.fill();
  c.beginPath();
  c.moveTo(143, 220);
  c.quadraticCurveTo(202, 290, 111, 375);
  c.lineTo(369, 375);
  c.quadraticCurveTo(278, 290, 337, 220);
  c.fill();
  c.fillStyle = "#47413b";
  c.font = "bold 12px Georgia";
  c.textAlign = "center";
  c.fillText("FRANKE & HEIDECKE", 240, 308);
}
function lens(c: CanvasRenderingContext2D) {
  const coating = c.createRadialGradient(120, 115, 3, 128, 128, 128);
  ["#060506", "#15100f", "#46322d", "#15202a", "#050509"].forEach((color, i) =>
    coating.addColorStop(i / 4, color),
  );
  c.fillStyle = coating;
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    c.fillStyle = i < 12 ? "#dce4e4" : "#937958";
    c.fillRect(126, 232, 4, 10);
    c.translate(128, 128);
    c.rotate(Math.PI / 24);
    c.translate(-128, -128);
  }
  c.fillStyle = "#d1ecff98";
  c.beginPath();
  c.ellipse(69, 72, 29, 10, -0.77, 0, 2 * Math.PI);
  c.fill();
  c.fillStyle = "#fffbe4";
  c.fillRect(86, 59, 9, 10);
  c.strokeStyle = "#d1b3ff8c";
  c.lineWidth = 6;
  c.beginPath();
  c.arc(128, 128, 78, 0.4, 1.9);
  c.stroke();
}

export function rolleicord() {
  const root = new T.Group();
  root.name = "Rolleicord III";
  // Combine fixed parts by finish to keep the dials and barrels inexpensive.
  const enamel: T.BufferGeometry[] = [],
    nickel: T.BufferGeometry[] = [],
    glass: T.BufferGeometry[] = [];
  const box = (
    w: number,
    h: number,
    d: number,
    y: number,
    z: number,
    r = 0.14,
  ) => new RoundedBoxGeometry(w, h, d, 1, r).translate(0, y, z);
  const front = (
    radius: number,
    depth: number,
    x: number,
    y: number,
    z: number,
  ) =>
    new T.CylinderGeometry(radius, radius, depth, 32)
      .rotateX(Math.PI / 2)
      .translate(x, y, z);
  enamel.push(
    box(7.84, 11.96, 7.8, 6.35, 0, 0.4),
    box(7.5, 11.35, 0.72, 6.42, 4.1, 0.29),
    box(7, 2.2, 6.72, 13.3, -0.03, 0.3),
    box(7.1, 0.3, 6.9, 14.4, 0),
  );
  nickel.push(box(6.88, 0.12, 6.66, 14.58, 0, 0.05));
  for (const sign of [-1, 1]) {
    for (const z of [-2.9, 2.9])
      enamel.push(
        new T.CylinderGeometry(0.42, 0.36, 0.48, 16).translate(
          sign * 3,
          0.24,
          z,
        ),
      );
    nickel.push(
      front(0.27, 0.22, sign * 2.85, 1.97, 4.56),
      front(0.15, 0.16, sign * 3.13, 3.54, 4.55),
    );
    enamel.push(front(0.15, 0.24, sign * 2.85, 1.97, 4.58));
  }
  for (const [x, y, z, r] of [
    [-4.3, 10.06, 1.15, 1.13],
    [-4.3, 7, -0.85, 1.19],
    [4.3, 1.97, 1.76, 0.66],
  ]) {
    const dial = (radius: number, depth: number, offset: number) =>
      new T.CylinderGeometry(radius, radius, depth, 28)
        .rotateZ(Math.PI / 2)
        .translate(x + Math.sign(x) * offset, y, z);
    enamel.push(dial(r * 1.04, 0.3, -0.35), dial(r * 0.8, 0.15, 0.41));
    nickel.push(dial(r, 0.8, 0), dial(r * 0.63, 0.15, 0.46));
  }
  for (const [y, r, depth] of [
    [9.52, 2.05, 4.84],
    [5.06, 2.59, 4.78],
  ]) {
    enamel.push(front(r + 0.12, 0.42, 0, y, 4.65));
    nickel.push(
      front(r, 0.51, 0, y, depth),
      new T.TorusGeometry(r - 0.09, 0.105, 6, 44).translate(0, y, 5.04),
    );
    enamel.push(front(1.75, 0.24, 0, y, 5.14), front(1.59, 0.48, 0, y, 5.31));
    nickel.push(new T.TorusGeometry(1.64, 0.075, 6, 44).translate(0, y, 5.34));
    glass.push(new T.CircleGeometry(1.41, 40).translate(0, y, 5.56));
  }
  nickel.push(
    new T.TorusGeometry(2.23, 0.045, 5, 48).translate(0, 5.06, 5.04),
    front(0.2, 0.3, 0, 1.4, 4.63),
  );
  const parts = (geometry: T.BufferGeometry[], material: T.Material) =>
    root.add(
      new T.Mesh(
        mergeGeometries(geometry.map((g) => (g.index ? g.toNonIndexed() : g))),
        material,
      ),
    );
  parts(
    enamel,
    new T.MeshStandardMaterial({
      color: 0x19191a,
      metalness: 0.27,
      roughness: 0.48,
    }),
  );
  parts(
    nickel,
    new T.MeshStandardMaterial({
      color: 0xe6e1d3,
      metalness: 0.51,
      roughness: 0.34,
    }),
  );
  parts(
    glass,
    new T.MeshStandardMaterial({
      map: texture(256, 256, lens),
      metalness: 0.13,
      roughness: 0.14,
    }),
  );
  const face = texture(480, 684, panel);
  parts(
    [new T.PlaneGeometry(7.28, 10.72).translate(0, 6.47, 4.47)],
    new T.MeshStandardMaterial({
      map: face,
      bumpMap: face,
      bumpScale: 0.018,
      roughness: 0.69,
    }),
  );
  const plaque = texture(480, 144, (c) => {
    c.fillStyle = "#131412";
    c.fillRect(0, 0, 480, 144);
    c.strokeStyle = c.fillStyle = "#f5edd9";
    c.lineWidth = 9;
    c.beginPath();
    c.roundRect(8, 8, 464, 128, 16);
    c.stroke();
    c.textAlign = "center";
    c.font = "bold 62px Arial";
    c.fillText("ROLLEICORD", 240, 87, 427);
    c.beginPath();
    c.moveTo(32, 112);
    c.quadraticCurveTo(240, 86, 448, 112);
    c.lineWidth = 5;
    c.stroke();
  });
  parts(
    [new T.PlaneGeometry(5.96, 1.75).translate(0, 13.33, 3.35)],
    new T.MeshStandardMaterial({ map: plaque, roughness: 0.36 }),
  );
  return root;
}
