import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function paint(color: string, roughness = 0.6) {
  return new T.MeshStandardMaterial({ color, roughness });
}

function part(
  parent: T.Group,
  shape: T.BufferGeometry,
  surface: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new T.Mesh(shape, surface);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function lathe(g: T.Group, surface: T.Material, profile: number[][]) {
  return part(
    g,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      48,
    ),
    surface,
  );
}

function oval(
  g: T.Group,
  surface: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const mesh = part(g, new T.SphereGeometry(1, 32, 20), surface, x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

function texture(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function lamp() {
  const g = new T.Group();
  // Turned ceramic foot, sage stem and opal glass.
  lathe(g, paint("#796344", 0.46), [
    [0, 0],
    [5.3, 0],
    [5.5, 0.1],
    [5.5, 0.3],
    [0, 0.3],
  ]);
  lathe(g, paint("#dac2a0", 0.33), [
    [0, 0.28],
    [5.48, 0.28],
    [5.92, 0.32],
    [6, 0.44],
    [6, 0.83],
    [5.92, 0.93],
    [5.7, 0.98],
    [0, 0.98],
  ]);
  lathe(g, paint("#62745a", 0.26), [
    [0, 0.97],
    [3.95, 0.97],
    [3.8, 1.08],
    [3.53, 1.55],
    [3.38, 2.4],
    [3.3, 4.7],
    [3.28, 8.7],
    [3.36, 9.95],
    [3.54, 10.82],
    [3.86, 11.54],
    [4.46, 12.21],
    [5.2, 12.6],
    [0, 12.6],
  ]);
  const milk = paint("#e9dfc9", 0.31);
  milk.emissive.set("#ffb459");
  milk.emissiveIntensity = 0;
  milk.emissiveMap = texture((c) => {
    const glow = c.createLinearGradient(0, 0, 0, 768);
    glow.addColorStop(0, "#ab805b");
    glow.addColorStop(0.55, "#ffe4ba");
    glow.addColorStop(0.9, "#ffffff");
    glow.addColorStop(1, "#e49c5a");
    c.fillStyle = glow;
    c.fillRect(0, 0, 512, 768);
  });
  const dome = [
    [0, 12.52],
    [5.2, 12.52],
    [7.8, 12.55],
    [8.24, 12.7],
    [8.44, 12.98],
    [8.5, 13.3],
  ];
  for (let i = 1; i <= 32; i++) {
    const a = (i * Math.PI) / 64;
    dome.push([8.5 * Math.cos(a), 13.3 + 8.1 * Math.sin(a)]);
  }
  lathe(g, milk, dome).userData.shade = true;
  return g;
}

export function pothos() {
  const g = new T.Group();
  const glaze = new T.MeshPhysicalMaterial({
    roughness: 0.29,
    clearcoat: 0.6,
    clearcoatRoughness: 0.22,
  });
  glaze.map = texture((c) => {
    c.fillStyle = "#ede0c5";
    c.fillRect(0, 0, 512, 768);
    for (let i = 0; i < 512; i++) {
      const y =
        390 +
        10 * Math.sin((i * Math.PI) / 64) +
        6 * Math.sin((i * Math.PI) / 16);
      c.fillStyle = "#94572f";
      c.fillRect(i, y - 5, 1, 768);
      c.fillStyle = "#235651";
      c.fillRect(i, y, 1, 768);
    }
    for (let i = 0; i < 6500; i++) {
      c.fillStyle = i % 4 ? "#69351442" : "#fff7c942";
      c.fillRect((i * 997) % 512, (i * i * 11 + i * 23) % 768, 2, 2);
    }
  });
  const profile = [
    [0, 0],
    [4.4, 0],
    [4.6, 0.18],
    [4.6, 0.45],
    [5, 0.6],
    [5.3, 1],
    [5.55, 2],
    [5.76, 3.8],
    [5.96, 6],
    [6.1, 8.5],
    [6.17, 10.5],
    [6.12, 10.85],
    [5.94, 11],
    [5.72, 10.97],
    [5.62, 10.74],
    [5.55, 9.7],
    [0, 9.7],
  ];
  const pot = lathe(g, glaze, profile);
  const { uv, position } = pot.geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / 11);
  oval(g, paint("#302318"), 0, 10, 0, 5.55, 0.32, 5.55);
  const stem = paint("#526529");
  const leafMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.47,
  });
  function leaf(
    at: T.Vector3,
    length: number,
    angle: number,
    tilt: number,
    index: number,
  ) {
    const blade = new T.PlaneGeometry(1, 1, 12, 16);
    const p = blade.attributes.position;
    const base = new T.Color(
      ["#296033", "#618534", "#396c29", "#77963e", "#2f5727"][index % 5],
    );
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2,
        t = 0.5 - p.getY(i);
      const width =
        0.48 * Math.pow(Math.sin(Math.PI * t), 0.57) * (1.25 - t * 0.82);
      const y = -t + 0.17 * Math.sin(Math.PI * Math.abs(u)) * (1 - t) ** 5;
      const curl =
        0.15 * Math.sin(t * Math.PI) -
        0.12 * t * t +
        0.13 * Math.abs(u) * Math.sin(t * Math.PI);
      p.setXYZ(i, length * u * width, length * y, length * curl);
      const color = base.clone().multiplyScalar(1 + 0.2 * u + 0.3 * t);
      const streak =
        Math.sin(23 * u + 13 * t + index) * Math.cos(14 * u - 10 * t);
      if (streak > 0.29) color.lerp(new T.Color("#b1c564"), streak * 0.32);
      if (Math.abs(u) < 0.01) color.lerp(new T.Color("#b1c564"), 0.28);
      colors.push(color.r, color.g, color.b);
    }
    blade.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    blade.computeVertexNormals();
    const l = part(g, blade, leafMaterial, at.x, at.y, at.z);
    l.rotation.set(tilt, 0.47 * Math.sin(index * 7), angle, "ZXY");
  }
  function vine(points: T.Vector3[]) {
    const curve = new T.CatmullRomCurve3(points);
    part(g, new T.TubeGeometry(curve, 24, 0.095, 6, false), stem);
    return curve;
  }
  for (let i = 0; i < 22; i++) {
    const a = 2.4 * i,
      r = 3 + (i % 6);
    const end = new T.Vector3(
      r * Math.cos(a),
      23 - r + Math.sin(7 * i) * 3 + (i >= 16 ? 2 : 0),
      r * Math.sin(a),
    );
    vine([
      new T.Vector3(0, 10, 0),
      new T.Vector3(end.x * 0.45, end.y - 0.7, end.z * 0.4),
      end,
    ]);
    leaf(
      end,
      4.85 + Math.sin(i),
      Math.cos(a) * (1.35 + 0.7 * Math.sin(i)),
      0.7 * Math.cos(i),
      i,
    );
  }
  // Bring the stems over the front edge before they turn down.
  for (const [side, drop, count] of [
    [-1, 8, 7],
    [1, 2, 5],
  ]) {
    const curve = vine([
      new T.Vector3(0, 10, 0),
      new T.Vector3(side * 4, 14, 4),
      new T.Vector3(side * 7, 10, 9),
      new T.Vector3(side * 7.4, 3, 12),
      new T.Vector3(side * 8, -drop, 13),
    ]);
    for (let i = 0; i < count; i++) {
      const t = 0.32 + (0.68 * i) / (count - 1);
      leaf(
        curve.getPointAt(t),
        4.3 - 1.6 * t,
        (i % 2 ? 1 : -1) * side * (1.15 - 0.6 * t),
        -0.38,
        i + count,
      );
    }
  }
  return g;
}
export function plant() {
  const g = new T.Group();
  const clay = paint("#ffffff", 0.88);
  // Alternating over-under cane, with a bound rim.

  clay.map = texture((c) => {
    c.fillStyle = "#674329";
    c.fillRect(0, 0, 512, 768);
    for (let j = 0; j < 68; j++) {
      const step = 768 / 68;
      for (let i = -1; i < 16; i++) {
        const x = i * 32 + (j % 2) * 16,
          y = j * step;
        const cane = c.createLinearGradient(x, y, x + 32, y);
        cane.addColorStop(0, "#795032");
        cane.addColorStop(0.42, j % 3 ? "#d6a86f" : "#e6bb80");
        cane.addColorStop(0.82, "#bb8551");
        cane.addColorStop(1, "#734628");
        c.fillStyle = cane;
        c.fillRect(x, y, 32, step - 0.9);
        c.fillStyle = "#fff8d64a";
        c.fillRect(x + 3, y + 1, 23, 1.2);
      }
    }
  });
  clay.bumpMap = clay.map;
  clay.bumpScale = 0.08;
  for (const [y, r] of [
    [0.42, 5.6],
    [9.2, 6.17],
    [9.77, 6.2],
  ]) {
    const hoop = part(
      g,
      new T.TorusGeometry(r, 0.31, 8, 64),
      paint("#ac7645"),
      0,
      y,
      0,
    );
    hoop.rotation.x = Math.PI / 2;
  }
  const basket = lathe(
    g,
    clay,
    Array.from({ length: 25 }, (_, i) => [
      5.6 + (0.6 * i) / 24,
      0.25 + (9.6 * i) / 24,
    ]),
  );
  clay.map.repeat.y = 0.25;
  basket.material.side = T.DoubleSide;
  oval(g, paint("#38251e"), 0, 9.43, 0, 5.46, 0.44, 5.46);
  const greens = [
    "#828439",
    "#496325",
    "#658132",
    "#9f8c37",
    "#365028",
    "#5b6d2b",
    "#b69245",
  ].map((color) => {
    const m = paint(color, 0.46);
    m.side = T.DoubleSide;
    return m;
  });
  const stem = paint("#60712e");
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const radius = 3 + (i % 6) * 0.8;
    const y = 25 - radius * 1.65 + Math.sin(i * 12) * 2;
    const origin = new T.Vector3(dx * radius, y, dz * radius);
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(dx * 2, 9, dz * 2),
      new T.Vector3(dx * 3, y + 1.6, dz * 3),
      origin,
    );
    part(g, new T.TubeGeometry(path, 6, 0.092, 5, false), stem);
    const blade = new T.PlaneGeometry(1, 1, 6, 12);
    const p = blade.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) * 2,
        t = 0.5 - p.getY(k);
      const width =
        2.1 * Math.pow(Math.sin(Math.PI * t), 0.6) * (1.3 - t * 0.7);
      const reach = t * (5.6 - radius * 0.35) + Math.sin(Math.PI * t) * 1.6;
      p.setXYZ(
        k,
        origin.x + dx * reach - dz * width * u,
        y +
          Math.sin(Math.PI * t) * 1.4 -
          t * t * (5.9 + Math.cos(i) * 2) +
          0.32 * u * u * width,
        origin.z + dz * reach + dx * width * u,
      );
    }
    blade.computeVertexNormals();
    part(g, blade, greens[i % greens.length]);
  }
  return g;
}

export function loon() {
  const g = new T.Group();
  // Each station describes the back, breast and half-width of the carving.
  // The sections turn through the neck, so the crown blends into the back.
  const stations = [
    [-10.2, 7.53, -10.2, 7.5, 0.025],
    [-8.9, 7.83, -8.92, 7.22, 0.44],
    [-7.12, 8.24, -7.12, 6.99, 0.91],
    [-6.43, 8.91, -6.57, 6.78, 1.52],
    [-5.55, 9.34, -5.61, 6.45, 1.92],
    [-4.34, 9.43, -5.32, 5.91, 2.01],
    [-3.15, 8.94, -5.36, 5.18, 1.91],
    [-2.63, 7.85, -5.87, 4.2, 1.97],
    [-2.31, 6.46, -6.47, 2.72, 2.31],
    [-1.88, 5.47, -6.34, 1.11, 2.78],
    [-1.15, 5.12, -5.49, 0.18, 3.22],
    [-0.1, 5.19, -3.94, 0, 3.57],
    [1.32, 5.34, -1.46, 0, 3.78],
    [3.18, 5.27, 1.45, 0, 3.74],
    [5.36, 4.93, 4.1, 0, 3.29],
    [7.08, 4.34, 6.29, 0.21, 2.57],
    [8.52, 3.52, 8.11, 1.05, 1.58],
    [9.24, 2.66, 9.22, 2.29, 0.38],
    [9.3, 2.49, 9.3, 2.49, 0.01],
  ];
  const path = (column: number) =>
    new T.CatmullRomCurve3(
      stations.map((s) => new T.Vector3(s[column], s[column + 1] ?? 0, 0)),
      false,
      "catmullrom",
    );
  const back = path(0),
    breast = path(2),
    span = path(4);
  const surface = (station: number, angle: number) => {
    const t = station / (stations.length - 1);
    const p = back
      .getPoint(t)
      .lerp(breast.getPoint(t), (1 - Math.cos(angle)) / 2);
    p.z = span.getPoint(t).x * Math.sin(angle);
    p.y = Math.max(0, p.y);
    return p;
  };
  const geo = new T.PlaneGeometry(1, 1, 144, 72);
  const vertices = geo.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const p = surface((i % 145) / 8, (Math.floor(i / 145) * Math.PI) / 36);
    vertices.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  const finish = new T.MeshPhysicalMaterial({
    roughness: 0.43,
    clearcoat: 0.32,
    clearcoatRoughness: 0.29,
  });
  finish.map = texture((c) => {
    c.scale(512 / 18, 768 / (Math.PI * 2));
    c.fillStyle = "#1a201e";
    c.fillRect(0, 0, 18, 6.3);
    for (const side of [1, -1]) {
      c.save();
      if (side < 0) {
        c.translate(0, Math.PI * 2);
        c.scale(1, -1);
      }
      c.fillStyle = "#f2e3bf";
      c.beginPath();
      c.moveTo(6.6, Math.PI + 0.02);
      c.bezierCurveTo(7.7, 2.7, 7.8, 1.4, 8.65, 0.96);
      c.lineTo(18, 0.96);
      c.lineTo(18, Math.PI + 0.02);
      c.fill();
      c.fillStyle = "#493929";
      c.beginPath();
      c.moveTo(8.15, 0);
      c.bezierCurveTo(8.8, 0.64, 10, 1.35, 12.4, 1.67);
      c.quadraticCurveTo(15, 1.98, 18, 1.48);
      c.lineTo(18, 0);
      c.fill();
      c.fillStyle = "#eee2c6";
      for (let j = 0; j < 7; j++) {
        for (let x = 9.4 + j * 0.65; x < 17.3; x += 0.82) {
          const y = j * 0.23 + 0.024 * Math.sin(x * 3);
          c.beginPath();
          c.roundRect(x, y - 0.07, 0.5 - 0.021 * j, 0.145, 0.045);
          c.fill();
        }
      }
      for (let i = 0; i < 11; i++) {
        c.beginPath();
        c.ellipse(
          6.92 + 0.19 * Math.cos(i * 0.42),
          0.81 + i * 0.151,
          0.39,
          0.042,
          -0.03,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.fillStyle = "#080a0b";
      c.fillRect(0, 1.58, 2.36, 0.055);
      c.restore();
    }
  });
  part(g, geo, finish);
  for (const s of [-1, 1]) {
    const p = surface(3.84, 1.39 * s);
    oval(g, paint("#591611", 0.22), p.x, p.y, p.z, 0.34, 0.34, 0.13);
    oval(g, paint("#a93620", 0.2), p.x, p.y, p.z + 0.075 * s, 0.27, 0.27, 0.11);
    oval(
      g,
      paint("#0e0e0d", 0.14),
      p.x - 0.025,
      p.y,
      p.z + 0.137 * s,
      0.17,
      0.18,
      0.1,
    );
  }
  return g;
}

export function frame(map: T.Texture) {
  const g = new T.Group();
  const oak = paint("#ffffff");
  oak.map = texture((c) => {
    c.fillStyle = "#d79455";
    c.fillRect(0, 0, 512, 768);
    for (let i = 0; i < 580; i++) {
      c.fillStyle = i % 2 ? "#723d141d" : "#fff1c92b";
      c.fillRect(i, 0, 1 + Math.sin(i * 77), 768);
    }
  });
  const rail = (len: number, x: number, y: number, angle: number) => {
    part(
      g,
      new RoundedBoxGeometry(1.25, len, 1.7, 2, 0.1),
      oak,
      x,
      y,
      0,
    ).rotation.z = angle;
  };
  rail(23, -7.125, 11.5, 0);
  rail(23, 7.125, 11.5, 0);
  rail(13, 0, 0.625, Math.PI / 2);
  rail(13, 0, 22.375, Math.PI / 2);

  map.colorSpace = T.SRGBColorSpace;
  map.repeat.x = 0.79;
  map.offset.x = 0.105;
  map.anisotropy = 4;
  part(
    g,
    new T.PlaneGeometry(13.1, 20.6),
    new T.MeshStandardMaterial({ map, roughness: 0.22 }),
    0,
    11.5,
    0.4,
  );
  return g;
}

export function haasBook(map: T.Texture) {
  const g = new T.Group();
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const binding = paint("#211f1e", 0.38);
  part(
    g,
    new RoundedBoxGeometry(22.25, 29.52, 1.9, 2, 0.07),
    paint("#d6c9af"),
    0,
    15,
    0,
  );
  for (const z of [-1.04, 1.04])
    part(
      g,
      new RoundedBoxGeometry(22.75, 30, 0.19, 2, 0.07),
      binding,
      0,
      15,
      z,
    );
  part(
    g,
    new RoundedBoxGeometry(0.54, 30, 2.29, 3, 0.24),
    binding,
    -11.25,
    15,
    0,
  );
  const jacket = new T.MeshPhysicalMaterial({
    map,
    roughness: 0.48,
    clearcoat: 0.22,
    clearcoatRoughness: 0.44,
  });
  part(g, new T.PlaneGeometry(22.53, 29.94), jacket, 0.08, 15, 1.15);
  return g;
}

// Clear cylinder with a thick foot, waterline and a single lamp among the stones.
export function bamboo() {
  const g = new T.Group();
  const glass = new T.MeshPhysicalMaterial({
    color: 0xb8dbce,
    roughness: 0.08,
    transparent: true,
    opacity: 0.155,
    specularIntensity: 1,
    clearcoat: 1,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const vessel = lathe(g, glass, [
    [0, 0.54],
    [4.12, 0.54],
    [4.34, 0.68],
    [4.4, 0.95],
    [4.4, 14],
    [4.35, 14.14],
    [4.17, 14.14],
    [4.11, 14],
    [4.11, 1.45],
    [0, 1.45],
  ]);
  vessel.castShadow = false;
  const rim = new T.MeshStandardMaterial({
    color: 0xc2ded5,
    metalness: 0.42,
    roughness: 0.18,
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
  });
  for (const [h, r, t] of [
    [14.09, 4.27, 0.125],
    [1.37, 4.18, 0.12],
    [0.85, 4.21, 0.16],
    [8.95, 4.07, 0.07],
  ]) {
    part(g, new T.TorusGeometry(r, t, 8, 56), rim, 0, h, 0).rotation.x =
      Math.PI / 2;
  }
  const water = glass.clone();
  water.color.set("#79ad9d");
  water.opacity = 0.21;
  part(g, new T.CylinderGeometry(4.09, 4.09, 7.5, 48), water, 0, 5.18, 0);
  part(g, new T.CylinderGeometry(4.22, 4.14, 0.6, 48), glass, 0, 0.3, 0);
  const led = paint("#e0daca", 0.24);
  led.emissive.set("#ffce88");
  const bulb = oval(g, led, 0, 3.2, 1.1, 0.81, 0.81, 0.81);
  bulb.userData.uplight = true;
  const beam = new T.SpotLight(0xffbf73, 0, 26, 1.18, 0.88);
  beam.target.position.set(0, 10, 0);
  bulb.add(beam, beam.target);
  const stones = ["#51473b", "#8d8874", "#ccbc98", "#787568"].map((c) =>
    paint(c),
  );
  for (let i = 0; i < 38; i++) {
    const a = 2.4 * i,
      r = Math.sqrt(i % 19) * 0.77;
    oval(
      g,
      stones[i % 4],
      r * Math.cos(a),
      1.85 + Math.floor(i / 19) * 0.91,
      r * Math.sin(a),
      0.84,
      0.52,
      0.71,
    ).rotation.y = a;
  }
  const node = paint("#475923");
  const leafColors = ["#345722", "#5b792d", "#7a922c", "#294a20"].map((c) => {
    const m = paint(c, 0.46);
    m.side = T.DoubleSide;
    return m;
  });
  for (const [k, top] of [23, 29, 20].entries()) {
    const x = (k - 1) * 1.5,
      z = k === 1 ? -1 : 0.65;
    const stem = paint(["#75923d", "#678233", "#8fa843"][k], 0.38);
    const stalk = (y: number) =>
      new T.Vector3(x * (1 + y * 0.035) + 0.26 * Math.sin(y * 0.4 + k), y, z);
    const axis = new T.CatmullRomCurve3(
      Array.from({ length: 10 }, (_, i) => stalk(2 + ((top - 2) * i) / 9)),
    );
    part(g, new T.TubeGeometry(axis, 32, 0.48, 12, false), stem);
    for (let y = top - 0.6; y > 3; y -= 4.6) {
      const p = stalk(y);
      part(g, new T.CylinderGeometry(0.56, 0.54, 0.2, 16), node, p.x, y, z);
      part(
        g,
        new T.CylinderGeometry(0.54, 0.54, 0.15, 16),
        stem,
        p.x,
        y + 0.18,
        z,
      );
    }
    for (let i = 0; i < 10; i++) {
      const blade = new T.PlaneGeometry(1, 1, 6, 14),
        v = blade.attributes.position;
      const a = i * 2.4 + k,
        length = 5.1 + 2 * Math.cos(i * 5 + k),
        reach = length * (i < 6 ? 0.98 : 0.52);
      for (let j = 0; j < v.count; j++) {
        const t = 0.5 - v.getY(j),
          u = v.getX(j) * 2;
        const w = Math.sin(Math.PI * t) ** 0.83 * 0.88;
        v.setXYZ(
          j,
          t * reach,
          Math.sin(t * 2.3) * length * 0.64 +
            t * (i < 6 ? -1.9 : 1.55) +
            w * (u * 0.63 + 0.22 * Math.abs(u)),
          u * w,
        );
      }
      blade.computeVertexNormals();
      const p = stalk(top - 6 + i * 0.65);
      part(g, blade, leafColors[(i + k) % 4], p.x, p.y, p.z).rotation.y = a;
    }
  }
  return g;
}
