import { parseConfiguration } from "#chladni-plate/configuration";
import { mountPlate } from "#chladni-plate/experiment";
import type { Preview } from "#chladni-plate/framing";
import { loadPresetSvg } from "#chladni-plate/preset-assets";
import { STENCIL_RETURN_SECONDS } from "#chladni-plate/stencil-return";
import { introPlate } from "../../data/intro-plate";
import { prepareArrival } from "./intro-arrival";

export interface IntroSimulation {
  assemble(done: () => void): void;
  drive(x: number | undefined, y: number | undefined, vibrate: boolean): void;
  pause(): void;
  gather(): number;
}

// Changing a player preset would pour a fresh set of grains. Use the same
// underlying plate as the player and change the shaker on the running surface.
export async function prepareIntro(stage: HTMLDivElement, signal: AbortSignal,
  ready: (simulation: IntroSimulation) => void, unavailable: () => void) {
  const preset = parseConfiguration(introPlate);
  const { settings: normal, framing, start } = preset;
  const { image } = await loadPresetSvg(preset, signal);
  if (signal.aborted) return;
  // The lights follow the pointer as the D assembles and holds still.
  // Keep the shaker off until the mark is ready to burst.
  const settings = { current: { ...normal, vibration: false } };
  const canvas = document.createElement("canvas");
  stage.append(canvas);
  signal.addEventListener("abort", () => canvas.remove(), { once: true });
  const preview: { current: Preview } = { current: { view: "window", editing: false, layout: "player", framing } };
  const arrive = prepareArrival(stage, canvas, preview, signal);
  const plate = mountPlate({
    stage, canvas,
    // Keep diagnostics off the decorative surface. It has a static fallback.
    error: document.createElement("p"),
    settings, preview,
    active: false, prepare: true,
    onAvailabilityChange: (available) => { if (!available) unavailable(); },
  });
  if (!plate) return;

  let burst = 0;
  let flight = 0;
  let idle = 0;
  let running = false;
  let started = false;
  function pause() {
    clearTimeout(idle);
    running = false;
    plate?.setActive(false);
  }
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(flight);
    clearTimeout(burst);
    clearTimeout(idle);
    plate.dispose();
  }, { once: true });

  plate.setSvgImage(image);
  plate.restore(start, () => {
    ready({
      assemble(done) {
        let last = performance.now();
        let elapsed = 0;
        const tick = (now: number) => {
          if (running) elapsed += Math.min(50, Math.max(0, now - last));
          last = now;
          const progress = Math.min(1, elapsed / 735);
          arrive(progress);
          if (progress < 1) flight = requestAnimationFrame(tick);
          else {
            // Draw the square crop before the next paint, with the exact
            // grains and lighting that completed the full-screen arrival.
            plate.present();
            done();
          }
        };
        flight = requestAnimationFrame(tick);
      },
      drive(x = .5, y = .5, vibrate) {
        if (vibrate && !started) {
          started = true;
          // Give the initial release a short impulse, then let the ridges settle.
          settings.current = { ...normal, sandSpeed: 2.8, shakerStrength: 1.9 };
          burst = window.setTimeout(() => { settings.current = normal; }, 440);
        }
        const rect = stage.getBoundingClientRect();
        if (!running) {
          running = true;
          plate.setActive(true);
          // The first sample after waking only primes the simulator's pointer.
          plate.movePointer({ clientX: rect.left + rect.width * .5, clientY: rect.top + rect.height * .5 + (y === .5 ? 1 : 0) });
        }
        plate.movePointer({ clientX: rect.left + rect.width * x, clientY: rect.top + rect.height * y });
        if (vibrate) {
          clearTimeout(idle);
          idle = window.setTimeout(pause, 2100);
        }
      },
      pause,
      gather() {
        clearTimeout(burst);
        clearTimeout(idle);
        settings.current = { ...normal, vibration: false };
        plate.setActive(true);
        return STENCIL_RETURN_SECONDS * 1000 / normal.svg.returnSpeed;
      },
    });
  });
}
