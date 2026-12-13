import sharp from "sharp";

// The original Partners artwork is centred on 800 × 512 canvases. WORK PRO
// has the largest bounding box (592 × 155), and the square marks are 300 × 300.
const frameWidth = 800;
const maxWidth = 592;
const maxHeight = 300;
const maxArea = maxWidth * 155;

export async function supplierLogoStyle(src: string) {
  // Measure only the alpha channel at build time. Keep the original SVG or
  // high-resolution PNG for both layers of the sweep.
  const { data, info: { width, height } } = await sharp(`public${src}`, { density: 288 })
    .extractChannel("alpha").raw({ depth: "uchar" }).toBuffer({ resolveWithObject: true });
  const visible = (alpha: number) => alpha >= 40;
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) {
    const row = data.subarray(y * width, (y + 1) * width);
    const start = row.findIndex(visible);
    if (start < 0) continue;
    left = Math.min(left, start);
    right = Math.max(right, row.findLastIndex(visible) + 1);
    top = Math.min(top, y);
    bottom = y + 1;
  }
  if (!bottom) throw new Error(`Empty supplier logo: ${src}`);

  const w = right - left, h = bottom - top;
  const scale = Math.min(maxWidth / w, maxHeight / h, Math.sqrt(maxArea / (w * h)));
  const x = 50 * (width - left - right) / width;
  const y = 50 * (height - top - bottom) / height;
  return {
    "--logo-scale": (width * scale / frameWidth).toFixed(5),
    "--logo-offset": `${x.toFixed(2)}% ${y.toFixed(2)}%`,
  };
}
