import { finishPlaster } from "./materials";
import * as T from "three";
export function lighting(scene: T.Scene, wallAO: HTMLImageElement) {
  const sun = new T.DirectionalLight(),
    sky = new T.HemisphereLight(0xfffaff, 0xe9c9b0),
    bulb = new T.PointLight(0xffa34a, 0, 85),
    fill = new T.PointLight(0xff9951, 3500, 230);
  sun.target.position.set(0, 42, 0);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -105,
    right: 105,
    top: 105,
    bottom: -105,
    near: 1,
    far: 420,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 19;
  sun.shadow.normalBias = 0.09;
  sun.shadow.bias = -0.00015;
  bulb.position.set(-38, 14, 28);
  fill.position.set(85, 62, 70);
  const surface = document.createElement("canvas");
  surface.width = surface.height = 1024;
  const ctx = surface.getContext("2d")!;
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  const wall = new T.Mesh(
    new T.PlaneGeometry(600, 600),
    new T.MeshStandardMaterial({ map }),
  );
  finishPlaster(wall.material);
  wall.position.y = 43;
  wall.receiveShadow = true;
  scene.add(wall, sun, sun.target, sky, bulb, fill);
  // A fine wire pinned at five points, with three bulbs per span.
  const led = new T.MeshBasicMaterial({ color: 0xffe6ac });
  const wire = new T.MeshStandardMaterial({ color: 0x694727 });
  const glass = new T.SphereGeometry(0.31, 10, 8);
  const lights: T.SpotLight[] = [];
  const halo = document.createElement("canvas");
  halo.width = halo.height = 64;
  const glow = halo.getContext("2d")!;
  const grad = glow.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, "#ffda79eb");
  grad.addColorStop(0.24, "#ffab4260");
  grad.addColorStop(1, "#ff841200");
  glow.fillStyle = grad;
  glow.fillRect(0, 0, 64, 64);
  const bloom = new T.SpriteMaterial({
    map: new T.CanvasTexture(halo),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  for (const height of [0, 40]) {
    const points = [];
    for (let i = 0; i <= 48; i++) {
      const sag =
        (1.65 + 0.48 * Math.cos(Math.floor(i / 12) + height)) *
        Math.abs(Math.sin((Math.PI * i) / 12));
      const p = new T.Vector3(
        (i - 24) * 1.8,
        height - 2.1 - sag,
        33 + 0.3 * Math.sin(i),
      );
      points.push(p);
      if (i % 4 !== 2) continue;
      const bulb = new T.Mesh(glass, led);
      bulb.position.copy(p);
      bulb.position.y -= 0.24;
      const haze = new T.Sprite(bloom);
      haze.scale.setScalar(4.2);
      haze.position.z = 0.36;
      bulb.add(haze);
      scene.add(bulb);
    }
    scene.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 96, 0.055, 5, false),
        wire,
      ),
    );
    for (const x of [-24, 0, 24]) {
      const light = new T.SpotLight(0xffc079, 0, 43, 1.24, 0.86);
      light.position.set(x, height - 2.5, 15);
      light.target.position.set(x, height - 15, 4);
      scene.add(light.target);
      lights.push(light);
      scene.add(light);
    }
  }
  return (hour: number, on: boolean) => {
    const dusk = hour < 6.5 || hour >= 18.5;
    const phase = ((hour - 6) * Math.PI) / 12;
    const day = T.MathUtils.smoothstep(Math.sin(phase), -0.24, 0.38);
    const high = Math.max(0, Math.sin(phase));
    sun.position.set(-110 * Math.cos(phase), 62 + 88 * high, 150);
    sun.color.set(0xffaa62).lerp(new T.Color(0xfff5e5), high);
    sun.intensity = day * (1.04 + 0.18 * Math.cos(phase));
    sky.color.set(0x7394df).lerp(new T.Color(0xfffaff), day);
    sky.intensity = 0.18 + day * 1.12;
    for (const light of lights) light.intensity = dusk ? 165 : 0;
    bloom.opacity = dusk ? 0.95 : 0;
    led.color.set(dusk ? 0xffefbf : 0xbea589);

    bulb.intensity = on ? 1800 : 0;
    fill.intensity = 500 + 1800 * (1 - day);
    scene.traverse((o) => {
      if (o instanceof T.SpotLight && o.parent?.userData.uplight)
        o.intensity = dusk ? 92 : 0;
      if (o.userData.uplight)
        (
          o as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
        ).material.emissiveIntensity = dusk ? 2.3 : 0;
      if (o.userData.shade)
        (
          o as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
        ).material.emissiveIntensity = on ? 2 : 0;
    });
    ctx.fillStyle = new T.Color(0xd0d8e6)
      .lerp(new T.Color(0xede1d0), day)
      .getStyle();
    ctx.fillRect(0, 0, 1024, 1024);
    // A broad, soft window moving from left to right across the wall.
    const center = 512 - 128 * Math.cos(phase);
    const curtain = ctx.createLinearGradient(
      center - 200,
      360,
      center + 200,
      538,
    );
    curtain.addColorStop(0, "#8a6d5328");
    curtain.addColorStop(0.33, "#ffefcc26");
    curtain.addColorStop(0.53, "#fff9db44");
    curtain.addColorStop(0.8, "#9f78541a");
    curtain.addColorStop(1, "#73533933");
    ctx.globalAlpha = day;
    ctx.fillStyle = curtain;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.globalAlpha = 1;
    const falloff = ctx.createRadialGradient(center, 410, 15, 512, 512, 330);
    falloff.addColorStop(0, "#56271000");
    falloff.addColorStop(1, "#33263852");
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, 1024, 1024);
    // The Blender bake spans the central 200 cm of this 600 cm wall.
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.88;
    ctx.drawImage(wallAO, 1024 / 3, 1024 / 3, 1024 / 3, 1024 / 3);
    ctx.restore();
    map.needsUpdate = true;
    return day;
  };
}
