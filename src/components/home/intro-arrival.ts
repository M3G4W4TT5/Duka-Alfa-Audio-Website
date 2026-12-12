import { visibleCrop, websiteView, type Preview } from "#chladni-plate/framing";
import { bindGrainMotion } from "../chrome/grain-motion";
import shader from "./intro-grains.glsl?raw";

// Extend the square plate to the hero edges for the arrival. Keep its
// physical scale and the D's position fixed when switching back to the crop.
export function prepareArrival(stage: HTMLElement, canvas: HTMLCanvasElement,
  preview: { current: Preview }, signal: AbortSignal) {
  const normal = preview.current;
  const surface = stage.parentElement!;
  const hero = surface.closest<HTMLElement>(".hero")!;
  const progress = { value: 0 };
  const unbind = bindGrainMotion(canvas, shader, (_, centre, half) => ({
    uniforms: { arrivalCentre: centre, arrivalHalf: half, arrivalProgress: progress },
  }));
  const frame = () => {
    const bounds = hero.getBoundingClientRect();
    const square = surface.getBoundingClientRect();
    const x = square.left - bounds.left, y = square.top - bounds.top;
    const { width, height } = bounds;
    const profile = websiteView(normal.framing, surface.clientWidth);
    const units = visibleCrop(normal.framing, profile, 1).width / square.width;
    const crop = {
      centerX: .5 + ((width - square.width) / 2 - x) * units,
      centerY: .5 + ((height - square.height) / 2 - y) * units,
      width: width * units, height: height * units,
    };
    preview.current = { ...normal, layout: "container", framing: { ...normal.framing, window: crop } };
    stage.style.left = -x + "px";
    stage.style.top = -y + "px";
    stage.style.width = width + "px";
    stage.style.height = height + "px";
    stage.style.setProperty("--square-offset", x + "px " + y + "px");
    stage.style.setProperty("--square-size", square.width + "px");
  };
  stage.classList.add("intro-arrival");
  frame();
  const observer = new ResizeObserver(frame);
  observer.observe(hero);
  observer.observe(surface);
  observer.observe(surface.closest(".hero-copy")!);
  const finish = () => {
    observer.disconnect();
    progress.value = 1;
    preview.current = normal;
    stage.classList.remove("intro-arrival");
    stage.removeAttribute("style");
    unbind();
    signal.removeEventListener("abort", finish);
  };
  signal.addEventListener("abort", finish, { once: true });

  return (phase: number) => {
    progress.value = phase;
    // Feather the empty outer part of the stage as the last grains land.
    stage.style.setProperty("--arrival-edge", String(Math.min(1, Math.max(0, (1 - phase) / .32))));
    if (phase >= 1) finish();
  };
}
