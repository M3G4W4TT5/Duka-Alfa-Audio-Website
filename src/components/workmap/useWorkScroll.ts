import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import type { CaseStudy } from '../../data/workmap/cases';

export const scrollPerProject = 100;
type Row = { study: CaseStudy };

// CSS pins the atlas. The page's native scroll offset drives the list on wheel, touch and keyboard.
export function useWorkScroll(rows: readonly Row[], browse: (study: CaseStudy) => void, leave: () => void, resume: () => void) {
  const track = useRef<HTMLDivElement>(null);
  const lastDistance = useRef<number | undefined>(undefined);
  const lastSlot = useRef<number | undefined>(undefined);
  const visibleRows = useRef(rows);
  useLayoutEffect(() => { visibleRows.current = rows; }, [rows]);

  function progress() {
    const node = track.current;
    if (!node?.firstElementChild) return { distance: 0, inset: 0 };
    const inset = parseFloat(getComputedStyle(node.firstElementChild).top);
    return { distance: Math.round(inset - node.getBoundingClientRect().top), inset };
  }

  const readScroll = useEffectEvent(() => {
    // Browser history and modal focus restoration may move the page behind the reader.
    if (document.querySelector('.case-reader:modal')) return;
    const { distance } = progress();
    const slot = Math.ceil(distance / scrollPerProject) - 1;
    const previousDistance = lastDistance.current;
    const end = rows.length * scrollPerProject;
    lastDistance.current = distance;
    if (distance >= 0 && distance <= end) resume();
    else if (previousDistance !== undefined && distance !== previousDistance) {
      const bounds = track.current!.getBoundingClientRect();
      const visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
      const approaching = distance < 0 ? distance > previousDistance : distance < previousDistance;
      if (visible && approaching) resume();
      else if (visible || (previousDistance >= 0 && previousDistance <= end)) leave();
    }
    const previous = lastSlot.current;
    lastSlot.current = slot;
    if (slot === previous || !rows.length) return;
    if (slot >= 0 && slot < rows.length) browse(rows[slot].study);
  });

  const leaveViewport = useEffectEvent(leave);
  useEffect(() => {
    // Covers manual map interaction while the section is only partly in view.
    let wasVisible = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (wasVisible && !entry.isIntersecting) leaveViewport();
      wasVisible = entry.isIntersecting;
    });
    if (track.current) observer.observe(track.current);
    readScroll();
    window.addEventListener('scroll', readScroll, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', readScroll); };
  }, []);

  // A click or pin selection within the pinned section moves the scroll sequence to that row.
  const alignToRow = useCallback((slug?: string) => {
    const items = visibleRows.current;
    const { distance, inset } = progress();
    // A visitor can choose a row with the whole map visible just before it
    // sticks. Include this margin so the next wheel delta follows that choice.
    if (distance < -inset || distance > items.length * scrollPerProject + inset) return;
    const index = items.findIndex(({ study }) => study.slug === slug);
    if (index < 0 || index === Math.ceil(distance / scrollPerProject) - 1) return;
    lastSlot.current = index;
    window.scrollBy({ top: (index + 0.5) * scrollPerProject - distance, behavior: 'instant' });
  }, []);

  return { track, alignToRow };
}
