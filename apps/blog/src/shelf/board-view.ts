import * as T from "three";
import type { BoardSource } from "../chess/transition";

// Project the printed squares, including the tilt of the shelf board and
// pointer parallax. Positions are in CSS pixels from the canvas centre.
export function boardView(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  face: T.Object3D,
): BoardSource {
  const canvas = renderer.domElement;
  const half = face.userData.gridWidth / 2;
  const project = (x: number, y: number) =>
    face.localToWorld(new T.Vector3(x, y, 0)).project(camera);
  const center = project(0, 0);
  const w = canvas.clientWidth / 2,
    h = canvas.clientHeight / 2;
  const width = (project(half, 0).x - project(-half, 0).x) * w;
  const height = (project(0, half).y - project(0, -half).y) * h;
  return {
    canvas,
    x: center.x * w,
    y: -center.y * h,
    width,
    height,
    closeUp(targetX, targetY, size) {
      // Render just the final crop at native resolution. Reuse the current
      // lighting and shadow map, including the bag in front of the board.
      const detail = document.createElement("canvas");
      const ratio = Math.min(1, 1800 / Math.max(canvas.width, canvas.height));
      detail.width = Math.round(canvas.width * ratio);
      detail.height = Math.round(canvas.height * ratio);
      const ctx = detail.getContext("2d", { alpha: false });
      if (!ctx || renderer.getContext().isContextLost()) return;
      const crop = camera.clone();
      // Turn the lens parallel to the board without moving the eye.
      // Shift its frustum to put all 64 squares exactly under the live grid.
      face.getWorldQuaternion(crop.quaternion);
      crop.updateMatrixWorld();
      const mid = face.getWorldPosition(new T.Vector3()).project(crop);
      const edge = face.localToWorld(new T.Vector3(half, 0, 0)).project(crop);
      const scale = ((edge.x - mid.x) * 2 * w) / size;
      crop.setViewOffset(
        2 * w,
        2 * h,
        w * (1 + mid.x) - targetX * scale,
        h * (1 - mid.y) - targetY * scale,
        2 * w * scale,
        2 * h * scale,
      );
      renderer.render(scene, crop);
      try {
        ctx.drawImage(canvas, 0, 0, detail.width, detail.height);
      } finally {
        renderer.render(scene, camera);
      }
      return detail;
    },
  };
}
