import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { parseConfiguration, type ChladniPlayerProps } from "@duka/chladni/player";
import { usePlate } from "#chladni-plate/use-plate";
import { loadPresetSvg } from "#chladni-plate/preset-assets";
import { transformCrop, type DeviceView } from "#chladni-plate/framing";
import { LAST_PATTERN, patternFrequency } from "#chladni-plate/patterns";
import navigationPreset from "../../data/navigation.chladni.json";
import { motion } from "../../lib/content";
import { prepareMenuGrains } from "./menu-grains";

const base = parseConfiguration(navigationPreset);
const first = base.start.drive.guidePosition;
const span = Math.min(motion.footer.span, LAST_PATTERN - first);
const stepMs = motion.footer.interval;

function tune(config: typeof motion.menu) {
  function frame(view: DeviceView) {
    return { ...view, crop: transformCrop(view.crop, config.view / 100, { x: .5, y: .5 },
      { x: config.centerX / 100, y: config.centerY / 100 }) };
  }
  return {
    ...base,
    settings: { ...base.settings, grainSize: config.grainSize, bloomStrength: config.bloom, sandSpeed: config.speed },
    framing: { ...base.framing, desktop: frame(base.framing.desktop), mobile: frame(base.framing.mobile) },
  };
}

const footer = tune(motion.footer);
const dropdown = tune(motion.menu);

// The saved pattern preset has a separate, unused frequency filter. Start it
// at the prepared pattern so the menu holds still until it receives a pointer.
const minHz = patternFrequency(first);
const menu = {
  ...dropdown,
  settings: { ...dropdown.settings, mode: "frequency", driveAxis: "vertical",
    patternPointerDisabled: false, minHz, maxHz: patternFrequency(Math.min(first + motion.menu.span, LAST_PATTERN)) },
  start: { ...base.start, drive: { ...base.start.drive, hz: minHz, targetHz: minHz, filteredHz: minHz, directHeight: 0 } },
} satisfies typeof base;

export default function SweepingPlate({ control, active = false, prepare = false, ref, onStatusChange }:
  Omit<ChladniPlayerProps, "configuration"> & { control: "viewport" | "sweep" }) {
  const preset = control === "viewport" ? menu : footer;
  const settings = useRef(preset.settings);
  const preview = useRef({ view: "window", editing: false, layout: "player", framing: preset.framing } as const);
  const { stage, canvas, error, plate, surface } = usePlate({ settings, preview, active, prepare });
  const [ready, setReady] = useState<typeof surface>();
  const [failed, setFailed] = useState(false);
  const status = failed || surface?.available === false ? "unavailable"
    : surface && ready === surface ? "ready" : "preparing";
  const progress = useRef(0);
  const warmup = useRef<(() => void) | null>(null);
  const requested = useRef(active && prepare && control === "viewport");

  useLayoutEffect(() => {
    if (canvas.current) return prepareMenuGrains(canvas.current);
  }, [canvas]);

  useLayoutEffect(() => {
    requested.current = active && prepare && control === "viewport";
    if (requested.current) warmup.current?.();
  }, [active, prepare, control]);

  useImperativeHandle(ref, () => {
    let entered = false;
    return {
      movePointer: event => {
        if (status !== "ready" || !plate || !stage.current) return;
        if (control === "sweep") return plate.movePointer(event);
        // The player rejects samples outside its own canvas. Map the entire
        // viewport into the dropdown for both the frequency and the lamp.
        const rect = stage.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, event.clientX / Math.max(1, innerWidth - 1)));
        const y = Math.max(0, Math.min(1, event.clientY / Math.max(1, innerHeight - 1)));
        const clientX = rect.left + rect.width * x;
        if (!entered) {
          // As in the intro, prime the first sample after the plate wakes.
          plate.movePointer({ clientX, clientY: rect.top + rect.height / 2 + (y === .5 ? 1 : 0) });
          entered = true;
        }
        plate.movePointer({ clientX, clientY: rect.top + rect.height * y });
      },
      leavePointer: () => {
        entered = false;
        plate?.leavePointer();
      },
      present: () => status === "ready" && !!plate?.present(),
    };
  }, [plate, status, control, stage]);
  useLayoutEffect(() => onStatusChange?.(status), [status, onStatusChange]);

  useEffect(() => {
    if (!plate || !surface?.available) return;
    const controller = new AbortController();
    const { signal } = controller;
    loadPresetSvg(preset, signal).then(({ image }) => {
      if (signal.aborted) return;
      plate.setSvgImage(image);
      progress.current = 0;
      const done = () => {
        warmup.current = null;
        if (!signal.aborted) setReady(surface);
      };
      plate.restore(preset.start, done);
      // On an early click let the field keep settling during the launch,
      // instead of holding the menu for the rest of the hidden warmup.
      warmup.current = () => {
        plate.cancelPreparation();
        done();
      };
      if (requested.current) warmup.current();
    }).catch(() => { if (!signal.aborted) setFailed(true); });
    return () => {
      warmup.current = null;
      controller.abort();
    };
  }, [plate, surface, preset]);

  useEffect(() => {
    if (control !== "sweep" || !plate || !active || status !== "ready" || !span) return;
    let previous = performance.now();
    let frame = requestAnimationFrame(advance);
    function advance(now: number) {
      const dt = Math.min(50, Math.max(0, now - previous));
      previous = now;
      const phase = (progress.current + dt / stepMs) % (2 * span);
      progress.current = phase;
      // Fractional stops let the plate linger at each resonance in both directions.
      plate?.selectPattern(first + span - Math.abs(phase - span));
      frame = requestAnimationFrame(advance);
    }
    return () => cancelAnimationFrame(frame);
  }, [active, plate, status, control]);

  return <div className="chladni-player" data-presentation={status}>
    <div className="plate-stage" ref={stage} style={status === "ready" ? undefined : { visibility: "hidden" }}>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
    <p className="plate-error" ref={error} hidden />
  </div>;
}
