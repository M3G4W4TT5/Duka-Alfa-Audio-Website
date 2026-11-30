import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { caseStudies, type CaseStudy } from '../../data/workmap/cases';

type AtlasLocation = { view: 'map' | 'article'; slug: string };

function rememberMap(slug: string, path?: string) {
  history.replaceState({ ...history.state, dukaAtlas: { view: 'map', slug } }, '', path);
}

function pushArticle(slug: string, path: string) {
  history.pushState({ dukaAtlas: { view: 'article', slug } }, '', path);
}

const homeTitle = "Duka Alfa Audio — Duka Alfa Audio design review";

export function useArticleView(initial: CaseStudy | undefined, restoreProject: (study: CaseStudy) => void) {
  const [article, setArticle] = useState(initial);
  const [packing, setPacking] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const visibleArticle = useRef(initial);
  const opener = useRef<HTMLAnchorElement | null>(null);
  const wasReading = useRef(false);
  const afterPack = useRef<(() => void) | undefined>(undefined);

  function returnToMap(next?: () => void) {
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
    if (location?.view === 'article' && study) {
      afterPack.current = undefined;
      visibleArticle.current = study;
      setPacking(false);
      restoreProject(study);
      setArticle(study);
    } else {
      returnToMap(study ? () => restoreProject(study) : undefined);
    }
  });

  useEffect(() => {
    // A bookmark opens directly into the reader and has a matching map view to go back to.
    if (initial && (history.state?.dukaAtlas?.view !== 'article' || history.state.dukaAtlas.slug !== initial.slug)) {
      const address = window.location.href;
      rememberMap(initial.slug, '/#workmap');
      pushArticle(initial.slug, address);
    }
    // A fresh map always opens at the overview. Restore a remembered pin on
    // history navigation, when returning from an article within this session.
    window.addEventListener('popstate', readLocation);
    return () => window.removeEventListener('popstate', readLocation);
  }, [initial]);

  useLayoutEffect(() => {
    document.title = article ? `${article.title} — Duka Alfa Audio` : homeTitle;
    if (article) {
      wasReading.current = true;
      frame.current?.querySelector<HTMLElement>('.case-article__back')?.focus({ preventScroll: true });
    } else if (wasReading.current) {
      wasReading.current = false;
      const fallback = frame.current?.querySelector<HTMLElement>('.case-intel[data-open] .case-intel__read-more a')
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
    restoreProject(study);
    opener.current = link;
    visibleArticle.current = study;
    afterPack.current = undefined;
    setPacking(false);
    if (article) {
      history.replaceState({ ...history.state, dukaAtlas: { view: 'article', slug: study.slug } }, '', link.href);
    } else {
      rememberMap(study.slug);
      pushArticle(study.slug, link.href);
    }
    setArticle(study);
  }

  function revealMapForSelection(study: CaseStudy, selectPin: () => void) {
    if (visibleArticle.current) {
      rememberMap(study.slug, '/#workmap');
      opener.current = null;
    }
    returnToMap(selectPin);
  }

  function clearOnExit() {
    const state = history.state;
    if (state?.dukaAtlas) {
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
