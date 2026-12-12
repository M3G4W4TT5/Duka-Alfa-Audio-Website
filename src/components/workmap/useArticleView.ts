import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import type { CaseStudy } from '../../data/workmap/cases';
import { caseStudies, copy } from '../../lib/content';

type AtlasLocation = { view: 'map' | 'article' | 'featured'; slug: string };
type Reader = { view: 'featured' } | {
  view: 'article';
  initial?: CaseStudy;
  restoreProject: (study: CaseStudy) => void;
};

function rememberMap(slug: string, path?: string) {
  history.replaceState({ ...history.state, dukaAtlas: { view: 'map', slug } }, '', path);
}

// Let modified clicks and links without JavaScript keep their standalone case URL.
export function articleTarget(event: MouseEvent) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-read-more]') : null;
  if (!link) return;
  const study = caseStudies.find(item => item.slug === link.dataset.readMore);
  if (!study) return;
  event.preventDefault();
  return { link, study };
}

const homeTitle = `${copy.siteName} — ${copy.titleSuffix}`;

export function useArticleView(reader: Reader) {
  const initial = reader.view === 'article' ? reader.initial : undefined;
  const [article, setArticle] = useState(initial);
  const [packing, setPacking] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const visibleArticle = useRef(initial);
  const opener = useRef<HTMLAnchorElement | null>(null);
  const wasReading = useRef(false);
  const afterPack = useRef<(() => void) | undefined>(undefined);

  function closeArticle(next?: () => void) {
    if (!visibleArticle.current) { next?.(); return; }
    afterPack.current = next;
    setPacking(true);
  }

  function finishPacking() {
    const next = afterPack.current;
    afterPack.current = undefined;
    visibleArticle.current = undefined;
    setPacking(false);
    setArticle(undefined);
    next?.();
  }

  const readLocation = useEffectEvent(() => {
    const location: AtlasLocation | undefined = history.state?.dukaAtlas;
    const study = caseStudies.find((item) => item.slug === location?.slug);
    if (location?.view === reader.view && study) {
      afterPack.current = undefined;
      visibleArticle.current = study;
      setPacking(false);
      if (reader.view === 'article') reader.restoreProject(study);
      setArticle(study);
    } else {
      closeArticle(reader.view === 'article' && location?.view === 'map' && study
        ? () => reader.restoreProject(study) : undefined);
    }
  });

  useEffect(() => {
    // A bookmark opens directly into the reader and has a matching map view to go back to.
    if (initial && (history.state?.dukaAtlas?.view !== 'article' || history.state.dukaAtlas.slug !== initial.slug)) {
      const address = window.location.href;
      rememberMap(initial.slug, '/#workmap');
      history.pushState({ dukaAtlas: { view: 'article', slug: initial.slug } }, '', address);
    }
    // A fresh map always opens at the overview. Restore a remembered pin on
    // history navigation, when returning from an article within this session.
    window.addEventListener('popstate', readLocation);
    return () => window.removeEventListener('popstate', readLocation);
  }, [initial]);

  useLayoutEffect(() => {
    if (article) {
      document.title = `${article.title} — ${copy.titleSuffix}`;
      wasReading.current = true;
      frame.current?.querySelector<HTMLElement>('.case-article__back')?.focus({ preventScroll: true });
    } else if (wasReading.current) {
      document.title = homeTitle;
      wasReading.current = false;
      const fallback = frame.current?.querySelector<HTMLElement>('.story-copy a[tabindex="0"], .case-intel[data-open] .case-intel__read-more a')
        ?? frame.current?.querySelector<HTMLElement>('canvas[tabindex]');
      const link = opener.current?.matches('.entry-read-more')
        ? frame.current?.closest('.work-atlas')?.querySelector<HTMLElement>('.entry-read-more') : opener.current;
      if (!document.activeElement?.closest('.work-index')) {
        (link?.isConnected && link.getClientRects().length && !link.closest('[inert]') ? link : fallback)?.focus({ preventScroll: true });
      }
      opener.current = null;
    }
  }, [article]);

  function openArticle(study: CaseStudy, link: HTMLAnchorElement) {
    if (study === article) {
      requestAnimationFrame(() => frame.current?.querySelector<HTMLElement>('.case-article__back')?.focus({ preventScroll: true }));
      return;
    }
    if (reader.view === 'article') reader.restoreProject(study);
    visibleArticle.current = study;
    afterPack.current = undefined;
    setPacking(false);
    const dukaAtlas = { view: reader.view, slug: study.slug };
    if (article) {
      // Changing edition keeps the original banner or map link as the return point.
      history.replaceState({ ...history.state, dukaAtlas }, '', link.href);
    } else {
      opener.current = link;
      if (reader.view === 'article') rememberMap(study.slug);
      history.pushState({ dukaAtlas }, '', link.href);
    }
    setArticle(study);
  }

  function revealMapForSelection(study: CaseStudy, selectPin: () => void) {
    if (visibleArticle.current) {
      rememberMap(study.slug, '/#workmap');
      opener.current = null;
    }
    closeArticle(selectPin);
  }

  function clearOnExit() {
    const state = history.state;
    if (state?.dukaAtlas && state.dukaAtlas.view !== 'featured') {
      const { dukaAtlas, ...rest } = state;
      const path = dukaAtlas.view === 'article' ? '/' + window.location.hash : undefined;
      history.replaceState(rest, '', path);
    }
    visibleArticle.current = undefined;
    afterPack.current = undefined;
    opener.current = null;
    wasReading.current = false;
    setPacking(false);
    setArticle(undefined);
  }

  return { article, frame, packing, finishPacking, openArticle, revealMapForSelection, clearOnExit };
}
