import type { LngLatLike, Map } from 'maplibre-gl';

const tileSize = 512;
const targetSpacing = 58;
const majorInterval = 4;
const tickArm = 3.5;

type Guide = { index: number; offset: number };

function guides(origin: number, spacing: number, extent: number): Guide[] {
  const first = Math.ceil((-tickArm - origin) / spacing);
  const last = Math.floor((extent + tickArm - origin) / spacing);
  const lines: Guide[] = [];
  for (let index = first; index <= last; index++) {
    lines.push({ index, offset: origin + index * spacing });
  }
  return lines;
}

function grainAt(x: number, y: number): number {
  const hash = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77);
  return (Math.imul(hash ^ (hash >>> 16), 0xc2b2ae3d) >>> 0) / 0x100000000;
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  origin: { x: number; y: number },
  width: number,
  height: number,
  spacing: number,
  weight: number,
) {
  ctx.strokeStyle = '#e0e0e0';
  const columns = guides(origin.x, spacing, width);
  const rows = guides(origin.y, spacing, height);
  const major = (line: Guide) => line.index % majorInterval === 0;
  const majorColumns = columns.filter(major);
  const majorRows = rows.filter(major);

  function segment(x1: number, y1: number, x2: number, y2: number) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }

  function axes(xs: Guide[], ys: Guide[]) {
    ctx.beginPath();
    for (const { offset } of xs) segment(offset, 0, offset, height);
    for (const { offset } of ys) segment(0, offset, width, offset);
  }

  function stroke(opacity: number, size: number) {
    ctx.globalAlpha = opacity * weight;
    ctx.lineWidth = size;
    ctx.stroke();
  }

  axes(columns.filter((line) => !major(line)), rows.filter((line) => !major(line)));
  stroke(0.067, 0.64);

  axes(majorColumns, majorRows);
  stroke(0.010, 1.95);
  stroke(0.019, 1.6);
  stroke(0.107, 0.76);

  ctx.beginPath();
  for (const { offset: x } of majorColumns) {
    for (const { offset: y } of majorRows) {
      segment(x - tickArm, y, x + tickArm, y);
      segment(x, y - tickArm, x, y + tickArm);
    }
  }
  stroke(0.16, 0.84);

  ctx.beginPath();
  const fleck = Math.min(1.8, spacing * 0.024);
  for (const x of majorColumns) {
    for (const y of rows) {
      const grain = grainAt(x.index, y.index);
      if (grain < 0.5) continue;
      const top = y.offset + (0.15 + grain * 0.69) * spacing;
      segment(x.offset, top, x.offset, top + fleck);
    }
  }
  for (const y of majorRows) {
    for (const x of columns) {
      const grain = grainAt(y.index, x.index + 23);
      if (grain < 0.5) continue;
      const left = x.offset + (0.15 + grain * 0.69) * spacing;
      segment(left, y.offset, left + fleck, y.offset);
    }
  }
  stroke(0.096, 0.82);
}

export function createMapGridRenderer(anchor: LngLatLike) {
  let last: { canvas: HTMLCanvasElement; x: number; y: number; zoom: number; width: number; height: number; ratio: number } | undefined;

  return (canvas: HTMLCanvasElement, map: Map) => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const { x, y } = map.project(anchor);
    const zoom = map.getZoom();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (last?.canvas === canvas && last.x === x && last.y === y && last.zoom === zoom
      && last.width === width && last.height === height && last.ratio === ratio) return;
    last = { canvas, x, y, zoom, width, height, ratio };

    const backingWidth = Math.round(width * ratio);
    const backingHeight = Math.round(height * ratio);
    if (canvas.width !== backingWidth) canvas.width = backingWidth;
    if (canvas.height !== backingHeight) canvas.height = backingHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(backingWidth / width, 0, 0, backingHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Nested subdivisions share the same Mercator origin. Only their opacity
    // changes when the next division becomes readable at the current zoom.
    const world = tileSize * 2 ** zoom;
    const resolution = Math.log2(world / targetSpacing);
    const level = Math.floor(resolution);
    const fraction = resolution - level;
    const fade = Math.max(0, Math.min(1, (fraction - 0.36) / 0.56));
    const finer = fade * fade * (3 - 2 * fade);
    const spacing = world / 2 ** level;
    if (finer < 1) drawGrid(ctx, { x, y }, width, height, spacing, 1 - finer);
    if (finer > 0) drawGrid(ctx, { x, y }, width, height, spacing / 2, finer);
  };
}
