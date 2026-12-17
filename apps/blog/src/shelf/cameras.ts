import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function camera(parts?: T.Group) {
  const big = !!parts;
  const root = new T.Group();
  root.name = big ? "Pentax 67" : "Leica M6";
  const metal = (color: number, metalness = 0.36, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const black = metal(0x202021, 0.52, 0.3),
    graphite = metal(0x303032, 0.45, 0.32),
    silver = metal(0xccccbf, 0.62),
    rubber = metal(0x111113, 0.05, 0.75);
  const leather = metal(0xffffff, 0.07, 0.72);
  let seed = 23;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  leather.map = paint(768, 384, (c) => {
    c.fillStyle = "#151516";
    c.fillRect(0, 0, 768, 384);
    for (let i = 0; i < 42000; i++) {
      c.fillStyle = rand() < 0.5 ? "#363638" : "#090909";
      c.fillRect(rand() * 768, rand() * 384, rand() * 5, rand() * 4);
    }
  });
  leather.bumpMap = leather.map;
  leather.bumpScale = 0.035;
  function add(
    shape: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const part = new T.Mesh(shape, material);
    part.position.set(x, y, z);
    part.castShadow = part.receiveShadow = true;
    root.add(part);
    return part;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    r = 0.1,
  ) {
    return add(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
  }
  function dial(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    m: T.Material,
    front = false,
  ) {
    const obj = add(new T.CylinderGeometry(r, r, h, 40), m, x, y, z);
    if (front) obj.rotation.x = Math.PI / 2;
    return obj;
  }
  function label(
    txt: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    italic = false,
  ) {
    const map = paint(512, 128, (c) => {
      c.font = italic ? "italic bold 118px Georgia, serif" : "bold 117px Arial";
      c.fillStyle = "#fff6e8";
      c.textAlign = "center";
      c.translate(256, 105);
      c.scale(490 / c.measureText(txt).width, 1);
      c.fillText(txt, 0, 0);
    });
    const text = add(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false }),
      x,
      y,
      z,
    );
    text.castShadow = false;
  }
  const x = big ? -1.9 : 0,
    z = big ? -5.4 : -4,
    depth = big ? 6 : 4,
    width = big ? 17.1 : 15.8;
  const f = z + depth / 2,
    height = big ? 9.8 : 8.1;
  box(x, height / 2, z, width - 0.2, height, depth - 0.1, black, 0.7);
  box(x, big ? 4.6 : 3, z, width, big ? 7.8 : 5.25, depth, leather, 0.5);
  box(x, 0.34, z, width, 0.68, depth + 0.03, black, 0.32);
  box(x, height - 1.16, z, width, 2.4, depth + 0.05, black, 0.4);
  for (const sign of [-1, 1]) {
    const side = x + sign * (width / 2 - 1.85);
    if (big) {
      dial(side, height + 0.22, z, 1.34, 0.6, graphite);
      dial(side, height + 0.54, z, 1.17, 0.12, black);
      dial(side, height + 0.66, z, 0.52, 0.2, silver);
    } else if (sign === 1) {
      const rewind = new T.Group();
      for (const [h, r, t, material] of [
        [0.25, 1.22, 0.6, black],
        [0.6, 1.14, 0.11, graphite],
        [0.73, 0.45, 0.2, black],
      ] as const) {
        const knob = dial(0, h, 0, r, t, material);
        rewind.add(knob);
      }
      rewind.position.set(6.14, 8.12, z);
      rewind.rotation.z = -0.26;
      root.add(rewind);
      box(6.23, 8.86, z, 0.45, 0.14, 1.68, graphite);
    } else {
      dial(-5.71, 8.28, z, 1.18, 0.34, graphite);
      dial(-5.71, 8.59, z, 0.63, 0.36, black);
      dial(-5.71, 8.8, z, 0.41, 0.13, silver);
      dial(-3, 8.45, z, 1.09, 0.75, black);
      dial(-3, 8.87, z, 1.05, 0.12, graphite);
      box(0.12, 8.26, z, 2.34, 0.3, 2.46, graphite);
      for (const side of [-1, 1])
        box(0.12 + side * 0.94, 8.5, z, 0.38, 0.16, 2.41, silver);
      box(-6.48, 8.48, z - 0.58, 2.76, 0.18, 0.56, black).rotation.y = -0.34;
    }
    const lug = add(
      new T.TorusGeometry(0.49, 0.11, 8, 24),
      silver,
      x + (sign * width) / 2,
      height - 2,
      z + 0.32,
    );
    lug.rotation.y = 0.6 * sign;
    dial(
      x + sign * (width / 2 - 0.87),
      height - 2.9,
      f,
      0.24,
      0.14,
      silver,
      true,
    );
  }
  const cx = big ? x + 0.32 : -0.36,
    cy = big ? 4.7 : 3.35;
  if (big) {
    box(cx, 7.35, z + 0.35, 8.35, 6.1, 6.5, black, 0.35);
    const prism = new T.Shape();
    prism.moveTo(-4, 0);
    prism.lineTo(-4, 1.6);
    prism.lineTo(-1.3, 4.4);
    prism.lineTo(1.3, 4.4);
    prism.lineTo(4, 1.6);
    prism.lineTo(4, 0);
    prism.closePath();
    add(
      new T.ExtrudeGeometry(prism, {
        depth: 5.95,
        bevelSize: 0.19,
        bevelThickness: 0.19,
        bevelSegments: 3,
      }),
      black,
      cx,
      9.3,
      z - 2.59,
    );
    box(cx, 10.43, f + 0.6, 7.9, 2.45, 0.54, graphite, 0.22);
    label("PENTAX", cx, 10.87, f + 0.89, 5, 0.88);
    label("67", cx, 9.86, f + 0.89, 1.58, 0.95);
    dial(x - 5.06, 9.96, z + 1.48, 0.76, 0.44, silver);
    const walnut = new T.MeshPhysicalMaterial({
      roughness: 0.43,
      clearcoat: 0.37,
      clearcoatRoughness: 0.29,
    });
    walnut.map = paint(512, 512, (c) => {
      c.fillStyle = "#ad602d";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1000; i++) {
        c.strokeStyle = rand() < 0.6 ? "#4e190e44" : "#f2ae6130";
        c.lineWidth = rand() * 3;
        c.beginPath();
        for (let j = 0; j <= 512; j += 8)
          c.lineTo(
            i * 0.55 +
              Math.sin(j * 0.017 + i * 0.015) * 10 +
              Math.sin(j * 0.05 + i * 0.02) * 2,
            j,
          );
        c.stroke();
      }
    });
    for (const y of [2, 8]) box(7.7, y, z + 0.51, 4, 0.86, 2, graphite, 0.25);
    parts.traverse((part) => {
      if (!(part instanceof T.Mesh)) return;
      part.material = part.name === "Walnut" ? walnut : rubber;
      part.castShadow = part.receiveShadow = true;
    });
    root.add(parts);
    box(8.9, 9.61, z + 3.4, 2.4, 0.28, 2.87, black);
    for (const sign of [-1, 1])
      box(8.9 + sign * 0.91, 9.83, z + 3.4, 0.5, 0.21, 2.7, silver);
    dial(8.9, 9.78, z + 3.4, 0.3, 0.11, silver);
    for (const y of [2, 8]) {
      dial(5.77, y, f, 0.38, 0.35, graphite, true);
      dial(5.77, y, f + 0.2, 0.23, 0.1, silver, true);
    }
    dial(-8.39, 5.75, f, 0.38, 0.5, black, true);
    box(-8.69, 5.11, f + 0.24, 0.41, 1.66, 0.25, graphite).rotation.z = -0.42;
  } else {
    // Three recessed windows in the M6 top plate.
    for (const [a, w, col] of [
      [-5.86, 1.65, "#253341"],
      [1.71, 1.68, "#c1c6b7"],
      [5.18, 2.53, "#56656d"],
    ] as const) {
      box(a, 6.91, f + 0.045, w, 1.83, 0.18, black, 0.085);
      const glass = new T.MeshPhysicalMaterial({
        roughness: 0.19,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      });
      glass.map = paint(192, 128, (c) => {
        const sky = c.createLinearGradient(0, 0, 180, 127);
        sky.addColorStop(0, "#171920");
        sky.addColorStop(0.24, col);
        sky.addColorStop(0.48, "#dbe1da");
        sky.addColorStop(0.52, col);
        sky.addColorStop(1, "#353946");
        c.fillStyle = sky;
        c.fillRect(0, 0, 192, 128);
        if (a === 1.71) {
          c.fillStyle = "#f1ebdc9c";
          c.fillRect(0, 0, 192, 128);
          for (let x = 0; x < 192; x += 6) {
            c.fillStyle = "#10152540";
            c.fillRect(x, 0, 2, 128);
          }
        } else {
          c.fillStyle = "#2028389f";
          c.fillRect(24, 18, 145, 98);
          if (a > 0) {
            c.fillStyle = "#ffe9d6a0";
            c.fillRect(72, 40, 52, 47);
          }
        }
      });
      box(a, 6.91, f + 0.15, w - 0.19, 1.54, 0.08, glass, 0.035);
    }
    dial(-0.32, 6.91, f + 0.14, 0.77, 0.17, metal(0xb51314, 0.08, 0.28), true);
    label("Leica", -0.32, 6.91, f + 0.24, 1.31, 0.53, true);
    label("LEICA M6", -3.03, 6.91, f + 0.1, 2.66, 0.57);
    dial(3.43, 4.52, f + 0.14, 0.38, 0.3, silver, true);
    box(3.84, 3.85, f + 0.23, 0.32, 1.85, 0.42, graphite).rotation.z = 0.48;
    dial(-4.3, 4.08, f + 0.16, 0.52, 0.35, silver, true);
    dial(-4.3, 4.08, f + 0.36, 0.38, 0.14, black, true);
    // Woven strap drops from the left lug and coils on the board.
    const path = new T.CatmullRomCurve3(
      [
        [-7.96, 6.18, -3.7],
        [-8.75, 6.43, -3.65],
        [-9.49, 4.4, -3.78],
        [-10.86, 0.8, -3.5],
        [-13.47, 0.62, -3.12],
        [-14.72, 0.62, -1.34],
        [-12.4, 0.62, -0.25],
        [-8, 0.62, -0.14],
        [-5.34, 0.62, -0.3],
        [-4.15, 0.62, -1.5],
        [-5, 0.62, -6.8],
        [5, 0.62, -7.12],
        [8.95, 1.17, -5.7],
        [8.56, 4.3, -4.24],
        [7.95, 6.2, -3.7],
      ].map((p) => new T.Vector3(...p)),
    );
    const ribbon = new T.PlaneGeometry(1, 1, 160, 1);
    const verts = ribbon.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const t = (i % 161) / 160;
      const pt = path.getPoint(t);
      const tilt = Math.max(0, 1 - Math.min(t, 1 - t) * 4) * 1.4;
      const edge = i < 161 ? 0.62 : -0.62;
      verts.setXYZ(
        i,
        pt.x,
        pt.y + edge * Math.cos(tilt),
        pt.z + edge * Math.sin(tilt),
      );
    }
    ribbon.computeVertexNormals();
    const nylon = metal(0xffffff, 0.07, 0.87);
    nylon.side = T.DoubleSide;
    nylon.map = paint(1024, 48, (c) => {
      c.fillStyle = "#1c1c1d";
      c.fillRect(0, 0, 1024, 48);
      c.fillStyle = "#454545";
      for (let x = 0; x < 1024; x += 4) c.fillRect(x, 0, 1, 48);
      c.fillStyle = "#79716b";
      for (let x = 0; x < 1024; x += 9) {
        c.fillRect(x, 4, 5, 1.5);
        c.fillRect(x, 42, 5, 1.5);
      }
    });
    add(ribbon, nylon, 0, 0, 0);
  }
  const barrelStart = root.children.length;
  const radius = big ? 4.37 : 2.64;
  function ring(offset: number, r: number, d: number, m: T.Material) {
    dial(cx, cy, f + offset, r * radius, d, m, true);
  }
  ring(0.51, 1, 1.22, graphite);
  ring(1.15, 0.975, 0.19, silver);
  ring(1.68, 0.948, 0.97, black);
  const len = big ? 10.6 : 6.25;
  ring(len / 2, 0.88, len, black);
  ring(2.42, 0.96, 0.45, graphite);
  ring(3, 0.94, 0.18, silver);
  if (!big) {
    const grip = rubber.clone();
    grip.map = paint(1024, 64, (c) => {
      for (let i = 0; i < 1024; i += 8) {
        c.fillStyle = "#777";
        c.fillRect(i, 0, 8, 64);
        c.fillStyle = "#fff";
        c.fillRect(i, 0, 4, 64);
      }
    });
    grip.bumpMap = grip.map;
    grip.bumpScale = 0.04;
    ring((len + 2) / 2, 0.971, len - 4.1, grip);
  }
  ring(len - 1, 0.98, 0.17, graphite);
  ring(len - 0.26, 0.96, 0.54, black);
  ring(len + 0.022, 0.85, 0.063, graphite);
  ring(len + 0.064, 0.831, 0.05, rubber);
  if (!big) {
    ring(len + 0.25, 1.035, 0.65, rubber);
    ring(len + 0.62, 0.975, 0.14, graphite);
    ring(len + 0.72, 0.93, 0.1, black);
    const cap = paint(512, 512, (c) => {
      c.font = "italic bold 128px Georgia";
      c.textAlign = "center";
      c.fillStyle = "#090909";
      c.fillText("Leica", 254, 296);
      c.fillStyle = "#666463";
      c.fillText("Leica", 256, 300);
      c.fillStyle = "#303032";
      c.fillText("Leica", 256, 298);
    });
    add(
      new T.PlaneGeometry(4.4, 4.4),
      new T.MeshStandardMaterial({
        map: cap,
        transparent: true,
        depthWrite: false,
      }),
      cx,
      cy,
      f + len + 0.81,
    );
    for (const s of [-1, 1])
      box(cx + s * 2.37, cy, f + len + 0.69, 0.57, 1.82, 0.33, rubber, 0.12);
    // Short, collapsible-style barrel measured from the front plate.
    for (const piece of root.children.slice(barrelStart)) {
      piece.position.z = f + (piece.position.z - f) * 0.56;
      if (
        piece instanceof T.Mesh &&
        piece.geometry instanceof T.CylinderGeometry
      )
        piece.scale.y *= 0.56;
      else piece.scale.z *= 0.56;
    }
    return root;
  }
  // Worn anodised lip around the snap-on cap. Keep the wear broken
  // into irregular arcs so it doesn't read as a chrome stripe.
  const wear = paint(512, 512, (c) => {
    c.translate(256, 256);
    c.fillStyle = "#494849";
    c.fillRect(-256, -256, 512, 512);
    for (let i = 0; i < 650; i++) {
      const a = rand() * Math.PI * 2;
      c.beginPath();
      c.arc(0, 0, 244 + rand() * 12, a, a + rand() ** 3 * 0.25);
      c.lineWidth = 0.5 + rand() * 4;
      c.strokeStyle = rand() < 0.45 ? "#cfc8ba" : "#292729";
      c.stroke();
    }
  });
  const rim = metal(0xffffff, 0.28, 0.41);
  rim.map = wear;
  add(
    new T.RingGeometry(radius * 0.91, radius * 0.96, 64),
    rim,
    cx,
    cy,
    f + len + 0.03,
  );
  ring(len + 0.31, 0.923, 0.55, graphite);
  ring(len + 0.61, 0.905, 0.09, black);
  const cap = paint(512, 512, (c) => {
    c.translate(256, 256);
    const graphiteGrain = c.createRadialGradient(-74, -105, 10, 0, 0, 256);
    graphiteGrain.addColorStop(0, "#292a2c");
    graphiteGrain.addColorStop(0.94, "#191a1c");
    graphiteGrain.addColorStop(1, "#111214");
    c.fillStyle = graphiteGrain;
    c.fillRect(-256, -256, 512, 512);
    for (let i = 0; i < 24000; i++) {
      c.fillStyle = rand() < 0.5 ? "#fff1" : "#0002";
      c.fillRect(rand() * 512 - 256, rand() * 512 - 256, 1.8, 1.8);
    }
    c.save();
    for (let i = 0; i < 80; i++) {
      c.rotate(rand() * Math.PI * 2);
      c.strokeStyle = rand() < 0.5 ? "#c6c2b82e" : "#13121577";
      c.beginPath();
      const y = rand() * 230;
      c.moveTo(-50, y);
      c.lineTo(-50 + rand() ** 3 * 110, y + rand() * 6);
      c.stroke();
    }
    c.restore();
    c.font = "bold 80px Helvetica,Arial";
    c.textAlign = "center";
    c.fillStyle = "#121214";
    c.fillText("PENTAX", 0, 34);
    c.fillStyle = "#918f88";
    c.fillText("PENTAX", 0, 29);
    for (let i = 0; i < 240; i++) {
      c.fillStyle = "#37353666";
      c.fillRect(rand() * 315 - 157, rand() * 60 - 30, rand() * 6, rand() * 3);
    }
  });
  const moulded = metal(0xffffff, 0.06, 0.61);
  moulded.map = cap;
  moulded.bumpMap = cap;
  moulded.bumpScale = 0.018;
  add(new T.CircleGeometry(radius * 0.85, 64), moulded, cx, cy, f + len + 0.67);
  add(
    new T.TorusGeometry(radius * 0.86, 0.067, 6, 64),
    metal(0x414244),
    cx,
    cy,
    f + len + 0.67,
  );
  for (const s of [-1, 1]) {
    box(cx + s * 3.79, cy, f + len + 0.56, 0.61, 1.98, 0.47, rubber, 0.16);
    box(cx + s * 3.8, cy, f + len + 0.71, 0.38, 1.68, 0.27, graphite, 0.11);
  }
  return root;
}

export async function pentax() {
  const { scene } = await new GLTFLoader().loadAsync("/shelf/pentax.glb");
  return camera(scene);
}
export const leica = () => camera();
