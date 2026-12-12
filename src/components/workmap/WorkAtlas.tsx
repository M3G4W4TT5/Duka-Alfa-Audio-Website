import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ArrowRight, Globe2, List, Map as MapIcon, Minus, Plus } from 'lucide-react';
import type { CaseStudy } from '../../data/workmap/cases';
import { artwork, copy, caseStudies } from '../../lib/content';
import { workProjects, type WorkProject } from '../../data/workmap/work-projects';
import { useWorkScroll, scrollPerProject } from './useWorkScroll';
import type { MapRequest } from './CaseMap';
import CaseArticle from './CaseArticle';
import { articleTarget, useArticleView } from './useArticleView';
import './work-atlas.css';

const CaseMap = lazy(() => import('./CaseMap'));

type Group = { id: string; name: string; projects: readonly WorkProject[] };
type Section = { id: string; name: string; groups: Group[] };
const categoryNames = { 'Festivals': copy.festivals, 'Concerts': copy.concerts, 'Club and DJ nights': copy.djNights,
  'Clubs': copy.clubs, 'Restaurants and hotels': copy.hospitality };
const byType = (name: NonNullable<CaseStudy['workType']>, id: string): Group => ({
  id, name: categoryNames[name], projects: workProjects.filter(({ study }) => study.workType === name),
});
const sections: Section[] = [
  { id: 'live', name: copy.events, groups: [
    byType('Festivals', 'festivals'), byType('Concerts', 'concerts'), byType('Club and DJ nights', 'dj-nights'),
  ] },
  { id: 'venues', name: copy.installations, groups: [byType('Clubs', 'clubs'), byType('Restaurants and hotels', 'hospitality')] },
];
const entries = sections.flatMap((section) => section.groups.flatMap((group) =>
  group.projects.map((project) => ({ ...project, section: section.id, group: group.id })))).map((entry, order) => ({ ...entry, order }));
const bySlug = new Map(entries.flatMap((entry) => entry.editions.map(({ slug }) => [slug, entry] as const)));
const studiesBySlug = new Map<string, CaseStudy>(caseStudies.map((study) => [study.slug, study]));
const rowSlug = (slug?: string) => bySlug.get(slug ?? '')?.study.slug;
const settleDelay = 500;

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
  const initial = studiesBySlug.get(initialArticleSlug ?? '');
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  const [drawer, setDrawer] = useState(false);
  const [locator, setLocator] = useState<boolean | undefined>(initial ? false : undefined);
  const [roomForLocator, setRoomForLocator] = useState(false);
  const showLocator = locator ?? roomForLocator;
  const [current, setCurrent] = useState(initial?.slug);
  const [pointed, setPointed] = useState<string>();
  const [pinPreview, setPinPreview] = useState<{ slugs: readonly string[]; reveal?: string }>();
  const [pending, setPending] = useState<string>();
  const [settledEntry, setSettledEntry] = useState<string>();
  const [request, setRequest] = useState<MapRequest | undefined>(initial ? { kind: 'inspect', study: initial } : undefined);
  const [unavailable, setUnavailable] = useState(false);
  const [mounted, setMounted] = useState(false);
  const scrollport = useRef<HTMLElement>(null);
  const drawerButton = useRef<HTMLButtonElement>(null);
  const locatorButton = useRef<HTMLButtonElement>(null);
  const currentSlug = useRef(initial?.slug);
  const selectedSlug = useRef<string>(undefined);
  const intent = useRef(initial?.slug);
  const inspectedDuringVisit = useRef(!!initial);
  const timer = useRef<number>(undefined);
  const resetTimer = useRef<number>(undefined);
  const leaving = useRef(false);
  const visible = useMemo(() => entries.filter((entry) => !closed.has(entry.section) && !closed.has(entry.group)), [closed]);
  const { track, alignToRow } = useWorkScroll(visible, (study) => {
    if (rowSlug(currentSlug.current) !== study.slug || (!intent.current && rowSlug(selectedSlug.current) !== study.slug)) select(study, true);
  }, leaveWorkmap, resumeWorkmap);
  const settled = !!current && current === settledEntry && !pending;
  const listHoverEnabled = !current || settled;
  const preview = listHoverEnabled ? pointed : undefined;
  const revealSlug = rowSlug(current) ?? (preview ? undefined : pinPreview?.reveal);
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
  useEffect(() => () => {
    window.clearTimeout(timer.current);
    window.clearTimeout(resetTimer.current);
  }, []);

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
    const rows = slugs.map((slug) => rowSlug(slug) ?? slug);
    const reveal = !currentSlug.current && !selectedSlug.current && !intent.current
      ? nearestEntry(scrollport.current, rows) : undefined;
    if (reveal) {
      expandEntry(reveal);
    }
    setPinPreview({ slugs: rows, reveal });
  }, [expandEntry]);

  const mapSelection = useCallback((slug?: string) => {
    if (slug) setLocator(false);
    selectedSlug.current = slug;
    if (slug) inspectedDuringVisit.current = true;
    if (intent.current && intent.current !== slug) return;
    if (slug && !intent.current) alignToRow(rowSlug(slug));
    intent.current = undefined;
    moveCursor(slug);
    if (slug) expandEntry(slug);
  }, [alignToRow, expandEntry, moveCursor]);

  function restoreProject(study: CaseStudy) {
    if (intent.current === study.slug && timer.current === undefined) return;
    if (!intent.current && selectedSlug.current === study.slug) return;
    cancelBrowse();
    intent.current = selectedSlug.current === study.slug ? undefined : study.slug;
    moveCursor(study.slug);
    expandEntry(study.slug);
    setRequest({ kind: 'inspect', study });
  }
  const { article, frame, packing, finishPacking, openArticle, revealMapForSelection, clearOnExit } =
    useArticleView({ view: 'article', initial, restoreProject });

  // Keep the overview optional on short and intermediate frames where the
  // inset could cover regional pins. Manual choices last until leaving Work.
  useLayoutEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const wide = height >= 380 && width >= Math.max(580, height * 1.35);
      const tall = height >= Math.max(520, width * 1.5);
      setRoomForLocator(wide || tall);
    });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [frame]);

  // A bookmark opens before the visitor has scrolled the index.
  // Wait for native history restoration, including instant modal exits.
  const reading = useRef(!!initial);
  useLayoutEffect(() => {
    const resume = reading.current && !article;
    reading.current = !!article;
    if (!resume) return;
    const id = requestAnimationFrame(() => alignToRow(rowSlug(currentSlug.current)));
    return () => cancelAnimationFrame(id);
  }, [article, alignToRow]);

  function leaveWorkmap() {
    if (leaving.current) return;
    leaving.current = true;
    // Pause the hold without dropping the regional highlight during the grace period.
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      intent.current = undefined;
    }
    resetTimer.current = window.setTimeout(resetWorkmap, 1000);
  }

  function resumeWorkmap() {
    if (!leaving.current) return;
    leaving.current = false;
    const port = scrollport.current;
    if (resetTimer.current === undefined && port) port.scrollTo({ top: port.scrollTop, behavior: 'instant' });
    window.clearTimeout(resetTimer.current);
    setRequest(previous => previous?.kind === 'overview' ? { kind: 'resume' } : previous);
  }

  function resetWorkmap() {
    resetTimer.current = undefined;
    cancelBrowse();
    inspectedDuringVisit.current = false;
    selectedSlug.current = undefined;
    moveCursor(undefined);
    setSettledEntry(undefined);
    setPinPreview(undefined);
    setPointed(undefined);
    setDrawer(false);
    setLocator(undefined);
    clearOnExit();
    scrollport.current?.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    setRequest({ kind: 'overview' });
  }

  function readMore(event: MouseEvent<HTMLDivElement>) {
    const target = articleTarget(event);
    if (!target) return;
    const { link, study } = target;
    if (!article) alignToRow(rowSlug(study.slug));
    if (drawer) {
      setDrawer(false);
      setPointed(undefined);
    }
    openArticle(study, link);
  }

  function select(study: CaseStudy, delayed: boolean) {
    setLocator(false);
    resumeWorkmap();
    window.clearTimeout(timer.current);
    intent.current = study.slug;
    moveCursor(study.slug);
    setPointed(undefined);
    setPending(delayed ? study.slug : undefined);
    if (delayed && !inspectedDuringVisit.current && !article) setRequest({ kind: 'preview', study });
    const commit = () => {
      timer.current = undefined;
      setPending(undefined);
      if (intent.current !== study.slug) return;
      revealMapForSelection(study, () => {
        if (intent.current !== study.slug) return;
        if (selectedSlug.current === study.slug) intent.current = undefined;
        setRequest({ kind: 'inspect', study });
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
    alignToRow(study.slug);
    if (focus) scrollport.current?.querySelector<HTMLElement>(`[data-entry="${study.slug}"]`)?.focus({ preventScroll: true });
    if (study.slug !== currentSlug.current) select(study, true);
  }

  function nextProject() {
    const order = bySlug.get(currentSlug.current ?? '')?.order ?? -1;
    const next = visible.find((entry) => entry.order > order) ?? visible[0];
    if (!next) return;
    setDrawer(false);
    alignToRow(next.study.slug);
    select(next.study, false);
  }

  function zoom(delta: number) {
    setDrawer(false);
    mapInput();
    setRequest({ kind: 'zoom', delta });
  }

  useLayoutEffect(() => {
    const port = scrollport.current;
    if (!port || !revealSlug || !port.clientHeight) return;
    const row = port.querySelector<HTMLElement>(`[data-entry="${revealSlug}"]`);
    if (!row?.getClientRects().length) return;
    const start = port.scrollTop;
    const max = port.scrollHeight - port.clientHeight;
    const fromList = rowSlug(intent.current) === revealSlug;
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
      if (intent.current) return;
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

  function toggle(id: string) {
    if (timer.current !== undefined) moveCursor(selectedSlug.current);
    cancelBrowse();
    setPointed(undefined);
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
    drawerButton.current?.focus({ preventScroll: true });
  }

  function openEntry(event: MouseEvent<HTMLAnchorElement>, study: CaseStudy) {
    if (unavailable || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    alignToRow(rowSlug(study.slug));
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
      alignToRow(study.slug);
      scrollport.current?.querySelector<HTMLElement>(`[data-entry="${study.slug}"]`)?.focus({ preventScroll: true });
      select(study, true);
    }
  }

  function mapInput() {
    setLocator(false);
    resumeWorkmap();
    if (intent.current) {
      cancelBrowse();
      moveCursor(selectedSlug.current);
      setRequest(undefined);
    }
    setPointed(undefined);
  }
  const mapUnavailable = useCallback(() => setUnavailable(true), []);

  return <div className="work-track" ref={track}>
    <div className="work-atlas" data-drawer={drawer || undefined} onClick={readMore}
      onKeyDown={(event) => {
        if (showLocator && event.key === 'Escape') {
          event.stopPropagation();
          setLocator(false);
          locatorButton.current?.focus({ preventScroll: true });
        }
      }}
      onPointerDownCapture={resumeWorkmap} onKeyDownCapture={resumeWorkmap}>
    <div className="section-heading work-hero">
      <div className="work-heading">
        <h2 id="work-index-title">{copy.workTitle}</h2>
        <button type="button" ref={drawerButton} className="hero-toggle" aria-label={drawer ? 'Show project map' : 'Show project list'}
          aria-controls="work-index" aria-expanded={drawer} onKeyDown={(event) => {
            if (drawer && event.key === 'Escape') { cancelBrowse(); moveCursor(selectedSlug.current); closeDrawer(); }
          }} onClick={() => { setLocator(false); if (drawer) closeDrawer(); else setDrawer(true); }}>
          {drawer ? <MapIcon size={20} aria-hidden /> : <List size={20} aria-hidden />}
        </button>
      </div>
      <div className="work-controls" role="group" aria-label="Project map controls">
        <button type="button" ref={locatorButton} aria-label="Europe overview" aria-expanded={showLocator}
          aria-controls="work-europe" onClick={() => { setDrawer(false); setLocator(!showLocator); }}>
          <Globe2 size={18} aria-hidden /><span>{copy.europe}</span>
        </button>
        <button type="button" aria-label="Zoom out" disabled={unavailable} onClick={() => zoom(-1)}>
          <Minus size={20} aria-hidden />
        </button>
        <button type="button" aria-label="Zoom in" disabled={unavailable} onClick={() => zoom(1)}>
          <Plus size={20} aria-hidden />
        </button>
        <button type="button" aria-label="Next project" disabled={!visible.length || unavailable} onClick={nextProject}>
          <span>{copy.nextProject}</span><ArrowRight size={20} aria-hidden />
        </button>
      </div>
    </div>

    <aside id="work-index" className="work-index" data-hover-paused={!listHoverEnabled || undefined}
      aria-labelledby="work-index-title" onKeyDown={keys}
      onPointerMove={(event) => {
        if (event.pointerType === 'mouse') setPointed((event.target as Element).closest<HTMLElement>('[data-project]')?.dataset.project);
      }} onPointerLeave={() => setPointed(undefined)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPointed(undefined); }}>
      <nav className="work-tree" aria-label="Projects by type" ref={scrollport}>
        <ul className="tree-roots">{sections.map((section) => <li key={section.id} className="tree-root">
          <Branch id={section.id} name={section.name} open={!closed.has(section.id)} toggle={toggle} />
          <ul className="tree-children" id={`branch-${section.id}`} hidden={closed.has(section.id)}>
            {section.groups.map((group) => <li key={group.id} className="tree-group">
              <Branch id={group.id} name={group.name} open={!closed.has(group.id)} toggle={toggle} />
              <ul className="tree-children" id={`branch-${group.id}`} hidden={closed.has(group.id)}>
                {group.projects.map(({ study, title }) => {
                  const active = rowSlug(current) === study.slug;
                  const edition = (active && current ? studiesBySlug.get(current) : undefined) ?? study;
                  const href = `/cases/${edition.slug}/`;
                  return <li key={study.slug} className="tree-leaf" data-project={study.slug}
                    onFocus={(event) => { if (event.target.matches(':focus-visible')) setPointed(study.slug); }}>
                    <a href={href} data-entry={study.slug}
                      data-preview={(preview ? preview === study.slug : !current && pinPreview?.slugs.includes(study.slug)) || undefined}
                      aria-current={active ? 'true' : undefined} aria-label={`Show ${title} on the map`}
                      onClick={(event) => openEntry(event, edition)}>
                      {title}
                    </a>
                    {active && settled && !article && <a className="entry-read-more" href={href} data-read-more={edition.slug}
                      aria-label={`Read more about ${title}`}>{copy.readMore.toLowerCase()}</a>}
                  </li>;
                })}
              </ul>
            </li>)}
          </ul>
        </li>)}</ul>
      </nav>
    </aside>

    <section className="work-map" aria-label={article ? 'Project article' : 'Project map'} onPointerDownCapture={article ? undefined : (event) => {
      if ((event.target as Element).closest('#work-europe')) return;
      mapInput();
    }}
      onWheelCapture={article ? undefined : (event) => {
        if (event.ctrlKey || event.metaKey) mapInput();
      }} onKeyDownCapture={article ? undefined : mapInput}>
      <div className="work-map__frame" ref={frame}>
        {mounted && <Suspense fallback={null}><CaseMap active={!article} request={request} highlight={preview ? bySlug.get(preview)?.study : request?.kind === 'preview' && pending ? request.study : undefined}
          onHoverChange={mapHover} onSelectionChange={mapSelection} onUnavailable={mapUnavailable} /></Suspense>}
        <figure id="work-europe" className="work-locator" hidden={!showLocator}>
          <img src={artwork.locator ?? "/workmap/geo/europe.svg"} width="360" height="240" alt={artwork.locatorAlt} />
          <figcaption aria-hidden="true">
            <span>{copy.berlin}</span><span>{copy.switzerland}</span><span>{copy.balkans}</span>
          </figcaption>
        </figure>
        {article && <CaseArticle study={article} editions={bySlug.get(article.slug)?.editions} packing={packing} onPacked={finishPacking} />}
      </div>
    </section>
    </div>
    <div aria-hidden="true" className="work-scroll-space" style={{ height: visible.length * scrollPerProject }} />
  </div>;
}
