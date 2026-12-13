import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { LngLat, LngLatBounds, Map, MercatorCoordinate } from 'maplibre-gl';
import type { CaseStudy } from '../../data/workmap/cases';
import { copy, caseStudies } from '../../lib/content';
import { createMapStyle, PIN_RED } from '../../lib/workmap/map-style';
import { createMapGridRenderer } from '../../lib/workmap/map-grid';
import { createCaseIndex, createZoomPins, individualZoom, type ZoomPin } from '../../lib/workmap/zoom-pins';
import { caseCities, edgeDestinations, type City, type EdgeDestination } from '../../lib/workmap/city-destinations';
import { createLabelPlacer, measureMapLabels, pinNameSize, projectLabelRequests, type LabelBox, type LabelPose, type LabelRequest, type MapLabelWidths } from '../../lib/workmap/project-labels';
import { arrangeIntelligence, type Intelligence, type IntelligenceBounds } from '../../lib/workmap/intelligence-layout';
import CaseIntelligence from './CaseIntelligence';
import { nearestPin, usePinHover } from './usePinHover';
import 'maplibre-gl/dist/maplibre-gl.css';
import './case-map.css';

// The regional overview spans the coast and Kosovo, with Prishtina northeast of center.
const OVERVIEW_CENTER: [number, number] = [20.64, 42.33];
const OVERVIEW_NORTH = 43.25;
const REGION: [number, number, number, number] = [16.8, 39.25, 25.3, 45.3];
const localPoint = (lng: number, lat: number) => lng >= 17.1 && lng <= 25 && lat >= 39.5 && lat <= 45;
const international = caseStudies.some(study => !localPoint(...study.coordinates));
const MIN_ZOOM = 5.4;
const CITY_DETAIL_ZOOM = 11.4;
const CITY_TRAVEL_TIME = 1760;
const PREVIEW_ZOOM = 9.8;
const PIN_COLOR_TIME = 150;
const RETICLE_SNAP_RADIUS = 28;
const RETICLE_RELEASE_RADIUS = 44;
const edgeKey = (city: City) => `edge:${city.name}`;
// Give neighbouring towns different preferred sides at regional scale.
const cityLabelSide: Readonly<Record<string, readonly [number, number]>> = {
  Prishtina: [-1, 1],
  'Hajkobillë': [1, -1],
  Kukaj: [1, 1],
  Ulcinj: [-1, 1],
  'Shëngjin': [1, -1],
};

type Pin = ZoomPin & {
  x: number;
  y: number;
  offscreen?: boolean;
  site?: { x: number; y: number };
};

type MapGeometry = {
  pins: Pin[];
  cities: { name: string; x: number; y: number; priority: boolean }[];
  edges: EdgeDestination[];
  tints: ReadonlyMap<string, number>;
  representatives: ReadonlyMap<string, string>;
  anchorKey?: string;
  zoom: number;
  width: number;
  height: number;
  labelWidths: MapLabelWidths;
};

type Frame = MapGeometry & {
  controls?: LabelBox;
  cityLabels: ReadonlyMap<string, LabelPose>;
  projectLabels: ReadonlyMap<string, LabelPose>;
};

type Journey = { study: CaseStudy; arrived?: boolean; approaching: boolean; frame?: number };
type PinColorChange = { from: number; to: number; started: number };

const emptyFrame: Frame = {
  pins: [], cities: [], edges: [], tints: new globalThis.Map(), representatives: new globalThis.Map(), zoom: 0, width: 0, height: 0,
  labelWidths: { projects: new globalThis.Map(), cityEms: new globalThis.Map() },
  cityLabels: new globalThis.Map(), projectLabels: new globalThis.Map(),
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
const projectDiameter = (zoom: number) => clamp(6 + (zoom - 10) * 1.4, 6, 16);

function minimumZoomAt(map: Map, location: LngLat, screen?: { x: number; y: number }) {
  const bounds = map.getMaxBounds();
  if (!bounds) return MIN_ZOOM;
  const point = MercatorCoordinate.fromLngLat(location);
  const northwest = MercatorCoordinate.fromLngLat(bounds.getNorthWest());
  const southeast = MercatorCoordinate.fromLngLat(bounds.getSouthEast());
  const { clientWidth, clientHeight } = map.getContainer();
  const x = screen?.x ?? clientWidth / 2;
  const y = screen?.y ?? clientHeight / 2;
  // Stop before the map bounds push the pin away from its current screen position.
  const worldPixels = Math.max(x / (point.x - northwest.x), (clientWidth - x) / (southeast.x - point.x),
    y / (point.y - northwest.y), (clientHeight - y) / (southeast.y - point.y));
  const fit = Math.log2(worldPixels / 512);
  return clamp(fit + 0.001, MIN_ZOOM, map.getMaxZoom());
}

function openingZoom(width: number, height: number, cities: readonly City[]) {
  const center = MercatorCoordinate.fromLngLat(OVERVIEW_CENTER);
  const north = MercatorCoordinate.fromLngLat([OVERVIEW_CENTER[0], OVERVIEW_NORTH]);
  const edges = cities.filter(city => localPoint(city.at.lng, city.at.lat)).map((city) => MercatorCoordinate.fromLngLat(city.at));
  const dx = Math.max(0, ...edges.map((at) => Math.abs(center.x - at.x)));
  const dy = center.y - north.y;
  const padding = Math.min(32, width * 0.075);
  return clamp(Math.log2(Math.min(
    (width / 2 - padding) / (512 * dx),
    (height / 2) / (512 * dy),
  )), MIN_ZOOM, CITY_DETAIL_ZOOM);
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function holdCamera(map: Map) {
  map.stop();
  map.dragPan.disable();
  map.scrollZoom.disable();
  map.touchZoomRotate.disable();
  map.keyboard.disable();
}

function enableNavigation(map: Map) {
  map.dragPan.enable();
  map.scrollZoom.enable();
  map.touchZoomRotate.enable();
  map.keyboard.enable();
}

function isCentered(map: Map, study: CaseStudy) {
  const point = map.project(study.coordinates);
  const { clientWidth, clientHeight } = map.getContainer();
  return Math.hypot(point.x - clientWidth / 2, point.y - clientHeight / 2) < 0.5;
}

function ease(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

function clusterSize(count: number) {
  return Math.min(20, 5.7 + Math.sqrt(count) * 2.85);
}

// Separate performances at the same address in screen space. The selected
// project stays on the geographic point, also used for the coordinate readout.
function spreadSharedSites(map: Map, pins: Pin[], anchorKey: string | undefined, width: number, height: number) {
  const groups = new globalThis.Map<string, Pin[]>();
  for (const pin of pins) {
    if (!pin.study || pin.offscreen) continue;
    const key = pin.at.map((n) => n.toFixed(4)).join(',');
    const group = groups.get(key);
    if (group) group.push(pin);
    else groups.set(key, [pin]);
  }
  const sites = [...groups.values()].map((group) => {
    const anchor = group.find((pin) => pin.key === anchorKey) ?? group[0];
    return { anchor, group, center: map.project(anchor.at) };
  });
  const occupied = sites.map(({ center }) => ({ x: center.x, y: center.y }));
  for (const { anchor, group, center } of sites) {
    const others = group.filter((pin) => pin !== anchor);
    others.forEach((pin, i) => {
      const angle = (i + 0.14) * 2 * Math.PI / others.length;
      const positions = [42, 56, 70].flatMap((radius) => [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6].map((step) => {
        const direction = angle + step * Math.PI / 6;
        return { x: center.x + radius * Math.cos(direction), y: center.y + radius * Math.sin(direction) };
      }));
      const point = positions.find(({ x, y }) => x >= 10 && x <= width - 10 && y >= 10 && y <= height - 10
        && occupied.every((other) => Math.hypot(x - other.x, y - other.y) >= 25));
      if (!point) return;
      occupied.push(point);
      pin.site = { x: pin.x, y: pin.y };
      pin.x += (point.x - center.x) * pin.progress;
      pin.y += (point.y - center.y) * pin.progress;
    });
  }
}

function cityTextWidth(frame: MapGeometry, name: string, size: number) {
  return Math.ceil((frame.labelWidths.cityEms.get(name) ?? name.length * 0.6) * size);
}

function cityLabelSize({ width, zoom }: MapGeometry) {
  const regional = clamp(18 + width / 66, 22, 32);
  const magnification = clamp((zoom - MIN_ZOOM) / (CITY_DETAIL_ZOOM - MIN_ZOOM), 0, 1);
  return regional + (14 - regional) * magnification;
}

function edgeLabelSize(zoom: number) {
  return clamp(17.5 - (zoom - 8) * 0.55, 12.5, 18);
}

function edgeLabelObstacles(frame: MapGeometry): LabelBox[] {
  const size = edgeLabelSize(frame.zoom);
  return frame.edges.flatMap(({ city, side, x, y }) => {
    const width = cityTextWidth(frame, city.name, size) + 12;
    const height = Math.ceil(size * 1.1) + 8;
    const target = { x: x - 24, y: y - 24, width: 48, height: 48 };
    if (side === 'left') return [target, { x: x + 19, y: y - height / 2, width, height }];
    if (side === 'right') return [target, { x: x - width - 19, y: y - height / 2, width, height }];
    return [target, { x: x - width / 2, y: side === 'top' ? y + 19 : y - height - 19, width, height }];
  });
}

function cityLabelObstacles(frame: MapGeometry) {
  const occupied: LabelBox[] = [];
  for (const { x, y, cluster, scale, offscreen } of frame.pins) {
    if (offscreen) continue;
    const radius = (cluster ? clusterSize(cluster.studies.length) : projectDiameter(frame.zoom)) * scale / 2;
    const clearance = radius + 6;
    occupied.push({ x: x - clearance, y: y - clearance, width: 2 * clearance, height: 2 * clearance });
    if (cluster) {
      // Leave a gutter around the small count above and to the right of its pin.
      occupied.push({ x: x + radius - 3, y: y - radius - 22, width: String(cluster.studies.length).length * 8 + 18, height: 26 });
    }
  }
  for (const edge of frame.edges) {
    const r = clusterSize(edge.city.studies.length) / 2;
    occupied.push({ x: edge.x - r - 6, y: edge.y - r - 6, width: 2 * r + 12, height: 2 * r + 12 },
      { x: edge.x + r - 3, y: edge.y - r - 22, width: 28, height: 26 });
  }
  return occupied;
}

function cityLabelRequests(frame: MapGeometry): LabelRequest[] {
  const size = cityLabelSize(frame);
  return frame.cities.map(({ name, x, y, priority }) => {
    const width = cityTextWidth(frame, name, size);
    const height = size * 1.1;
    const [side, vertical] = cityLabelSide[name] ?? [1, 1];
    const slots = [
      [side, vertical, 16, 8], [side, vertical, 16, 13], [side, vertical, 16, 22], [side, vertical, 28, 12],
      [side, 0, 16, 0], [side, 0, 28, 0], [side, 0, 36, 0],
      [-side, vertical, 16, 8], [side, -vertical, 16, 8], [-side, -vertical, 16, 8], [0, vertical, 0, 19], [0, -vertical, 0, 19],
    ].map(([dx, dy, horizontalGap, verticalGap]) => ({
      x: x + dx * horizontalGap - (1 - dx) * width / 2,
      y: y + dy * verticalGap - (1 - dy) * height / 2, width, height,
    }));
    return { key: name, x, y, priority, slots: slots.map((box) => box.x >= 6 && box.y >= 6
      && box.x + width <= frame.width - 6 && box.y + height <= frame.height - 6 ? box : undefined) };
  });
}

function pinColorAt(change: PinColorChange, now: number) {
  const progress = ease(clamp((now - change.started) / PIN_COLOR_TIME, 0, 1));
  return change.from + (change.to - change.from) * progress;
}

function pinInk(tint: number | undefined) {
  return tint === undefined ? undefined : `color-mix(in srgb, var(--edge-white) ${(tint * 100).toFixed(2)}%, var(--case-red))`;
}

function coordinate(value: number, positive: string, negative: string, approx: boolean) {
  return <>{approx && <svg className="case-coordinate__approx" viewBox="0 0 10 6" role="img" aria-label="approximately">
    <title>~</title><path d="M.7 3.7Q2.6 .8 5 3T9.3 2.3" />
  </svg>}{Math.abs(value).toFixed(approx ? 2 : 5)}<svg className="case-coordinate__degree" viewBox="0 0 6 6" role="img" aria-label="degrees">
    <title>°</title><circle cx="3" cy="3" r="2" />
  </svg>{` ${value >= 0 ? positive : negative}`}</>;
}

function CameraCoordinate({ pin, width, height }: { pin: Pin; width: number; height: number }) {
  const [lng, lat] = pin.at;
  const approx = !!pin.study?.approximateLocation;
  const x = clamp(pin.x + 14, 8, width - 103);
  const y = clamp(pin.y + 14, 8, height - 48);
  return (
    <div className="case-coordinate" style={{
      left: x - pin.x, top: y - pin.y, '--return-x': `${pin.x - x}px`, '--return-y': `${pin.y - y}px`,
    } as CSSProperties} aria-label={approx ? 'Approximate project location' : 'Selected project coordinates'}>
      <span>{coordinate(lat, 'N', 'S', approx)}</span>
      <span>{coordinate(lng, 'E', 'W', approx)}</span>
    </div>
  );
}

function MapCredits({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  return (
    <aside className="map-credits" aria-label="Map data">
      {expanded && <div className="map-credits__notice" id="map-data-credits">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" aria-label="Copyright OpenStreetMap contributors (opens in a new tab)">
          <span className="map-credits__copyright" aria-hidden="true">C</span> OpenStreetMap contributors</a>
        <span className="map-credits__separator" aria-hidden="true" />
        {international && <><a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a></>}
        <a href="https://docs.protomaps.com/basemaps/downloads" target="_blank" rel="noopener noreferrer">Protomaps</a>
      </div>}
      <button
        className="map-credits__button"
        aria-label={expanded ? 'Hide map credits' : 'Show map credits'}
        aria-expanded={expanded}
        aria-controls={expanded ? 'map-data-credits' : undefined}
        onClick={onToggle}
        type="button"
      ><span aria-hidden="true" /></button>
    </aside>
  );
}

function CityEdge({ edge, tint, highlighted, onChoose }: {
  edge: EdgeDestination; tint?: number; highlighted: boolean; onChoose: (city: City) => void;
}) {
  const { city, x, y, side } = edge;
  const count = city.studies.length;
  const jobs = `${count} ${count === 1 ? 'job' : 'jobs'}`;
  return (
    <div className="case-pin case-edge" data-edge={side} data-city={city.name} data-index-highlighted={highlighted || undefined} style={{
      '--pin-x': `${x}px`, '--pin-y': `${y}px`, '--dot-size': `${clusterSize(count)}px`,
      '--dot-scale': 1, '--dot-opacity': 1, '--pin-ink': pinInk(tint),
    } as CSSProperties}>
      <button type="button" className="case-pin__target" data-map-key={edgeKey(city)} aria-label={`Go to ${city.name}, ${jobs}`}
        onClick={() => onChoose(city)}>
        <span className="case-edge__label" aria-hidden="true">
          <strong>{city.name}</strong>
        </span>
      </button>
      <span className="case-pin__dot" aria-hidden="true" />
      <span className="case-pin__count" aria-hidden="true">{count}</span>
    </div>
  );
}

export type MapRequest = { kind: 'overview' } | { kind: 'resume' } | { kind: 'zoom'; delta: number }
  | { kind: 'preview' | 'inspect'; study: CaseStudy };

interface CaseMapProps {
  cases?: readonly CaseStudy[];
  assetPath?: string;
  articlePath?: string;
  active?: boolean;
  request?: MapRequest;
  highlight?: CaseStudy;
  onHoverChange?: (slugs: readonly string[]) => void;
  onSelectionChange?: (slug?: string) => void;
  onUnavailable?: () => void;
}

export default function CaseMap({
  cases = caseStudies,
  assetPath = '/workmap/geo/',
  articlePath = '/cases/',
  active = true,
  request, highlight, onHoverChange, onSelectionChange, onUnavailable,
}: CaseMapProps) {
  const rootRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLCanvasElement>(null);
  const toneRef = useRef<HTMLDivElement>(null);
  const explored = useRef(false);
  const returningToOverview = useRef(false);
  const mapRef = useRef<Map | null>(null);
  const selectedPin = useRef<ZoomPin | undefined>(undefined);
  // Keep the outgoing marker drawable while its details fold on the moving map.
  const foldingPin = useRef<ZoomPin | undefined>(undefined);
  const inspection = useRef<Intelligence | undefined>(undefined);
  const snapAfterPan = useRef(false);
  const releasedProject = useRef<CaseStudy | undefined>(undefined);
  const journeyRef = useRef<Journey | undefined>(undefined);
  const refreshPins = useRef<(() => void) | undefined>(undefined);
  const frameRef = useRef<Frame>(emptyFrame);
  const { hovered, trackPointer, leavePointer, clearHover } = usePinHover(frameRef);
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  const [frame, setFrame] = useState<Frame>(emptyFrame);
  const [focus, setFocus] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [opened, setOpened] = useState<Intelligence>();
  const [folding, setFolding] = useState<Intelligence>();
  const intelBounds = useRef<IntelligenceBounds>(undefined);
  const measureIntelligence = useCallback((bounds: IntelligenceBounds) => {
    intelBounds.current = bounds;
    refreshPins.current?.();
  }, []);
  const [credits, setCredits] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const index = useMemo(() => createCaseIndex(cases), [cases]);
  const cityGroups = useMemo(() => caseCities(cases).sort((a, b) => b.studies.length - a.studies.length), [cases]);

  useEffect(() => { onSelectionChange?.(selected); }, [onSelectionChange, selected]);
  useEffect(() => { if (failed) onUnavailable?.(); }, [failed, onUnavailable]);

  function closeInspection() {
    snapAfterPan.current = false;
    const map = mapRef.current;
    const journey = journeyRef.current;
    journeyRef.current = undefined;
    if (journey?.frame !== undefined) cancelAnimationFrame(journey.frame);
    if (journey) map?.stop();
    if (inspection.current) {
      foldingPin.current = selectedPin.current;
      setFolding(inspection.current);
      inspection.current = undefined;
      setOpened(undefined);
    }
    selectedPin.current = undefined;
    setSelected(undefined);
    clearHover(true);
    setFocus(undefined);
    setCredits(false);
    map?.setMinZoom(MIN_ZOOM);
    if (map) enableNavigation(map);
    refreshPins.current?.();
  }

  function trackMouse(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    setFocus(undefined);
    if (event.target instanceof Element && event.target.closest('.case-intel a, .map-credits')) {
      clearHover();
      return;
    }
    trackPointer(event, active && !selectedPin.current && !event.buttons && !folding && !journeyRef.current && !mapRef.current?.isMoving());
  }

  function lockProject(study: CaseStudy) {
    const pin: ZoomPin = {
      key: study.slug, at: study.coordinates, study, progress: 1, scale: 1, opacity: 1, interactive: true,
    };
    selectedPin.current = pin;
    intelBounds.current = undefined;
    releasedProject.current = undefined;
    setSelected(study.slug);
    refreshPins.current?.();
  }

  function beginJourney(map: Map, study: CaseStudy): Journey {
    closeInspection();
    const journey: Journey = { study, approaching: true };
    journeyRef.current = journey;
    holdCamera(map);
    return journey;
  }

  function afterMove(map: Map, journey: Journey, next: () => void) {
    map.once('moveend', () => {
      if (journeyRef.current === journey) next();
    });
  }

  function arrive(journey: Journey) {
    journey.arrived = true;
    refreshPins.current?.();
  }

  function flyToProject(map: Map, studies: readonly CaseStudy[]) {
    const study = studies[Math.floor(Math.random() * studies.length)];
    const bounds = new LngLatBounds();
    for (const member of studies) bounds.extend(member.coordinates);
    const fit = map.cameraForBounds(bounds, { padding: 36, maxZoom: 12.25 });
    const maxZoom = map.getMaxZoom();
    const clusterZoom = Math.min(Math.max(CITY_DETAIL_ZOOM, fit?.zoom ?? 0, map.getZoom() + 0.55), maxZoom);
    const zoom = individualZoom(index, study, clusterZoom, maxZoom);
    const journey = beginJourney(map, study);
    afterMove(map, journey, () => arrive(journey));
    map.flyTo({
      center: study.coordinates, zoom, duration: reducedMotion() ? 0 : 1000, curve: 1.2,
    });
  }

  function choose(pin: Pin, source: 'pointer' | 'keyboard' | 'reticle' = 'pointer') {
    const map = mapRef.current;
    if (!map) return;
    if (pin.study && pin.key === selectedPin.current?.key && isCentered(map, pin.study)) return;
    if (pin.cluster) {
      if (source === 'keyboard') map.getCanvas().focus({ preventScroll: true });
      flyToProject(map, pin.cluster.studies);
    } else if (pin.study) {
      if (source !== 'reticle' && map.getZoom() < CITY_DETAIL_ZOOM) {
        flyToProject(map, [pin.study]);
        return;
      }
      const zoom = Math.max(map.getZoom(), pin.settleZoom ?? 0);
      moveToProject(map, pin.study, zoom, source === 'reticle' ? 240 : 540);
    }
  }

  function moveToProject(map: Map, study: CaseStudy, zoom = map.getZoom(), duration = 540) {
    const journey = beginJourney(map, study);
    if (isCentered(map, study) && zoom === map.getZoom()) {
      arrive(journey);
      return;
    }
    afterMove(map, journey, () => arrive(journey));
    map.easeTo({ center: study.coordinates, zoom, duration: reducedMotion() ? 0 : duration, easing: ease });
  }

  function goToCity(city: City) {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().focus({ preventScroll: true });
    travelToProject(map, city.studies[Math.floor(Math.random() * city.studies.length)]);
  }

  function travelToProject(map: Map, study: CaseStudy) {
    const startZoom = map.getZoom();
    if (startZoom < CITY_DETAIL_ZOOM) {
      flyToProject(map, [study]);
      return;
    }
    const zoom = individualZoom(index, study, 12.25, map.getMaxZoom());
    if (reducedMotion()) {
      moveToProject(map, study, zoom);
      return;
    }
    const origin = map.getCenter();
    const target = LngLat.convert(study.coordinates);
    const from = MercatorCoordinate.fromLngLat(origin);
    const to = MercatorCoordinate.fromLngLat(target);
    const { clientWidth, clientHeight } = map.getContainer();
    const fit = map.cameraForBounds(new LngLatBounds(origin, target), { padding: Math.min(clientWidth, clientHeight) * 0.16 });
    const midpoint = new MercatorCoordinate((from.x + to.x) / 2, (from.y + to.y) / 2).toLngLat();
    const apex = Math.max(minimumZoomAt(map, midpoint), Math.min(fit?.zoom ?? startZoom, startZoom - 0.5, zoom - 0.5));
    const journey = beginJourney(map, study);
    journey.approaching = false;
    const start = performance.now();
    const step = (now: number) => {
      if (journeyRef.current !== journey) return;
      const progress = ease(clamp((now - start) / CITY_TRAVEL_TIME, 0, 1));
      const half = 2 * progress - 1;
      // Cover more ground near the apex so the last part of the descent stays over the venue.
      const lateral = (1 + Math.sign(half) * (1 - (1 - Math.abs(half)) ** 4)) / 2;
      const center = new MercatorCoordinate(from.x + (to.x - from.x) * lateral, from.y + (to.y - from.y) * lateral).toLngLat();
      // Both halves meet at the same zoom and slope at the route midpoint.
      const descending = half >= 0;
      const frameZoom = apex + ((descending ? zoom : startZoom) - apex) * half ** 2;
      journey.approaching = descending;
      map.jumpTo({ center, zoom: frameZoom });
      if (progress < 1) journey.frame = requestAnimationFrame(step);
      else arrive(journey);
    };
    journey.frame = requestAnimationFrame(step);
  }

  const applyRequest = useEffectEvent((command: MapRequest) => {
    const map = mapRef.current;
    if (!map) return;
    const { clientWidth, clientHeight } = map.getContainer();
    if (returningToOverview.current) {
      map.stop();
      // Re-entry holds the current camera until the next row or a completed hold.
      if (command.kind === 'preview') return;
    }
    if (command.kind === 'resume') return;
    if (command.kind === 'zoom') {
      // Release both a completed selection and an in-flight one, including
      // the selected pin's zoom floor, before choosing the new zoom.
      closeInspection();
      map.stop();
      map.zoomTo(clamp(map.getZoom() + command.delta, map.getMinZoom(), map.getMaxZoom()), {
        duration: reducedMotion() ? 0 : 280,
      });
      return;
    }
    if (command.kind === 'overview') {
      closeInspection();
      map.stop();
      releasedProject.current = undefined;
      const zoom = openingZoom(clientWidth, clientHeight, cityGroups);
      returningToOverview.current = true;
      map.once('moveend', () => {
        returningToOverview.current = false;
        if (map.getCenter().distanceTo(LngLat.convert(OVERVIEW_CENTER)) < 1 && Math.abs(map.getZoom() - zoom) < 0.001) {
          explored.current = false;
          refreshPins.current?.();
        }
      });
      map.easeTo({ center: OVERVIEW_CENTER, zoom, duration: reducedMotion() ? 0 : 850, easing: ease });
      return;
    }
    const { study } = command;
    if (command.kind === 'preview') {
      if (journeyRef.current) closeInspection();
      snapAfterPan.current = false;
      const point = map.project(study.coordinates);
      const radius = clamp(Math.min(clientWidth, clientHeight) * 0.18, 44, 120);
      if (Math.abs(map.getZoom() - PREVIEW_ZOOM) < 0.05 &&
          Math.hypot(point.x - clientWidth / 2, point.y - clientHeight / 2) <= radius) {
        map.stop();
        return;
      }
      map.easeTo({
        center: study.coordinates, zoom: PREVIEW_ZOOM, duration: reducedMotion() ? 0 : 160,
        easing: (t) => 1 - (1 - t) ** 3,
      });
      return;
    }
    if (journeyRef.current?.study.slug === study.slug || (selectedPin.current?.key === study.slug && isCentered(map, study))) return;
    const edge = frameRef.current.edges.find(({ city }) => city.name === study.city);
    const origin = selectedPin.current?.study ?? foldingPin.current?.study;
    if (edge || (origin && origin.city !== study.city)) travelToProject(map, study);
    else moveToProject(map, study, individualZoom(index, study, Math.max(map.getZoom(), 12.25), map.getMaxZoom()));
  });
  useEffect(() => {
    if (ready && request) applyRequest(request);
  }, [ready, request]);

  // Feed container events to MapLibre for both the hit areas and the bare map.
  // The native map click is suppressed after drag or pinch by MapLibre itself.
  const chooseRef = useRef(choose);
  chooseRef.current = choose;

  useEffect(() => {
    const container = containerRef.current;
    const root = rootRef.current;
    if (!container || !root) return;

    selectedPin.current = undefined;
    foldingPin.current = undefined;
    inspection.current = undefined;
    snapAfterPan.current = false;
    releasedProject.current = undefined;
    setSelected(undefined);
    setOpened(undefined);
    setFolding(undefined);
    setFocus(undefined);
    clearHover(true);
    const openingLevel = openingZoom(container.clientWidth, container.clientHeight, cityGroups);
    let lastProposal: MercatorCoordinate | undefined;
    let pointer: [number, number] | undefined;
    let keyboardPivot: LngLat | undefined;
    let pinchOrigin: { center: LngLat; zoom: number } | undefined;
    let map: Map;
    try {
      map = new Map({
        container,
        style: createMapStyle(new URL(assetPath, window.location.href), getComputedStyle(container).getPropertyValue('--color-bg').trim(), international),
        center: OVERVIEW_CENTER,
        zoom: openingLevel,
        minZoom: MIN_ZOOM,
        maxZoom: 17.25,
        maxBounds: international ? undefined : REGION,
        pitch: 0,
        bearing: 0,
        maxPitch: 0,
        dragPan: true,
        dragRotate: false,
        doubleClickZoom: false,
        scrollZoom: true,
        cooperativeGestures: true,
        touchZoomRotate: true,
        pitchWithRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
        attributionControl: false,
        canvasContextAttributes: { antialias: true },
        transformCameraUpdate: ({ center, zoom }) => {
          const anchor = selectedPin.current?.at ?? keyboardPivot;
          if (!anchor || !mapRef.current || journeyRef.current) return {};
          const previousZoom = pinchOrigin?.zoom ?? map.getZoom();
          if (zoom === previousZoom && !pinchOrigin && !lastProposal) return {};
          const view = MercatorCoordinate.fromLngLat(pinchOrigin?.center ?? map.getCenter());
          const proposed = MercatorCoordinate.fromLngLat(center);
          if (pinchOrigin || zoom !== previousZoom) {
            // Keep the zoom pivot stable even when the midpoint of a pinch drifts.
            const pivot = MercatorCoordinate.fromLngLat(anchor);
            const factor = 2 ** (previousZoom - zoom);
            view.x = pivot.x + (view.x - pivot.x) * factor;
            view.y = pivot.y + (view.y - pivot.y) * factor;
          } else if (lastProposal) {
            // Input handlers accumulate their own camera state until moveend. Apply any remaining
            // pan delta to the rendered view so a pinch release cannot snap back to the cursor.
            view.x += proposed.x - lastProposal.x;
            view.y += proposed.y - lastProposal.y;
          }
          lastProposal = proposed;
          return { center: view.toLngLat() };
        },
      });
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    const canvas = map.getCanvas();
    canvas.setAttribute('aria-label', 'Case study map. Use the arrow keys to pan, plus or minus to zoom, and Tab to explore projects and cities.');
    setOverlay(map.getCanvasContainer());

    let pinsForZoom = createZoomPins(index);
    let excluded: CaseStudy | undefined;
    let lastIntelligence: Intelligence | undefined;
    let previouslyVisible: ReadonlySet<string> | undefined;
    const colorChanges = new globalThis.Map<string, PinColorChange>();
    const placeCities = createLabelPlacer();
    const placeProjects = createLabelPlacer();
    const renderGrid = createMapGridRenderer(map.getCenter());
    const paintGrid = () => { if (gridRef.current) renderGrid(gridRef.current, map); };
    const family = getComputedStyle(container).getPropertyValue('--map-sans').trim();
    let labelWidths = measureMapLabels(cases, family);
    let controls: LabelBox | undefined;
    let request = 0;
    const update = (now: number) => {
      request = 0;
      const width = container.clientWidth;
      const height = container.clientHeight;
      const pins: Pin[] = [];
      const visible = new Set<string>();
      const representatives = new globalThis.Map<string, string>();
      const zoom = map.getZoom();
      const instant = !explored.current || reducedMotion();
      const locked = selectedPin.current ?? foldingPin.current;
      // Keep the destination in the clustering index until its incoming splits finish.
      const excludedStudy = foldingPin.current?.study ?? (journeyRef.current ? undefined : selectedPin.current?.study);
      if (excludedStudy !== excluded) {
        excluded = excludedStudy;
        pinsForZoom = createZoomPins(excluded ? createCaseIndex(cases.filter((study) => study !== excluded)) : index);
      }
      const { marks, moving } = pinsForZoom.advance(zoom, instant);
      for (const mark of locked ? [...marks.filter((mark) => mark.key !== locked.key), locked] : marks) {
        const destination = map.project(mark.at);
        const origin = mark.from ? map.project(mark.from) : destination;
        const x = origin.x + (destination.x - origin.x) * mark.progress;
        const y = origin.y + (destination.y - origin.y) * mark.progress;
        const offscreen = x < 0 || x > width || y < 0 || y > height;
        if (offscreen && mark !== locked) continue;
        pins.push({ ...mark, x, y, offscreen, interactive: mark.interactive && !offscreen });
        if (offscreen) continue;
        if (mark.study) {
          visible.add(mark.study.city);
          if (mark.interactive) representatives.set(mark.study.slug, mark.key);
        } else if (mark.cluster) {
          visible.add(mark.cluster.city);
          if (mark.interactive) for (const study of mark.cluster.studies) representatives.set(study.slug, mark.key);
        }
      }
      const visibleCities = zoom >= CITY_DETAIL_ZOOM ? [] : cityGroups.map(({ name, at, studies }) => ({ name, ...map.project(at), priority: studies.length > 1 }))
        .filter(({ x, y }) => x >= 0 && y >= 0 && x < width && y < height);
      const anchorKey = selectedPin.current?.key;
      spreadSharedSites(map, pins, locked?.key, width, height);
      const edges = edgeDestinations(map, cityGroups, visible, width, height);
      if (controls) {
        for (const edge of edges) {
          if (edge.side === 'bottom' && edge.x > controls.x - 22) edge.y = Math.min(edge.y, controls.y - 22);
        }
      }
      if (instant) colorChanges.clear();
      else if (previouslyVisible) {
        for (const { name } of cityGroups) {
          const wasVisible = previouslyVisible.has(name);
          if (wasVisible === visible.has(name)) continue;
          const change = colorChanges.get(name);
          const from = change ? pinColorAt(change, now) : wasVisible ? 0 : 1;
          const to = wasVisible ? 1 : 0;
          colorChanges.set(name, { from, to, started: now });
        }
      }
      previouslyVisible = visible;
      const tints = new globalThis.Map<string, number>();
      for (const [city, change] of colorChanges) {
        if (now - change.started >= PIN_COLOR_TIME) colorChanges.delete(city);
        else tints.set(city, pinColorAt(change, now));
      }
      const geometry = { pins, cities: visibleCities, edges, tints, representatives, anchorKey, zoom, width, height, labelWidths };
      const obstacles = edgeLabelObstacles(geometry);
      if (controls) obstacles.push(controls);
      const activePin = locked && pins.find((pin) => pin.key === locked.key && !pin.offscreen);
      if (activePin) {
        const bounds = intelBounds.current;
        if (bounds?.intel.slug === activePin.key) {
          obstacles.push(...bounds.boxes.map((box) => ({ ...box, x: box.x + activePin.x, y: box.y + activePin.y })));
        } else {
          obstacles.push({ x: activePin.x + 14, y: activePin.y + 14, width: 100, height: 40 });
        }
      }
      const cities = placeCities(cityLabelRequests(geometry), visibleCities.length ? [...obstacles, ...cityLabelObstacles(geometry)] : [], now, instant);
      const labelledPins = pins.filter((pin) => !pin.offscreen && (zoom > 8.85 || pin.key === locked?.key));
      const projects = placeProjects(projectLabelRequests(labelledPins, width, height, projectDiameter(zoom), labelWidths.projects),
        [...obstacles, ...cities.boxes], now, instant);
      frameRef.current = { ...geometry, controls, cityLabels: cities.poses, projectLabels: projects.poses };
      setFrame(frameRef.current);
      if (moving || tints.size || cities.moving || projects.moving) schedule();
      const reticle = { x: width / 2, y: height / 2 };
      if (releasedProject.current) {
        const site = map.project(releasedProject.current.coordinates);
        if (Math.hypot(site.x - reticle.x, site.y - reticle.y) > RETICLE_RELEASE_RADIUS) releasedProject.current = undefined;
      }
      if (snapAfterPan.current && !moving && !map.isMoving() && !locked && !journeyRef.current) {
        snapAfterPan.current = false;
        const released = releasedProject.current;
        // At shared addresses the center dot can change owners as the previous selection rejoins its cluster.
        const candidates = released ? pins.filter((pin) => pin.key !== representatives.get(released.slug)
          && (pin.at[0] !== released.coordinates[0] || pin.at[1] !== released.coordinates[1])) : pins;
        const target = nearestPin(candidates, reticle, RETICLE_SNAP_RADIUS);
        if (target && !container.closest('[inert]')) chooseRef.current(target, 'reticle');
      }
      const journey = journeyRef.current;
      if (!journey || foldingPin.current) return;
      const study = journey.study;
      const at = map.project(study.coordinates);
      const approachRadius = Math.min(54, Math.min(width, height) * 0.1);
      const nearDestination = journey.approaching && zoom >= CITY_DETAIL_ZOOM
        && Math.hypot(at.x - reticle.x, at.y - reticle.y) <= approachRadius;
      if (!inspection.current && (nearDestination || journey.arrived)) {
        lockProject(study);
        const labels = [...projects.poses].filter(([key]) => key !== study.slug).map(([, label]) => label.box);
        const others = [...pins.filter((pin) => pin.key !== study.slug), ...edges];
        const occupied = [...labels, ...others.map(({ x, y }) => ({ x: x - 15, y: y - 15, width: 30, height: 30 }))];
        const centeredObstacles = occupied.map((box) => ({ ...box, x: box.x - at.x, y: box.y - at.y }));
        lastIntelligence = arrangeIntelligence(study.slug, centeredObstacles, (study.mapPhotos ?? study.photos)?.length ?? 0, lastIntelligence, study);
        inspection.current = lastIntelligence;
        setOpened(lastIntelligence);
      }
      if (journey.arrived && !moving && !map.isMoving()) {
        journeyRef.current = undefined;
        map.setMinZoom(minimumZoomAt(map, LngLat.convert(study.coordinates)));
        // Keep cooperative gestures active so one finger can still browse the page.
        enableNavigation(map);
        if (!isCentered(map, study)) map.jumpTo({ center: study.coordinates });
        schedule();
      }
    };
    const schedule = () => { if (!request) request = window.requestAnimationFrame(update); };
    // Measure the toolbar only when its labels or the map change size.
    const toolbar = root.closest('.work-atlas')?.querySelector('.work-controls');
    const controlsObserver = new ResizeObserver(() => {
      if (!toolbar) return;
      const bounds = container.getBoundingClientRect();
      const buttons = toolbar.getBoundingClientRect();
      const x = buttons.left - bounds.left - 6;
      const y = buttons.top - bounds.top - 6;
      controls = { x, y, width: bounds.width - x, height: bounds.height - y };
      schedule();
    });
    if (toolbar) {
      controlsObserver.observe(toolbar);
      controlsObserver.observe(container);
    }
    refreshPins.current = schedule;
    void Promise.allSettled([document.fonts.load(`900 100px ${family}`), document.fonts.load(`500 ${pinNameSize}px ${family}`)]).then(() => {
      if (mapRef.current !== map) return;
      labelWidths = measureMapLabels(cases, family);
      schedule();
    });
    explored.current = false;
    const pan = () => {
      if (selectedPin.current) {
        releasedProject.current = selectedPin.current.study;
        closeInspection();
      }
      snapAfterPan.current = true;
    };
    map.on('movestart', (event) => {
      explored.current = true;
      setCredits(false);
      clearHover();
      const key = event.originalEvent;
      if (key instanceof KeyboardEvent && key.key.startsWith('Arrow') && !key.shiftKey) pan();
    });
    map.on('drag', (event) => {
      const input = event.originalEvent;
      if (input && (inspection.current || !('touches' in input) || input.touches.length === 1)) pan();
    });
    map.on('move', schedule);
    map.on('render', paintGrid);
    map.on('mousemove', (event) => { pointer = [event.point.x, event.point.y]; });
    map.on('mouseout', () => { pointer = undefined; });
    map.on('zoomstart', (event) => {
      snapAfterPan.current = false;
      if (pointer && event.originalEvent instanceof KeyboardEvent) keyboardPivot = map.unproject(pointer);
    });
    map.on('touchstart', (event) => {
      // Remember the pre-pinch view through fingertip drift, inertia and the zoom limits.
      if (event.points.length === 2 && selectedPin.current && !journeyRef.current) {
        pinchOrigin = { center: map.getCenter(), zoom: map.getZoom() };
      } else if (event.points.length === 1) pinchOrigin = undefined;
    });
    map.on('touchend', (event) => {
      if (event.originalEvent.touches.length === 1 || !map.isMoving()) pinchOrigin = undefined;
    });
    map.on('touchcancel', () => { pinchOrigin = undefined; });
    const updateZoomFloor = () => {
      const pin = selectedPin.current;
      if (!pin || journeyRef.current) return;
      const location = LngLat.convert(pin.at);
      const floor = Math.min(map.getZoom(), minimumZoomAt(map, location, map.project(location)));
      if (Math.abs(floor - map.getMinZoom()) > 0.00001) map.setMinZoom(floor);
    };
    map.on('moveend', () => {
      lastProposal = undefined;
      keyboardPivot = undefined;
      pinchOrigin = undefined;
      updateZoomFloor();
      if (snapAfterPan.current) schedule();
    });
    map.on('resize', () => {
      snapAfterPan.current = false;
      updateZoomFloor();
      if (!explored.current) {
        map.jumpTo({ zoom: openingZoom(container.clientWidth, container.clientHeight, cityGroups) });
        explored.current = false;
      }
      schedule();
    });
    map.on('load', () => { setReady(true); schedule(); });
    // A new press can take over a flight before MapLibre starts its mouse or touch drag.
    const takeOverFlight = (event: globalThis.PointerEvent) => {
      snapAfterPan.current = false;
      if (!journeyRef.current || event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest('.map-credits, .case-focus-title, .case-intel a')) return;
      closeInspection();
    };
    // Keep an entire two-finger scroll on the page, even if a pin opens during
    // trackpad inertia. Pinch or an explicit modifier still reaches MapLibre.
    const routeWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
    };
    root.addEventListener('wheel', routeWheel, { capture: true, passive: true });
    const surface = map.getCanvasContainer();
    surface.addEventListener('pointerdown', takeOverFlight, true);
    map.on('click', (event) => {
      const target = event.originalEvent.target;
      if (target instanceof Element && target.closest('.case-focus-title, .case-intel a, .case-edge, .map-credits')) return;
      const label = target instanceof Element ? target.closest('[data-case-label]')?.getAttribute('data-case-label') : undefined;
      const pin = label
        ? frameRef.current.pins.find((candidate) => candidate.key === label && candidate.interactive)
        : nearestPin(frameRef.current.pins, event.point, 24);
      if (pin) chooseRef.current(pin);
      else closeInspection();
    });

    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || container.closest('[inert]')) return;
      const focused = document.activeElement;
      if (focused?.matches('.case-intel a')) {
        focused.closest('.case-pin')?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
      }
      closeInspection();
    };
    window.addEventListener('keydown', escape);
    schedule();
    return () => {
      controlsObserver.disconnect();
      root.removeEventListener('wheel', routeWheel, true);
      surface.removeEventListener('pointerdown', takeOverFlight, true);
      window.removeEventListener('keydown', escape);
      window.cancelAnimationFrame(request);
      if (journeyRef.current?.frame !== undefined) cancelAnimationFrame(journeyRef.current.frame);
      map.remove();
      mapRef.current = null;
      selectedPin.current = undefined;
      journeyRef.current = undefined;
      refreshPins.current = undefined;
    };
  }, [assetPath, cityGroups, cases, index]);

  // Keep the outgoing view mounted until its return transitions finish.
  useLayoutEffect(() => {
    const veil = toneRef.current;
    if (!veil || !folding) return;
    const pin = overlay?.querySelector('.case-pin[data-folding]');
    let current = true;
    const whenStill = () => {
      if (!current) return;
      const animations = [...veil.getAnimations(), ...(pin?.getAnimations({ subtree: true }) ?? [])]
        .filter((animation) => animation.playState !== 'finished' && animation.playState !== 'idle');
      if (animations.length) {
        void Promise.allSettled(animations.map((animation) => animation.finished)).then(whenStill);
        return;
      }
      foldingPin.current = undefined;
      setFolding(undefined);
      refreshPins.current?.();
    };
    whenStill();
    return () => { current = false; };
  }, [folding, overlay]);

  useEffect(() => {
    if (overlay) mapRef.current?.triggerRepaint();
  }, [overlay]);

  const inspectedKey = selected ?? folding?.slug;
  const activePin = frame.pins.find((pin) => pin.key === inspectedKey && !pin.offscreen);
  const highlightedPin = highlight && frame.representatives.get(highlight.slug);
  const highlightedCity = !highlightedPin && highlight?.city;
  const highlightedEdge = frame.edges.find(({ city }) => city.name === highlightedCity);
  // A city can still have visible projects while this particular venue is outside the map.
  const offscreen = highlight && !highlightedPin && !highlightedEdge && ready && mapRef.current
    ? edgeDestinations(mapRef.current, [{ name: highlight.city, at: LngLat.convert(highlight.coordinates), studies: [highlight] }],
      new Set(), frame.width, frame.height)[0] : undefined;
  const mapKey = active && !selected && !folding && !journeyRef.current && !mapRef.current?.isMoving() ? hovered ?? focus : undefined;
  const mapPin = mapKey ? frame.pins.find((pin) => pin.key === mapKey && pin.interactive) : undefined;
  const hoveredCity = mapKey ? frame.edges.find(({ city }) => edgeKey(city) === mapKey)?.city : undefined;
  const reportMapHover = useEffectEvent(() => {
    if (!onHoverChange) return;
    const slugs = hoveredCity ? hoveredCity.studies.map((study) => study.slug)
      : mapPin ? [...frame.representatives].filter(([, key]) => key === mapPin.key).map(([slug]) => slug) : [];
    onHoverChange(slugs);
  });
  // Read membership from the rendered frame. Position updates alone do not restart a list reveal.
  useEffect(() => { reportMapHover(); }, [mapPin?.key, mapPin?.cluster, hoveredCity, onHoverChange]);
  const citySize = cityLabelSize(frame);
  const cityOpacity = 0.79 * clamp((CITY_DETAIL_ZOOM - frame.zoom) / 1.75, 0, 1);
  const projectLabelOpacity = clamp((frame.zoom - 8.85) / 0.35, 0, 1);
  const projectDotSize = projectDiameter(frame.zoom);
  const titleSize = clamp(frame.width * 0.021, 19, 30);
  const cityLabels = frame.cities.flatMap(({ name, x, y }) => {
    const label = frame.cityLabels.get(name);
    return label ? [{ ...label, name, x, y }] : [];
  });

  return (
    <section
      ref={rootRef}
      className="case-map"
      inert={!active}
      aria-label="Explore Duka case studies"
      data-ready={ready || undefined}
      aria-busy={!!folding || !!journeyRef.current || undefined}
      style={{
        '--case-red': PIN_RED, '--map-grain': `url("${assetPath}grain.png")`,
        '--pin-name-size': `${pinNameSize}px`, '--edge-city-size': `${edgeLabelSize(frame.zoom)}px`,
      } as CSSProperties}
      onPointerEnter={trackMouse}
      onPointerMove={trackMouse}
      onPointerLeave={leavePointer}
      onFocus={(event) => {
        const target = event.target;
        if (target instanceof HTMLElement && target.matches('button[data-map-key]:focus-visible')) setFocus(target.dataset.mapKey);
      }}
      onBlur={(event) => { if (event.target instanceof HTMLElement && event.target.matches('[data-map-key]')) setFocus(undefined); }}
    >
      <div className="case-map__canvas" ref={containerRef} />
      {overlay && createPortal(
        <div className="case-map__overlay">
          <canvas className="case-map__grid" ref={gridRef} aria-hidden="true" />
          <div className="case-map__grain" aria-hidden="true" />
          {ready && cases.length > 0 && <div className="case-crosshair" aria-hidden="true" />}
          {ready && cityLabels.length > 0 && <svg className="case-map__city-leaders" width={frame.width} height={frame.height}
            style={{ opacity: cityOpacity }} aria-hidden="true">
            {cityLabels.map(({ name, x, y, box, opacity }) => <line key={name} data-city-leader={name} x1={x} y1={y}
              x2={clamp(x, box.x, box.x + box.width)} y2={clamp(y, box.y, box.y + box.height)} opacity={opacity} />)}
          </svg>}
          {ready && cityLabels.map(({ name, box, opacity }) => (
            <span key={name} className="case-map__city-label"
              style={{ left: box.x, top: box.y, fontSize: citySize, opacity: cityOpacity * opacity }}>{name}</span>
          ))}
          <div ref={toneRef} className="case-map__tone" data-toned={(!!opened && !!activePin) || undefined} aria-hidden="true" />
          {frame.pins.map((pin) => {
            const inspecting = inspectedKey === pin.key;
            const intel = opened?.slug === pin.key ? opened : folding?.slug === pin.key ? folding : undefined;
            const expanded = !!intel && intel === opened;
            const anchored = frame.anchorKey === pin.key;
            const pinned = anchored && !!pin.study;
            const count = pin.cluster?.studies.length;
            const size = count ? clusterSize(count) : projectDotSize;
            const tint = frame.tints.get(pin.study?.city ?? pin.cluster?.city ?? '');
            const label = frame.projectLabels.get(pin.key);
            const labelOpacity = label ? label.opacity * projectLabelOpacity * pin.opacity : 0;
            const place = {
              '--pin-x': `${pin.x}px`, '--pin-y': `${pin.y}px`,
              '--dot-size': `${size}px`,
              '--dot-scale': pin.scale,
              '--dot-opacity': pin.opacity,
              '--pin-ink': pinInk(tint),
            } as CSSProperties;
            return (
              <div
                className={`case-pin${pinned ? ' is-selected' : ''}${inspecting ? ' is-inspected' : ''}`}
                data-anchored={anchored || undefined}
                data-offscreen={pin.offscreen || undefined}
                inert={pin.offscreen}
                data-index-highlighted={pin.key === (highlight ? highlightedPin : mapKey) || undefined}
                data-folding={(intel && intel === folding) || undefined}
                key={pin.key}
                style={place}
              >
                {pin.site && <span className="case-pin__site-link" aria-hidden="true" style={{
                  width: Math.hypot(pin.site.x - pin.x, pin.site.y - pin.y),
                  transform: `rotate(${Math.atan2(pin.site.y - pin.y, pin.site.x - pin.x)}rad)`,
                }} />}
                <button
                  type="button"
                  className="case-pin__target"
                  disabled={!pin.interactive}
                  aria-hidden={!pin.interactive || undefined}
                  aria-label={pin.study?.title ?? `Explore ${count} projects in ${pin.cluster?.city}`}
                  aria-pressed={pin.study ? pinned : undefined}
                  data-case={pin.study?.slug}
                  data-map-key={pin.key}
                  data-count={count}
                  onClick={(event) => { if (event.detail === 0) choose(pin, 'keyboard'); }}
                >
                  {label && pin.study && !inspecting && !intel && <span
                    className="case-pin__name"
                    aria-hidden="true"
                    data-case-label={pin.key}
                    style={{
                      left: `calc(50% + ${label.box.x - pin.x}px)`,
                      top: `calc(50% + ${label.box.y - pin.y}px)`,
                      width: label.box.width,
                      opacity: labelOpacity,
                      pointerEvents: labelOpacity < 0.35 ? 'none' : undefined,
                    }}
                  >{pin.study.title}</span>}
                </button>
                <span className="case-pin__dot" aria-hidden="true" />
                {count && <span className="case-pin__count" aria-hidden="true">{count}</span>}
                {(inspecting || intel) && pin.study && <span
                  className="case-focus-title" data-map-key={pin.key} aria-hidden={!expanded || undefined}
                  data-expanded={expanded || undefined}
                  style={{
                    '--label-x': `${(label?.box.x ?? pin.x) - pin.x + 4}px`, '--label-y': `${(label?.box.y ?? pin.y) - pin.y + 2}px`,
                    '--title-size': `${titleSize}px`, '--label-scale': pinNameSize / titleSize,
                    '--title-align': `-${frame.width < 580 ? 50 : intel?.titleAnchor ?? 50}%`,
                  } as CSSProperties}
                >{pin.study.title}</span>}
                {inspecting && <CameraCoordinate pin={pin} width={frame.width} height={frame.height} />}
                {intel && pin.study && <CaseIntelligence key={intel.titleAnchor} study={pin.study}
                  articleHref={`${articlePath}${encodeURIComponent(pin.study.slug)}/`}
                  intel={intel} width={frame.width} height={frame.height} controls={frame.controls}
                  open={expanded} onScreen={active && !pin.offscreen} onLayout={measureIntelligence} />}
              </div>
            );
          })}
          {ready && frame.edges.map((edge) => (
            <CityEdge key={edge.city.name} edge={edge} tint={frame.tints.get(edge.city.name)}
              highlighted={highlight ? edge === highlightedEdge : edge.city === hoveredCity} onChoose={goToCity} />
          ))}
          {offscreen && <div className="case-pin case-index-edge" data-index-highlighted aria-hidden="true" style={{
            '--pin-x': `${offscreen.x}px`, '--pin-y': `${offscreen.y}px`, '--dot-size': '9px',
            '--dot-scale': 1, '--dot-opacity': 1, '--pin-ink': 'var(--edge-white)',
          } as CSSProperties}><span className="case-pin__dot" /></div>}
          {ready && <MapCredits expanded={credits} onToggle={() => setCredits((open) => !open)} />}
        </div>,
        overlay,
      )}
      {failed && <div className="case-map__fallback" role="status">{copy.mapError}</div>}
    </section>
  );
}
