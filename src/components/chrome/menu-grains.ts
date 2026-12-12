import shader from "./menu-grains.glsl?raw";
import { bindGrainMotion } from "./grain-motion";

interface MenuGrains {
  phase: Float32Array;
  mark: Float32Array;
}

export const menuGrains = new WeakMap<HTMLCanvasElement, MenuGrains>();

// Points in the mark are relative to its centre, with positive Y upwards.
export function sampleMark(mask: HTMLImageElement, points: Float32Array) {
  const { naturalWidth: w, naturalHeight: h } = mask;
  if (!w || !h) return false;
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const ctx = layer.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(mask, 0, 0);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const pixels: number[] = [];
  for (let i = 0; i < rgba.length; i += 4) if (rgba[i + 3] > 128) pixels.push(i / 4);
  if (!pixels.length) return false;
  for (let i = 0; i < points.length; i += 2) {
    const pixel = pixels[Math.floor(Math.random() * pixels.length)];
    points[i] = (pixel % w + Math.random()) / w - .5;
    points[i + 1] = .5 - (Math.floor(pixel / w) + Math.random()) / h;
  }
  return true;
}

export function prepareMenuGrains(canvas: HTMLCanvasElement) {
  const mask = canvas.closest(".navigation-overlay")?.querySelector<HTMLImageElement>(".menu-mark-mask");
  if (!mask) return;
  const controller = new AbortController();
  const unbind = bindGrainMotion(canvas, shader, (count, centre, half, Attribute) => {
    const points = new Float32Array(count * 2);
    const attribute = new Attribute(points, 2);
    const phase = new Float32Array([1, 0]);
    const mark = new Float32Array(4);

    // Sample the identity mask once. Each simulated grain keeps the same
    // point in the D for its entire life, including interruptions and resizes.
    const fill = () => {
      if (!sampleMark(mask, points)) return;
      attribute.needsUpdate = true;
      menuGrains.set(canvas, { phase, mark });
    };
    if (mask.complete) fill();
    else mask.addEventListener("load", fill, { once: true, signal: controller.signal });
    return {
      attributes: { markPoint: attribute },
      uniforms: {
        menuCameraCentre: centre, menuCameraHalf: half,
        menuMark: { value: mark }, menuPhase: { value: phase },
      },
    };
  });
  return () => {
    controller.abort();
    unbind();
    menuGrains.delete(canvas);
  };
}
