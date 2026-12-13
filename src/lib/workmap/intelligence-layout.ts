import { overlap, type LabelBox } from './project-labels';

export type Fragment = 'wide' | 'detail' | 'tags' | 'description' | 'read-more';
type Size = { width: number; height: number };
type Point = { x: number; y: number };
type Sector = { fragment: Fragment; angle: number; radius: number };

export type Intelligence = {
  slug: string;
  titleAnchor: number;
  sectors: Sector[];
  obstacles: LabelBox[];
};

// Sample once on arrival. Measuring text or resizing reuses these bearings and distances.
export function arrangeIntelligence(slug: string, obstacles: LabelBox[], photoCount: number,
  previous?: Intelligence, view?: { showTags?: boolean; showDescription?: boolean; tags: readonly string[] }): Intelligence {
  const order: Fragment[] = [];
  if (photoCount > 0) order.push('wide');
  if (photoCount > 1) order.push('detail');
  if (view?.showDescription !== false) order.push('description');
  if (view?.showTags !== false && (!view || view.tags.length)) order.push('tags');
  order.push('read-more');
  for (let i = order.length - 1; i > 0; i--) {
    const pick = Math.floor(Math.random() * (i + 1));
    [order[i], order[pick]] = [order[pick], order[i]];
  }

  const rotation = Math.random() * 2 * Math.PI;
  const spacing = 2 * Math.PI / order.length;
  const sectors = order.map((fragment, index) => ({
    fragment,
    angle: rotation + (index + (Math.random() - 0.5) * 0.66) * spacing,
    radius: 0.78 + Math.random() * 0.44,
  }));
  if (previous) {
    const similar = sectors.filter(({ fragment, angle }) => {
      const last = previous.sectors.find((sector) => sector.fragment === fragment);
      return last && Math.cos(angle - last.angle) > Math.cos(Math.PI / 3);
    });
    if (similar.length >= 3) {
      for (const sector of sectors) sector.angle += Math.PI;
    }
  }
  return { slug, obstacles, titleAnchor: 35 + Math.random() * 30, sectors };
}

export type Placement = Point & { leader: string; scale: number };
export type IntelligenceBounds = { intel: Intelligence; boxes: LabelBox[] };
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

function footprint({ x, y }: Point, { width, height }: Size, pad: number): LabelBox {
  return { x: x - width / 2 - pad, y: y - height / 2 - pad, width: width + 2 * pad, height: height + 2 * pad };
}

function fragmentOptions(target: Point, size: Size, limit: Point, gap: number, occupied: LabelBox[], mapLabels: LabelBox[], allowOverlap: boolean) {
  const preferredBox = footprint(target, size, gap);
  const nearby = mapLabels.filter((box) => overlap(preferredBox, box) > 0);
  // The nearest free center lies at the sampled point, a rectangle edge, or
  // the viewport inset. Considering both axes lets items pass either side of a label.
  const xs = new Set([target.x, -limit.x, limit.x]);
  const ys = new Set([target.y, -limit.y, limit.y]);
  for (const box of [...occupied, ...nearby]) {
    xs.add(clamp(Math.floor(box.x - size.width / 2 - gap), -limit.x, limit.x));
    xs.add(clamp(Math.ceil(box.x + box.width + size.width / 2 + gap), -limit.x, limit.x));
    ys.add(clamp(Math.floor(box.y - size.height / 2 - gap), -limit.y, limit.y));
    ys.add(clamp(Math.ceil(box.y + box.height + size.height / 2 + gap), -limit.y, limit.y));
  }
  const options: (Point & { area: number; cost: number })[] = [];
  for (const x of xs) {
    for (const y of ys) {
      const box = footprint({ x, y }, size, gap);
      const area = occupied.reduce((sum, other) => sum + overlap(box, other), 0);
      if (area && !allowOverlap) continue;
      const cost = (x - target.x) ** 2 + (y - target.y) ** 2
        + 2 * mapLabels.reduce((sum, other) => sum + overlap(box, other), 0);
      options.push({ x, y, area, cost });
    }
  }
  return options.sort((a, b) => a.area - b.area || a.cost - b.cost);
}

function leader(x: number, y: number, size: Size) {
  // Stop just short of the facing edge of the image or text.
  const horizontal = Math.abs(x) - size.width / 2 > Math.abs(y) - size.height / 2;
  const endX = horizontal ? x - Math.sign(x) * (size.width / 2 + 5) : x;
  const endY = horizontal ? y : y - Math.sign(y) * (size.height / 2 + 5);
  const bendX = endX - (horizontal ? Math.sign(x) * 12 : 0);
  const bendY = endY - (horizontal ? 0 : Math.sign(y) * 12);
  const distance = Math.max(1, Math.hypot(bendX, bendY));
  return `M ${12 * bendX / distance} ${12 * bendY / distance} L ${bendX} ${bendY} L ${endX} ${endY}`;
}

export function placeIntelligence(
  intel: Intelligence, width: number, height: number, sizes: Record<Fragment, Size>, title: Size,
  controls?: LabelBox,
) {
  const compact = width < 580;
  const short = height < 300;
  const radiusX = Math.min(width * (compact ? 0.44 : 0.29), 340);
  const radiusY = Math.min(height * (compact ? 0.32 : 0.27), 215);
  // The fragment coordinates are relative to the selected pin at map centre.
  const toolbar = controls && { ...controls, x: controls.x - width / 2, y: controls.y - height / 2 };
  function fit(photoScale: number, gap: number, inset: number, allowOverlap = false) {
    const occupied: LabelBox[] = [
      { x: -title.width * (compact ? 0.5 : intel.titleAnchor / 100) - gap, y: -title.height - 18 - gap,
        width: title.width + 2 * gap, height: title.height + 2 * gap },
      { x: 14 - gap, y: 14 - gap, width: 94 + 2 * gap, height: 39 + 2 * gap },
      { x: -17, y: -17, width: 34, height: 34 },
    ];
    if (toolbar) occupied.push(toolbar);
    const pieces = intel.sectors.map(({ fragment, angle, radius }) => {
      const scale = fragment === 'wide' || fragment === 'detail' ? photoScale : 1;
      const size = { width: sizes[fragment].width * scale, height: sizes[fragment].height * scale };
      const limit = {
        x: Math.max(0, (width - size.width) / 2 - inset),
        y: Math.max(0, (height - size.height) / 2 - inset),
      };
      const target = {
        x: clamp(Math.round(Math.cos(angle) * Math.min(radiusX, limit.x) * radius), -limit.x, limit.x),
        y: clamp(Math.round(Math.sin(angle) * Math.min(radiusY, limit.y) * radius), -limit.y, limit.y),
      };
      return { fragment, scale, size, limit, target, priority: short ? size.height : size.width * size.height };
    }).sort((a, b) => b.priority - a.priority);
    if (!allowOverlap && pieces.some(({ size }) => size.width + 2 * inset > width || size.height + 2 * inset > height)) return;

    // Revisit an earlier photo position if it uses the only space left for text.
    const positions = {} as Record<Fragment, Placement>;
    let attempts = 0;
    const place = (index: number): boolean => {
      if (index === pieces.length) return true;
      const { fragment, scale, size, limit, target } = pieces[index];
      const options = fragmentOptions(target, size, limit, gap, occupied, intel.obstacles, allowOverlap);
      if (toolbar && allowOverlap) {
        // Even on very short maps prefer a readable link over a covered one.
        options.sort((a, b) => overlap(footprint(a, size, gap), toolbar) - overlap(footprint(b, size, gap), toolbar));
      }
      for (const { x, y } of options) {
        if (++attempts > 500) return false;
        occupied.push(footprint({ x, y }, size, gap));
        if (place(index + 1)) {
          positions[fragment] = { x, y, scale, leader: leader(x, y, size) };
          return true;
        }
        occupied.pop();
      }
      return false;
    };
    if (place(0)) return { positions, bounds: { intel, boxes: occupied.filter(box => box !== toolbar) } };
  }
  const roomy = fit(1, short ? 2 : 4, short ? 5 : compact ? 13 : 26);
  if (roomy) return roomy;
  // First use the space right out to the edges. Only shrink photos when that still cannot fit.
  for (let percent = 100; percent >= 50; percent -= 5) {
    const tight = fit(percent / 100, 1, 2);
    if (tight) return tight;
  }
  return fit(0.5, 1, 2, true)!;
}
