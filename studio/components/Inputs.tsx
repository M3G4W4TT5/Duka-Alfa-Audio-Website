import { useEffect, useRef, useState } from 'react';
import { set, unset, type ObjectInputProps, type NumberInputProps, type StringInputProps } from 'sanity';
import type { Map as MapView, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './editor.css';

const stops: Record<string, [number, number, number]> = {
  Prishtina: [21.162, 42.664, 12],
  Prizren: [20.741, 42.209, 13],
  'Albanian coast': [19.58, 41.72, 8],
  Berlin: [13.405, 52.52, 11],
  Switzerland: [8.23, 46.82, 6],
};
export function LocationInput(props: ObjectInputProps) {
  const { value, readOnly, onChange } = props;
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapView | null>(null);
  const pin = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const lat = Number(value?.lat),
    lng = Number(value?.lng);
  const located = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 85 && Math.abs(lng) <= 180;
  const latest = useRef({ onChange, lat, lng, located, readOnly });
  latest.current = { onChange, lat, lng, located, readOnly };
  const place = (point?: { lng: number; lat: number }) => {
    if (!point || latest.current.readOnly) return;
    latest.current.onChange(
      set({ _type: 'geopoint', lat: +point.lat.toFixed(6), lng: +point.lng.toFixed(6) }),
    );
  };
  useEffect(() => {
    let disposed = false;
    let observer: ResizeObserver | undefined;
    import('maplibre-gl')
      .then(({ Map, Marker, NavigationControl }) => {
        if (!host.current || disposed) return;
        const start = latest.current;
        const m = new Map({
          container: host.current,
          style: 'https://tiles.openfreemap.org/styles/liberty',
          center: start.located ? [start.lng, start.lat] : [20.64, 42.33],
          zoom: start.located ? 14 : 7,
          cooperativeGestures: true,
          renderWorldCopies: false,
          dragRotate: false,
          maxPitch: 0,
        });
        map.current = m;
        m.addControl(new NavigationControl({ showCompass: false }), 'top-right');
        m.on('click', (e) => place(e.lngLat));
        m.on('error', () => {
          if (!disposed && !m.isStyleLoaded()) setFailed(true);
        });
        m.once('load', () => {
          if (!disposed) setFailed(false);
        });
        const marker = new Marker({ color: '#e53935', draggable: !start.readOnly });
        marker.on('dragend', () => place(marker.getLngLat()));
        pin.current = marker;
        observer = new ResizeObserver(() => m.resize());
        observer.observe(host.current);
        setReady(true);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      observer?.disconnect();
      pin.current?.remove();
      map.current?.remove();
      map.current = null;
      pin.current = null;
    };
  }, []);
  useEffect(() => {
    const m = map.current,
      marker = pin.current;
    if (!ready || !marker || !m) return;
    if (!located) {
      marker.remove();
      return;
    }
    marker.setDraggable(!readOnly).setLngLat([lng, lat]).addTo(m);
    if (!m.getBounds().contains([lng, lat])) m.jumpTo({ center: [lng, lat] });
  }, [ready, lat, lng, located, readOnly]);
  const visit = (center: [number, number], zoom: number) => map.current?.jumpTo({ center, zoom });
  return (
    <div className="duka-pin">
      <div className="duka-buttons">
        {Object.entries(stops).map(([name, [x, y, z]]) => (
          <button key={name} type="button" onClick={() => visit([x, y], z)}>
            {name}
          </button>
        ))}
      </div>
      <div className="duka-map" ref={host} aria-label="Venue map" />
      {failed && <p role="status">Map unavailable. You can still enter the coordinates below.</p>}
      <div className="duka-buttons">
        <button type="button" disabled={!ready || readOnly} onClick={() => place(map.current?.getCenter())}>
          Place pin at centre
        </button>
        {located && (
          <button type="button" onClick={() => visit([lng, lat], 15)}>
            Find pin
          </button>
        )}
        {located && !readOnly && (
          <button type="button" onClick={() => onChange(unset())}>
            Clear pin
          </button>
        )}
      </div>
      <details>
        <summary>
          {located
            ? lat.toFixed(5) + ', ' + lng.toFixed(5) + ' · Edit coordinates'
            : 'Enter coordinates manually'}
        </summary>
        {props.renderDefault(props)}
      </details>
    </div>
  );
}

const frames = {
  auto: 'Automatic',
  portrait: 'Tall portrait',
  inset: 'Small inset',
  wide: 'Landscape',
  full: 'Full screen',
};
export function LayoutInput({ value, onChange, readOnly }: StringInputProps) {
  return (
    <div className="duka-layouts">
      {Object.entries(frames).map(([id, title]) => (
        <button
          type="button"
          key={id}
          disabled={readOnly}
          aria-pressed={(value ?? 'auto') === id}
          onClick={() => onChange(set(id))}
        >
          <span className={'duka-frame duka-' + id} aria-hidden="true">
            <i />
            <b />
          </span>
          {title}
        </button>
      ))}
    </div>
  );
}
export const slider = (min: number, max: number, step: number, unit: string, fallback: number) => {
  return function Slider({ value, onChange, readOnly, elementProps, path }: NumberInputProps) {
    const initial =
      path[0] === 'footer' && path[1] === 'centerX'
        ? 48
        : path[0] === 'footer' && path[1] === 'view'
          ? 125
          : fallback;
    return (
      <div className="duka-slider">
        <input
          id={elementProps.id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value ?? initial}
          aria-valuetext={(value ?? initial) + unit}
          disabled={readOnly}
          onChange={(e) => onChange(set(Number(e.target.value)))}
        />
        <output>
          {value ?? initial}
          {unit}
        </output>
        <button type="button" onClick={() => onChange(set(initial))} disabled={readOnly || value === initial}>
          Reset
        </button>
      </div>
    );
  };
};
