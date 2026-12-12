import { useCallback, useEffect, useRef, useState } from "react";
import type { ChladniPresentationStatus } from "@duka/chladni/player";
import preset from "../../data/navigation.chladni.json";
import presetSource from "../../data/navigation.chladni.json?raw";
import captured from "../../data/navigation-stills.json";
import footerCapture from "../../data/footer-stills.json";

export type ReportArtwork = (status: ChladniPresentationStatus, present?: () => boolean) => void;

declare const __CHLADNI_STILL_RELEASE__: string | null;
const stillUrls = import.meta.glob<string>("../../assets/{navigation,footer}-*.webp", {
  eager: true, query: "?url", import: "default",
});
function startingFrames(surface: "navigation" | "footer", manifest: {
  simulatorIntegrity: string;
  desktopSha256?: string;
  mobileSha256?: string;
}) {
  const matches = __CHLADNI_STILL_RELEASE__ === manifest.simulatorIntegrity;
  return {
    desktop: matches && manifest.desktopSha256 ? stillUrls[`../../assets/${surface}-desktop.webp`] : undefined,
    mobile: matches && manifest.mobileSha256 ? stillUrls[`../../assets/${surface}-mobile.webp`] : undefined,
    breakpoint: preset.framing.breakpoint,
  };
}
export const navigationStills = startingFrames("navigation", captured);
export const footerStills = startingFrames("footer", footerCapture);

function mayShowArtwork() {
  return !document.hidden && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useNavigationPresentation() {
  const [menu, setMenu] = useState<{ open: boolean; showArtwork: boolean; still?: string }>({
    open: false, showArtwork: false,
  });
  const open = useRef(false);
  const frame = useRef<{ status: ChladniPresentationStatus; present?: () => boolean }>({ status: "preparing" });
  const stillImage = useRef<HTMLImageElement>(null);
  const decodedStill = useRef<string>(undefined);
  const verifiedPreset = useRef<string>(undefined);
  const checkedInLook = useRef(false);

  const readyStill = useCallback(() => {
    const image = stillImage.current;
    if (!checkedInLook.current || verifiedPreset.current !== presetSource || !image?.complete ||
      image.currentSrc !== decodedStill.current) return;
    const expected = window.innerWidth < navigationStills.breakpoint ? navigationStills.mobile : navigationStills.desktop;
    if (expected && image.currentSrc === new URL(expected, window.location.href).href) return image.currentSrc;
  }, []);

  const drawArtwork = useCallback((present?: () => boolean) => {
    if (!present || !mayShowArtwork()) return false;
    try {
      return present();
    } catch {
      return false;
    }
  }, []);

  // The fallback path samples a still or a player without the menu shader.
  const captureArtwork = useCallback((panel: HTMLElement) => {
    if (frame.current.status === "ready" && drawArtwork(frame.current.present)) {
      setMenu(current => current.showArtwork ? current : { ...current, showArtwork: true });
      return panel.querySelector<HTMLCanvasElement>(".navigation-artwork .plate-stage canvas");
    }
    const still = readyStill();
    if (!still) return null;
    setMenu(current => current.still === still ? current : { ...current, still });
    return stillImage.current;
  }, [drawArtwork, readyStill]);

  const decodeStill = useCallback(() => {
    const image = stillImage.current;
    if (!image?.currentSrc || !image.complete || !image.naturalWidth || image.currentSrc === decodedStill.current) return;
    const source = image.currentSrc;
    void image.decode().then(() => {
      if (image.currentSrc !== source) return;
      decodedStill.current = source;
    }).catch(() => {
      // A broken or changed image will never be selected for the opening.
    });
  }, []);

  const selectCheckedInLook = useCallback((selected: boolean) => {
    checkedInLook.current = selected;
  }, []);

  const reportArtwork = useCallback<ReportArtwork>((status, present) => {
    frame.current = { status, present };
    if (!open.current || status === "preparing") return;
    const showArtwork = status === "ready";
    setMenu(current => current.showArtwork === showArtwork ? current : { ...current, showArtwork });
  }, []);

  const close = useCallback(() => {
    open.current = false;
    setMenu(current => current.open ? { ...current, open: false } : current);
  }, []);

  const replaceArtwork = useCallback(() => {
    frame.current = { status: "preparing" };
    setMenu(current => current.open ? { open: true, showArtwork: true } : current);
  }, []);

  function toggleMenu() {
    if (open.current) return close();
    // The D starts moving on the click. Preparation can finish during its flight.
    open.current = true;
    const eligible = mayShowArtwork();
    const showArtwork = eligible && frame.current.status === "ready";
    const still = eligible && !showArtwork ? readyStill() : undefined;
    setMenu({ open: true, showArtwork, still });
  }

  useEffect(() => {
    if (__CHLADNI_STILL_RELEASE__ === captured.simulatorIntegrity && window.crypto?.subtle) {
      const bytes = new TextEncoder().encode(presetSource.replaceAll("\r\n", "\n"));
      void window.crypto.subtle.digest("SHA-256", bytes).then((digest) => {
        const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        if (hex === captured.presetSha256) verifiedPreset.current = presetSource;
      }).catch(() => {});
    }
  }, []);

  useEffect(decodeStill, [decodeStill]);

  return { ...menu, toggleMenu, close, reportArtwork, stillImage, decodeStill, selectCheckedInLook, replaceArtwork,
    captureArtwork };
}
