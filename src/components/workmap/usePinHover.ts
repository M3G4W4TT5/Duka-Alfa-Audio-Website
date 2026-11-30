import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';

type Point = { x: number; y: number };
type Target = Point & { key: string; interactive: boolean };
const acquireRadius = 18;
const releaseRadius = 32;
const acquireDelay = 90;
const releaseDelay = 150;

export function nearestPin<T extends Target>(pins: readonly T[], point: Point, radius: number) {
  let nearest: T | undefined;
  let limit = radius * radius;
  for (const pin of pins) {
    if (!pin.interactive) continue;
    const distance = (pin.x - point.x) ** 2 + (pin.y - point.y) ** 2;
    if (distance >= limit) continue;
    nearest = pin;
    limit = distance;
  }
  return nearest;
}

export function usePinHover(frame: RefObject<{ pins: readonly Target[] }>) {
  const [hovered, setHovered] = useState<string>();
  const pointer = useRef<(Point & { targetKey?: string; directLabel: boolean }) | undefined>(undefined);
  const lock = useRef<string | undefined>(undefined);
  const pending = useRef<{ key?: string; timer: number } | undefined>(undefined);
  const ignored = useRef<string | undefined>(undefined);

  function cancelPending() {
    window.clearTimeout(pending.current?.timer);
    pending.current = undefined;
  }

  function clearHover(ignoreCurrent = false) {
    ignored.current = ignoreCurrent ? lock.current ?? pending.current?.key : undefined;
    cancelPending();
    lock.current = undefined;
    setHovered(undefined);
  }

  function updateHover() {
    const point = pointer.current;
    if (!point) return;
    const { pins } = frame.current;
    const inside = (key: string) => point.targetKey === key || pins.some((pin) => pin.key === key && pin.interactive
      && Math.hypot(pin.x - point.x, pin.y - point.y) <= releaseRadius);
    if (ignored.current && !inside(ignored.current)) ignored.current = undefined;

    const current = lock.current;
    const candidate = (point.directLabel ? point.targetKey : undefined)
      ?? nearestPin(pins, point, acquireRadius)?.key ?? point.targetKey
      ?? (current && inside(current) ? current : undefined);
    const next = candidate === ignored.current ? undefined : candidate;
    if (next === current) {
      cancelPending();
      return;
    }
    if (pending.current && pending.current.key === next) return;
    cancelPending();
    const timer = window.setTimeout(() => {
      pending.current = undefined;
      lock.current = next;
      setHovered(next);
      if (!next) updateHover();
    }, next ? acquireDelay : releaseDelay);
    pending.current = { key: next, timer };
  }

  function trackPointer(event: PointerEvent<HTMLElement>, enabled: boolean) {
    if (event.pointerType !== 'mouse' || !enabled) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const target = event.target instanceof Element ? event.target : undefined;
    const targetKey = target?.closest<HTMLElement>('[data-map-key]:not(:disabled)')?.dataset.mapKey;
    pointer.current = { x, y, targetKey, directLabel: !!target?.closest('[data-case-label], .case-edge, .case-focus-title') };
    updateHover();
  }

  function leavePointer(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    pointer.current = undefined;
    clearHover();
  }

  useEffect(() => cancelPending, []);
  return { hovered, trackPointer, leavePointer, clearHover };
}
