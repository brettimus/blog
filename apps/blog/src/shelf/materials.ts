import * as T from "three";

// Periodic, seeded noise keeps the grain fixed between visits. Both grid
// dimensions must be powers of two so that the last cell wraps to the first.
function field(cols: number, rows: number, seed: number) {
  const values = new Float32Array(cols * rows);
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    values[i] = seed / 2147483648;
  }
  return (u: number, v: number) => {
    const x = u * cols,
      y = v * rows,
      i = Math.floor(x),
      j = Math.floor(y);
    const a = i & (cols - 1),
      b = (i + 1) & (cols - 1);
    const c = (j & (rows - 1)) * cols,
      d = ((j + 1) & (rows - 1)) * cols;
    const fx = x - i,
      fy = y - j;
    const s = fx * fx * (3 - 2 * fx),
      t = fy * fy * (3 - 2 * fy);
    return (
      (values[a + c] * (1 - s) + values[b + c] * s) * (1 - t) +
      (values[a + d] * (1 - s) + values[b + d] * s) * t
    );
  };
}

function tile(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4);
  const map = new T.DataTexture(new Uint8Array(data.buffer), width, height);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return { map, data };
}

// Let the browser paint the loader and handle input between batches. Check
// time once per row so faster devices can finish in fewer frames.
async function textureRows(height: number, paint: (y: number) => void) {
  let deadline = performance.now() + 14;
  for (let y = 0; y < height; y++) {
    if (performance.now() >= deadline) {
      await new Promise(requestAnimationFrame);
      deadline = performance.now() + 14;
    }
    paint(y);
  }
}

async function mahogany() {
  const width = 1024,
    height = 512;
  const color = tile(width, height),
    finish = tile(width, height);
  color.map.colorSpace = T.SRGBColorSpace;
  const curl = field(4, 4, 91),
    drift = field(8, 16, 92),
    ribbon = field(4, 32, 93);
  const fibre = field(32, 256, 94),
    pores = field(256, 512, 95),
    dust = field(1024, 512, 96);
  await textureRows(height, (y) => {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const u = x / width,
        v = y / height;
      const bend = curl(u, v);
      const t = v + 0.021 * bend + 0.004 * drift(u, v);
      // Alternating ribbons in quarter-sawn mahogany follow the curl.
      const figure = Math.sin(2 * Math.PI * (t * 13 + 0.38 * bend));
      const bands = ribbon(u, t);
      const grain = fibre(u, t);
      const pits = Math.max(0, pores(u, t) - 0.42) * 1.8;
      const fleck = dust(u, v);
      const shade =
        9 * figure +
        19 * bands +
        13 * grain +
        6 * drift(u, t) -
        32 * pits +
        5 * fleck;
      color.data[i] = 135 + shade;
      color.data[i + 1] = 60 + shade * 0.73;
      color.data[i + 2] = 36 + shade * 0.45;
      color.data[i + 3] = 255;
      // Three samples red for relief and green for roughness.
      finish.data[i] = 155 + grain * 23 + fleck * 9 - pits * 114;
      finish.data[i + 1] =
        91 - figure * 10 + bands * 12 + grain * 8 + pits * 49;
      finish.data[i + 3] = 255;
    }
  });
  return new T.MeshStandardMaterial({
    map: color.map,
    bumpMap: finish.map,
    bumpScale: 0.035,
    roughnessMap: finish.map,
  });
}

export async function finishWood(model: T.Group, contacts: T.Texture[]) {
  const varnish = await mahogany();
  model.updateMatrixWorld(true);
  let index = 0;
  model.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    const geometry: T.BufferGeometry = object.geometry;
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new T.Vector3());
    const p = geometry.getAttribute("position");
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
    // In the Blender export planks run along X, uprights Y, corbels Z.
    // Use a continuous diagonal cut across the short axes for rolled edges.
    const plank = size.x > size.y && size.x > size.z;
    const rail = size.y > size.z;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const length = plank ? x : rail ? y : z;
      const cross = plank ? z + y : rail ? x + z : y + x;
      uv.setXY(i, length / 110 + 0.381 * index, cross / 55 + 0.217 * index);
    }
    geometry.setAttribute("uv", uv);
    object.material = varnish;
    if (plank) {
      // Project each Blender pass onto the top. Do not wrap the shadow
      // over the bullnose or apply it to the underside.
      const point = new T.Vector3();
      const contactUV = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
      const level = Math.round(object.getWorldPosition(point).y / 40);
      for (let i = 0; i < p.count; i++) {
        point.fromBufferAttribute(p, i).applyMatrix4(object.matrixWorld);
        if (point.y >= level * 40 - 0.15)
          contactUV.setXY(i, point.x / 100 + 0.5, (35 - point.z) / 34);
        else contactUV.setXY(i, point.x / 100 + 0.5, 0);
      }
      geometry.setAttribute("uv1", contactUV);
      const board = varnish.clone();
      board.aoMap = contacts[level];
      board.aoMap.channel = 1;
      board.aoMapIntensity = 0.88;
      object.material = board;
    }
    index++;
  });
}

export async function finishPlaster(material: T.MeshStandardMaterial) {
  const n = 512,
    surface = tile(n, n);
  const plaster = field(32, 32, 311),
    sand = field(256, 256, 312),
    grit = field(n, n, 313);
  await textureRows(n, (y) => {
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n,
        i = (y * n + x) * 4;
      const patch = plaster(u, v),
        grain = sand(u, v),
        speck = grit(u, v);
      surface.data[i] = 128 + 34 * patch + 44 * grain + 36 * speck;
      surface.data[i + 1] = 231 + patch * 11 + grain * 9;
      surface.data[i + 3] = 255;
    }
  });
  surface.map.repeat.set(10, 10);
  material.bumpMap = material.roughnessMap = surface.map;
  material.bumpScale = 0.046;
  material.needsUpdate = true;
}
