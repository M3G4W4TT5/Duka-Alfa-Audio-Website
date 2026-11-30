import type { CaseStudy } from '../../data/workmap/cases';

export const pinNameSize = 11;

export type MapLabelWidths = { projects: ReadonlyMap<string, number>; cityEms: ReadonlyMap<string, number> };

export function measureMapLabels(cases: readonly CaseStudy[], family: string): MapLabelWidths {
  const context = document.createElement('canvas').getContext('2d');
  if (context) context.font = `500 ${pinNameSize}px ${family}`;
  const projects = new Map(cases.map(({ slug, title }) => {
    const advance = context?.measureText(title).width ?? title.length * pinNameSize * 0.6;
    return [slug, Math.ceil(advance) + 9];
  }));

  // Store advances in em so zooming only scales the measurements.
  if (context) context.font = `900 100px ${family}`;
  const names = new Set(cases.map(({ city }) => city));
  const cityEms = new Map(Array.from(names, (name) => [
    name, (context?.measureText(name).width ?? name.length * 60) / 100,
  ]));
  return { projects, cityEms };
}

type ProjectMark = {
  key: string;
  x: number;
  y: number;
  scale: number;
  interactive: boolean;
  study?: CaseStudy;
};

export type LabelBox = { x: number; y: number; width: number; height: number };

export function overlap(a: LabelBox, b: LabelBox) {
  const x = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const y = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return Math.max(0, x) * Math.max(0, y);
}

type Size = Pick<LabelBox, 'width' | 'height'>;
const labelInset = 6;

export type LabelRequest = {
  key: string;
  x: number;
  y: number;
  slots: readonly (LabelBox | undefined)[];
  blockers?: readonly LabelBox[];
  priority?: boolean;
};

export type LabelPose = { box: LabelBox; opacity: number };
type LabelOffset = Size & { x: number; y: number; opacity: number };

export function createLabelPlacer() {
  const previousSlots = new Map<string, number>();
  const offsets = new Map<string, LabelOffset>();
  let lastFrame: number | undefined;

  return (requests: readonly LabelRequest[], obstacles: readonly LabelBox[], now: number, instant: boolean) => {
    const assigned = new Map<string, LabelBox>();
    const occupied = [...obstacles];
    const cost = (box: LabelBox, { blockers = [] }: LabelRequest) =>
      occupied.reduce((sum, other) => sum + overlap(box, other), 0)
      + blockers.reduce((sum, other) => sum + overlap(box, other), 0);
    const reserve = ({ key, slots }: LabelRequest, index: number) => {
      const box = slots[index]!;
      previousSlots.set(key, index);
      assigned.set(key, box);
      occupied.push(box);
    };

    function placeGroup(group: readonly LabelRequest[]) {
      // Reserve valid incumbent positions before a newly visible label can claim them.
      for (const request of group) {
        const oldSlot = previousSlots.get(request.key);
        const box = oldSlot === undefined ? undefined : request.slots[oldSlot];
        if (oldSlot !== undefined && box && cost(box, request) === 0) reserve(request, oldSlot);
      }
      for (const request of group) {
        if (assigned.has(request.key)) continue;
        let best = -1;
        let bestCost = Infinity;
        const oldSlot = previousSlots.get(request.key);
        for (const [index, box] of request.slots.entries()) {
          if (!box) continue;
          const clearance = { x: box.x - 2, y: box.y - 2, width: box.width + 4, height: box.height + 4 };
          const area = cost(box, request);
          if (!request.blockers && area > 0) continue;
          // Prefer room to spare on a new placement. At tight project scales keep
          // the previous slot when the new alternative only wins by a pixel or two.
          const score = area * 10 + Math.min(25, cost(clearance, request)) - (index === oldSlot ? 260 : 0);
          if (score < bestCost) { best = index; bestCost = score; }
        }
        if (best >= 0) reserve(request, best);
      }
    }
    // Regional cluster labels keep their prominence when nearby towns crowd in.
    placeGroup(requests.filter(({ priority }) => priority));
    placeGroup(requests.filter(({ priority }) => !priority));

    const elapsed = lastFrame === undefined ? 0 : Math.min(now - lastFrame, 32);
    lastFrame = now;
    const blend = 1 - 2 ** (-elapsed / 26);
    const poses = new Map<string, LabelPose>();
    const visible = new Set<string>();
    let moving = false;
    for (const { key, x, y } of requests) {
      visible.add(key);
      const box = assigned.get(key);
      const target = box && { x: box.x - x, y: box.y - y, width: box.width, height: box.height };
      let offset = offsets.get(key);
      if (instant || !offset) {
        if (!target) { offsets.delete(key); continue; }
        offset = { ...target, opacity: 1 };
        offsets.set(key, offset);
      } else if (!target) {
        offset.opacity = Math.max(0, offset.opacity - elapsed / 90);
        moving ||= offset.opacity > 0;
      } else {
        const distance = Math.hypot(target.x - offset.x, target.y - offset.y);
        if (distance > 36 && offset.opacity > 0) {
          // Crossing the marker or its neighbours looks like another label taking
          // over. Fade at the old slot before bringing the text into the new one.
          offset.opacity = Math.max(0, offset.opacity - elapsed / 80);
          moving = true;
        } else {
          const amount = distance <= 0.25 || offset.opacity === 0 ? 1 : Math.min(blend, 12 / distance);
          offset.x += (target.x - offset.x) * amount;
          offset.y += (target.y - offset.y) * amount;
          offset.width = target.width;
          offset.height = target.height;
          offset.opacity = Math.min(1, offset.opacity + elapsed / 110);
          moving ||= amount !== 1 || offset.opacity < 1;
        }
      }
      if (offset.opacity > 0) poses.set(key, { box: { x: x + offset.x, y: y + offset.y, width: offset.width, height: offset.height }, opacity: offset.opacity });
    }
    for (const key of offsets.keys()) if (!visible.has(key)) offsets.delete(key);
    return { poses, boxes: [...assigned.values()], moving };
  };
}

export function projectLabelRequests(
  pins: readonly ProjectMark[], width: number, height: number, dotSize: number,
  widths: ReadonlyMap<string, number>,
): LabelRequest[] {
  // A label can sit inside its own button, but a neighbouring 48px hit target
  // would intercept clicks even where its dot is visually clear.
  const hitTargets = pins.filter((pin) => pin.interactive).map((pin) => ({
    key: pin.key, x: pin.x - 24, y: pin.y - 24, width: 48, height: 48,
  }));
  const lineHeight = 17;

  return pins.flatMap((pin) => {
    if (!pin.interactive || !pin.study) return [];
    const labelWidth = Math.min(width - labelInset * 2, widths.get(pin.study.slug) ?? width - labelInset * 2);
    const gap = Math.ceil(dotSize * pin.scale / 2) + 7;
    const options = [
      [pin.x + gap, pin.y - lineHeight / 2],
      [pin.x - labelWidth - gap, pin.y - lineHeight / 2],
      [pin.x - labelWidth / 2, pin.y + gap],
      [pin.x - labelWidth / 2, pin.y - gap - lineHeight],
      [pin.x + gap, pin.y + gap], [pin.x - labelWidth - gap, pin.y + gap],
      [pin.x + gap, pin.y - gap - lineHeight], [pin.x - labelWidth - gap, pin.y - gap - lineHeight],
    ];
    for (const left of [pin.x - labelWidth / 2, pin.x + gap, pin.x - labelWidth - gap]) {
      options.push([left, pin.y + gap + lineHeight], [left, pin.y - gap - 2 * lineHeight]);
    }
    return [{ key: pin.key, x: pin.x, y: pin.y, slots: options.map(([left, top]) => ({
      x: Math.max(labelInset, Math.min(left, width - labelInset - labelWidth)),
      y: Math.max(labelInset, Math.min(top, height - labelInset - lineHeight)),
      width: labelWidth, height: lineHeight,
    })), blockers: [{ x: pin.x - 7, y: pin.y - 7, width: 14, height: 14 }, ...hitTargets.filter((other) => other.key !== pin.key)] }];
  });
}
