import { useEffect, useRef, type RefObject } from "react";
import type { ChladniPlayerHandle } from "@duka/chladni/player";

export function useChladniPointer(active: boolean, container: RefObject<HTMLElement | null>,
  pointer: RefObject<ChladniPlayerHandle | null>, area: "container" | "viewport" = "container") {
  const last = useRef<{ clientX: number; clientY: number } | null>(null);
  useEffect(() => {
    const viewport = area === "viewport";
    if ((!active && !viewport) || !container.current) return;
    // Remember the opening click on the header, then listen across the page
    // so the uncovered half keeps tuning the menu while the background is inert.
    const element = viewport && active ? document.documentElement : container.current;
    const leave = () => {
      last.current = null;
      if (active) pointer.current?.leavePointer();
    };
    const replay = () => {
      if (last.current) pointer.current?.movePointer(last.current);
    };
    const move = (event: PointerEvent) => {
      if (
        !event.isPrimary || event.buttons || event.pointerType === "touch" ||
        (event.target instanceof Element && event.target.closest("[data-plate-controls]"))
      ) return leave();
      if (viewport) last.current = { clientX: event.clientX, clientY: event.clientY };
      if (active) pointer.current?.movePointer(event);
    };
    if (viewport && active) {
      replay();
      window.addEventListener("resize", replay);
    }
    if (viewport) element.addEventListener("pointerup", move, { passive: true });
    element.addEventListener("pointermove", move, { passive: true, capture: true });
    element.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      if (active) pointer.current?.leavePointer();
      window.removeEventListener("resize", replay);
      element.removeEventListener("pointerup", move);
      element.removeEventListener("pointermove", move, true);
      element.removeEventListener("pointerleave", leave);
    };
  }, [active, area, container, pointer]);
}
