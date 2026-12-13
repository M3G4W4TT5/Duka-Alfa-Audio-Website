import { copy } from "../../lib/content";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BrowserPhoto, Slide } from "../../data/types";
import IntroPlate from "./IntroPlate";
import "./hero.css";

interface Props {
  slides: (BrowserPhoto & Omit<Slide, "image">)[];
  title: string;
  message: string;
  reelTitle: string;
  reelMessage: string;
  intervalMs: number;
}
export default function Hero({ slides, title, message, reelTitle, reelMessage, intervalMs }: Props) {
  const [intro, setIntro] = useState(true);
  const completeIntro = useCallback(() => setIntro(false), []);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const section = useRef<HTMLElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [visible, setVisible] = useState(false);
  const [saveData, setSaveData] = useState(false);
  const [scrollDismissed, setScrollDismissed] = useState(false);
  useEffect(() => {
    const dismiss = () => {
      if (window.scrollY > 0) {
        setScrollDismissed(true);
        window.removeEventListener("scroll", dismiss);
      }
    };
    dismiss();
    window.addEventListener("scroll", dismiss, { passive: true });
    return () => window.removeEventListener("scroll", dismiss);
  }, []);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReduced(preference.matches);
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setSaveData(!!connection?.saveData);
    let inView = false;
    const visibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      visibility();
    });
    if (section.current) observer.observe(section.current);
    motion();
    preference.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const allowVideo = !intro && !reduced && !saveData;
  const running = !intro && !reduced && !focused && visible;
  function step(delta: number) {
    setActive(index => (index + delta + slides.length) % slides.length);
  }
  useEffect(() => {
    if (!running || !slides.length) return;
    const video = player.current;
    const next = () => setActive((active + 1) % slides.length);
    const duration = slides[active].durationMs ?? intervalMs;
    if (!video) {
      if (slides.length < 2) return;
      const timer = window.setTimeout(next, duration);
      return () => window.clearTimeout(timer);
    }

    // Keep the poster visible until playback starts. If playback is blocked
    // or stops making progress, let the reel continue to the next slide.
    let live = true;
    let timer: number;
    function watch() {
      window.clearTimeout(timer);
      timer = window.setTimeout(next, Math.max(duration, 5000));
    }
    function fallback() {
      if (!live) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(next, duration);
    }
    video.addEventListener("ended", next);
    video.addEventListener("timeupdate", watch);
    watch();
    video.muted = true;
    video.play().catch(fallback);
    return () => {
      live = false;
      window.clearTimeout(timer);
      video.removeEventListener("ended", next);
      video.removeEventListener("timeupdate", watch);
      video.pause();
    };
  }, [active, slides, intervalMs, running, allowVideo]);
  if (!slides.length) return null;
  return (
    <section
      className="hero"
      ref={section}
      aria-label="Featured events"
      aria-roledescription="carousel"
      onFocus={event => setFocused(event.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      onKeyDown={event => {
        if (intro || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      }}
      onTouchStart={event => {
        const touch = event.touches[0];
        swipe.current = !intro && event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchCancel={() => { swipe.current = null; }}
      onTouchEnd={event => {
        const start = swipe.current;
        swipe.current = null;
        if (!start) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        if (Math.abs(dx) > Math.max(40, 1.5 * Math.abs(touch.clientY - start.y))) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="hero-photos">
        {slides.map(
          (slide, index) =>
            (index === active ||
              index === (active + 1) % slides.length ||
              index === (active - 1 + slides.length) % slides.length) && (
              <div
                key={slide.id}
                className={`hero-photo ${active === index ? "is-active" : ""}`}
                aria-hidden={active !== index}
                style={{ objectPosition: slide.position ?? "center" }}
              >
                <img
                  src={slide.src}
                  srcSet={slide.srcSet}
                  sizes={`(max-aspect-ratio: ${slide.width}/${slide.height}) max(${Math.ceil((620 * slide.width) / slide.height)}px, ${Math.ceil((100 * slide.width) / slide.height)}svh), 100vw`}
                  width={slide.width}
                  height={slide.height}
                  alt={active === index ? slide.alt : ""}
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                />
                {allowVideo && slide.videoSrc && (
                  <video
                    ref={active === index ? player : null}
                    aria-hidden="true"
                    muted
                    playsInline
                    preload="none"
                    onPlaying={(event) => { event.currentTarget.dataset.ready = ""; }}
                  >
                    {slide.portraitVideoSrc && (
                      <source src={slide.portraitVideoSrc} media="(max-aspect-ratio: 4/5)" type="video/mp4" />
                    )}
                    <source src={slide.videoSrc} type="video/mp4" />
                  </video>
                )}
              </div>
            ),
        )}
      </div>
      <div className="hero-shade" />
      {intro && <div className="hero-copy hero-intro">
        <IntroPlate onComplete={completeIntro} />
        <h1>{title}</h1>
        <p>{message}</p>
      </div>}
      <div className="hero-copy hero-reel">
        <h1>{reelTitle}</h1>
        <p>{reelMessage}</p>
      </div>
      {slides.length > 1 && <div className="hero-controls">
        <button type="button" aria-label="Previous slide" onClick={() => step(-1)}>
          <ArrowLeft size={24} aria-hidden="true" />
        </button>
        <span className="sr-only" aria-live={running ? "off" : "polite"}>{active + 1} of {slides.length}</span>
        <button type="button" aria-label="Next slide" onClick={() => step(1)}>
          <ArrowRight size={24} aria-hidden="true" />
        </button>
      </div>}
      <a
        className={`hero-scroll${scrollDismissed ? " is-dismissed" : ""}`}
        href="#about"
        inert={scrollDismissed}
        aria-hidden={scrollDismissed || undefined}
      >
        <span className="hero-scroll-box">
          <ChevronDown size={32} aria-hidden="true" />
        </span>
        <span>{copy.scroll}</span>
      </a>
    </section>
  );
}
