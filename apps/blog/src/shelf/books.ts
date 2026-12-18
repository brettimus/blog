import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function print(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const page = document.createElement("canvas");
  page.width = w;
  page.height = h;
  const c = page.getContext("2d")!;
  paint(c);
  let seed = 1269;
  const pixels = c.getImageData(0, 0, w, h);
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = Math.imul(seed, 16807) >>> 0;
    const grain = (seed / 4294967296 - 0.5) * 23;
    for (let k = i; k < i + 3; k++) pixels.data[k] += grain;
  }
  c.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(page);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function block(
  parent: T.Group,
  color: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  radius = 0.09,
  map?: T.Texture,
) {
  const mesh = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 1, radius),
    new T.MeshStandardMaterial({ color, roughness: 0.69, map: map ?? null }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function face(
  parent: T.Group,
  map: T.Texture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  const front = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map }),
  );
  front.position.set(x, y, z + 0.035);
  front.receiveShadow = true;
  parent.add(front);
  return front;
}

const editions: [string, string, number, number][] = [
  ["COLOUR", "#ebdbbb", 29, 3.8],
  ["Lettres Décoratives", "#266146", 33, 3.65],
  ["", "#162c39", 24, 2.9],
  ["GOYA", "#373733", 25, 2.2],
  ["", "#dfac39", 22, 2.6],
  ["ELLIOTT ERWITT", "#bbb6aa", 31, 3.8],
  ["", "#2f5868", 26, 2.9],
  ["A Short History of Nearly Everything", "#254471", 21, 3.45],
  ["", "#ede2c9", 25, 3],
  ["THE PERFECT LOAF", "#b55235", 27, 3.4],
  ["", "#34425d", 26, 3.2],
  ["DUNE", "#d3a06a", 22.6, 3.55],
  ["EXPANDING UNIVERSE", "#182437", 30, 3.6],
];

export async function books(titles: string[]) {
  const row = new T.Group();
  const width = editions.reduce((n, e) => n + e[3], 0);
  let left = -width / 2,
    index = 0;
  // Printing each spine reads pixels back from its canvas. Batch this work
  // so a scroll during startup does not have to wait for the full bookcase.
  let deadline = performance.now() + 12;
  for (const [i, [title, color, h, w]] of editions.entries()) {
    if (performance.now() >= deadline) {
      await new Promise(requestAnimationFrame);
      deadline = performance.now() + 12;
    }
    let label = title;
    const book = new T.Group();
    const link = !label && !!titles[index];
    if (link) {
      book.userData.postIndex = index;
      label = titles[index++];
    }
    label ||= ["ESSAYS", "NOTES", "LIGHT"][i % 3];
    const d = 13 + (h - 22) * 0.6;
    book.position.set(left + w / 2, 0, (d - 18) / 2 + Math.sin(i * 3.5) * 0.4);
    left += w;
    row.add(book);
    const spine = print(128, 1024, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 128, 1024);
      if (label === "DUNE") {
        const sky = c.createLinearGradient(0, 0, 0, 1024);
        sky.addColorStop(0, "#492a1a");
        sky.addColorStop(0.21, "#ecc698");
        sky.addColorStop(1, "#d4a36a");
        c.fillStyle = sky;
        c.fillRect(0, 0, 128, 1024);
        for (const [x, y, r] of [
          [48, 105, 24],
          [95, 187, 52],
        ]) {
          c.beginPath();
          c.arc(x, y, r, 0, 2 * Math.PI);
          c.fillStyle = "#a665438c";
          c.fill();
        }
        for (const y of [195, 226, 814, 857, 894]) {
          c.fillStyle = y % 2 ? "#ac6b3f" : "#e7b779";
          c.beginPath();
          c.moveTo(0, y);
          c.quadraticCurveTo(85, y - 37, 128, y - 20);
          c.lineTo(128, y + 60);
          c.lineTo(0, y + 60);
          c.fill();
        }
        c.translate(64, 512);
        c.rotate(Math.PI / 2);
        c.fillStyle = "#432719";
        c.textAlign = "center";
        c.font = "28px Georgia";
        c.fillText("F R A N K   H E R B E R T", -139, -29, 268);
        c.fillRect(-265, -18, 525, 2);
        c.fillRect(-265, 73, 525, 2);
        c.font = "110px Georgia";
        c.fillText("D U N E", 0, 63, 516);
        return;
      }
      if (label === "Lettres Décoratives") {
        // Linen warp and weft, sign painter's brush and offset lettering.
        for (let x = 0; x < 128; x += 4) {
          c.fillStyle = "#cee4a92b";
          c.fillRect(x, 0, 1.3, 1024);
        }
        for (let y = 0; y < 1024; y += 5) {
          c.fillStyle = "#00170842";
          c.fillRect(0, y, 128, 1.5);
        }
        c.strokeStyle = "#d7bb78";
        c.lineWidth = 2;
        c.strokeRect(9, 12, 110, 1000);
        c.translate(64, 512);
        c.rotate(Math.PI / 2);
        c.textAlign = "center";
        c.font = "bold 72px Georgia";
        c.fillStyle = "#102c1c";
        c.fillText(label, 2, 14, 930);
        c.fillStyle = "#e0a044";
        c.fillText(label, 1, 11, 930);
        c.fillStyle = "#ffeaca";
        c.fillText(label, 0, 8, 930);
        const lacquer = c.createLinearGradient(0, 20, 0, 44);
        lacquer.addColorStop(0, "#6b2819");
        lacquer.addColorStop(0.4, "#e4994f");
        lacquer.addColorStop(1, "#411810");
        c.fillStyle = lacquer;
        c.beginPath();
        c.ellipse(44, 32, 390, 10, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#d2c2a8";
        c.fillRect(-342, 21, 80, 22);
        c.fillStyle = "#2e2317";
        c.beginPath();
        c.moveTo(-342, 21);
        c.quadraticCurveTo(-397, 12, -445, 36);
        c.lineTo(-342, 43);
        c.fill();
        return;
      }
      if (label === "A Short History of Nearly Everything") {
        const sky = c.createLinearGradient(0, 0, 0, 1024);
        sky.addColorStop(0, "#172849");
        sky.addColorStop(0.65, "#396f99");
        sky.addColorStop(1, "#91cfdd");
        c.fillStyle = sky;
        c.fillRect(0, 0, 128, 1024);
        for (let j = 1; j < 100; j++) {
          c.fillStyle = "#ffffff99";
          c.fillRect((j * 71) % 128, (j * j * 17) % 1024, 2, 2);
        }
        c.translate(64, 512);
        c.rotate(Math.PI / 2);
        c.textAlign = "center";
        c.fillStyle = "#ffe591";
        c.font = "bold 60px Georgia";
        c.fillText("BILL BRYSON", -302, 20, 342);
        c.fillStyle = "#fff";
        c.font = "bold 48px Georgia";
        c.fillText("A Short History of", 156, -6, 486);
        c.fillText("Nearly Everything", 156, 40, 486);
        c.fillStyle = "#172849";
        c.beginPath();
        c.arc(455, 0, 28, 0, 2 * Math.PI);
        c.fill();
        return;
      }
      const ink = [0, 4, 5, 8].includes(i) ? "#342821" : "#ffedcb";
      c.fillStyle = ink;
      c.textAlign = "center";
      c.font = "bold 33px Georgia";
      c.fillText(link ? "0" + index : "✦", 64, 75);
      c.fillRect(16, 102, 96, 2);
      c.fillRect(16, 890, 96, 2);
      c.font = "bold 22px Arial";
      c.fillText(link ? "BOOTS" : "ED. " + (i + 1), 64, 970);
      c.translate(64, 500);
      c.rotate(Math.PI / 2);
      c.font = link
        ? "bold 50px Georgia"
        : i % 2
          ? "bold 76px Arial"
          : "bold 92px Georgia";
      c.textBaseline = "middle";
      c.fillText(label, 0, 0, 710);
      c.rotate(-Math.PI / 2);
      const shade = c.createLinearGradient(-64, 0, 64, 0);
      shade.addColorStop(0, "#0007");
      shade.addColorStop(0.18, "#fff2");
      shade.addColorStop(0.56, "#fff0");
      shade.addColorStop(1, "#0006");
      c.fillStyle = shade;
      c.fillRect(-64, -500, 128, 1024);
    });
    block(book, "#d4c7a6", w - 0.38, h - 0.42, d - 0.5, 0, h / 2, 0);
    for (const side of [-1, 1])
      block(
        book,
        color,
        0.15,
        h,
        d - 0.56,
        (side * (w - 0.17)) / 2,
        h / 2,
        -0.28,
      );
    block(book, color, w - 0.02, h, 0.55, 0, h / 2, d / 2 - 0.275, 0.19);
    const jacket = face(book, spine, w - 0.2, h - 0.18, 0, h / 2, d / 2);
    if (label === "Lettres Décoratives") {
      jacket.material.bumpMap = spine;
      jacket.material.bumpScale = 0.035;
      jacket.material.roughness = 0.74;
    }
  }
  for (const side of [-1, 1]) {
    const end = bookend(side);
    end.scale.x = side;
    end.position.set((side * width) / 2, 0, 5);
    row.add(end);
  }
  return row;
}

// Dark patina in the folds, polished bronze on projecting details.
function bookend(side: number) {
  const figure = new T.Group();
  const bronze = new T.MeshStandardMaterial({
    color: 0x81502c,
    metalness: 0.63,
    roughness: 0.36,
  });
  const patina = new T.MeshStandardMaterial({
    color: 0x50321e,
    metalness: 0.53,
    roughness: 0.49,
  });
  const edge = new T.MeshStandardMaterial({
    color: 0xae7642,
    metalness: 0.66,
    roughness: 0.32,
  });
  const pt = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);
  function form(
    at: T.Vector3,
    w: number,
    h: number,
    d: number,
    mat = bronze,
    angle = 0,
  ) {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 16, 12), mat);
    mesh.scale.set(w, h, d);
    mesh.position.copy(at);
    mesh.rotation.z = angle;
    figure.add(mesh);
  }
  // Turn a tapered profile along an anatomical axis.
  function limb(
    a: T.Vector3,
    b: T.Vector3,
    profile: number[][],
    mat = bronze,
    depth = 1,
  ) {
    const axis = b.clone().sub(a);
    const shape = profile.map(([t, r]) => new T.Vector2(r, t * axis.length()));
    const mesh = new T.Mesh(new T.LatheGeometry(shape, 16), mat);
    mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(pt(0, 1), axis.normalize());
    mesh.scale.z = depth;
    figure.add(mesh);
  }
  const pushing = side > 0;
  block(figure, "#533621", 6.65, 0.21, 5.4, 3.35, 0.105, 0, 0.08);
  block(figure, "#533621", 0.12, 8.5, 2, 0.07, 4.25, -2.35, 0.045);
  const hip = pushing ? pt(4.05, 4.6) : pt(2.24, 4.25);
  const shoulder = pushing ? pt(2.77, 7.79) : pt(0.86, 7.58);
  limb(
    hip,
    shoulder,
    [
      [-0.1, 0],
      [0, 0.69],
      [0.2, 0.64],
      [0.36, 0.56],
      [0.59, 0.66],
      [0.82, 0.8],
      [0.97, 0.71],
      [1.07, 0.42],
      [1.09, 0],
    ],
    bronze,
    1.32,
  );
  form(hip, 0.76, 0.73, 0.85, patina);
  limb(
    hip,
    shoulder,
    [
      [0.09, 0.72],
      [0.14, 0.72],
    ],
    patina,
    1.22,
  );
  const dir = pushing ? -1 : 1;
  const head = pt(pushing ? 1.95 : 1.04, pushing ? 9.02 : 9.06);
  limb(shoulder, head, [
    [0, 0.44],
    [0.8, 0.34],
  ]);
  // Jaw, nose, ears and swept hair give each silhouette a profile.
  form(head, 0.69, 0.79, 0.62, bronze, dir * 0.15);
  form(head.clone().add(pt(dir * 0.27, -0.32)), 0.41, 0.44, 0.49, bronze);
  form(
    head.clone().add(pt(dir * 0.66, -0.09)),
    0.165,
    0.2,
    0.16,
    edge,
    -dir * 0.34,
  );
  form(head.clone().add(pt(-dir * 0.095, 0.34)), 0.74, 0.56, 0.67, patina);
  form(head.clone().add(pt(-dir * 0.46, 0.08)), 0.33, 0.5, 0.5, patina);
  if (!pushing)
    form(
      head.clone().add(pt(dir * 0.28, 0.43)),
      0.79,
      0.105,
      0.62,
      patina,
      -0.08,
    );
  for (const s of [-1, 1]) {
    form(
      head.clone().add(pt(-dir * 0.11, -0.04, 0.59 * s)),
      0.14,
      0.2,
      0.09,
      edge,
    );
    const front = s === 1;
    const z = s * 0.7;
    const knee = pushing
      ? pt(front ? 2.16 : 5.25, front ? 2.8 : 2.55, z)
      : pt(front ? 4.8 : 3.58, front ? 3.73 : 2.66, z);
    const ankle = pt(
      pushing ? (front ? 2.73 : 6.14) : front ? 5.25 : 3.34,
      0.6,
      z,
    );
    limb(
      hip.clone().add(pt(0, 0, z * 0.64)),
      knee,
      [
        [0, 0.52],
        [0.25, 0.56],
        [0.6, 0.47],
        [0.95, 0.36],
        [1, 0.36],
      ],
      patina,
    );
    form(knee, 0.4, 0.4, 0.39, patina);
    limb(
      knee,
      ankle,
      [
        [0, 0.37],
        [0.28, 0.41],
        [0.54, 0.36],
        [0.81, 0.27],
        [0.91, 0.33],
        [1, 0.27],
      ],
      patina,
    );
    form(ankle.clone().add(pt(dir * 0.28, -0.15)), 0.74, 0.26, 0.36, bronze);
    const start = shoulder.clone().add(pt(0, 0, z * 1.25));
    const elbow = pushing
      ? pt(front ? 1.81 : 1.16, front ? 6.62 : 7.78, z * 1.55)
      : pt(front ? 1.34 : 1.86, 5.94, z * 1.5);
    const hand = pushing
      ? pt(0.17, front ? 7.46 : 8.85, z * 1.45)
      : pt(front ? 3.65 : 2.96, front ? 4.3 : 3.68, z);
    form(start, 0.46, 0.49, 0.42);
    limb(start, elbow, [
      [0, 0.44],
      [0.33, 0.43],
      [0.76, 0.35],
      [0.8, 0.39],
      [0.85, 0.38],
      [0.9, 0.27],
      [1, 0.26],
    ]);
    form(elbow, 0.28, 0.29, 0.28);
    limb(
      elbow,
      hand,
      [
        [0, 0.26],
        [0.22, 0.31],
        [0.82, 0.19],
        [1, 0.17],
      ],
      edge,
    );
    form(
      hand,
      pushing ? 0.17 : 0.4,
      pushing ? 0.42 : 0.19,
      0.22,
      bronze,
      pushing ? 0 : -0.32,
    );
  }
  return figure;
}

function game(
  image: HTMLImageElement,
  parent: T.Group,
  title: string,
  base: string,
  band: number,
  w: number,
  h: number,
  x: number,
  y: number,
  angle: number,
) {
  const box = new T.Group();
  parent.add(box);
  box.position.set(x, y, 0);
  box.rotation.y = angle;
  block(box, "#442b20", w - 0.18, 0.55, 23, 0, 0.275, 0);
  block(box, base, w, h - 0.5, 23, 0, h / 2 + 0.25, 0, 0.16);
  box.name = title;
  const art = print(1024, 228, (c) => {
    // Sample inside the printed seams of the three stacked side panels.
    const height = image.height / 3;
    c.drawImage(
      image,
      0,
      height * band + 4,
      image.width,
      height - 7,
      0,
      0,
      1024,
      228,
    );
  });
  face(box, art, w - 0.26, h - 0.75, 0, h / 2 + 0.25, 11.5);
}

export async function games(image: HTMLImageElement) {
  const row = new T.Group();
  // Aged ABS case with a recessed, curved phosphor display.
  const mac = new T.Group();
  mac.name = "terminal";
  mac.position.x = -38;
  mac.rotation.y = 0.095;
  row.add(mac);
  block(mac, "#958670", 15.6, 2.45, 14, 0, 1.225, 0, 0.4);
  block(mac, "#66584a", 16.25, 0.3, 15, 0, 2.35, 0);
  const plastic = print(384, 480, (c) => {
    const tint = c.createLinearGradient(0, 0, 180, 480);
    tint.addColorStop(0, "#dfd2ba");
    tint.addColorStop(0.82, "#d1c4aa");
    tint.addColorStop(1, "#bfae93");
    c.fillStyle = tint;
    c.fillRect(0, 0, 384, 480);
  });
  const shell = block(
    mac,
    "#ffffff",
    17,
    19.65,
    16,
    0,
    12.175,
    0,
    0.68,
    plastic,
  );
  shell.material.bumpMap = plastic;
  shell.material.bumpScale = 0.018;
  block(mac, "#aa9b85", 14.8, 11.8, 0.34, 0, 14, 8, 0.17);
  block(mac, "#554f43", 14.1, 11.25, 0.23, 0, 14, 8.15, 0.1);
  block(mac, "#1c201d", 13.6, 10.8, 0.18, 0, 14, 8.25);
  const crt = print(384, 300, (c) => {
    const grad = c.createRadialGradient(170, 143, 10, 182, 156, 215);
    grad.addColorStop(0, "#374940");
    grad.addColorStop(1, "#0f1213");

    // Window reflection and the dark phosphor margin inside the rubber seal.
    c.fillStyle = "#131a18";
    c.fillRect(0, 0, 384, 300);
    c.beginPath();
    c.roundRect(5, 5, 374, 290, 24);
    c.clip();
    c.fillStyle = grad;
    c.fillRect(0, 0, 384, 300);
    const sheen = c.createLinearGradient(0, 0, 225, 230);
    sheen.addColorStop(0, "#d1ddc965");
    sheen.addColorStop(0.48, "#d6f1e009");
    sheen.addColorStop(1, "#fff0");
    c.fillStyle = sheen;
    c.fill(new Path2D("M0 0H330Q197 51 0 270Z"));
    c.fillStyle = "#eaf4da24";
    c.fill(new Path2D("M20 24Q35 13 93 16L78 25Q42 22 20 33Z"));
    c.shadowBlur = 22;
    c.shadowColor = "#8fffac";
    c.fillStyle = "#c6ffba";
    c.font = "bold 104px monospace";
    c.fillText(">_", 124, 181);
    c.shadowBlur = 0;
    c.fillStyle = "#0003";
    for (let y = 0; y < 300; y += 4) c.fillRect(0, y, 384, 1);
  });
  const glass = new T.PlaneGeometry(13.3, 10.45, 24, 18);
  const vertices = glass.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) / 6.65,
      y = vertices.getY(i) / 5.225;
    vertices.setZ(i, 0.52 * (1 - x * x) * (1 - y * y));
  }
  glass.computeVertexNormals();
  const display = new T.Mesh(
    glass,
    new T.MeshStandardMaterial({ map: crt, roughness: 0.31 }),
  );
  display.position.set(0, 14, 8.36);
  mac.add(display);
  display.material.emissiveMap = crt;
  display.material.emissive.set(0x99ffce);
  display.material.emissiveIntensity = 1.65;
  const spill = new T.PointLight(0x88ffb6, 48, 20);
  spill.position.set(0, 6, 13);
  mac.add(spill);

  const fascia = print(600, 180, (c) => {
    c.fillStyle = "#d3c6ac";
    c.fillRect(0, 0, 600, 180);
    c.fillStyle = "#a89880";
    c.fillRect(302, 70, 260, 22);
    c.fillStyle = "#302e29";
    c.fillRect(305, 71, 255, 15);
    c.fillStyle = "#62594e";
    c.fillRect(310, 82, 245, 4);
    c.fillStyle = "#6a5d4f";
    c.beginPath();
    c.arc(554, 108, 4, 0, 2 * Math.PI);
    c.fill();
    c.fillStyle = "#ad9d85";
    c.fillRect(28, 66, 52, 52);
    ["#779759", "#eab644", "#d77831", "#a63f32", "#7f5385", "#458299"].forEach(
      (color, i) => {
        c.fillStyle = color;
        c.fillRect(33, 71 + i * 7, 42, 7);
      },
    );
    c.font = "bold 21px monospace";
    c.fillStyle = "#665d52";
    c.fillText("boots", 94, 101);
  });
  face(mac, fascia, 15.4, 4.62, 0, 5.25, 8);
  const vents = print(480, 48, (c) => {
    c.fillStyle = "#998973";
    c.fillRect(0, 0, 480, 48);
    for (let i = 0; i < 29; i++) {
      c.fillStyle = "#42392e";
      c.fillRect(11 + 16 * i, 5, 9, 38);
      c.fillStyle = "#665a4d";
      c.fillRect(11 + 16 * i, 15, 9, 28);
    }
  });
  face(mac, vents, 13, 1.3, 0, 1.13, 7);
  await new Promise(requestAnimationFrame);
  game(image, row, "EVOLUTION: CLIMATE", "#318899", 2, 33, 8, -7, 0, 0.026);
  game(image, row, "DOMINION", "#7c9164", 1, 30, 7.4, -8.4, 8, -0.055);
  game(image, row, "CATAN", "#821f11", 0, 29.6, 7.8, -7, 15.4, 0.065);
  // Small purple card box. The paper sleeve sits just proud of the tray.
  const cards = new T.Group();
  cards.name = "trio";
  cards.position.set(-5.3, 23.2, 3.8);
  cards.rotation.y = -0.095;
  cards.scale.setScalar(1.1);
  row.add(cards);
  block(cards, "#381944", 15.6, 0.38, 10.6, 0, 0.19, 0);
  block(cards, "#662984", 15.8, 3.41, 10.8, 0, 2.075, 0, 0.13);
  const sleeve = print(790, 156, (c) => {
    const purple = c.createLinearGradient(0, 0, 0, 156);
    purple.addColorStop(0, "#8950a4");
    purple.addColorStop(0.3, "#652384");
    purple.addColorStop(1, "#390e5a");
    c.fillStyle = purple;
    c.fillRect(0, 0, 790, 156);
    // Printed block lettering with separate shaded side and bottom faces.
    c.save();
    c.font = "bold 84px Georgia, serif";
    c.textAlign = "center";
    for (const [i, letter] of [..."SET"].entries()) {
      c.save();
      c.translate(188 + i * 101, 27);
      c.fillStyle = "#280d39";
      c.fillRect(14, 14, 87, 94);
      c.fillStyle = "#9983aa";
      c.fill(new Path2D("M86 0l12 11v94L86 94Z"));
      c.fillStyle = "#59436f";
      c.fill(new Path2D("M0 94h86l12 11H12Z"));
      c.fillStyle = "#fff8df";
      c.fillRect(0, 0, 86, 94);
      c.fillStyle = "#421654";
      c.fillText(letter, 43, 76);
      c.restore();
    }
    c.restore();
    c.fillStyle = "#fff8df";
    c.font = "bold 18px Arial";
    c.fillText("®", 490, 38);
    const symbols = [
      "M0 -43L21 0 0 43 -21 0Z",
      "M-19 -24a19 19 0 0 1 38 0v48a19 19 0 0 1 -38 0Z",
      "M-16 -40C29 -43 -6 22 17 42C-34 37 2 -10 -16 -40Z",
    ];
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(556 + i * 70, 79);
      c.rotate((i - 1) * 0.15);
      c.fillStyle = "#fff9df";
      c.beginPath();
      c.roundRect(-38, -54, 76, 108, 7);
      c.fill();
      c.fillStyle = ["#c32042", "#238352", "#64288b"][i];
      c.fill(new Path2D(symbols[i]));
      c.restore();
    }
    c.fillStyle = "#ffe349";
    c.beginPath();
    c.arc(77, 78, 50, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#452566";
    c.font = "900 34px Arial";
    c.fillText("999", 48, 84);
    c.font = "bold 14px Arial";
    c.fillText("GAMES", 50, 100);
  });
  face(cards, sleeve, 15.55, 3.16, 0, 2.075, 5.4);
  await new Promise(requestAnimationFrame);
  const board = new T.Group();
  row.add(board);
  board.name = "chess";
  board.scale.setScalar(0.81);
  board.position.set(26.5, 0.15, -10);
  board.rotation.x = -0.24;
  block(board, "#663a23", 30, 30, 1.45, 0, 15, 0, 0.24);
  const checks = print(768, 768, (c) => {
    // Each veneer square gets a different cut. Alternate grain direction
    // between the walnut and maple to catch light across the seams.
    let seed = 217;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function veneer(
      x: number,
      y: number,
      size: number,
      color: string,
      horizontal: boolean,
    ) {
      c.save();
      c.translate(x, y);
      if (horizontal) {
        c.translate(size, 0);
        c.rotate(Math.PI / 2);
      }
      c.beginPath();
      c.rect(0, 0, size, size);
      c.clip();
      c.fillStyle = color;
      c.fillRect(0, 0, size, size);
      const bend = random() * 12 - 6;
      for (let i = -6; i < size + 6; i++) {
        c.strokeStyle = random() < 0.5 ? "#fff0be" : "#341709";
        c.globalAlpha = 0.02 + random() * 0.16;
        c.lineWidth = random() * 1.7;
        c.beginPath();
        c.moveTo(i, 0);
        c.bezierCurveTo(
          i + bend,
          size * 0.3,
          i + Math.sin(i * 0.15) * 3,
          size * 0.7,
          i + bend * 0.7,
          size,
        );
        c.stroke();
      }
      c.restore();
    }
    veneer(0, 0, 768, "#754327", true);
    c.strokeStyle = "#d9af72";
    c.lineWidth = 3;
    c.strokeRect(26, 26, 716, 716);
    c.font = "bold 19px Georgia";
    c.fillStyle = "#edcf9f";
    c.textAlign = "center";
    for (let i = 0; i < 8; i++) {
      const n = 76 + i * 88;
      c.fillText("ABCDEFGH"[i], n, 762);
      c.fillText(String(8 - i), 12, n + 7);
      for (let j = 0; j < 8; j++) {
        const dark = !!((i + j) % 2);
        veneer(
          32 + i * 88,
          32 + j * 88,
          88,
          dark
            ? ["#75422a", "#64351f", "#6e402b"][Math.floor(random() * 3)]
            : ["#ebcc99", "#dabb8b", "#e2c197"][Math.floor(random() * 3)],
          dark,
        );
      }
    }
    c.fillStyle = "#351707cc";
    c.fillRect(0, 382, 768, 4);
    c.fillStyle = "#ffe4a969";
    c.fillRect(0, 386, 768, 2);
  });
  const varnish = face(board, checks, 29.5, 29.5, 0, 15, 0.73);
  varnish.name = "chess-face";
  varnish.userData.gridWidth = (29.5 * (8 * 88)) / 768;
  varnish.material.roughness = 0.42;
  varnish.material.bumpMap = checks;
  varnish.material.bumpScale = 0.014;
  for (const x of [-9, 9]) {
    const clasp = block(board, "#bf9252", 2.4, 0.4, 1.3, x, 30, 0);
    clasp.material.metalness = 0.74;
    clasp.material.roughness = 0.34;
  }
  row.add(pieceBag());
  return row;
}

// The drawstring gathers a loose linen pouch around the packed pieces.
function pieceBag() {
  const bag = new T.Group();
  bag.name = "chess";
  bag.scale.setScalar(0.8);
  bag.position.set(38, 0, -3);
  bag.rotation.x = -0.26;
  bag.rotation.z = -0.09;
  const cloth = new T.MeshStandardMaterial({
    color: "#bc9166",
    roughness: 0.96,
    side: T.DoubleSide,
  });
  const profile = [
    [0, 0],
    [4.4, 0],
    [5.3, 0.5],
    [5.85, 2],
    [6.1, 5],
    [5.4, 9],
    [4.1, 12],
    [2.25, 14],
    [2.15, 15],
    [3.5, 16.3],
    [4.1, 18],
    [3.5, 17.6],
    [1.5, 15],
    [0, 14],
  ];
  const fabric = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    96,
  );
  const p = fabric.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i),
      a = Math.atan2(z, x);
    const fold =
      0.07 * Math.sin(a * 7 + y * 0.19) + 0.05 * Math.cos(a * 11 - y * 0.22);
    p.setXYZ(
      i,
      x * (1 + fold),
      y + Math.max(0, y - 15) * 0.22 * Math.sin(5 * a),
      z * (1 + fold) * 0.81,
    );
  }
  fabric.computeVertexNormals();
  bag.add(new T.Mesh(fabric, cloth));
  const twine = new T.MeshStandardMaterial({ color: "#493025" });
  for (const h of [14.2, 14.65]) {
    const tie = new T.Mesh(new T.TorusGeometry(2.42, 0.22, 8, 36), twine);
    tie.rotation.x = Math.PI / 2;
    tie.position.y = h;
    bag.add(tie);
  }
  for (const x of [-1, 1]) {
    const curve = new T.CatmullRomCurve3(
      [
        [0, 14.5, 2.3],
        [x * 1.6, 14, 3],
        [x * 2.6, 10, 4.2],
        [x * 2.25, 7 + x, 5.6],
      ].map((v) => new T.Vector3(...v)),
    );
    bag.add(new T.Mesh(new T.TubeGeometry(curve, 22, 0.14, 6, false), twine));
    const knot = new T.Mesh(new T.SphereGeometry(0.38, 10, 8), twine);
    knot.position.copy(curve.getPoint(1));
    bag.add(knot);
  }
  return bag;
}
