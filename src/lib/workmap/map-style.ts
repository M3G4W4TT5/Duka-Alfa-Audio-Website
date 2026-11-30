import { addProtocol, type ExpressionSpecification, type LayerSpecification, type StyleSpecification } from 'maplibre-gl';
import { FetchSource, PMTiles, Protocol } from 'pmtiles';

export const PIN_RED = '#D7261C';
const interpolator: ['linear'] = ['linear'];
const builtUp: ExpressionSpecification = ['in', ['get', 'kind'], ['literal', [
  'residential', 'commercial', 'industrial', 'university', 'neighbourhood', 'stadium',
]]];

const houseLights: ExpressionSpecification = ['interpolate', ['linear'], ['heatmap-density'],
  0, 'rgba(110, 110, 110, 0)',
  0.13, 'rgba(115, 115, 115, 0.10)',
  0.3, 'rgba(150, 150, 150, 0.40)',
  0.52, 'rgba(176, 176, 176, 0.68)',
  0.76, 'rgba(210, 210, 210, 0.87)',
  1, '#e9e9e9',
];

const routeClass: ExpressionSpecification = ['match', ['get', 'kind_detail'],
  ['motorway', 'trunk'], 4,
  ['primary'], 3,
  ['secondary', 'tertiary'], 2,
  ['residential', 'unclassified', 'road', 'pedestrian', 'living_street'], 1,
  0,
];

const byClass = (values: [number, number, number, number, number]): ExpressionSpecification => [
  'match', routeClass, 4, values[0], 3, values[1], 2, values[2], 1, values[3], values[4],
];

const roads: ExpressionSpecification = ['all',
  ['in', ['get', 'kind'], ['literal', ['highway', 'major_road', 'minor_road']]],
  ['!=', ['get', 'is_tunnel'], true],
];

function geography(source: string, regional: boolean, ground: string): LayerSpecification[] {
  const zoom: ExpressionSpecification = ['zoom'];
  return [
    {
      id: `${source}-land`, type: 'fill', source, 'source-layer': 'earth',
      paint: { 'fill-color': ground, 'fill-antialias': false },
    },
    {
      id: `${source}-water`, type: 'fill', source, 'source-layer': 'water',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: { 'fill-color': '#080808', 'fill-outline-color': '#171717' },
    },
    {
      id: `${source}-built-up`, type: 'fill', source, 'source-layer': 'landuse',
      filter: builtUp,
      paint: { 'fill-color': '#282828', 'fill-opacity': regional ? 0.25 : 0.21 },
    },
    ...(!regional ? [{
      id: 'building-footprints', type: 'fill', source, 'source-layer': 'buildings', minzoom: 13,
      filter: ['==', ['get', 'kind'], 'building'],
      paint: { 'fill-color': '#282828', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 15, 0.32, 17, 0.46] },
    } as LayerSpecification] : []),
    ...(regional ? [{
      id: 'urban-light', type: 'heatmap', source: 'city-lights', maxzoom: 11,
      paint: {
        'heatmap-weight': ['interpolate', ['linear'], ['get', 'density'], 6, 0.06, 13, 0.29, 22, 0.71, 32, 1],
        'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 6, 1.5, 8, 2.5, 10, 3.1, 11, 4],
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 6, 0.7, 8, 0.9, 10, 1],
        'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.38, 8.5, 0.32, 10, 0.16, 11, 0],
        'heatmap-color': houseLights,
      },
    } as LayerSpecification, {
      id: 'urban-light-cores', type: 'circle', source: 'city-lights', maxzoom: 10.8,
      paint: {
        'circle-color': '#f3f3f3',
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 0.49, 8, 0.62, 10.8, 0.68],
        'circle-blur': 0,
        'circle-opacity': ['interpolate', ['linear'], ['zoom'],
          6, ['interpolate', ['linear'], ['get', 'density'], 6, 0.065, 15, 0.42, 32, 0.94],
          8, ['interpolate', ['linear'], ['get', 'density'], 6, 0.065, 15, 0.49, 32, 0.98],
          10.8, 0,
        ],
      },
    } as LayerSpecification] : []),
    {
      id: `${source}-road-bloom`, type: 'line', source, 'source-layer': 'roads', filter: roads,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#dddddd',
        'line-width': ['interpolate', interpolator, zoom,
          6, byClass([1.7, 1.2, 0, 0, 0]),
          10, byClass([2.05, 1.8, 1.3, 0, 0]),
          13, byClass([2.55, 2.35, 2.12, 1.5, 1]),
          17, byClass([3.85, 3.55, 3.3, 3.05, 1.9]),
        ],
        'line-blur': ['interpolate', interpolator, zoom, 6, 0.95, 11, 1.15, 17, 2.8],
        'line-opacity': ['interpolate', interpolator, zoom,
          6, byClass([0.18, 0.105, 0, 0, 0]),
          8, byClass([0.22, 0.14, 0.025, 0, 0]),
          11, byClass([0.42, 0.34, 0.2, 0.07, 0.02]),
          15, byClass([0.38, 0.34, 0.25, 0.17, 0.07]),
        ],
      },
    },
    {
      id: `${source}-road-core`, type: 'line', source, 'source-layer': 'roads', filter: roads,
      layout: { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': routeClass },
      paint: {
        'line-color': ['match', routeClass, 4, '#ebebeb', 3, '#d1d1d1', 2, '#bcbcbc', 1, '#a6a6a6', '#898989'],
        'line-width': ['interpolate', interpolator, zoom,
          6, byClass([0.54, 0.39, 0.27, 0.2, 0.18]),
          10, byClass([0.83, 0.68, 0.49, 0.34, 0.25]),
          13, byClass([1.42, 1.13, 0.86, 0.56, 0.38]),
          17, byClass([2.23, 1.79, 1.43, 0.94, 0.62]),
        ],
        'line-opacity': ['interpolate', interpolator, zoom,
          6, byClass([0.37, 0.15, 0, 0, 0]),
          8.5, byClass([0.46, 0.28, 0.08, 0.012, 0]),
          11, byClass([0.7, 0.57, 0.39, 0.2, 0.08]),
          15, byClass([0.77, 0.69, 0.58, 0.45, 0.28]),
        ],
      },
    },
  ];
}

let protocolInstalled = false;

export function createMapStyle(assetBase: URL, ground: string): StyleSpecification {
  if (!protocolInstalled) {
    const protocol = new Protocol();
    const archive = new URL('balkans.pmtiles', assetBase).href;
    // Store the regional archive in 16 MiB files while preserving PMTiles byte ranges.
    const partSize = 16 * 1024 * 1024;
    protocol.add(new PMTiles({
      getKey: () => archive,
      async getBytes(offset, length, signal) {
        const reads = [];
        for (let position = offset; position < offset + length;) {
          const part = Math.floor(position / partSize);
          const start = position % partSize;
          const size = Math.min(partSize - start, offset + length - position);
          reads.push(new FetchSource(archive + '.' + part).getBytes(start, size, signal));
          position += size;
        }
        const parts = await Promise.all(reads);
        if (parts.length === 1) return { data: parts[0].data };
        const data = new Uint8Array(length);
        let cursor = 0;
        for (const part of parts) {
          data.set(new Uint8Array(part.data), cursor);
          cursor += part.data.byteLength;
        }
        return { data: data.buffer };
      },
    }));
    addProtocol('pmtiles', protocol.tile);
    protocolInstalled = true;
  }
  const tiles = [`pmtiles://${new URL('balkans.pmtiles', assetBase).href}/{z}/{x}/{y}`];
  return {
    version: 8,
    sources: {
      region: { type: 'vector', tiles, minzoom: 5, maxzoom: 10, bounds: [17.1, 39.5, 25, 45] },
      detail: { type: 'vector', tiles, minzoom: 11, maxzoom: 14, bounds: [19.2, 40.96, 22.06, 43.15] },
      'city-lights': {
        type: 'geojson', data: new URL('city-lights.geojson', assetBase).href, maxzoom: 11, tolerance: 0,
      },
      'national-borders': {
        type: 'geojson', data: new URL('national-borders.geojson', assetBase).href, maxzoom: 17,
      },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': ground } },
      ...geography('region', true, ground),
      ...geography('detail', false, ground),
      {
        id: 'kosovo-tint', type: 'fill', source: 'national-borders',
        filter: ['==', ['get', 'country'], 'Kosovo'],
        paint: { 'fill-color': PIN_RED, 'fill-opacity': 0.02, 'fill-antialias': false },
      },
      {
        id: 'country-outlines', type: 'line', source: 'national-borders',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#767676',
          // Keep the solid stroke wider than the grid and the broadest road glow.
          'line-width': ['interpolate', interpolator, ['zoom'], 5, 2.05, 10, 2.2, 13, 2.7, 17, 4],
        },
      },
    ],
  };
}
