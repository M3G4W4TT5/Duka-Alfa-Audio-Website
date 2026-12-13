import { useEffect, useRef } from "react";
import { assembleMark } from "./assemble-mark";
import type { IntroSimulation } from "./intro-simulation";

export default function IntroPlate({ onComplete }: { onComplete: () => void }) {
  const plate = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const mark = plate.current!;
    const hero = mark.closest<HTMLElement>(".hero")!;
    const surface = mark.querySelector<HTMLElement>(".intro-surface")!;
    const stage = surface.querySelector<HTMLDivElement>(".plate-stage")!;
    const destination = document.querySelector(".site-header .brand-mark");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!root.dataset.landingIntro || reduced.matches || window.scrollY || location.hash) {
      delete root.dataset.landingIntro;
      onComplete();
      return;
    }

    const listeners = new AbortController();
    const engine = new AbortController();
    const { signal } = listeners;
    const passive = { passive: true, signal };
    let simulation: IntroSimulation | undefined;
    let pointer: { x: number; y: number } | undefined;
    let release = 0;
    let deadline = 0;
    let touchY = 0;
    let leaving = false;
    let moving = false;
    const available = () => !document.hidden && !document.body.classList.contains("menu-open");
    function update() {
      if (!simulation || (leaving && root.dataset.landingIntro !== "assembling")) return;
      if (available()) simulation.drive(pointer?.x, pointer?.y, moving);
      else simulation.pause();
    }
    const menu = new MutationObserver(update);
    menu.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", update, passive);

    function assembled() {
      if (signal.aborted) return;
      root.dataset.landingIntro = "mark";
      if (leaving) return dock();
      release = window.setTimeout(() => {
        moving = true;
        root.dataset.landingIntro = "playing";
        update();
      }, 550);
    }

    // Keep an unavailable or stalled GPU from blocking the opening. The
    // canvas fallback runs only if the plate couldn't start the arrival.
    const startupLimit = 3500;
    const startup = window.setTimeout(unavailable, startupLimit);
    function unavailable() {
      if (engine.signal.aborted) return;
      clearTimeout(startup);
      engine.abort();
      simulation = undefined;
      delete surface.dataset.live;
      surface.dataset.fallback = "";
      if (root.dataset.landingIntro === "assembling") return assembled();
      if (root.dataset.landingIntro !== "loading") return;
      root.dataset.landingIntro = "assembling";
      void assembleMark(hero, surface, signal).then(assembled, assembled);
    }
    void import("./intro-simulation").then(({ prepareIntro }) => {
      if (engine.signal.aborted) return;
      return prepareIntro(stage, engine.signal, (live) => {
        if (engine.signal.aborted) return;
        clearTimeout(startup);
        if (!root.dataset.landingIntro) return finish();
        simulation = live;
        root.dataset.landingIntro = "assembling";
        surface.dataset.live = "";
        live.assemble(assembled);
        update();
      }, unavailable);
    }).catch(unavailable);

    function cleanup() {
      listeners.abort();
      engine.abort();
      menu.disconnect();
      clearTimeout(startup);
      clearTimeout(release);
      clearTimeout(deadline);
      delete root.dataset.landingIntro;
    }
    function finish() {
      cleanup();
      onComplete();
    }
    function dock() {
      if (!destination) return finish();
      simulation?.pause();
      const start = mark.getBoundingClientRect();
      const end = destination.getBoundingClientRect();
      const x = end.left + end.width / 2 - (start.left + start.width / 2);
      const y = end.top + end.height / 2 - (start.top + start.height / 2);
      root.dataset.landingIntro = "docking";
      const flight = mark.animate([
        { transform: "none" },
        { transform: `translate(${x}px, ${y}px) scale(${end.height / start.height})` },
      ], { duration: 640, easing: "cubic-bezier(.58,0,.18,1)", fill: "forwards" });
      flight.onfinish = () => {
        if (signal.aborted) return;
        root.dataset.landingIntro = "handoff";
        clearTimeout(deadline);
        deadline = window.setTimeout(finish, 210);
      };
    }
    function gather() {
      if (leaving || !available()) return;
      leaving = true;
      clearTimeout(release);
      // Allow the startup fallback to assemble the mark even on an early tap.
      const loading = root.dataset.landingIntro === "loading";
      deadline = window.setTimeout(finish, 2700 + (loading ? startupLimit : 0));
      if (loading || root.dataset.landingIntro === "assembling") return;
      if (!moving) return dock();
      root.dataset.landingIntro = "gathering";
      if (simulation) simulation.gather(dock);
      else release = window.setTimeout(dock, 450);
    }

    window.addEventListener("pointermove", (event) => {
      if (leaving || !available() || event.pointerType === "touch" || !event.isPrimary || event.buttons) return;
      pointer = {
        x: Math.min(1, Math.max(0, event.clientX / innerWidth)),
        y: Math.min(1, Math.max(0, event.clientY / Math.max(1, innerHeight - 1))),
      };
      update();
    }, passive);
    window.addEventListener("wheel", (event) => {
      if (!event.ctrlKey && !event.metaKey && event.deltaY > 0) gather();
    }, passive);
    window.addEventListener("touchstart", (event) => {
      touchY = event.touches.length === 1 ? event.touches[0].clientY : 0;
    }, passive);
    window.addEventListener("touchmove", (event) => {
      if (event.touches.length === 1 && touchY - event.touches[0].clientY > 10) gather();
    }, passive);
    window.addEventListener("keydown", (event) => {
      if (!available() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape" || event.key === "End") return finish();
      if (event.key === " " && event.target instanceof Element && event.target.closest("button, a")) return;
      if (["ArrowDown", "PageDown", " "].includes(event.key)) {
        event.preventDefault();
        gather();
      }
    }, { signal });
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      if (link?.matches(".hero-scroll")) {
        event.preventDefault();
        gather();
      } else if (link?.hash) finish();
      else if (hero.contains(event.target) && !event.target.closest("a, button")) gather();
    }, { signal });
    document.addEventListener("focusin", (event) => {
      // A pointer press on the hero focuses its tabindex=-1 ancestor before click.
      if (event.target instanceof Element && event.target !== hero.closest("main") && !hero.contains(event.target) &&
          !event.target.closest(".site-header, .skip")) finish();
    }, { signal });
    document.addEventListener("duka:skip-intro", finish, { signal });
    window.addEventListener("hashchange", finish, { signal });
    window.addEventListener("pagehide", finish, { signal });
    reduced.addEventListener("change", finish, { signal });
    return cleanup;
  }, [onComplete]);

  return (
    <div className="intro-plate" ref={plate} aria-hidden="true">
      <div className="intro-surface">
        <div className="plate-stage" />
      </div>
    </div>
  );
}
