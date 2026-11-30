import { useEffect, useRef, useState } from "react";
import type { ChladniPlayerHandle } from "@duka/chladni/player";
import preset from "../../data/navigation.chladni.json";
import { DeferredChladni, LazyChladniPlayer } from "./DeferredChladni";
import { useChladniPointer } from "./useChladniPointer";
import { navigationStills } from "./useNavigationPresentation";

export default function FooterChladni() {
  const background = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const player = useRef<ChladniPlayerHandle>(null);
  const [active, setActive] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const element = background.current?.closest("footer");
    if (!element) return;
    footer.current = element;
    const cover = element.classList.contains("landing-footer") ? document.querySelector(".main-over-footer") : null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const rect = element.getBoundingClientRect();
      // The sticky footer intersects the viewport even while the landing page covers it.
      const visibleTop = Math.max(0, rect.top, cover?.getBoundingClientRect().bottom ?? 0);
      const visible = visibleTop < Math.min(innerHeight, rect.bottom);
      const play = visible && !element.inert && !document.hidden && !reduced.matches;
      setActive(play);
      if (play) setStarted(true);
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (cover) observer.observe(cover);
    const menu = new MutationObserver(update);
    menu.observe(element, { attributes: true, attributeFilter: ["inert"] });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      menu.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);
  useChladniPointer(active, footer, player);

  return (
    <div ref={background} className="footer-artwork" aria-hidden="true">
      {navigationStills.desktop && <picture>
        {navigationStills.mobile && <source media={`(max-width: ${navigationStills.breakpoint - 1}px)`} srcSet={navigationStills.mobile} />}
        <img src={navigationStills.desktop} alt="" loading="lazy" />
      </picture>}
      {started && <DeferredChladni>
        <LazyChladniPlayer configuration={preset} active={active} ref={player} />
      </DeferredChladni>}
    </div>
  );
}
