import { copy } from "../../lib/content";
import { ChevronDown, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BrowserPhoto, Slide } from "../../data/types";
import IntroPlate from "./IntroPlate";
import "./hero.css";

interface Props {
  slides: (BrowserPhoto & Omit<Slide, "image">)[];
  title: string;
  message: string;
  intervalMs: number;
}
export default function Hero({ slides, title, message, intervalMs }: Props) {
  const [intro, setIntro] = useState(true);
  const completeIntro = useCallback(() => setIntro(false), []);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const section = useRef<HTMLElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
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
  const running = !intro && !reduced && !paused && !focused && visible;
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
      <div className="hero-copy">
        {intro && <IntroPlate onComplete={completeIntro} />}
        <h1>{title}</h1>
        <p>{message}</p>
      </div>
      {!intro && !reduced && slides.length > 1 && (
        <button
          type="button"
          className="hero-playback"
          aria-label={paused ? "Play reel" : "Pause reel"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
        </button>
      )}
      <a
        onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => setFocused(false)}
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
