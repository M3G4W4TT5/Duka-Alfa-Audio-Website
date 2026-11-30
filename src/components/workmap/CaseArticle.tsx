import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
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
      <img src={photo.src} alt={photo.alt} />
      {canBrowse && <>
        <button className="case-gallery__arrow" type="button" aria-label="Previous photo" onClick={() => step(-1)}>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><path d="m10 2-6 6 6 6" /></svg>
        </button>
        <button className="case-gallery__arrow case-gallery__arrow--next" type="button" aria-label="Next photo" onClick={() => step(1)}>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><path d="m6 2 6 6-6 6" /></svg>
        </button>
      </>}
    </div>
    {canBrowse && <div className="case-gallery__thumbs" ref={thumbnails} role="group" aria-label="Photo thumbnails">
      {photos.map(({ src, alt }, index) => <button key={src} type="button" className="case-gallery__thumb"
        aria-current={active === index || undefined} aria-label={`Photo ${index + 1}: ${alt}`} onClick={() => setActive(index)}>
        <img src={src} alt="" loading="lazy" decoding="async" />
      </button>)}
    </div>}
  </figure>;
}

export default function CaseArticle({ study, editions, packing, onPacked }: { study: CaseStudy; editions?: readonly CaseStudy[]; packing: boolean; onPacked: () => void }) {
  const root = useRef<HTMLDialogElement>(null);
  const scrollport = useRef<HTMLDivElement>(null);
  const packed = useEffectEvent(onPacked);

  useLayoutEffect(() => {
    const dialog = root.current;
    if (!dialog) return;
    const returnY = window.scrollY;
    dialog.showModal();
    return () => {
      dialog.close();
      window.scrollTo({ top: returnY, behavior: 'instant' });
    };
  }, []);

  useLayoutEffect(() => {
    if (scrollport.current) scrollport.current.scrollTop = 0;
  }, [study.slug]);

  useLayoutEffect(() => {
    const dialog = root.current;
    const map = dialog?.parentElement;
    if (!dialog || !map) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (packing) packed();
      return;
    }
    // Reveal the article from the actual map rectangle, including on phones and after resize.
    const source = map.getBoundingClientRect();
    const panel = dialog.getBoundingClientRect();
    const fromMap = `inset(${Math.max(0, source.top - panel.top)}px ${Math.max(0, panel.right - source.right)}px ${Math.max(0, panel.bottom - source.bottom)}px ${Math.max(0, source.left - panel.left)}px)`;
    const mapFrame = { clipPath: fromMap, opacity: 0.12 };
    const fullFrame = { clipPath: 'inset(0px)', opacity: 1 };
    const frames = packing ? [fullFrame, mapFrame] : [mapFrame, fullFrame];
    const animation = dialog.animate(frames, { duration: packing ? 260 : 480, easing: 'cubic-bezier(.22,.72,.24,1)', fill: 'both' });
    if (packing) animation.onfinish = () => packed();
    return () => animation.cancel();
  }, [packing]);

  return <dialog className="case-reader" ref={root} aria-labelledby="case-article-title" data-packing={packing || undefined}
    onCancel={(event) => { event.preventDefault(); if (!packing) history.back(); }}>
    <article className="case-article" aria-labelledby="case-article-title" inert={packing}>
      <a className="case-article__back" href="/#workmap" aria-label="Close article and return to Workmap" onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        history.back();
      }}><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28"><path d="m4 4 20 20m0-20L4 24" /></svg></a>
      <div className="case-article__scroll" ref={scrollport}><div className="case-article__content">
        <header>
          <h2 id="case-article-title">{study.title}</h2>
          {editions && editions.length > 1 && <nav className="case-editions" aria-label="Event editions">
            {editions.map((item) => <a key={item.slug} href={`/cases/${item.slug}/`} data-read-more={item.slug}
              aria-current={item.slug === study.slug ? 'page' : undefined}>{item.edition?.label ?? item.edition?.year}</a>)}
          </nav>}
          <ul aria-label="Project tags">{study.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
        </header>
        <ArticleGallery key={study.slug} study={study} />
        <div className="case-article__details">
          <p className="summary">{study.summary}</p>
          <h3>Services</h3>
          <p>{study.services ?? 'Project service description goes here.'}</p>
          <h3>Equipment</h3>
          {study.equipment
            ? <ul>{study.equipment.map((item) => <li key={item}>{item}</li>)}</ul>
            : <p>Project equipment list goes here.</p>}
        </div>
      </div></div>
    </article>
  </dialog>;
}
