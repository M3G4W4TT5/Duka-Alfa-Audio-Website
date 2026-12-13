import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { copy } from '../../lib/content';
import type { CaseStudy } from '../../data/workmap/cases';

function ArticleGallery({ study }: { study: CaseStudy }) {
  const photos = study.photos ?? [];
  const [active, setActive] = useState(0);
  const thumbnails = useRef<HTMLDivElement>(null);
  const gallery = useRef<HTMLElement>(null);
  const photo = photos[active];
  const canBrowse = photos.length > 1;

  function step(direction: number, focusThumbnail = false) {
    const index = (active + direction + photos.length) % photos.length;
    setActive(index);
    if (focusThumbnail) thumbnails.current?.querySelectorAll('button')[index]?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const row = thumbnails.current;
    const current = row?.querySelector<HTMLButtonElement>('[aria-current="true"]');
    if (!row || !current) return;
    const bounds = row.getBoundingClientRect();
    const button = current.getBoundingClientRect();
    if (button.left >= bounds.left && button.right <= bounds.right) return;
    row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
  }, [active]);

  const browseWithArrows = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1, event.target instanceof Element && event.target.matches('.case-gallery__thumb'));
  });
  useLayoutEffect(() => {
    const dialog = gallery.current?.closest('dialog');
    if (!dialog || !canBrowse) return;
    dialog.addEventListener('keydown', browseWithArrows);
    return () => dialog.removeEventListener('keydown', browseWithArrows);
  }, [canBrowse]);

  if (!photo) return null;
  return <figure ref={gallery} className="case-gallery" aria-label="Project photos">
    <div className="case-gallery__stage">
      <img src={photo.src} style={{objectPosition:photo.position}} alt={photo.alt} />
      {canBrowse && <>
        <button className="case-gallery__half" type="button" aria-label="Previous photo" onClick={() => step(-1)} />
        <button className="case-gallery__half case-gallery__half--next" type="button" aria-label="Next photo" onClick={() => step(1)} />
      </>}
    </div>
    {canBrowse && <div className="case-gallery__thumbs" ref={thumbnails} role="group" aria-label="Photo thumbnails">
      {photos.map(({ src, alt }, index) => <button key={src} type="button" className="case-gallery__thumb"
        aria-current={active === index || undefined} aria-label={`Photo ${index + 1}: ${alt}`} onClick={() => setActive(index)}>
        <img src={src.replace('&w=1920&', '&w=180&')} alt="" loading="lazy" decoding="async" />
      </button>)}
    </div>}
  </figure>;
}

export default function CaseArticle({ study, editions, packing, onPacked, featured = false }: {
  study: CaseStudy;
  editions?: readonly CaseStudy[];
  packing: boolean;
  onPacked: () => void;
  featured?: boolean;
}) {
  const root = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const scrollport = useRef<HTMLDivElement>(null);
  const returnY = useRef(0);
  const packed = useEffectEvent(onPacked);

  function restoreScroll() {
    window.scrollTo({ top: returnY.current, behavior: 'instant' });
  }

  useLayoutEffect(() => {
    const dialog = root.current;
    if (!dialog) return;
    returnY.current = window.scrollY;
    dialog.showModal();
    return () => {
      dialog.close();
      restoreScroll();
    };
  }, []);

  useLayoutEffect(() => {
    if (scrollport.current) scrollport.current.scrollTop = 0;
  }, [study.slug]);

  useLayoutEffect(() => {
    const dialog = root.current;
    const host = dialog?.parentElement;
    if (!dialog || !host) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // History can reapply an earlier hash after popstate. Restore the slide
    // before the next paint, even if there's no closing animation.
    const frame = packing && featured ? requestAnimationFrame(() => {
      restoreScroll();
      if (reduced) packed();
    }) : 0;
    if (reduced) {
      if (frame) return () => cancelAnimationFrame(frame);
      if (packing) packed();
      return;
    }
    // Clip to the visible part of the opening slide or map, including after resize.
    const source = host.getBoundingClientRect();
    const panel = dialog.getBoundingClientRect();
    const clipPath = `inset(${Math.max(0, source.top - panel.top)}px ${Math.max(0, panel.right - source.right)}px ${Math.max(0, panel.bottom - source.bottom)}px ${Math.max(0, source.left - panel.left)}px)`;
    const start = { clipPath, opacity: 0.12, transform: featured ? 'scale(.94)' : 'none' };
    const fullFrame = { clipPath: 'inset(0px)', opacity: 1, transform: 'none' };
    const frames = packing ? [fullFrame, start] : [start, fullFrame];
    const animation = dialog.animate(frames, { duration: packing ? 260 : 480, easing: 'cubic-bezier(.22,.72,.24,1)', fill: 'both' });
    if (packing) animation.onfinish = () => packed();
    return () => {
      cancelAnimationFrame(frame);
      animation.cancel();
    };
  }, [packing, featured]);

  return <dialog className="case-reader" ref={root} aria-labelledby="case-article-title" data-packing={packing || undefined}
    onPointerDown={(event) => {
      backdropPress.current = featured && event.target === event.currentTarget;
    }}
    onClick={(event) => {
      if (!backdropPress.current || packing || event.target !== event.currentTarget) return;
      const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
      if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom)
        history.back();
    }}
    onCancel={(event) => { event.preventDefault(); if (!packing) history.back(); }}>
    <article className="case-article" aria-labelledby="case-article-title" inert={packing}>
      <a className="case-article__back" href={featured ? "/#featured" : "/#workmap"}
        aria-label={featured ? "Close article and return to featured projects" : "Close article and return to Work"} onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        history.back();
      }}><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28"><path d="m4 4 20 20m0-20L4 24" /></svg></a>
      <div className="case-article__scroll" ref={scrollport}><div className="case-article__content">
        <div className="case-article__visual">
          <header>
            <h2 id="case-article-title">{study.title}</h2>
            {editions && editions.length > 1 && <nav className="case-editions" aria-label="Event editions">
              {editions.map((item) => <a key={item.slug} href={`/cases/${item.slug}/`} data-read-more={item.slug}
                aria-current={item.slug === study.slug ? 'page' : undefined}>{item.edition?.label ?? item.edition?.year}</a>)}
            </nav>}
            <ul aria-label="Project tags">{study.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
          </header>
          <ArticleGallery key={study.slug} study={study} />
        </div>
        <div className="case-article__details">
          <p className="summary">{study.summary}</p>
          {study.photoCredit && <p className="case-credit"><a className="hover-underline" href={study.photoCredit.url} target="_blank" rel="noopener noreferrer">{study.photoCredit.name}</a></p>}
          {study.services && <><h3>{copy.projectServices}</h3><p>{study.services}</p></>}
          {study.equipment && <><h3>{copy.projectEquipment}</h3>
            <ul>{study.equipment.map((item) => <li key={item}>{item}</li>)}</ul></>}
        </div>
      </div></div>
    </article>
  </dialog>;
}
