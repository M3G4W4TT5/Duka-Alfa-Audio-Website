import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { ChladniPlayerHandle, ChladniPresentationStatus } from "@duka/chladni/player";
import { DeferredChladni, LazySweepingPlate } from "./DeferredChladni";
import { useChladniPointer } from "./useChladniPointer";
import type { ReportArtwork } from "./useNavigationPresentation";

export interface NavigationChladniProps {
  open: boolean;
  showArtwork: boolean;
  dialog: RefObject<HTMLElement | null>;
  reportArtwork: ReportArtwork;
  selectCheckedInLook: (selected: boolean) => void;
  replaceArtwork: () => void;
}

export function useNavigationArtwork({ open, showArtwork, dialog, reportArtwork }: NavigationChladniProps) {
  const [available, setAvailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [started, setStarted] = useState(false);
  const pointer = useRef<ChladniPlayerHandle>(null);
  const active = open && available;

  const onStatusChange = useCallback((status: ChladniPresentationStatus) => {
    reportArtwork(status, () => pointer.current?.present() ?? false);
  }, [reportArtwork]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(motion.matches);
      setAvailable(document.visibilityState === "visible" && !motion.matches);
    };
    update();
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!available || started) return;
    // Keep shader compilation out of the short, full-screen grain arrival.
    const root = document.documentElement;
    const assembling = () => root.matches('[data-landing-intro="loading"], [data-landing-intro="assembling"]');
    if (open || !assembling()) {
      setStarted(true);
      return;
    }
    const observer = new MutationObserver(() => { if (!assembling()) setStarted(true); });
    observer.observe(root, { attributes: true, attributeFilter: ["data-landing-intro"] });
    return () => observer.disconnect();
  }, [available, open, started]);

  useChladniPointer(active && showArtwork, dialog, pointer, "viewport");

  return { active, available, started, reducedMotion, pointer, onStatusChange };
}

export default function NavigationChladni(props: NavigationChladniProps) {
  const { active, available, started, pointer, onStatusChange } = useNavigationArtwork(props);
  const { selectCheckedInLook } = props;
  useLayoutEffect(() => {
    selectCheckedInLook(true);
    return () => selectCheckedInLook(false);
  }, [selectCheckedInLook]);
  return (
    <div className="navigation-artwork" aria-hidden="true" data-show-artwork={props.showArtwork}>
      {started && (
        <DeferredChladni onFailure={() => onStatusChange("unavailable")}>
          <LazySweepingPlate control="viewport" active={active} prepare={available}
            onStatusChange={onStatusChange} ref={pointer} />
        </DeferredChladni>
      )}
    </div>
  );
}
