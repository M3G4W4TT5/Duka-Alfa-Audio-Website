import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { ChladniPlayerHandle, ChladniPresentationStatus } from "@duka/chladni/player";
import { DeferredChladni, LazyChladniPlayer } from "./DeferredChladni";
import { useChladniPointer } from "./useChladniPointer";
import navigationPreset from "../../data/navigation.chladni.json";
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
  const active = open && showArtwork && available;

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
    if (available) setStarted(true);
  }, [available]);

  useChladniPointer(active, dialog, pointer);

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
          <LazyChladniPlayer configuration={navigationPreset} active={active} prepare={available}
            onStatusChange={onStatusChange} ref={pointer} />
        </DeferredChladni>
      )}
    </div>
  );
}
