import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { copy } from '../../lib/content';
import type { LabelBox } from '../../lib/workmap/project-labels';
import type { CaseStudy } from '../../data/workmap/cases';
import { placeIntelligence, type Fragment, type Intelligence, type IntelligenceBounds, type Placement } from '../../lib/workmap/intelligence-layout';
import { useRotatingProjectPhotos } from './useRotatingProjectPhotos';

const delays = { wide: 35, tags: 140, description: 235, detail: 340, 'read-more': 420 };
const foldDelay = (fragment: Fragment) => Math.round((delays['read-more'] - delays[fragment]) / 3);

function timing(fragment: Fragment) {
  return { '--delay': `${delays[fragment]}ms`, '--fold-delay': `${foldDelay(fragment)}ms` } as CSSProperties;
}

function TypedDescription({ text, open }: { text: string; open: boolean }) {
  const [count, setCount] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? text.length : 0);
  const visible = useRef(count);
  useLayoutEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let request = 0;
    const initial = visible.current;
    const target = open ? text.length : 0;
    const start = performance.now() + (open ? delays.description + 90 : foldDelay('description'));
    const type = (now: number) => {
      const elapsed = Math.max(0, now - start);
      let length = target;
      if (!motion.matches) {
        length = open ? Math.min(target, initial + Math.floor(elapsed / 16))
          : Math.max(0, Math.ceil(initial * (1 - elapsed / 185)));
      }
      visible.current = length;
      setCount(length);
      if (length !== target) request = requestAnimationFrame(type);
    };
    type(performance.now());
    return () => cancelAnimationFrame(request);
  }, [text, open]);

  return <p className="case-intel__copy">
    <span className="case-intel__transcript">{text}</span>
    <span className="case-intel__typing" aria-hidden="true" data-complete={count === text.length || undefined}>
      <span>{text.slice(0, count)}</span><span className="case-intel__untyped">{text.slice(count)}</span>
    </span>
  </p>;
}

type Props = {
  controls?: LabelBox;
  study: CaseStudy; articleHref: string; intel: Intelligence; width: number; height: number; open: boolean; onScreen: boolean;
  onLayout: (bounds: IntelligenceBounds) => void;
};

export default function CaseIntelligence({ study, articleHref, intel, width, height, controls, open, onScreen, onLayout }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [positions, setPositions] = useState<Record<Fragment, Placement>>();
  const photos = study.mapPhotos ?? study.photos;
  const { indexes, empty, fading } = useRotatingProjectPhotos(photos, open && onScreen);

  useLayoutEffect(() => {
    const layer = root.current;
    const title = layer?.parentElement?.querySelector<HTMLElement>('.case-focus-title');
    if (!layer || !title) return;
    const pieces = [...layer.querySelectorAll<HTMLElement>('[data-fragment]')];
    const measure = () => {
      const sizes = Object.fromEntries(pieces.map((piece) => [
        piece.dataset.fragment, { width: piece.offsetWidth, height: piece.offsetHeight },
      ])) as Record<Fragment, { width: number; height: number }>;
      const layout = placeIntelligence(intel, width, height, sizes, { width: title.offsetWidth, height: title.offsetHeight }, controls);
      setPositions(layout.positions);
      onLayout(layout.bounds);
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [...pieces, title]) observer.observe(element);
    return () => observer.disconnect();
  }, [intel, width, height, controls, onLayout]);

  return <div ref={root} className="case-intel" data-open={open || undefined} data-placed={!!positions || undefined}
    aria-label={`${study.title} project details`} role="group" inert={!open || !positions}>
    {positions && <svg className="case-intel__leaders" width={width} height={height}
      viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`} aria-hidden="true">
      {intel.sectors.map(({ fragment }) => <path key={fragment} d={positions[fragment].leader} pathLength="1"
        style={timing(fragment)} />)}
    </svg>}
    {intel.sectors.map(({ fragment }) => {
      const position = positions?.[fragment];
      const photoIndex = (fragment === 'wide' || fragment === 'detail') && empty !== fragment ? indexes[fragment] : undefined;
      const photo = photoIndex === undefined ? undefined : photos?.[photoIndex];
      return <div key={fragment} className={`case-intel__piece case-intel__${fragment}`} data-fragment={fragment}
        style={{
          '--x': `${position?.x ?? 0}px`, '--y': `${position?.y ?? 0}px`,
          '--piece-scale': position?.scale ?? 1, ...timing(fragment),
        } as CSSProperties}>
        {fragment === 'description' ? <TypedDescription text={study.mapDescription ?? study.summary} open={open} />
          : fragment === 'tags' ? <ul aria-label="Project tags">{study.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
          : fragment === 'read-more' ? <a href={articleHref} data-read-more={study.slug} aria-label={`Read more about ${study.title}`} draggable={false}>{copy.readMore.toUpperCase()}</a>
          : <div className="case-intel__print">
            <div className="case-intel__photo" data-fading={fading === fragment || !photo || undefined}>
              {photo && <img src={photo.src.replace('&w=1920&', '&w=480&')} alt={photo.alt} style={{objectPosition:photo.position}} draggable={false} />}
            </div>
          </div>}
      </div>;
    })}
  </div>;
}
