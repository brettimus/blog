import * as T from "three";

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
  const texture = new T.CanvasTexture(label);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const enamel = new T.MeshStandardMaterial({
  color: "#242326",
  roughness: 0.36,
  metalness: 0.48,
});
const spool = new T.MeshStandardMaterial({ color: "#151517", roughness: 0.63 });
const rim = new T.MeshStandardMaterial({
  color: "#484548",
  metalness: 0.72,
  roughness: 0.31,
});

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
  // Rolled metal end caps, with the hollow plastic spindle proud of one end.
  for (const sign of [-1, 1]) {
    const cap = new T.Mesh(
      new T.CylinderGeometry(1.26, 1.26, 0.16, 40),
      enamel,
    );
    cap.position.y = sign * 1.98;
    const bead = new T.Mesh(new T.TorusGeometry(1.225, 0.046, 6, 40), rim);
    bead.rotation.x = Math.PI / 2;
    bead.position.y = sign * 2.045;
    roll.add(cap, bead);
  }
  const axle = new T.Mesh(
    new T.LatheGeometry(
      [
        [0.56, 2.04],
        [0.56, 2.52],
        [0.52, 2.57],
        [0.39, 2.57],
        [0.37, 2.52],
        [0.37, 2.04],
      ].map(([r, y]) => new T.Vector2(r, y)),
      32,
    ),
    spool,
  );
  roll.add(axle);
  for (const z of [-0.11, 0.11]) {
    const lip = new T.Mesh(new T.BoxGeometry(0.52, 3.8, 0.18), enamel);
    lip.position.set(-1.35, 0, z);
    roll.add(lip);
  }
  if (lying) {
    group.rotation.order = "YXZ";
    group.rotation.z = -Math.PI / 2;
    group.rotation.y = -0.27;
    roll.position.x = -1.27;
  } else roll.position.y = 2.09;
  return group;
}
