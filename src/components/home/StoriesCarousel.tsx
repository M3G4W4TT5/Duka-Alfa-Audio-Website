import { copy } from "../../lib/content";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { mountHomeReveals } from "./home-reveals";
import CaseArticle from "../workmap/CaseArticle";
import { articleTarget, useArticleView } from "../workmap/useArticleView";
import { workProjects } from "../../data/workmap/work-projects";
import "./stories.css";

interface CarouselStory {
  slug: string;
  title: string;
  city: string;
  photo: { src: string; srcSet?: string; alt: string; position?: string };
}
interface Props {
  stories: CarouselStory[];
}
export default function StoriesCarousel({ stories }: Props) {
  const { article, frame: shell, packing, finishPacking, openArticle } = useArticleView({ view: "featured" });
  const track = useRef<HTMLDivElement>(null);
  const stride = useRef(1);
  const drag = useRef<{ x: number; y: number; left: number; pointer: number } | null>(null);
  const moved = useRef(false);
  const [active, setActive] = useState(0);
  const [columns, setColumns] = useState(1);
  const last = Math.max(0, stories.length - columns);
  const [dragging, setDragging] = useState(false);
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    if (shell.current) return mountHomeReveals(shell.current);
  }, [shell]);
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const cards = element.querySelectorAll<HTMLElement>(".story-slide");
      const count = Number(getComputedStyle(element).getPropertyValue("--cards"));
      stride.current = cards.length > 1
        ? cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left
        : element.clientWidth;
      const start = Math.min(activeRef.current, Math.max(0, cards.length - count));
      setColumns(count);
      setActive(start);
      element.scrollTo({ left: start * stride.current, behavior: "instant" });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  if (!stories.length) return null;
  const go = (index: number) => {
    const element = track.current;
    if (!element) return;
    const target = index > last ? 0 : index < 0 ? last : index;
    element.scrollTo({
      left: target * stride.current,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  return (
    <div
      ref={shell}
      id="featured"
      className="stories-shell wrap"
      role="region"
      aria-label={copy.featuredTitle}
      aria-roledescription="carousel"
      data-home-reveals
      onClick={(event) => {
        const target = articleTarget(event);
        if (target) openArticle(target.study, target.link);
      }}
      onKeyDown={(event) => {
        if (article || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const delta = event.key === "ArrowRight" ? 1 : -1;
        const links = Array.from(track.current!.querySelectorAll<HTMLAnchorElement>(".story-copy a"));
        if (!(event.target instanceof HTMLAnchorElement)) return go(active + delta);
        const next = (links.indexOf(event.target) + delta + stories.length) % stories.length;
        links[next].focus({ preventScroll: true });
        if (next < active) go(next);
        else if (next >= active + columns) go(next - columns + 1);
      }}
    >
      <div className="story-bar">
        <h2 data-home-reveal="title">{copy.featuredTitle}</h2>
        {last > 0 && (
          <div className="story-controls">
            <button type="button" aria-label="Previous featured project" onClick={() => go(active - 1)}>
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next featured project" onClick={() => go(active + 1)}>
              <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
        <span className="sr-only" role="status" aria-live="polite">
          {stories.slice(active, active + columns).map(story => story.title).join(", ")}
        </span>
      </div>
      <div
        ref={track}
        className={`stories-track ${dragging ? "is-dragging" : ""}`}
        onScroll={() => {
          const element = track.current;
          if (element && stride.current > 0)
            setActive(Math.max(0, Math.min(last, Math.round(element.scrollLeft / stride.current))));
        }}
        onClickCapture={(event) => {
          // A mouse drag still generates a click on the captured link.
          if (moved.current && event.detail !== 0) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          moved.current = false;
          if (event.pointerType === "touch") return;
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            left: event.currentTarget.scrollLeft,
            pointer: event.pointerId,
          };
          const link = (event.target as Element).closest("a");
          (link ?? event.currentTarget).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.pointer !== event.pointerId) return;
          const distance = event.clientX - start.x;
          if (!moved.current) {
            if (Math.hypot(distance, event.clientY - start.y) < 6) return;
            moved.current = true;
            setDragging(true);
          }
          event.currentTarget.scrollLeft = start.left - distance;
        }}
        onPointerUp={(event) => {
          const origin = drag.current;
          if (!origin || origin.pointer !== event.pointerId) return;
          drag.current = null;
          if (!moved.current) return;
          const distance = event.clientX - origin.x;
          const start = Math.round(origin.left / stride.current);
          const next =
            Math.abs(distance) > Math.min(stride.current * 0.15, 80)
              ? start + (distance < 0 ? 1 : -1)
              : start;
          setDragging(false);
          requestAnimationFrame(() =>
            go(Math.max(0, Math.min(last, next))),
          );
        }}
        onPointerCancel={(event) => {
          if (drag.current?.pointer !== event.pointerId) return;
          drag.current = null;
          setDragging(false);
        }}
      >
        {stories.map((story, index) => (
          <article
            className="story-slide"
            key={story.slug}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${stories.length}: ${story.title}`}
            data-home-reveal="photo"
            data-home-reveal-focus
          >
            <picture className="story-image">
              <img
                className="story-photo"
                src={story.photo.src}
                srcSet={story.photo.srcSet}
                sizes={story.photo.srcSet ? "(min-width: 1040px) 38vw, (min-width: 680px) 55vw, 100vw" : undefined}
                alt={story.photo.alt}
                style={{ objectPosition: story.photo.position ?? "center" }}
                loading="lazy"
                draggable={false}
              />
            </picture>
            <div className="story-shade" />
            <div className="story-meta">{story.city}</div>
            <div className="story-copy">
              <h3 data-home-reveal="title">{story.title}</h3>
              <a
                className="story-link"
                draggable={false}
                href={`/cases/${story.slug}/`}
                data-read-more={story.slug}
                aria-haspopup="dialog"
                tabIndex={index >= active && index < active + columns ? 0 : -1}
              >
                <span className="menu__link">
                  {copy.featuredButton}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </span>
                <span className="sr-only"> about {story.title}</span>
              </a>
            </div>
          </article>
        ))}
      </div>
      {article && (
        <CaseArticle featured study={article} packing={packing} onPacked={finishPacking}
          editions={workProjects.find(project => project.editions.includes(article))?.editions} />
      )}
    </div>
  );
}
