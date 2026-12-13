import { sampleMark } from "../chrome/menu-grains";

// Querying the SVG for every grain stalls the first frame. Interpolate short
// spans of the waves, measuring individual grains where a span turns a corner.
function trace(path: SVGPathElement, length: number, count: number, place: (x: number, y: number) => void) {
  if (!count) return;
  const step = length / count;
  // Four SVG units keep the chord within 0.05 units of the tightest arc.
  const stride = Math.max(1, Math.floor(4 / step));
  let a = path.getPointAtLength(0);
  for (let start = 0; start < count; start += stride) {
    const n = Math.min(stride, count - start);
    const b = path.getPointAtLength((start + n) * step);
    const dx = b.x - a.x, dy = b.y - a.y;
    const corner = n * step - Math.hypot(dx, dy) > .02;
    for (let k = 0; k < n; k++) {
      if (corner) {
        const p = path.getPointAtLength((start + k + .5) * step);
        place(p.x, p.y);
      } else {
        const t = (k + .5) / n;
        place(a.x + dx * t, a.y + dy * t);
      }
    }
    a = b;
  }
}

// Use the paths and viewBox that receive the grains in the navbar.
// The small navbar bitmap would turn into visible steps at hero scale.
export async function introMark(count: number, signal: AbortSignal) {
  const points = new Float32Array(count * 2);
  const logo = document.querySelector<SVGSVGElement>(".site-header svg.brand-mark");
  const source = logo?.querySelector("use")?.getAttribute("href");
  if (!logo || !source) {
    // A replacement mark supplied through Sanity is already an image.
    const mask = document.querySelector<HTMLImageElement>(".menu-mark-mask");
    if (!mask) throw new Error("Missing intro mark");
    await mask.decode();
    if (!sampleMark(mask, points)) throw new Error("The intro mark is empty");
    return points;
  }

  const response = await fetch(source, { signal });
  if (!response.ok) throw new Error("Cannot load the intro mark");
  const svg = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
  const outlines = svg.querySelectorAll<SVGPathElement>("#logo-mark path");
  const paths = Array.from(outlines, path => ({ path, length: path.getTotalLength() }));
  const perimeter = paths.reduce((sum, p) => sum + p.length, 0);
  const { x, y, width, height } = logo.viewBox.baseVal;
  const layer = document.createElement("canvas");
  const scale = 8;
  layer.width = width * scale;
  layer.height = height * scale;
  const ctx = layer.getContext("2d");
  if (!ctx || !perimeter) throw new Error("Cannot sample the intro mark");
  ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);

  // Follow each curve at even intervals so the thin outer waves have no gaps.
  // Scatter the remaining grains across the fill, retaining their sand texture.
  let i = 0;
  for (const { path, length } of paths) {
    ctx.fill(new Path2D(path.getAttribute("d")!));
    trace(path, length, Math.round(count * .08 * length / perimeter), (px, py) => {
      points[i++] = (px - x) / width - .5;
      points[i++] = .5 - (py - y) / height;
    });
  }
  const alpha = ctx.getImageData(0, 0, layer.width, layer.height).data;
  for (let attempt = 0; i < points.length && attempt < count * 8; attempt++) {
    const u = Math.random(), v = Math.random();
    const pixel = Math.floor(v * layer.height) * layer.width + Math.floor(u * layer.width);
    if (alpha[4 * pixel + 3] < 128) continue;
    points[i++] = u - .5;
    points[i++] = .5 - v;
  }
  if (i !== points.length) throw new Error("Incomplete intro mark");
  return points;
}
