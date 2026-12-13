import { mountPlate } from "#chladni-plate/experiment";
import type { Preview } from "#chladni-plate/framing";
import { introPlate } from "../../data/intro-plate";
import { prepareArrival } from "./intro-arrival";
import { introMark } from "./intro-mark";

// Concentrate both axes near the usual resting area, a little left of
// centre. Keep the centre resonance and the full top-to-bottom range.
export function introHeight(x: number, y: number) {
  const vertical = Math.atan(8 * (y - .5)) / Math.atan(4);
  const horizontal = (Math.atan(10 * (x - .45)) - Math.atan(.5)) / (Math.atan(4.5) + Math.atan(.5));
  return .5 + .5 * vertical + .4 * horizontal * (1 - Math.abs(vertical));
}

export interface IntroSimulation {
  assemble(done: () => void): void;
  drive(x: number | undefined, y: number | undefined, vibrate: boolean): void;
  pause(): void;
  gather(done: () => void): void;
}

export async function prepareIntro(stage: HTMLDivElement, signal: AbortSignal,
  ready: (simulation: IntroSimulation) => void, unavailable: () => void) {
  const { settings, framing, start } = introPlate;
  const points = await introMark(settings.grainCount, signal);
  if (signal.aborted) return;
  const canvas = document.createElement("canvas");
  stage.append(canvas);
  signal.addEventListener("abort", () => canvas.remove(), { once: true });
  const preview: Preview = { view: "window", editing: false, layout: "container", framing };
  const motion = prepareArrival(stage, canvas, points, signal, () => {
    // The plate stops drawing when idle, including on a phone rotation.
    if (!running) plate?.present();
  });
  const plate = mountPlate({
    stage, canvas,
    error: document.createElement("p"),
    settings: { current: settings }, preview: { current: preview },
    active: false, prepare: true,
    onAvailabilityChange: (available) => { if (!available) unavailable(); },
  });
  if (!plate) return unavailable();

  let flight = 0;
  let idle = 0;
  let running = false;
  let started = false;
  function pause() {
    clearTimeout(idle);
    running = false;
    plate?.setActive(false);
  }
  function settle() {
    clearTimeout(idle);
    idle = window.setTimeout(pause, 2100);
  }
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(flight);
    clearTimeout(idle);
    plate.dispose();
  }, { once: true });

  // One reversible spread lets an early scroll gather the grains from
  // wherever they are mid-burst, with no second pour or change of crop.
  function animate(phase: { value: number }, target: number, duration: number, done?: () => void) {
    cancelAnimationFrame(flight);
    const from = phase.value;
    let last = performance.now();
    let elapsed = 0;
    const tick = (now: number) => {
      if (running) elapsed += Math.min(50, Math.max(0, now - last));
      last = now;
      const t = Math.min(1, elapsed / duration);
      phase.value = from + (target - from) * t;
      // Feather only the empty area around the assembled mark before docking.
      const edge = Math.max(1 - motion.arrival.value, motion.spread.value);
      stage.style.setProperty("--arrival-edge", String(Math.min(1, edge / .32)));
      if (t < 1) flight = requestAnimationFrame(tick);
      else {
        plate?.present();
        done?.();
      }
    };
    flight = requestAnimationFrame(tick);
  }

  plate.restore(start, () => {
    ready({
      assemble(done) {
        animate(motion.arrival, 1, 735, done);
      },
      drive(x = .5, y = .5, vibrate) {
        if (vibrate && !started) {
          started = true;
          animate(motion.spread, 1, 900, settle);
        }
        const rect = stage.getBoundingClientRect();
        if (!running) {
          running = true;
          plate.setActive(true);
        }
        const clientX = rect.left + rect.width * x;
        const height = introHeight(x, y);
        // The first sample after leaving only aims the lamp. Prime the drive,
        // tune it, then return the lamp to the actual cursor without retuning.
        plate.leavePointer();
        plate.movePointer({ clientX, clientY: rect.top + (height > .5 ? 0 : rect.height) });
        plate.movePointer({ clientX, clientY: rect.top + rect.height * height });
        plate.leavePointer();
        plate.movePointer({ clientX, clientY: rect.top + rect.height * y });
        if (vibrate && motion.spread.value === 1) settle();
      },
      pause,
      gather(done) {
        clearTimeout(idle);
        running = true;
        plate.setActive(true);
        animate(motion.spread, 0, Math.max(100, 750 * motion.spread.value), done);
      },
    });
  });
}
