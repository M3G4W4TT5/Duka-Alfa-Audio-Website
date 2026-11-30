import Supercluster from 'supercluster';
import type { CaseStudy } from '../../data/workmap/cases';
import { caseCities } from './city-destinations';

type CaseProperties = { study: CaseStudy };
type CityIndex = Supercluster<CaseProperties, Record<string, never>>;
type CaseIndex = ReadonlyMap<string, CityIndex>;
type Feature = ReturnType<CityIndex['getClusters']>[number];

export type ZoomPin = {
  key: string;
  at: [number, number];
  study?: CaseStudy;
  cluster?: { city: string; studies: readonly CaseStudy[] };
  from?: [number, number];
  progress: number;
  scale: number;
  opacity: number;
  interactive: boolean;
  settleZoom?: number;
};

const region: [number, number, number, number] = [-180, -85, 180, 85];
const maxClusterLevel = 15;
const venueLevel = 13;
const transitionStart = 0.38;
const transitionEnd = 0.76;
const maxTransitionStep = 0.14;

export function createCaseIndex(cases: readonly CaseStudy[]): CaseIndex {
  return new Map(caseCities(cases).map(({ name, studies }) => [name,
    new Supercluster<CaseProperties, Record<string, never>>({ radius: 48, maxZoom: maxClusterLevel })
      .load(studies.map((study) => ({ type: 'Feature', properties: { study },
        geometry: { type: 'Point', coordinates: study.coordinates } }))),
  ]));
}

// Keep the city groups at regional scale. At higher magnification query the
// index with a smaller effective screen radius, then expose shared-site jobs.
function clusterLevel(level: number) {
  return level >= venueLevel ? maxClusterLevel + 1 : level + Math.min(2, Math.max(0, level - 8));
}

export function individualZoom(index: CaseIndex, study: CaseStudy, zoom: number, maxZoom: number) {
  const city = index.get(study.city);
  if (!city) return zoom;
  for (let level = Math.floor(zoom); level <= venueLevel; level++) {
    if (city.getClusters(region, clusterLevel(level)).some(({ properties }) =>
      'study' in properties && properties.study.slug === study.slug)) {
      return Math.min(maxZoom, Math.max(zoom, level - 1 + transitionEnd));
    }
  }
  return zoom;
}

function toPin(city: string, index: CityIndex, feature: Feature): ZoomPin {
  const at = feature.geometry.coordinates as ZoomPin['at'];
  const props = feature.properties;
  const visual = { at, progress: 1, scale: 1, opacity: 1, interactive: true };
  if ('study' in props) return { ...visual, key: props.study.slug, study: props.study };
  const studies = index.getLeaves(props.cluster_id, props.point_count).map(({ properties }) => properties.study);
  return { ...visual, key: `cluster:${city}:${props.cluster_id}`, cluster: { city, studies } };
}

export function createZoomPins(index: CaseIndex) {
  const levels = new Map<number, ZoomPin[]>();
  let visualZoom: number | undefined;

  function pinsAt(level: number) {
    const saved = levels.get(level);
    if (saved) return saved;
    const pins = [...index].flatMap(([city, tree]) => tree.getClusters(region, clusterLevel(level))
      .map((feature) => toPin(city, tree, feature)));
    levels.set(level, pins);
    return pins;
  }

  function layoutChanges(level: number) {
    const low = pinsAt(level);
    const high = pinsAt(level + 1);
    return low.length !== high.length || low.some((pin) => !high.some((next) => next.key === pin.key));
  }

  // Skip zoom ranges with identical layouts. Cross ranges with a split or merge
  // over multiple frames even if a fast wheel gesture skips the whole band.
  function approach(current: number, target: number) {
    while (current < target) {
      const level = Math.floor(current);
      const start = level + transitionStart;
      const end = level + transitionEnd;
      if (current < end && target > start && layoutChanges(level)) {
        return Math.min(target, end, Math.max(current, start) + maxTransitionStep);
      }
      current = Math.min(target, level + 1);
    }
    while (current > target) {
      const level = Math.ceil(current) - 1;
      const start = level + transitionStart;
      const end = level + transitionEnd;
      if (current > start && target < end && layoutChanges(level)) {
        return Math.max(target, start, Math.min(current, end) - maxTransitionStep);
      }
      current = Math.max(target, level);
    }
    return target;
  }

  function layout(zoom: number, instant: boolean): ZoomPin[] {
    const level = Math.floor(zoom);
    if (zoom >= level + transitionEnd) return pinsAt(level + 1);
    const coarse = pinsAt(level);
    if (instant || zoom <= level + transitionStart) return coarse;
    const fine = pinsAt(level + 1);
    const amount = (zoom - (level + transitionStart)) / (transitionEnd - transitionStart);

    // A child belongs to the same parent as any one of its leaves. Unchanged pins keep their keys.
    const parentByCase = new Map<string, ZoomPin>();
    const fineKeys = new Set(fine.map((pin) => pin.key));
    const split = coarse.filter((pin) => !fineKeys.has(pin.key));
    for (const parent of split) {
      if (!parent.cluster) continue;
      for (const study of parent.cluster.studies) {
        parentByCase.set(study.slug, parent);
      }
    }
    const progress = amount * amount * (3 - 2 * amount);
    const childrenInteractive = progress >= 0.58;
    const parents = split.map((pin) => ({
      ...pin, scale: 1 - progress * 0.82, opacity: 1 - progress, interactive: !childrenInteractive,
    }));
    const children = fine.map((pin) => {
      const slug = pin.study?.slug ?? pin.cluster?.studies[0].slug;
      const parent = slug ? parentByCase.get(slug) : undefined;
      return !parent ? pin : {
        ...pin, from: parent.at, progress, scale: 0.55 + 0.45 * progress,
        opacity: progress, interactive: childrenInteractive, settleZoom: level + transitionEnd,
      };
    });
    return [...parents, ...children];
  }

  function advance(zoom: number, instant: boolean) {
    visualZoom = instant || visualZoom === undefined ? zoom : approach(visualZoom, zoom);
    return { marks: layout(visualZoom, instant), moving: visualZoom !== zoom };
  }

  return { advance };
}
