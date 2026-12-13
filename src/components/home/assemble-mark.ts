import still from "../../assets/intro-plate.webp?url";

// Fallback for devices without a working live plate. Land on the brightest
// grain positions in the captured frame before the still takes over.
export async function assembleMark(hero: HTMLElement, surface: HTMLElement, signal: AbortSignal) {
  const image = new Image();
  image.src = still;
  await image.decode();
  if (signal.aborted) return;

  const size = image.naturalWidth;
  const mask = document.createElement("canvas");
  mask.width = mask.height = size;
  const sample = mask.getContext("2d", { willReadFrequently: true });
  if (!sample) return;
  sample.drawImage(image, 0, 0);
  const pixels = sample.getImageData(0, 0, size, size).data;
  mask.width = 0;
  const targets: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i] >= 124) targets.push(i / 4);
  }
  if (!targets.length) return;

  const width = hero.clientWidth;
  const height = hero.clientHeight;
  const ratio = Math.min(window.devicePixelRatio, 2);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.className = "intro-arrival";
  canvas.setAttribute("aria-hidden", "true");
  hero.append(canvas);
  ctx.scale(ratio, ratio);
  const bounds = surface.getBoundingClientRect();
  const centreX = bounds.left + bounds.width / 2;
  const centreY = bounds.top + bounds.height / 2;
  const colours = ["#9441ee", "#bd41ff", "#fc4088", "#ff383d"];
  const count = Math.min(14000, Math.round(bounds.width * 16));
  const grains = Array.from({ length: count }, (_, i) => {
    const index = targets[Math.floor(i * targets.length / count)];
    const x = ((index % size + .5) / size - .5) * bounds.width;
    const y = ((Math.floor(index / size) + .5) / size - .5) * bounds.height;
    // Trace an outward ray from each destination to its viewport edge.
    // A small angular spread keeps neighbouring grains from arriving in rows.
    const angle = Math.atan2(y, x) + (Math.random() - .5) * 1.5;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const radius = Math.min(
      (dx > 0 ? width - centreX : -centreX) / dx,
      (dy > 0 ? height - centreY : -centreY) / dy,
    );
    return {
      x: centreX + x, y: centreY + y, dx: radius * dx - x, dy: radius * dy - y,
      bend: (Math.random() - .35) * .32, delay: Math.random() * 185,
      duration: 390 + Math.random() * 160, size: .7 + Math.random() * .85,
    };
  });

  await new Promise<void>((resolve) => {
    let frame = 0;
    let elapsed = 0;
    let last = performance.now();
    const dispose = () => {
      cancelAnimationFrame(frame);
      signal.removeEventListener("abort", stop);
      canvas.remove();
    };
    const stop = () => {
      dispose();
      resolve();
    };
    signal.addEventListener("abort", stop, { once: true });
    const draw = (now: number) => {
      elapsed += Math.min(50, Math.max(0, now - last));
      last = now;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = .68;
      for (let group = 0; group < colours.length; group++) {
        ctx.fillStyle = colours[group];
        for (let i = group; i < count; i += colours.length) {
          const grain = grains[i];
          if (elapsed < grain.delay) continue;
          const t = Math.min(1, (elapsed - grain.delay) / grain.duration);
          const remaining = (1 - t) ** 2 * (1 + 1.5 * t);
          const curve = grain.bend * 4 * remaining * (1 - remaining);
          ctx.fillRect(grain.x + grain.dx * remaining - grain.dy * curve,
            grain.y + grain.dy * remaining + grain.dx * curve, grain.size, grain.size);
        }
      }
      if (elapsed < 735) frame = requestAnimationFrame(draw);
      else {
        const fade = canvas.animate({ opacity: [1, 0] }, { duration: 140, fill: "forwards" });
        fade.onfinish = dispose;
        resolve();
      }
    };
    frame = requestAnimationFrame(draw);
  });
}
