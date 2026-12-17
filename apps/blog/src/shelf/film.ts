import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type Stock = "Portra" | "Gold" | "CineStill";

function wrapper(stock: Stock) {
  const label = document.createElement("canvas");
  label.width = 768;
  label.height = 384;
  const c = label.getContext("2d")!;
  function band(y: number, height: number, color: string) {
    c.fillStyle = color;
    c.fillRect(0, y, 768, height);
  }
  function text(value: string, y: number, size: number, color: string) {
    c.textAlign = "center";
    c.fillStyle = color;
    c.font = `bold ${size}px Helvetica, Arial`;
    c.fillText(value, 384, y, 256);
  }
  const dark = "#191619",
    ivory = "#f8efd9";
  if (stock === "CineStill") {
    band(0, 384, dark);
    band(12, 86, "#c02723");
    text("CineStill", 73, 59, ivory);
    text("800", 221, 133, ivory);
    text("TUNGSTEN", 255, 28, "#f26146");
    text("COLOR NEGATIVE FILM", 282, 16, ivory);
    band(312, 5, "#db332a");
  } else {
    const portra = stock === "Portra";
    const accent = portra ? "#74335d" : "#c53521";
    band(0, 384, portra ? "#f2cd73" : "#ffba0a");
    band(13, 10, accent);
    text("Kodak", 88, 73, portra ? dark : accent);
    text(
      portra ? "P R O F E S S I O N A L" : "COLOR NEGATIVE FILM",
      113,
      15,
      dark,
    );
    band(135, 147, accent);
    text(portra ? "PORTRA" : "GOLD", 186, 49, ivory);
    text(portra ? "800" : "200", 266, 94, ivory);
    band(294, 6, accent);
  }
  text("36 EXP • 135 • C-41", 353, 22, stock === "CineStill" ? ivory : dark);
  // DX contacts on the reverse and a narrow barcode along the seam.
  c.fillStyle = "#aaa9a1";
  c.fillRect(546, 0, 164, 384);
  c.fillStyle = dark;
  for (let i = 0; i < 12; i++) {
    if ((stock === "Gold" ? 0x692 : 0x694) & (1 << i))
      c.fillRect(551 + 79 * (i % 2), 6 + Math.floor(i / 2) * 63, 72, 56);
  }
  c.fillStyle = ivory;
  c.fillRect(104, 0, 82, 384);
  c.fillStyle = dark;
  for (let i = 0; i < 44; i++)
    c.fillRect(109, 16 + i * 8, 72, 2 + ((i * 7) % 5));
  // Printed enamel grain and fine scratches where the cassette rubs the camera.
  let seed = stock.charCodeAt(0);
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pixels = c.getImageData(0, 0, 768, 384);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (random() - 0.5) * 24;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 180; i++) {
    c.strokeStyle = random() < 0.5 ? "#fffce554" : "#301d183d";
    c.lineWidth = random() * 1.5;
    const x = random() * 768;
    const y = 192 + (i % 2 ? 1 : -1) * 192 * (1 - random() ** 3);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + random() ** 3 * 38, y + random() * 5);
    c.stroke();
  }
  const shade = c.createLinearGradient(0, 0, 0, 384);
  shade.addColorStop(0, "#160d0599");
  shade.addColorStop(0.055, "#160d0500");
  shade.addColorStop(0.95, "#160d0500");
  shade.addColorStop(1, "#160d05ab");
  c.fillStyle = shade;
  c.fillRect(0, 0, 768, 384);
  const texture = new T.CanvasTexture(label);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const enamel = new T.MeshStandardMaterial({
  color: "#39373a",
  roughness: 0.32,
  metalness: 0.46,
});
const spool = new T.MeshStandardMaterial({ color: "#252528", roughness: 0.53 });
const rim = new T.MeshStandardMaterial({
  color: "#858182",
  metalness: 0.65,
  roughness: 0.27,
});

// Both pressings are stamped from the same die. Merge by finish and
// reuse the geometries for all three rolls, including their light traps.
function turned(profile: number[][]) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    40,
  );
}
const pressing = turned([
  [1.18, 1.92],
  [1.23, 1.92],
  [1.26, 1.94],
  [1.26, 2.035],
  [1.24, 2.065],
  [1.18, 2.065],
  [1.145, 2.025],
  [1.1, 2.002],
  [1.02, 2.002],
  [0.99, 2.027],
  [0.96, 2.04],
  [0.92, 2.04],
  [0.88, 2.01],
  [0.72, 2.01],
  [0.675, 2.065],
  [0.61, 2.065],
  [0.57, 2.047],
  [0.54, 2.02],
  [0.53, 1.96],
  [0, 1.96],
]);
const shell = mergeGeometries([
  pressing.toNonIndexed(),
  pressing.toNonIndexed().rotateX(Math.PI),
  ...[-0.11, 0.11].map((z) =>
    new RoundedBoxGeometry(0.52, 3.8, 0.18, 1, 0.05).translate(-1.35, 0, z),
  ),
]);
const bead = new T.TorusGeometry(1.235, 0.035, 6, 40).rotateX(Math.PI / 2);
const edges = mergeGeometries([
  bead.clone().translate(0, 2.056, 0),
  bead.translate(0, -2.056, 0),
]);
const spindle = mergeGeometries([
  turned([
    [0.54, 1.95],
    [0.56, 2.05],
    [0.54, 2.09],
    [0.54, 2.51],
    [0.52, 2.55],
    [0.49, 2.57],
    [0.4, 2.57],
    [0.37, 2.54],
    [0.37, 1.96],
  ]),
  new T.BoxGeometry(0.115, 0.47, 0.74).translate(0, 2.19, 0),
  new T.CylinderGeometry(0.55, 0.53, 0.1, 32).translate(0, -2, 0),
  ...Array.from({ length: 16 }, (_, i) =>
    new T.BoxGeometry(0.055, 0.37, 0.036)
      .translate(0, 2.29, 0.541)
      .rotateY((i * Math.PI) / 8),
  ),
]);

export function film(stock: Stock, angle: number, lying = false) {
  const group = new T.Group();
  const roll = new T.Group();
  group.add(roll);
  roll.rotation.y = angle;
  const barrel = new T.Mesh(
    new T.CylinderGeometry(1.21, 1.21, 3.98, 40, 1, true, Math.PI),
    new T.MeshStandardMaterial({
      map: wrapper(stock),
      roughness: 0.45,
      metalness: 0.09,
    }),
  );
  roll.add(barrel);
  roll.add(
    new T.Mesh(shell, enamel),
    new T.Mesh(edges, rim),
    new T.Mesh(spindle, spool),
  );
  if (lying) {
    group.rotation.order = "YXZ";
    group.rotation.z = -Math.PI / 2;
    group.rotation.y = -0.27;
    roll.position.x = -1.27;
  } else roll.position.y = 2.09;
  return group;
}
