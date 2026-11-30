import { useEffect, type RefObject } from "react";
import type { ChladniPlayerHandle } from "@duka/chladni/player";

export function useChladniPointer(active: boolean, container: RefObject<HTMLElement | null>, pointer: RefObject<ChladniPlayerHandle | null>) {
  useEffect(() => {
    if (!active || !container.current) return;
    const element = container.current;
    const move = (event: PointerEvent) => {
      if (
        event.pointerType === "touch" ||
        (event.target instanceof Element && event.target.closest("[data-plate-controls]"))
      ) {
        pointer.current?.leavePointer();
        return;
      }
      pointer.current?.movePointer(event);
    };
    const leave = () => pointer.current?.leavePointer();
    element.addEventListener("pointermove", move, { passive: true });
    element.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      leave();
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", leave);
    };
  }, [active, container, pointer]);
}
