import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { BrowserPhoto } from "../../data/types";
import { mountHomeReveals } from "./home-reveals";
import "./hero.css";

interface Props {
  slides: (BrowserPhoto & { id: string; durationMs?: number })[];
  title: string;
  message: string;
  intervalMs: number;
}
export default function Hero({ slides, title, message, intervalMs }: Props) {
  const copy = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(true);
  const [scrollDismissed, setScrollDismissed] = useState(false);
  useEffect(() => {
    const element = copy.current;
    if (!element) return;
    if (!document.documentElement.hasAttribute("data-landing-intro")) {
      return mountHomeReveals(element);
    }

    let unmountReveals: ReturnType<typeof mountHomeReveals>;
    const startReveals = () => { unmountReveals = mountHomeReveals(element); };
    document.addEventListener("duka:intro-complete", startReveals, { once: true });
    return () => {
      document.removeEventListener("duka:intro-complete", startReveals);
      unmountReveals?.();
    };
  }, []);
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
    const visibility = () => setVisible(!document.hidden);
    motion();
    visibility();
    preference.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      preference.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (
      slides.length < 2 ||
      focused ||
      reduced ||
      !visible
    )
      return;
    const timer = window.setTimeout(
      () => setActive((active + 1) % slides.length),
      slides[active].durationMs ?? intervalMs,
    );
    return () => window.clearTimeout(timer);
  }, [active, slides, intervalMs, focused, reduced, visible]);
  if (!slides.length) return null;
  return (
    <section
      className="hero"
      aria-label="Featured event photographs"
      aria-roledescription="carousel"
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setFocused(false);
      }}
    >
      <div className="hero-photos">
        {slides.map(
          (slide, index) =>
            (index === active ||
              index === (active + 1) % slides.length ||
              index === (active - 1 + slides.length) % slides.length) && (
              <img
                key={slide.id}
                className={`hero-photo ${active === index ? "is-active" : ""}`}
                src={slide.src}
                srcSet={slide.srcSet}
                sizes={`(max-aspect-ratio: ${slide.width}/${slide.height}) max(${Math.ceil((620 * slide.width) / slide.height)}px, ${Math.ceil((100 * slide.width) / slide.height)}svh), 100vw`}
                width={slide.width}
                height={slide.height}
                alt={active === index ? slide.alt : ""}
                aria-hidden={active !== index}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                style={{ objectPosition: slide.position ?? "center" }}
              />
            ),
        )}
      </div>
      <div className="hero-shade" />
      <div ref={copy} className="hero-copy" data-home-reveals>
        <h1 data-home-reveal="title">{title}</h1>
        <p data-home-reveal="body">{message}</p>
      </div>
      <a
        className={`hero-scroll${scrollDismissed ? " is-dismissed" : ""}`}
        href="#about"
        inert={scrollDismissed}
        aria-hidden={scrollDismissed || undefined}
      >
        <span className="hero-scroll-box">
          <ChevronDown size={32} aria-hidden="true" />
        </span>
        <span>Scroll</span>
      </a>
    </section>
  );
}
