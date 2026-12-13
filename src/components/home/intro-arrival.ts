import { bindGrainMotion } from "../chrome/grain-motion";
import shader from "./intro-grains.glsl?raw";

// The visible D and the full plate share one camera and one set of lit
// grains. The solver can populate the outer ridges while the D assembles.
export function prepareArrival(stage: HTMLElement, canvas: HTMLCanvasElement,
  points: Float32Array, signal: AbortSignal, onResize: () => void) {
  const surface = stage.parentElement!;
  const mark = surface.parentElement!;
  const hero = mark.closest<HTMLElement>(".hero")!;
  const arrival = { value: 0 };
  const spread = { value: 0 };
  const bounds = new Float32Array(4);
  const unbind = bindGrainMotion(canvas, shader, (_count, centre, half, Attribute) => ({
    attributes: { markPoint: new Attribute(points, 2) },
    uniforms: {
      arrivalCentre: centre, arrivalHalf: half, arrivalMark: { value: bounds },
      arrivalProgress: arrival, spreadProgress: spread,
    },
  }));

  // Keep the stage edge-to-edge while the mark stays above the text. Its
  // parent remains the transform origin for the final flight to the navbar.
  const frame = () => {
    const phase = document.documentElement.dataset.landingIntro;
    if (phase === "docking" || phase === "handoff") return;
    const screen = hero.getBoundingClientRect();
    const square = surface.getBoundingClientRect();
    const logo = mark.getBoundingClientRect();
    const x = square.left - screen.left, y = square.top - screen.top;
    const { width, height } = screen;
    bounds[0] = 2 * (x + square.width / 2) / width - 1;
    bounds[1] = 1 - 2 * (y + square.height / 2) / height;
    bounds[2] = 2 * logo.width / width;
    bounds[3] = 2 * logo.height / height;
    stage.style.left = -x + "px";
    stage.style.top = -y + "px";
    stage.style.width = width + "px";
    stage.style.height = height + "px";
    stage.style.setProperty("--square-offset", x + "px " + y + "px");
    stage.style.setProperty("--square-size", square.width + "px");
  };
  frame();
  const observer = new ResizeObserver(() => {
    frame();
    onResize();
  });
  observer.observe(hero);
  observer.observe(surface);
  observer.observe(mark.parentElement!);
  signal.addEventListener("abort", () => {
    observer.disconnect();
    unbind();
  }, { once: true });

  return { arrival, spread };
}
