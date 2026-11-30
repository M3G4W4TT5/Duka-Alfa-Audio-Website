import { readFile } from "node:fs/promises";
import type { APIRoute } from "astro";
import sharp from "sharp";
import { logoCrops, rasterHeights, type LogoPart } from "../../../components/chrome/navbar-logo";

export function getStaticPaths() {
  return (Object.keys(logoCrops) as LogoPart[]).flatMap(part =>
    rasterHeights.map(height => ({ params: { asset: `${part}-${height}` }, props: { part, height } }))
  );
}

// Hint the outermost point of each tapered arc onto a device-pixel centre.
// Work from the outside in so even the 17px icon keeps a gap between all five.
function hintWaves(svg: string, width: number, height: number) {
  if (height > 29) return svg;
  const centres = [0.655, 0.756, 0.840, 0.916, 0.981];
  const sourceUnitsPerPixel = 92.5 / (0.6160424416 * height);
  let next = width + 1.5;
  let firstShift = 0;
  for (let i = centres.length - 1; i >= 0; i--) {
    const original = centres[i] * width;
    const target = Math.min(Math.floor(original) + 0.5, next - 2);
    const shift = (target - original) * sourceUnitsPerPixel;
    svg = svg.replace(`id="wave-${i + 1}"`, `id="wave-${i + 1}" transform="translate(${shift} 0)"`);
    next = target;
    firstShift = shift;
  }
  // Keep the D's opening aligned with the inner arc when space is tight.
  const bodyScale = 1 + Math.min(0, firstShift) / (162.15 - 54.8);
  return svg.replace('id="d-body"', `id="d-body" transform="translate(54.8 0) scale(${bodyScale} 1) translate(-54.8 0)"`);
}

export const GET: APIRoute<{ part: LogoPart; height: number }> = async ({ props: { part, height } }) => {
  const { viewBox, ratio } = logoCrops[part];
  const width = Math.round(height * ratio);
  const master = await readFile("public/identity/full-logo.svg", "utf8");
  // Sample the original outlines before reducing them to their final device pixels.
  const samples = 8;
  let svg = master.replace(/<svg\b[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${width * samples}" height="${height * samples}" viewBox="${viewBox}">`);
  if (part === "mark") svg = hintWaves(svg, width, height);
  else {
    const sloganStroke = Math.min(0.65, 15 / height);
    const nameStroke = Math.min(0.25, 6 / height);
    svg = svg.replace('id="slogan"', `id="slogan" stroke="white" stroke-linejoin="round" stroke-width="${sloganStroke}"`)
      .replace('id="name-alfa-audio"', `id="name-alfa-audio" stroke="white" stroke-linejoin="round" stroke-width="${nameStroke}"`);
  }
  const coverage = await sharp(Buffer.from(svg)).extractChannel("alpha").raw().toBuffer();
  const alpha = await sharp(coverage, { raw: { width: width * samples, height: height * samples, channels: 1 } })
    .resize(width, height, { kernel: "lanczos3" }).greyscale().raw().toBuffer();
  // Lift partial coverage so thin white strokes hold their contrast on the dark header.
  for (let i = 0; i < alpha.length; i++) alpha[i] = Math.round(255 * (alpha[i] / 255) ** 0.76);
  const png = await sharp({ create: { width, height, channels: 3, background: "#fff" } })
    .joinChannel(alpha, { raw: { width, height, channels: 1 } }).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
