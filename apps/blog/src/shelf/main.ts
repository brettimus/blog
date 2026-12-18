import { rolleicord } from "./rolleicord";
import { boardView } from "./board-view";
import { explore } from "./explore";
import type { Marker } from "./atlas";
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
const nextFrame = () => new Promise<number>(requestAnimationFrame);

function preview() {
  document.documentElement.dataset.shelfPreview = "";
  room.classList.remove("ready");
  el("clock").hidden = true;
  el("hint").hidden = true;
}

function failed(error: unknown) {
  preview();
  console.error(error);
}

// The fence protects the reveal animation. It must never hold up a healthy
// canvas indefinitely when a driver keeps reporting TIMEOUT_EXPIRED.
async function waitForFrame(gl: WebGL2RenderingContext) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return;
  try {
    gl.flush();
    const until = performance.now() + 1200;
    while (performance.now() < until) {
      const result = gl.clientWaitSync(fence, 0, 0);
      if (result === gl.WAIT_FAILED) throw new Error("Shelf frame failed");
      if (result !== gl.TIMEOUT_EXPIRED) return;
      await nextFrame();
    }
  } finally {
    gl.deleteSync(fence);
  }
}

async function start() {
  const menu = explore();
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) return preview();
  let generation = 0;
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    generation++;
    preview();
  });

  // Request the whole shelf before building any GPU resources.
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
  await nextFrame();
  await finishWood(model, contacts);
  // Give the browser time for input and scrolling between groups of props.
  await nextFrame();
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 120, 600);
  scene.background = new T.Color("#ead7b9");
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
    await books(links.map((a) => a.querySelector(".post-title")!.textContent!)),
    -8,
    40,
    17,
  );

  row.scale.x = 0.8;
  await nextFrame();
  const top = place(await games(art), 0, 80, 18);

  await nextFrame();
  medium.scale.setScalar(1.02);
  place(medium, 37.5, 40, 22).rotation.y = -0.21;
  place(pothos(), -41, 40, 25);
  place(plant(), -19, 0, 14);
  const rollei = place(rolleicord(), 20.25, 40, 22);
  rollei.rotation.y = 0.08;
  const mushroom = place(lamp(), -39, 0, 18);
  place(haasBook(haas), -6, 0, 6).rotation.y = 0.08;
  await nextFrame();
  const m6 = leica();
  // Match the M6 body width (13.86 cm), keeping the lens circular.
  m6.scale.setScalar(13.86 / 15.8);
  place(m6, 0, 0, 26).rotation.y = -0.075;
  const portra = place(film("Portra", 0.25), -11.1, 0, 27);
  const gold = place(film("Gold", 0.64, true), -15.55, 0, 30);
  const cinestill = place(film("CineStill", -0.22), 10.6, 0, 24);
  place(loon(), 21.5, 0, 25).rotation.y = 0.37;
  place(bamboo(), 38, 0, 16);
  const printFrame = place(frame(photo), 14.4, 0, 9);
  printFrame.rotation.y = -0.08;
  scene.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent)
      o.castShadow = o.receiveShadow = true;
  });
  const illuminate = await lighting(scene, wallAO);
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
  // The Mac uses the perspective camera. Chess uses a fixed projection.
  // Stop drawing while the live panel obscures the scene.
  const axis = new T.Vector3(0, 43, 15);
  const rest = axis.clone();
  let visibleZoom = 1;
  let resized = true;
  let approach:
    | {
        start: number;
        duration: number;
        from: T.Vector3;
        to: T.Vector3;
        zoom: number;
        dest: number;
        done: () => void;
      }
    | undefined;
  const face = top.getObjectByName("chess-face")!;
  let renderer: T.WebGLRenderer;
  let live = false;
  document.addEventListener("boots:exit", schedule);
  function travel(to: T.Vector3, dest: number, duration: number) {
    return new Promise<void>((resolve) => {
      approach?.done();
      approach = {
        start: performance.now(),
        duration,
        from: axis.clone(),
        to,
        zoom: visibleZoom,
        dest,
        done: resolve,
      };
      schedule();
    });
  }
  function focus(activity?: "terminal") {
    if (!live) return Promise.resolve();
    if (!activity) return travel(rest, 1, 440);
    active = undefined;
    const zoom = Math.min(
      5.2,
      (2 * Math.tan((camera.fov * Math.PI) / 360) * 309) /
        (25 * Math.max(1, 1 / camera.aspect)),
    );
    return travel(new T.Vector3(-37, 94, 26), zoom, 440);
  }
  let previous = 0;
  function draw(now: number) {
    const ease = reduced.matches
      ? 1
      : 1 - Math.exp(-Math.min(now - previous, 40) / 60);
    previous = now;
    request = 0;
    // Keep the original frame behind the chess close-up.
    if (live && room.hasAttribute("data-playing")) return;
    let moving = false;
    for (const { o, z } of interactive) {
      const dest = z + (active === o ? 6 : 0);
      if (o.position.z === dest) continue;
      renderer.shadowMap.needsUpdate = true;
      o.position.z = T.MathUtils.lerp(o.position.z, dest, ease);
      if (Math.abs(o.position.z - dest) > 0.02) moving = true;
      else o.position.z = dest;
    }
    let redraw = true;
    if (approach) {
      const t = reduced.matches
        ? 1
        : T.MathUtils.clamp((now - approach.start) / approach.duration, 0, 1);
      const fitting =
        approach.from.equals(rest) &&
        approach.to === rest &&
        approach.zoom <= 1;
      const mix = fitting ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t);
      // Interpolate inverse magnification so the point of interest travels
      // directly to the centre without first swinging towards the edge.
      const weight =
        (mix * approach.zoom) /
        ((1 - mix) * approach.dest + mix * approach.zoom);
      axis.lerpVectors(approach.from, approach.to, mix);
      visibleZoom = T.MathUtils.lerp(approach.zoom, approach.dest, weight);
      // On a compact screen, render the widest view once and animate its
      // crop. The canvas always covers the wall. A reversal starts at the
      // current visible scale, even before the first animation finishes.
      const zoom =
        fitting && t < 1 ? Math.min(approach.zoom, approach.dest) : visibleZoom;
      canvas.style.scale =
        zoom === visibleZoom ? "" : String(visibleZoom / zoom);
      redraw =
        !fitting ||
        resized ||
        renderer.shadowMap.needsUpdate ||
        camera.zoom !== zoom;
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
      if (approach.dest > 1 && t >= 0.68) approach.done();
      if (t === 1) {
        approach.done();
        approach = undefined;
      } else moving = true;
    }
    if (redraw) {
      camera.position.set(axis.x, axis.y + 1, 335);
      camera.lookAt(axis);
      renderer.render(scene, camera);
      resized = false;
    }
    if (active && !hint.hidden) positionHint();
    if (moving) schedule();
  }
  function schedule() {
    if (live && !request) request = requestAnimationFrame(draw);
  }

  // Measure from the normal shelf view, even if the visitor rotates the
  // screen during a close-up. This camera only projects the ten markers.
  const overview = camera.clone();
  overview.position.set(rest.x, rest.y + 1, 335);
  overview.lookAt(rest);
  overview.updateMatrixWorld();
  let width = 0,
    height = 0;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    width = w;
    height = h;
    renderer.setDrawingBufferSize(w, h, Math.min(2, devicePixelRatio));
    camera.aspect = w / h;
    camera.fov =
      (2 * Math.atan(Math.max(80, 59 / camera.aspect) / 300) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    overview.aspect = camera.aspect;
    overview.fov = camera.fov;
    overview.updateProjectionMatrix();
    menu.map.layout(w, h);
    resized = true;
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
  function refreshClock() {
    if (live && !document.hidden) update();
  }
  // A single nearest-hit test prevents a camera or cartridge opening the
  // picture behind it. The three rolls get a small touch margin.
  const actions = new Map<T.Object3D, string>([
    [medium, "pentax"],
    [m6, "leica"],
    [rollei, "rollei"],
    [printFrame, "bridge"],
    [mushroom, "lamp"],
    [portra, "portra"],
    [gold, "gold"],
    [cinestill, "cinestill"],
  ]);
  for (const object of top.children)
    if (
      object.name === "trio" ||
      object.name === "terminal" ||
      object.name === "chess"
    )
      actions.set(object, object.name);
  const labels: Record<string, string> = {
    terminal: "Open terminal",
    trio: "Play Trio",
    chess: "Play chess",
    pentax: "Pentax 67",
    leica: "M6",
    rollei: "Rolleicord",
    portra: "Portra 800",
    gold: "Kodak Gold",
    cinestill: "CineStill 800T",
    bridge: "Monachil",
  };
  top.updateMatrixWorld(true);
  const regions = Array.from(actions, ([object, action]) => {
    const box = new T.Box3().setFromObject(object, true);
    if (object === portra || object === cinestill || object === gold)
      box.expandByScalar(0.55);
    return { box, object, action };
  });
  const point = new T.Vector3();
  // Use lens and screen centres rather than the centre of each prop's box.
  const markers: Record<Marker, T.Vector3> = {
    terminal: top
      .getObjectByName("terminal")!
      .localToWorld(new T.Vector3(0, 14, 8.5)),
    trio: top.getObjectByName("trio")!.localToWorld(new T.Vector3(0, 2, 5.4)),
    chess: face.getWorldPosition(new T.Vector3()),
    rollei: rollei.localToWorld(new T.Vector3(0, 9.52, 5)),
    pentax: medium.localToWorld(new T.Vector3(-1.58, 4.7, 8.87)),
    leica: m6.localToWorld(new T.Vector3(-0.36, 3.35, 1.95)),
    portra: portra.localToWorld(new T.Vector3(0, 2.1, 1.2)),
    gold: gold.localToWorld(new T.Vector3(-1.27, 0, 1.2)),
    cinestill: cinestill.localToWorld(new T.Vector3(0, 2.1, 1.2)),
    bridge: new T.Box3().setFromObject(printFrame).getCenter(new T.Vector3()),
  };
  const hint = el("hint"),
    anchor = new T.Vector3();
  function positionHint() {
    point.copy(anchor).project(camera);
    hint.style.left = (point.x + 1) * 50 + "%";
    hint.style.top = (1 - point.y) * 50 + "%";
  }
  // Hover labels are DOM elements. Only a book moves the geometry.
  function setHover(next?: T.Object3D) {
    if (active === next) return;
    if (interactive.some(({ o }) => o === active || o === next)) schedule();
    active = next;
  }
  function pick(e: MouseEvent) {
    const last = active;
    if (menu.busy || approach) return;
    const r = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    const book = ray.intersectObjects(targets, false)[0];
    let distance = book?.distance ?? Infinity;
    let hit: T.Object3D | undefined = book
      ? interactive[targets.indexOf(book.object as (typeof targets)[number])].o
      : undefined;
    for (const { box, object } of regions) {
      if (!ray.ray.intersectBox(box, point)) continue;
      const d = point.distanceTo(ray.ray.origin);
      if (d < distance) {
        hit = object;
        distance = d;
      }
    }
    setHover(hit);
    if (last === active && (!active || !hint.hidden)) return;
    canvas.style.cursor = active ? "pointer" : "";
    const action = active && actions.get(active);
    if (action === "chess") menu.warmChess();
    if (active) {
      const box =
        regions.find((r) => r.object === active)?.box ??
        new T.Box3().setFromObject(active);
      box.getCenter(anchor);
      anchor.y = box.max.y;
      anchor.z = box.max.z;
      positionHint();
    }
    hint.textContent = action
      ? labels[action] || ""
      : active
        ? links[active.userData.postIndex].querySelector(".post-title")!
            .textContent
        : "";
    hint.hidden =
      !hint.textContent ||
      (e instanceof PointerEvent && e.pointerType === "touch");
    if (!hint.hidden && !reduced.matches) {
      hint.getAnimations().forEach((a) => a.cancel());
      hint.animate(
        [
          { opacity: 0, transform: "translate(-50%, -84%) scale(.78)" },
          {
            opacity: 1,
            transform: "translate(-50%, calc(-100% - 11px)) scale(1.09)",
            offset: 0.57,
          },
          {
            opacity: 1,
            transform: "translate(-50%, calc(-100% - 8px)) scale(1)",
          },
        ],
        { duration: 215, easing: "ease-out" },
      );
    }
  }
  canvas.onpointermove = (event) => {
    // A swipe is for scrolling. Taps still use the click handler below.
    if (event.pointerType !== "touch") pick(event);
  };
  canvas.onpointerleave = () => {
    setHover();
    canvas.style.cursor = "";
    hint.hidden = true;
  };
  canvas.onclick = (e) => {
    if (menu.busy || approach) return;
    pick(e);
    if (!active) return;
    const action = actions.get(active);
    if (action === "lamp") toggle();
    else if (action) void menu.launch(action);
    else links[active.userData.postIndex].click();
  };
  const observer = new ResizeObserver(() => {
    if (
      live &&
      (canvas.clientWidth !== width || canvas.clientHeight !== height)
    )
      resize();
  });
  const reveal = async () => {
    // Let Three rebuild its own GL state before creating new render targets.
    const current = generation;
    await nextFrame();
    if (current !== generation || context.isContextLost()) return;
    renderer ??= new T.WebGLRenderer({ canvas, context });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.type = T.PCFShadowMap;
    const env = new T.PMREMGenerator(renderer);
    const studio = new RoomEnvironment();
    scene.environment = env.fromScene(studio).texture;
    studio.dispose();
    env.dispose();
    await nextFrame();
    if (current !== generation) return;
    resize();
    update();

    // Compile all lit materials together. No resize or clock callback may
    // enter renderer.render() before compilation has finished.
    await renderer.compileAsync(scene, camera);
    const now = await nextFrame();
    if (current !== generation || context.isContextLost()) return;
    // Keep this first draw inside the startup error handler.
    draw(now);
    await waitForFrame(context);

    const brace = room.querySelector(".drawings")?.getAnimations()[0];
    const duration = brace?.effect?.getComputedTiming().duration;
    if (
      brace &&
      typeof duration === "number" &&
      !reduced.matches &&
      !document.documentElement.hasAttribute("data-shelf-preview")
    ) {
      const remaining = duration * 0.9 - Number(brace.currentTime);
      if (remaining > 0)
        await new Promise((resolve) => setTimeout(resolve, remaining));
    }
    await nextFrame();
    if (current !== generation || context.isContextLost()) return;
    menu.setBoard(() => {
      active = undefined;
      return boardView(renderer, scene, camera, face);
    });
    menu.setFocus(focus);
    menu.map.connect(
      (id) => markers[id].clone().project(overview),
      (zoom) => travel(rest, zoom, 180),
    );
    menu.map.layout(canvas.clientWidth, canvas.clientHeight);
    observer.observe(canvas);
    live = true;
    room.classList.add("ready");
    el("clock").hidden = false;
    if (approach) schedule(); // Explore can already be open on the preview.
  };
  canvas.addEventListener("webglcontextlost", () => {
    live = false;
    observer.disconnect();
    cancelAnimationFrame(request);
    request = 0;
    approach?.done();
    approach = undefined;
    axis.copy(rest);
    camera.zoom = visibleZoom = 1;
    canvas.style.scale = "";
    active = undefined;
    expand(false);
    menu.setBoard(undefined);
    menu.map.disconnect();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    void reveal().catch(failed);
  });
  document.addEventListener("visibilitychange", refreshClock);
  setInterval(refreshClock, 60000);
  await reveal();
}
start().catch(failed);
