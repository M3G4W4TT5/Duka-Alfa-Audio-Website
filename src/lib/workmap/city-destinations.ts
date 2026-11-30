import { MercatorCoordinate, type LngLat, type Map as MapLibreMap } from 'maplibre-gl';
import type { CaseStudy } from '../../data/workmap/cases';

export type City = { name: string; at: LngLat; studies: CaseStudy[] };
type Side = 'top' | 'right' | 'bottom' | 'left';
export type EdgeDestination = { city: City; side: Side; x: number; y: number };

export function caseCities(cases: readonly CaseStudy[]): City[] {
  const groups = new Map<string, CaseStudy[]>();
  for (const study of cases) {
    if (!groups.has(study.city)) groups.set(study.city, []);
    groups.get(study.city)?.push(study);
  }
  return [...groups].map(([name, studies]) => {
    let x = 0;
    let y = 0;
    for (const study of studies) {
      const point = MercatorCoordinate.fromLngLat(study.coordinates);
      x += point.x;
      y += point.y;
    }
    return { name, at: new MercatorCoordinate(x / studies.length, y / studies.length).toLngLat(), studies };
  });
}

export function edgeDestinations(
  map: MapLibreMap, cities: readonly City[], visible: ReadonlySet<string>, width: number, height: number,
): EdgeDestination[] {
  const edges: Record<Side, EdgeDestination[]> = { top: [], right: [], bottom: [], left: [] };
  const inset = 32;
  const cornerGap = 45;
  for (const city of cities) {
    if (visible.has(city.name)) continue;
    const point = map.project(city.at);
    const dx = point.x - width / 2;
    const dy = point.y - height / 2;
    if (!dx && !dy) continue;
    const tx = (width / 2 - inset) / Math.abs(dx);
    const ty = (height / 2 - inset) / Math.abs(dy);
    const side: Side = tx < ty ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'top' : 'bottom');
    const t = Math.min(tx, ty);
    edges[side].push({ city, side, x: width / 2 + dx * t, y: height / 2 + dy * t });
  }
  return Object.values(edges).flatMap((items) => {
    if (!items.length) return items;
    const axis = items[0].side === 'top' || items[0].side === 'bottom' ? 'x' : 'y';
    const length = axis === 'x' ? width : height;
    const start = Math.min(inset + cornerGap, length / 2);
    const end = length - start;
    const gap = Math.min(axis === 'x' ? 76 : 50, (end - start) / Math.max(1, items.length - 1));
    items.sort((a, b) => a[axis] - b[axis]);
    let next = start;
    for (const item of items) {
      item[axis] = Math.max(next, Math.min(end, item[axis]));
      next = item[axis] + gap;
    }
    next = end;
    for (const item of [...items].reverse()) {
      item[axis] = Math.min(next, item[axis]);
      next = item[axis] - gap;
    }
    return items;
  });
}
