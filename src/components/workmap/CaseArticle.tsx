import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { CaseStudy } from '../../data/workmap/cases';

function ArticleGallery({ study }: { study: CaseStudy }) {
  const photos = study.photos ?? [];
  const [active, setActive] = useState(0);
  const thumbnails = useRef<HTMLDivElement>(null);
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

  if (!photo) return null;
  return <figure className="case-gallery" aria-label="Project photos" onKeyDown={(event) => {
    if (!canBrowse || !(event.target instanceof HTMLButtonElement) || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1, event.target.classList.contains('case-gallery__thumb'));
  }}>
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
    <figcaption className="case-gallery__caption credit">
      <span>Photo source / {study.photoCredit
        ? <a href={study.photoCredit.url}>{study.photoCredit.name}</a> : 'Duka Alfa Audio client archive'}</span>
      {canBrowse && <span role="status" aria-label="Photo position">{active + 1} / {photos.length}</span>}
    </figcaption>
  </figure>;
}

export default function CaseArticle({ study, editions, packing, onPacked }: { study: CaseStudy; editions?: readonly CaseStudy[]; packing: boolean; onPacked: () => void }) {
  const root = useRef<HTMLElement>(null);
  const packed = useEffectEvent(onPacked);
  useLayoutEffect(() => {
    const reader = root.current;
    const map = reader?.parentElement?.querySelector('.case-map');
    const pin = map?.querySelector(`[data-case="${CSS.escape(study.slug)}"]`)?.closest('.case-pin');
    if (!reader || !map || !pin) return;
    const dot = pin.getBoundingClientRect();
    const bounds = map.getBoundingClientRect();
    if (bounds.width && bounds.height) {
      reader.style.transformOrigin = `${100 * (dot.left - bounds.left) / bounds.width}% ${100 * (dot.top - bounds.top) / bounds.height}%`;
    }
  }, [study, packing]);

  useLayoutEffect(() => {
    if (!packing || !root.current) return;
    let current = true;
    const transitions = root.current.getAnimations().map((transition) => transition.finished);
    void Promise.allSettled(transitions).then(() => { if (current) packed(); });
    return () => { current = false; };
  }, [packing]);

  return <article className="case-article" aria-labelledby="case-article-title" ref={root} data-packing={packing || undefined} inert={packing}
    onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); history.back(); }
    }}>
    <a className="case-article__back" href="/#workmap" onClick={(event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      history.back();
    }}><svg aria-hidden="true" width="14" height="12" viewBox="0 0 14 12"><path d="M13 6H1m5-5L1 6l5 5" /></svg> Back to the map</a>
    <div className="case-article__scroll"><div className="case-article__content">
      <header>
        <div className="case-article__meta">
          <span className="city">{study.city}</span>
          <span className="category">{study.workType}</span>
        </div>
        <h2 id="case-article-title">{study.title}</h2>
        {editions && editions.length > 1 && <nav className="case-editions" aria-label="Event editions">
          {editions.map((item) => <a key={item.slug} href={`/cases/${item.slug}/`} data-read-more={item.slug}
            aria-current={item.slug === study.slug ? 'page' : undefined}>{item.edition?.label ?? item.edition?.year}</a>)}
        </nav>}
        <ul aria-label="Project tags">{study.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
      </header>
      <p className="summary">{study.summary}</p>
      <ArticleGallery study={study} />
    </div></div>
  </article>;
}
