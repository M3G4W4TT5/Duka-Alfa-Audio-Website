import { useEffect, useRef, useState } from "react";
import type { ChladniPlayerHandle } from "@duka/chladni/player";
import { DeferredChladni, LazySweepingPlate } from "./DeferredChladni";
import { useChladniPointer } from "./useChladniPointer";
import { footerStills } from "./useNavigationPresentation";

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
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => {
      const play = visible && !element.inert && !document.hidden && !reduced.matches;
      setActive(play);
      if (!reduced.matches) setStarted(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    const menu = new MutationObserver(update);
    menu.observe(element, { attributes: true, attributeFilter: ["inert"] });
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      menu.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);
  useChladniPointer(active, footer, player);

  return (
    <div ref={background} className="footer-artwork" aria-hidden="true">
      {footerStills.desktop && <picture>
        {footerStills.mobile && <source media={`(width < ${footerStills.breakpoint}px)`} srcSet={footerStills.mobile} />}
        <img src={footerStills.desktop} alt="" loading="lazy" />
      </picture>}
      {started && <DeferredChladni>
        <LazySweepingPlate control="sweep" active={active} prepare ref={player} />
      </DeferredChladni>}
    </div>
  );
}
