import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { caseStudies, type CaseStudy } from '../../data/workmap/cases';
import CaseArticle from './CaseArticle';
import { useArticleView } from './useArticleView';
import './work-atlas.css';

const CaseMap = lazy(() => import('./CaseMap'));

type Group = { id: string; name: string; studies: readonly CaseStudy[] };
type Section = { id: string; name: string; groups: Group[] };
const byType = (name: NonNullable<CaseStudy['workType']>, id: string): Group => ({
  id, name, studies: caseStudies.filter((study) => study.workType === name),
});
const sections: Section[] = [
  { id: 'live', name: 'Events', groups: [
    byType('Festivals', 'festivals'), byType('Concerts', 'concerts'), byType('Club and DJ nights', 'dj-nights'),
  ] },
  { id: 'venues', name: 'Installations', groups: [byType('Clubs', 'clubs'), byType('Restaurants and hotels', 'hospitality')] },
];
const entries = sections.flatMap((section) => section.groups.flatMap((group) =>
  group.studies.map((study) => ({ study, section: section.id, group: group.id })))).map((entry, order) => ({ ...entry, order }));
const bySlug = new Map(entries.map((entry) => [entry.study.slug, entry]));
const settleDelay = 500;
const twoDigits = (value: number) => String(value).padStart(2, '0');

function distanceToView(row: HTMLElement, viewport: DOMRect) {
  const bounds = row.getBoundingClientRect();
  if (bounds.top < viewport.top) return bounds.top - viewport.top - 6;
  if (bounds.bottom > viewport.bottom) return bounds.bottom - viewport.bottom + 6;
  return 0;
}

// A city or cluster can represent several rows. Reveal the nearest member in list order.
function nearestEntry(port: HTMLElement | null, slugs: readonly string[]) {
  if (!port || slugs.length === 1) return slugs[0];
  const viewport = port.getBoundingClientRect();
  const rows = [...port.querySelectorAll<HTMLElement>('[data-entry]')].filter((row) => slugs.includes(row.dataset.entry!));
  let nearest = rows[0];
  let best = Infinity;
  for (const row of rows) {
    if (!row.getClientRects().length) continue;
    const distance = Math.abs(distanceToView(row, viewport));
    if (distance < best) { nearest = row; best = distance; }
    if (!distance) break;
  }
  return nearest?.dataset.entry;
}

function Branch({ name, id, open, toggle }: { name: string; id: string; open: boolean; toggle: (id: string) => void }) {
  return <button type="button" className="index-branch" aria-expanded={open} aria-controls={`branch-${id}`}
    onClick={() => toggle(id)}>
    <span className="branch-switch" aria-hidden="true" /><span>{name}</span>
  </button>;
}

export default function WorkAtlas({ initialArticleSlug }: { initialArticleSlug?: string }) {
  const initial = bySlug.get(initialArticleSlug ?? '')?.study;
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  const [drawer, setDrawer] = useState(false);
  const [current, setCurrent] = useState(initial?.slug);
  const [pointed, setPointed] = useState<string>();
  const [pinPreview, setPinPreview] = useState<{ slugs: readonly string[]; reveal?: string }>();
  const [pending, setPending] = useState<string>();
  const [settledEntry, setSettledEntry] = useState<string>();
  const [request, setRequest] = useState(initial ? { study: initial } : undefined);
  const [unavailable, setUnavailable] = useState(false);
  const [mounted, setMounted] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const scrollport = useRef<HTMLElement>(null);
  const drawerButton = useRef<HTMLButtonElement>(null);
  const currentSlug = useRef(initial?.slug);
  const selectedSlug = useRef<string>(undefined);
  const intent = useRef(initial?.slug);
  const timer = useRef<number>(undefined);
  const nativeScroll = useRef(false);
  const wheel = useRef({ remainder: 0, time: 0 });
  const visible = entries.filter((entry) => !closed.has(entry.section) && !closed.has(entry.group));
  const settled = !!current && current === settledEntry && !pending;
  const listHoverEnabled = !current || settled;
  const preview = listHoverEnabled ? pointed : undefined;
  const revealSlug = current ?? (preview ? undefined : pinPreview?.reveal);
  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    setSettledEntry(undefined);
    if (!current) return;
    const timeout = window.setTimeout(() => setSettledEntry(current), settleDelay);
    return () => window.clearTimeout(timeout);
  }, [current]);

  const moveCursor = useCallback((slug?: string) => {
    currentSlug.current = slug;
    setCurrent(slug);
  }, []);

  const cancelBrowse = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    intent.current = undefined;
    setPending(undefined);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const expandEntry = useCallback((slug: string) => {
    const entry = bySlug.get(slug);
    if (entry) setClosed((previous) => {
      if (!previous.has(entry.section) && !previous.has(entry.group)) return previous;
      const next = new Set(previous);
      next.delete(entry.section);
      next.delete(entry.group);
      return next;
    });
  }, []);

  const mapHover = useCallback((slugs: readonly string[]) => {
    if (!slugs.length) { setPinPreview(undefined); return; }
    setPointed(undefined);
    const reveal = !currentSlug.current && !selectedSlug.current && !intent.current
      ? nearestEntry(scrollport.current, slugs) : undefined;
    if (reveal) {
      nativeScroll.current = false;
      expandEntry(reveal);
    }
    setPinPreview({ slugs, reveal });
  }, [expandEntry]);

  const mapSelection = useCallback((slug?: string) => {
    selectedSlug.current = slug;
    if (intent.current && intent.current !== slug) return;
    intent.current = undefined;
    moveCursor(slug);
    if (slug) expandEntry(slug);
  }, [expandEntry, moveCursor]);

  const { article, frame, packing, finishPacking, openArticle, revealMapForSelection } = useArticleView(initial, (study) => {
    if (intent.current === study.slug && timer.current === undefined) return;
    if (!intent.current && selectedSlug.current === study.slug) return;
    cancelBrowse();
    nativeScroll.current = false;
    intent.current = selectedSlug.current === study.slug ? undefined : study.slug;
    moveCursor(study.slug);
    expandEntry(study.slug);
    setRequest({ study });
  });

  function readMore(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-read-more]') : null;
    const study = bySlug.get(link?.dataset.readMore ?? '')?.study;
    if (!link || !study) return;
    event.preventDefault();
    if (drawer) {
      setDrawer(false);
      setPointed(undefined);
    }
    openArticle(study, link);
  }

  function select(study: CaseStudy, delayed: boolean) {
    window.clearTimeout(timer.current);
    intent.current = study.slug;
    moveCursor(study.slug);
    setPointed(undefined);
    setPending(delayed ? study.slug : undefined);
    const commit = () => {
      timer.current = undefined;
      setPending(undefined);
      if (intent.current !== study.slug) return;
      revealMapForSelection(study, () => {
        if (intent.current !== study.slug) return;
        if (selectedSlug.current === study.slug) intent.current = undefined;
        setRequest({ study });
      });
    };
    if (delayed) timer.current = window.setTimeout(commit, settleDelay);
    else commit();
  }

  function browse(steps: number, focus = false) {
    if (!visible.length || !steps) return;
    const order = bySlug.get(currentSlug.current ?? '')?.order ?? -1;
    const forward = steps > 0;
    // Keep the position in the whole index when a branch containing the active row is collapsed.
    const remaining = visible.filter((entry) => forward ? entry.order > order : entry.order < order);
    const { study } = remaining.at(forward ? steps - 1 : steps) ?? visible[forward ? visible.length - 1 : 0];
    nativeScroll.current = false;
    if (focus) scrollport.current?.querySelector<HTMLElement>(`[data-entry="${study.slug}"]`)?.focus({ preventScroll: true });
    if (study.slug !== currentSlug.current) select(study, true);
  }

  const scrollEntries = useEffectEvent((event: WheelEvent) => {
    if (!visible.length || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 360 : 1);
    const wheelState = wheel.current;
    if (currentSlug.current === visible[delta > 0 ? visible.length - 1 : 0].study.slug) {
      wheelState.remainder = 0;
      return;
    }
    event.preventDefault();
    if (event.timeStamp - wheelState.time > 180 || Math.sign(delta) !== Math.sign(wheelState.remainder)) wheelState.remainder = 0;
    wheelState.time = event.timeStamp;
    // Coarse wheel notches step immediately. Small trackpad deltas accumulate between entries.
    const coarse = event.deltaMode !== 0 || Math.abs(delta) >= 60;
    wheelState.remainder += delta;
    const steps = coarse ? Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta) / 100)) : Math.trunc(wheelState.remainder / 60);
    if (steps) {
      wheelState.remainder = coarse ? 0 : wheelState.remainder % 60;
      browse(steps);
    } else if (timer.current !== undefined && intent.current) {
      const entry = bySlug.get(intent.current);
      if (entry) select(entry.study, true);
    }
  });
  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    const listener = (event: WheelEvent) => scrollEntries(event);
    node.addEventListener('wheel', listener, { passive: false });
    return () => node.removeEventListener('wheel', listener);
  }, []);

  useLayoutEffect(() => {
    const port = scrollport.current;
    if (!port || !revealSlug || nativeScroll.current || !port.clientHeight) return;
    const row = port.querySelector<HTMLElement>(`[data-entry="${revealSlug}"]`);
    if (!row?.getClientRects().length) return;
    const start = port.scrollTop;
    const max = port.scrollHeight - port.clientHeight;
    const fromList = intent.current === revealSlug;
    let end = Math.max(0, Math.min(max, start + distanceToView(row, port.getBoundingClientRect())));
    if (fromList && revealSlug === visible[0]?.study.slug) end = 0;
    else if (fromList && revealSlug === visible.at(-1)?.study.slug) end = max;
    const distance = end - start;
    if (Math.abs(distance) < 1) return;
    if (fromList || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      port.scrollTop = end;
      return;
    }
    const duration = Math.min(280, 150 + Math.abs(distance) * 0.18);
    let frame = 0;
    let previousTime: number | undefined;
    let elapsed = 0;
    const scroll = (now: number) => {
      if (nativeScroll.current || intent.current) return;
      // A slow map frame should still leave intermediate list positions visible.
      if (previousTime !== undefined) elapsed += Math.min(now - previousTime, 48);
      previousTime = now;
      const t = Math.min(1, elapsed / duration);
      port.scrollTop = start + distance * t * t * (3 - 2 * t);
      if (t < 1) frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [revealSlug, closed, drawer]);

  function browseNativeScroll() {
    const port = scrollport.current;
    if (!nativeScroll.current || !port || !visible.length) return;
    const line = port.getBoundingClientRect().top + Math.min(85, port.clientHeight / 3);
    const rows = [...port.querySelectorAll<HTMLElement>('[data-entry]')].filter((row) => row.getClientRects().length);
    const bottom = port.scrollHeight - port.clientHeight;
    const row = port.scrollTop <= 1 ? rows[0] : port.scrollTop >= bottom - 1 ? rows.at(-1)
      : rows.find((item) => item.getBoundingClientRect().bottom >= line);
    const entry = row?.dataset.entry && bySlug.get(row.dataset.entry);
    if (entry) select(entry.study, true);
  }

  function toggle(id: string) {
    if (timer.current !== undefined) moveCursor(selectedSlug.current);
    cancelBrowse();
    setPointed(undefined);
    nativeScroll.current = false;
    setClosed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function closeDrawer() {
    setDrawer(false);
    setPointed(undefined);
    nativeScroll.current = false;
    drawerButton.current?.focus({ preventScroll: true });
  }

  function openEntry(event: MouseEvent<HTMLAnchorElement>, study: CaseStudy) {
    if (unavailable || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    nativeScroll.current = false;
    select(study, false);
    if (drawer) closeDrawer();
  }

  function keys(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      cancelBrowse();
      moveCursor(selectedSlug.current);
      setPointed(undefined);
      if (drawer) { event.stopPropagation(); closeDrawer(); }
      return;
    }
    if (event.altKey || event.metaKey || event.ctrlKey || !visible.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      browse(event.key === 'ArrowDown' ? 1 : -1, true);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const { study } = visible[event.key === 'Home' ? 0 : visible.length - 1];
      nativeScroll.current = false;
      scrollport.current?.querySelector<HTMLElement>(`[data-entry="${study.slug}"]`)?.focus({ preventScroll: true });
      select(study, true);
    }
  }

  function mapInput() {
    if (intent.current) {
      cancelBrowse();
      moveCursor(selectedSlug.current);
      setRequest(undefined);
    }
    nativeScroll.current = false;
    setPointed(undefined);
  }
  const mapUnavailable = useCallback(() => setUnavailable(true), []);

  return <div className="work-atlas" data-drawer={drawer || undefined} onClick={readMore}>
    <div className="work-hero">
      <h2 id="work-index-title">Workmap</h2>
      <span className="index-total" aria-label={`${entries.length} projects`}>{twoDigits(entries.length)}</span>
      <button type="button" ref={drawerButton} className="hero-toggle" aria-labelledby="work-index-title"
        aria-controls="work-index" aria-expanded={drawer} onKeyDown={(event) => {
          if (drawer && event.key === 'Escape') { cancelBrowse(); moveCursor(selectedSlug.current); closeDrawer(); }
        }} onClick={() => { if (drawer) closeDrawer(); else setDrawer(true); }}>
        <span className="branch-switch" aria-hidden="true" />
      </button>
    </div>

    <aside id="work-index" ref={panel} className="work-index" data-hover-paused={!listHoverEnabled || undefined}
      aria-labelledby="work-index-title" onKeyDown={keys}
      onPointerMove={(event) => {
        if (event.pointerType === 'mouse') setPointed((event.target as Element).closest<HTMLElement>('[data-project]')?.dataset.project);
      }} onPointerLeave={() => setPointed(undefined)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPointed(undefined); }}>
      <nav className="work-tree" aria-label="Projects by type" ref={scrollport} onScroll={browseNativeScroll}
        onPointerDown={(event) => { nativeScroll.current = event.pointerType === 'touch' || event.target === scrollport.current; }}>
        <ul className="tree-roots">{sections.map((section) => <li key={section.id} className="tree-root">
          <Branch id={section.id} name={section.name} open={!closed.has(section.id)} toggle={toggle} />
          <ul className="tree-children" id={`branch-${section.id}`} hidden={closed.has(section.id)}>
            {section.groups.map((group) => <li key={group.id} className="tree-group">
              <Branch id={group.id} name={group.name} open={!closed.has(group.id)} toggle={toggle} />
              <ul className="tree-children" id={`branch-${group.id}`} hidden={closed.has(group.id)}>
                {group.studies.map((study) => {
                  const active = current === study.slug;
                  const href = `/cases/${study.slug}/`;
                  return <li key={study.slug} className="tree-leaf" data-project={study.slug}
                    onFocus={(event) => { if (event.target.matches(':focus-visible')) setPointed(study.slug); }}>
                    <a href={href} data-entry={study.slug}
                      data-preview={(preview ? preview === study.slug : !current && pinPreview?.slugs.includes(study.slug)) || undefined}
                      aria-current={active ? 'true' : undefined} aria-label={`Show ${study.title} on the map`}
                      onClick={(event) => openEntry(event, study)}>
                      {study.title}
                    </a>
                    {active && settled && !article && <a className="entry-read-more" href={href} data-read-more={study.slug}
                      aria-label={`Read more about ${study.title}`}>read more</a>}
                  </li>;
                })}
              </ul>
            </li>)}
          </ul>
        </li>)}</ul>
      </nav>
    </aside>

    <section className="work-map" aria-label={article ? 'Project article' : 'Project map'} onPointerDownCapture={article ? undefined : mapInput}
      onWheelCapture={article ? undefined : mapInput} onKeyDownCapture={article ? undefined : mapInput}>
      <div className="work-map__frame" ref={frame}>
        {mounted && <Suspense fallback={null}><CaseMap active={!article} request={request} highlight={preview ? bySlug.get(preview)?.study : undefined}
          onHoverChange={mapHover} onSelectionChange={mapSelection} onUnavailable={mapUnavailable} /></Suspense>}
        {article && <CaseArticle key={article.slug} study={article} packing={packing} onPacked={finishPacking} />}
      </div>
    </section>
  </div>;
}
