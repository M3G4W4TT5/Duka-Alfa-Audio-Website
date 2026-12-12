import { copy } from "../../lib/content";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
  const drag = useRef<{ x: number; left: number } | null>(null);
  const [active, setActive] = useState(0);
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
      element.scrollTo({
        left: activeRef.current * element.clientWidth,
        behavior: "instant",
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  if (!stories.length) return null;
  const go = (index: number, focusLink = false) => {
    const element = track.current;
    if (!element) return;
    const target = (index + stories.length) % stories.length;
    if (focusLink) element.querySelectorAll<HTMLAnchorElement>(".story-copy a")[target].focus({ preventScroll: true });
    element.scrollTo({
      left: target * element.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  return (
    <div
      ref={shell}
      id="featured"
      className="stories-shell"
      role="region"
      aria-label="Featured projects"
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
        go(active + (event.key === "ArrowRight" ? 1 : -1), event.target instanceof HTMLAnchorElement);
      }}
    >
      <div
        ref={track}
        className={`stories-track ${dragging ? "is-dragging" : ""}`}
        onScroll={() => {
          const element = track.current;
          if (element)
            setActive(
              Math.max(
                0,
                Math.min(
                  stories.length - 1,
                  Math.round(element.scrollLeft / element.clientWidth),
                ),
              ),
            );
        }}
        onPointerDown={(event) => {
          drag.current = null;
          if (
            event.pointerType === "touch" ||
            event.button !== 0 ||
            (event.target as HTMLElement).closest("a, button")
          )
            return;
          drag.current = {
            x: event.clientX,
            left: event.currentTarget.scrollLeft,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
        }}
        onPointerMove={(event) => {
          if (drag.current)
            event.currentTarget.scrollLeft =
              drag.current.left - (event.clientX - drag.current.x);
        }}
        onPointerUp={(event) => {
          if (!drag.current) return;
          const element = event.currentTarget;
          const distance = event.clientX - drag.current.x;
          const start = Math.round(drag.current.left / element.clientWidth);
          const next =
            Math.abs(distance) > Math.min(element.clientWidth * 0.15, 100)
              ? start + (distance < 0 ? 1 : -1)
              : start;
          drag.current = null;
          setDragging(false);
          if (element.hasPointerCapture(event.pointerId))
            element.releasePointerCapture(event.pointerId);
          requestAnimationFrame(() =>
            go(Math.max(0, Math.min(stories.length - 1, next))),
          );
        }}
        onPointerCancel={() => {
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
            <img
              className="story-photo"
              src={story.photo.src}
              srcSet={story.photo.srcSet}
              sizes={story.photo.srcSet ? "max(100vw, 150svh)" : undefined}
              alt={story.photo.alt}
              style={{ objectPosition: story.photo.position ?? "center" }}
              loading="lazy"
              draggable={false}
            />
            <div className="story-shade" />
            <div className="story-copy">
              <p className="eyebrow">{story.city}</p>
              <h2 data-home-reveal="title">{story.title}</h2>
              <a
                className="menu__link hover-underline"
                href={`/cases/${story.slug}/`}
                data-read-more={story.slug}
                aria-haspopup="dialog"
                tabIndex={active === index ? 0 : -1}
                data-home-reveal="fade"
              >
                {copy.featuredButton}<span className="sr-only"> about {story.title}</span>
              </a>
            </div>
          </article>
        ))}
      </div>
      {stories.length > 1 && (
        <div className="story-controls">
          <button type="button" aria-label="Previous featured project" onClick={() => go(active - 1)}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <span>{String(active + 1).padStart(2, "0")} / {String(stories.length).padStart(2, "0")}</span>
          <button type="button" aria-label="Next featured project" onClick={() => go(active + 1)}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {stories[active]?.title}
      </span>
      {article && (
        <CaseArticle featured study={article} packing={packing} onPacked={finishPacking}
          editions={workProjects.find(project => project.editions.includes(article))?.editions} />
      )}
    </div>
  );
}
