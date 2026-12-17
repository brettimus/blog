import { film } from "./film";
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
  // Paint the first pose before the synchronous scene and texture work.
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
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
  const [{ scene: model }, art, photo, medium, wallAO, haas, contacts] =
    await Promise.all([
      new GLTFLoader().loadAsync("/shelf/pi.glb"),
      new T.ImageLoader().loadAsync("/shelf/games.jpg"),
      new T.TextureLoader().loadAsync("/shelf/forest.jpg"),
      pentax(),
      new T.ImageLoader().loadAsync("/shelf/ao.png"),
      new T.TextureLoader().loadAsync("/shelf/haas.jpg"),
      Promise.all(
        [0, 40, 80].map((h) =>
          new T.TextureLoader().loadAsync(`/shelf/contact-${h}.png`),
        ),
      ),
    ]);
  finishWood(model, contacts);
  scene.add(model);
  function place(group: T.Group, x: number, y: number, z: number) {
    group.position.set(x, y, z);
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
  place(film("Portra", 0.25), -11.1, 0, 27);
  place(film("Gold", 0.64, true), -15.55, 0, 30);
  place(film("CineStill", -0.22), 10.6, 0, 24);
  place(loon(), 21.5, 0, 25).rotation.y = 0.37;
  place(bamboo(), 38, 0, 16);
  const printFrame = place(frame(photo), 14.4, 0, 9);
  printFrame.rotation.y = -0.08;
  scene.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent)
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
    const minutes = now.getHours() * 60 + now.getMinutes();
    panel.style.setProperty(
      "--local-position",
      String(minutes / Number(slider.max)),
    );
    if (local) slider.valueAsNumber = minutes;
    const m = slider.valueAsNumber,
      h = m / 60;
    on = override ?? (h < 6.5 || h >= 18.5);
    renderer.shadowMap.needsUpdate = true;
    const day = illuminate(h, on);
    scene.environmentIntensity = 0.085 + day * 0.245;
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
    time.textContent = label;
    time.setAttribute(
      "aria-label",
      `Adjust time, ${label}${local ? ", local time" : ""}`,
    );
    slider.setAttribute("aria-valuetext", label);
    el("reset").hidden = local;
    schedule();
  }
  const clock = el("clock");
  function expand(open: boolean) {
    panel.hidden = !open;
    time.setAttribute("aria-expanded", String(open));
  }
  time.onclick = () => {
    expand(!!panel.hidden);
    if (!panel.hidden) slider.focus({ preventScroll: true });
  };
  clock.onkeydown = (event) => {
    if (event.key === "Escape") {
      expand(false);
      time.focus();
    }
  };
  document.addEventListener("pointerdown", (event) => {
    if (!clock.contains(event.target as Node)) expand(false);
  });
  clock.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !clock.contains(event.relatedTarget as Node))
      expand(false);
  });
  slider.oninput = () => {
    local = false;
    override = undefined;
    update();
  };
  el("reset").onclick = () => {
    slider.focus({ preventScroll: true });
    local = true;
    override = undefined;
    update();
  };
  const toggle = () => {
    override = !on;
    update();
  };
  setInterval(() => {
    if (!document.hidden) update();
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
        : ray.intersectObject(printFrame).length
          ? printFrame
          : undefined;
    active = hit;
    canvas.style.cursor = hit ? "pointer" : "";
    const hint = el("hint");
    hint.hidden = !book;
    hint.textContent =
      book && hit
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
    else if (active === printFrame)
      document.querySelector<HTMLAnchorElement>("#photography a")?.click();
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
  // Finish the first brow wipe only. Slow loads already played it.
  const brace = room.querySelector(".drawings")?.getAnimations()[0];
  const duration = brace?.effect?.getComputedTiming().duration;
  if (brace && typeof duration === "number" && !reduced.matches) {
    const remaining = duration * 0.9 - Number(brace.currentTime);
    if (remaining > 0)
      await new Promise((resolve) => setTimeout(resolve, remaining));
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
