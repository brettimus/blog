import { finishWood } from "./materials";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { books, games } from "./books";
import { pentax, leica } from "./cameras";
import { bamboo, pothos, plant, lamp, loon, frame, haasBook } from "./decor";
import { lighting } from "./light";

const el = (id: string) => document.getElementById(id)!;
const room = el("room"),
  canvas = room.querySelector("canvas")!;
async function start() {
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) {
    delete document.documentElement.dataset.shelf;
    return;
  }
  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  // Pointer parallax changes only the view, so reuse the light's depth map.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 120, 600);
  scene.background = new T.Color("#ead7b9");
  const env = new T.PMREMGenerator(renderer);
  scene.environment = env.fromScene(new RoomEnvironment()).texture;
  env.dispose();
  const [{ scene: model }, art, photo, medium, wallAO, haas] =
    await Promise.all([
      new GLTFLoader().loadAsync("/shelf/pi.glb"),
      new T.ImageLoader().loadAsync("/shelf/games.jpg"),
      new T.TextureLoader().loadAsync("/shelf/forest.jpg"),
      pentax(),
      new T.ImageLoader().loadAsync("/shelf/ao.png"),
      new T.TextureLoader().loadAsync("/shelf/haas.jpg"),
    ]);
  finishWood(model);
  scene.add(model);
  const ao = document.createElement("canvas");
  ao.width = ao.height = 128;
  const ctx = ao.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
  grad.addColorStop(0, "#190500df");
  grad.addColorStop(1, "#19050000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(ao),
    transparent: true,
    depthWrite: false,
  });
  function place(group: T.Group, x: number, y: number, z: number) {
    group.position.set(x, y, z);
    const size = new T.Box3().setFromObject(group).getSize(new T.Vector3());
    const patch = new T.Mesh(
      new T.PlaneGeometry(
        Math.min(100 - 2 * Math.abs(x), size.x * 1.35),
        Math.min(2 * (35 - z), size.z * 1.6),
      ),
      shadow,
    );
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, y + 0.04, z);
    scene.add(patch);
    scene.add(group);
    return group;
  }
  const links = Array.from(
    document.querySelectorAll<HTMLAnchorElement>(".post-link"),
  );
  const row = place(
    books(links.map((a) => a.querySelector(".post-title")!.textContent!)),
    -3.6,
    40,
    17,
  );

  row.scale.x = 0.89;
  place(games(art), 0, 80, 18);

  medium.scale.setScalar(1.11);
  place(medium, 35.6, 40, 22).rotation.y = -0.21;
  place(pothos(), -38, 40, 25);
  place(plant(), -19, 0, 14);
  const mushroom = place(lamp(), -39, 0, 18);
  place(haasBook(haas), -6, 0, 6).rotation.y = 0.08;
  const m6 = leica();
  // Match the M6 body width (13.86 cm), keeping the lens circular.
  m6.scale.setScalar(13.86 / 15.8);
  place(m6, 0, 0, 26).rotation.y = -0.075;
  place(loon(), 21.5, 0, 25).rotation.y = 0.37;
  place(bamboo(), 38, 0, 16);
  place(frame(photo), 14.4, 0, 9).rotation.y = -0.08;
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.material !== shadow && !o.material.transparent)
      o.castShadow = o.receiveShadow = true;
  });
  const illuminate = lighting(scene, wallAO);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const interactive = row.children
    .filter((o) => o.userData.postIndex !== undefined)
    .map((o) => ({ o, z: o.position.z }));
  // Keep the hit areas at rest so an extending spine cannot steal its neighbour’s hover.
  const targets = interactive.map(({ o }) => {
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial());
    const bounds = new T.Box3().setFromObject(o);
    bounds.getCenter(mesh.position);
    bounds.getSize(mesh.scale);
    mesh.updateMatrixWorld();
    return mesh;
  });
  const pointer = new T.Vector2(),
    ray = new T.Raycaster();
  let active: T.Object3D | undefined,
    request = 0;
  let previous = 0;
  function draw(now: number) {
    const ease = reduced.matches
      ? 1
      : 1 - Math.exp(-Math.min(now - previous, 40) / 60);
    previous = now;
    request = 0;
    let moving = false;
    for (const { o, z } of interactive) {
      const dest = z + (active === o ? 6 : 0);
      if (o.position.z === dest) continue;
      renderer.shadowMap.needsUpdate = true;
      o.position.z = T.MathUtils.lerp(o.position.z, dest, ease);
      if (Math.abs(o.position.z - dest) > 0.02) moving = true;
      else o.position.z = dest;
    }
    const px = camera.position.x,
      py = camera.position.y;
    camera.position.set(
      reduced.matches ? 0 : pointer.x * 3,
      44 + (reduced.matches ? 0 : pointer.y * 2),
      335,
    );
    if (!reduced.matches && camera.matrixWorld.elements[14]) {
      camera.position.x = T.MathUtils.lerp(px, camera.position.x, ease);
      camera.position.y = T.MathUtils.lerp(py, camera.position.y, ease);
      moving ||=
        Math.abs(px - camera.position.x) + Math.abs(py - camera.position.y) >
        0.005;
    }
    camera.lookAt(0, 43, 15);
    renderer.render(scene, camera);
    if (moving) schedule();
  }
  function schedule() {
    if (!request) request = requestAnimationFrame(draw);
  }

  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov =
      (2 * Math.atan(Math.max(80, 59 / camera.aspect) / 300) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    schedule();
  }
  const slider = room.querySelector("input")!,
    time = el("time"),
    panel = el("panel");
  let local = true,
    override: boolean | undefined,
    on = false;
  function update() {
    const now = new Date();
    if (local) slider.value = String(now.getHours() * 60 + now.getMinutes());
    const m = slider.valueAsNumber,
      h = m / 60;
    on = override ?? (h < 6.5 || h >= 18.5);
    renderer.shadowMap.needsUpdate = true;
    const day = illuminate(h, on);
    scene.environmentIntensity = 0.07 + day * 0.26;
    const root = document.documentElement;
    root.style.setProperty("--daylight", String(day));
    root.dataset.shelf = day < 0.4 ? "night" : "day";
    root.style.setProperty(
      "--afternoon",
      String(Math.max(0, Math.min(1, (h - 11) / 6))),
    );
    room.style.color = day < 0.32 ? "#fff7e8" : "#27190f";
    const label = [Math.floor(h), m % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
    time.textContent =
      (day > 0.5 ? "☀ " : "☾ ") + label + (local ? " · local" : "");
    slider.setAttribute("aria-valuetext", label);
    el("light").textContent = on ? "lamp off" : "lamp on";
    schedule();
  }
  time.onclick = () => {
    panel.hidden = !panel.hidden;
    time.setAttribute("aria-expanded", String(!panel.hidden));
  };
  slider.oninput = () => {
    local = false;
    override = undefined;
    update();
  };
  el("reset").onclick = () => {
    local = true;
    override = undefined;
    update();
  };
  const toggle = () => {
    override = !on;
    update();
  };
  el("light").onclick = toggle;
  setInterval(() => {
    if (local && !document.hidden) update();
  }, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) update();
  });
  function pick(e: MouseEvent) {
    const r = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    const book = ray.intersectObjects(targets, false)[0]?.object;
    const hit = book
      ? interactive[targets.findIndex((target) => target === book)].o
      : ray.intersectObject(mushroom).length
        ? mushroom
        : undefined;
    active = hit;
    canvas.style.cursor = hit ? "pointer" : "";
    el("hint").hidden = !hit;
    el("hint").textContent =
      hit === mushroom
        ? "Switch lamp"
        : hit
          ? links[hit.userData.postIndex].querySelector(".post-title")!
              .textContent
          : "";
    schedule();
  }
  canvas.onpointermove = pick;
  canvas.onpointerleave = () => {
    active = undefined;
    pointer.set(0, 0);
    el("hint").hidden = true;
    schedule();
  };
  canvas.onclick = (e) => {
    pick(e);
    if (active === mushroom) toggle();
    else if (active) links[active.userData.postIndex].click();
  };

  new ResizeObserver(resize).observe(canvas);
  resize();
  update();
  // Wait for the GPU as well as the draw call. A slow first frame can
  // otherwise consume the entire CSS transition before it reaches the screen.
  await new Promise(requestAnimationFrame);
  const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (fence) {
    context.flush();
    while (context.clientWaitSync(fence, 0, 0) === context.TIMEOUT_EXPIRED)
      await new Promise(requestAnimationFrame);
    context.deleteSync(fence);
  }
  requestAnimationFrame(() => {
    room.classList.add("ready");
    el("clock").hidden = false;
  });
}
start().catch((error) => {
  delete document.documentElement.dataset.shelf;
  console.error(error);
});
