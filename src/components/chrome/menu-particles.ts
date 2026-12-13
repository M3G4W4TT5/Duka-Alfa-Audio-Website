import { menuGrains, sampleMark } from "./menu-grains";

type Field = HTMLCanvasElement | HTMLImageElement;

function ease(start: number, end: number, position: number) {
  const t = Math.max(0, Math.min(1, (position - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Only closing assembles a larger D in the middle of the dropdown.
function markBounds(origin: DOMRect, width: number, height: number, drop: number) {
  const startX = origin.left + origin.width / 2, startY = origin.top + origin.height / 2;
  const size = Math.min(155, height * .34, width * (width <= 750 ? .26 : .12));
  const markHeight = origin.height + (size - origin.height) * drop;
  return {
    x: startX + (width / 2 - startX) * drop,
    y: startY + Math.max(0, height * .53 - startY) * drop,
    markWidth: markHeight * origin.width / origin.height,
    markHeight,
  };
}

// The still and custom editor presets use this fallback when there is no
// live menu shader. Match the panel's object-fit: cover crop.
function sample(source: Field | null, width: number, height: number) {
  const points: number[] = [];
  if (!source) return points;
  const sw = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const sh = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (!sw || !sh) return points;
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext("2d", { willReadFrequently: true });
  if (!ctx) return points;
  const scale = Math.max(width / sw, height / sh);
  const w = sw * scale, h = sh * scale;
  ctx.drawImage(source, (width - w) / 2, (height - h) / 2, w, h);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i] > 64) points.push(i / 4);
  }
  return points;
}

function fallbackDrawing(canvas: HTMLCanvasElement, origin: DOMRect, field: () => Field | null, closing: boolean) {
  const ctx = canvas.getContext("2d");
  const mask = canvas.parentElement!.querySelector<HTMLImageElement>(".menu-mark-mask");
  if (!ctx || !mask?.naturalWidth) return;
  const { width, height } = canvas.getBoundingClientRect();
  const count = Math.min(9000, Math.max(3600, Math.round(width * 6)));
  const logo = new Float32Array(count * 2);
  if (!sampleMark(mask, logo)) return;
  const dpr = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.scale(dpr, dpr);
  const colours = ["#9441ee", "#bd41ff", "#fc4088", "#ff383d"];
  const grains = Array.from({ length: count }, (_, i) => ({
    x: logo[i * 2], y: -logo[i * 2 + 1],
    targetX: 0, targetY: 0,
    delay: Math.random() * .13, bend: (Math.random() - .45) * .46,
    size: .62 + Math.random() * .86,
  }));
  const scale = Math.min(1, 1100 / width, 560 / height);
  const w = Math.round(width * scale), h = Math.round(height * scale);
  let sampled = false;
  function setTargets() {
    const ridge = sample(field(), w, h);
    for (const grain of grains) {
      const pixel = ridge.length ? ridge[Math.floor(Math.random() * ridge.length)] : Math.floor(Math.random() * w * h);
      grain.targetX = (pixel % w + Math.random()) * width / w;
      grain.targetY = (Math.floor(pixel / w) + Math.random()) * height / h;
    }
    sampled = true;
  }

  const shade = ctx.createRadialGradient(0, 0, .52, 0, 0, 1);
  shade.addColorStop(0, "black");
  shade.addColorStop(1, "transparent");
  return (p: number) => {
    if (!sampled && p >= .05) setTargets();
    const grainScale = ease(.13, .455, p);
    const { x, y, markHeight, markWidth } = markBounds(origin, width, height, closing ? grainScale : 0);
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = .68;
    for (let group = 0; group < colours.length; group++) {
      ctx.fillStyle = colours[group];
      for (let i = group; i < count; i += colours.length) {
        const grain = grains[i];
        const release = closing ? .415 + grain.delay : .065 + grain.delay * .5;
        const t = ease(release, .82 + grain.delay, p);
        const fromX = x + grain.x * markWidth, fromY = y + grain.y * markHeight;
        const dx = grain.targetX - fromX, dy = grain.targetY - fromY;
        const bend = grain.bend * 4 * t * (1 - t);
        const r = grain.size * (.56 + .44 * grainScale);
        ctx.fillRect(fromX + dx * t - dy * bend - r / 2,
          fromY + dy * t + dx * bend - r / 2, r, r);
      }
    }
    // Thin the departing grains behind the lettering as it unfolds.
    if (!closing && p > .21) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = .86 * ease(.21, .33, p);
      ctx.translate(width / 2, y);
      ctx.scale(origin.height * 5.2, origin.height * 1.8);
      ctx.fillStyle = shade;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  };
}

// One reversible clock for the dropdown, the lettering and the grains. Keep
// the same paths when the user changes direction before the handoff is done.
export function menuFlight(header: HTMLElement, panel: HTMLElement, departure: DOMRect | null,
  field: () => Field | null, closing: boolean) {
  const canvas = panel.querySelector<HTMLCanvasElement>(".menu-particles")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mark = header.querySelector(".brand-mark")!.getBoundingClientRect();
  const origin = departure ?? mark;
  // An early click can catch the full lockup before it folds to the centre.
  // Keep the already visible part of the lettering on screen as the D leaves.
  const typeWidth = header.querySelector(".brand-wipe")!.getBoundingClientRect().width;
  const unfolded = Math.min(1, Math.max(0, (mark.left - origin.left) * 2 / typeWidth));
  header.style.setProperty("--menu-origin-x", (origin.left - mark.left) + "px");
  let position = closing ? 1 : 0;
  let warmup = 0;
  let draw: ReturnType<typeof fallbackDrawing>;
  let live: ReturnType<typeof menuGrains.get>;
  function paint(p: number) {
    position = p;
    const player = panel.querySelector<HTMLCanvasElement>(".chladni-player:not([data-presentation=unavailable]) canvas");
    live = player ? menuGrains.get(player) : undefined;
    const bounds = live && panel.getBoundingClientRect();
    const launch = ease(.05, .135, p);
    const spread = ease(.78, .985, p);
    const reveal = ease(.21, .415, p);
    header.style.setProperty("--menu-mark", String(1 - launch));
    header.style.setProperty("--menu-shade", String(reveal * (1 - spread)));
    header.style.setProperty("--menu-type-cut", (50 * (1 - unfolded) * (1 - reveal)) + "%");
    if (unfolded) header.style.setProperty("--menu-type-offset", (mark.width / 2 * unfolded * (1 - reveal)) + "px");
    const panelProgress = p + Math.min(warmup / 1000, p * 5);
    panel.style.clipPath = `inset(0 0 ${100 * Math.max(0, 1 - panelProgress / .37) ** 3}% 0)`;
    if (live && bounds) {
      // Express the mark in camera coordinates. The shared vertex shader
      // projects it onto the current crop in both light and camera passes.
      const { width, height } = bounds;
      const drop = closing ? ease(.13, .455, p) : 0;
      const { x, y, markHeight, markWidth } = markBounds(origin, width, height, drop);
      live.mark[0] = 2 * x / width - 1;
      live.mark[1] = 1 - 2 * y / height;
      live.mark[2] = 2 * markWidth / width;
      live.mark[3] = 2 * markHeight / height;
      live.phase[0] = p;
      live.phase[1] = closing ? 1 : 0;
      panel.style.setProperty("--menu-field", player?.closest("[data-presentation=ready]") ? "1" : "0");
      canvas.style.opacity = "0";
      return;
    }
    panel.style.setProperty("--menu-field", String(spread));
    canvas.style.opacity = String(launch * (1 - spread));
    if (p > .05 && p < 1) {
      draw ??= fallbackDrawing(canvas, origin, field, closing);
      draw?.(p);
    }
  }

  return {
    play(opening: boolean, signal: AbortSignal) {
      return new Promise<void>(resolve => {
        const target = opening ? 1 : 0;
        let last = performance.now();
        let frame = 0;
        const stop = () => {
          cancelAnimationFrame(frame);
          reduced.removeEventListener("change", finish);
          document.removeEventListener("visibilitychange", finish);
          signal.removeEventListener("abort", stop);
          resolve();
        };
        const finish = () => {
          paint(target);
          stop();
        };
        const tick = (now: number) => {
          // Match the plate's step cap so compiling shaders on a first click
          // cannot spend the whole transition before the GPU draws a frame.
          const elapsed = Math.min(50, Math.max(0, now - last));
          last = now;
          let next = position + elapsed / (opening ? 1000 : -820);
          // On an immediate click the lazy player may still be mounting.
          // Open the panel now but keep the D intact until the first frame.
          if (opening && position <= .05 && warmup < 300 &&
              !panel.querySelector("[data-presentation=ready], [data-presentation=unavailable]")) {
            warmup += elapsed;
            next = Math.min(.05, next);
          }
          if (opening ? next >= 1 : next <= 0) return finish();
          try {
            paint(next);
          } catch {
            // A missing frame or canvas must never block the navigation.
            return finish();
          }
          frame = requestAnimationFrame(tick);
        };
        if (reduced.matches || document.hidden) return finish();
        reduced.addEventListener("change", finish);
        document.addEventListener("visibilitychange", finish);
        signal.addEventListener("abort", stop, { once: true });
        tick(last);
      });
    },
    dispose() {
      if (live) live.phase[0] = 1;
      header.style.removeProperty("--menu-origin-x");
      header.style.removeProperty("--menu-mark");
      header.style.removeProperty("--menu-shade");
      header.style.removeProperty("--menu-type-cut");
      header.style.removeProperty("--menu-type-offset");
      panel.style.removeProperty("--menu-field");
      panel.style.removeProperty("clip-path");
      canvas.width = canvas.height = 0;
    },
  };
}
