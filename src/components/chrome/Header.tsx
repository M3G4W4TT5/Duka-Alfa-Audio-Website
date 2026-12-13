import { Phone } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { flushSync } from "react-dom";
import { navigation, site, copy, artwork } from "../../lib/content";
import NavigationChladni from "#navigation-chladni";
import { socialPaths } from "./social-paths";
import NavbarLogoArt from "./NavbarLogoArt";
import { menuFlight } from "./menu-particles";
import { cancelMenuTransition, coverMenuDestination, visitMenuDestination } from "./menu-transition";
import { navigationStills, useNavigationPresentation } from "./useNavigationPresentation";
import "./header.css";

const whatsApp = site.social.find(item => (item.icon ?? item.label.toLowerCase()) === "whatsapp");

interface Props {
  home?: boolean;
  pinned?: boolean;
}

const blankImage = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export default function Header({ home = false, pinned = false }: Props) {
  const { open, showArtwork, still, close, toggleMenu, reportArtwork,
    stillImage, decodeStill, selectCheckedInLook, replaceArtwork, captureArtwork } = useNavigationPresentation();
  const [hidden, setHidden] = useState(false);
  const [logoIntro, setLogoIntro] = useState(true);
  const [backing, setBacking] = useState<"transparent" | "menu" | "solid">(home ? "transparent" : "solid");
  const [closing, setClosing] = useState(false);
  const departure = useRef<DOMRect>(null);
  const flight = useRef<ReturnType<typeof menuFlight>>(null);
  const destination = useRef<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const expanded = open && !closing;
  const solid = backing === "solid" || (open && backing === "menu");

  useEffect(() => {
    if (document.documentElement.dataset.landingIntro) {
      setLogoIntro(false);
      return;
    }
    // Allow the SSR logo to hold from first paint even when hydration arrives late.
    const paint = performance.getEntriesByName("first-contentful-paint")[0];
    const elapsed = paint ? performance.now() - paint.startTime : 0;
    const timer = window.setTimeout(() => setLogoIntro(false), Math.max(0, 900 - elapsed));
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (pinned) return;
    let previous = window.scrollY;
    let alignment: AbortSignal | undefined;
    const hideForAlignment = (event: Event) => {
      alignment = (event as CustomEvent<AbortSignal>).detail;
      previous = window.scrollY;
      setHidden(true);
    };
    const onScroll = () => {
      const current = Math.max(0, window.scrollY);
      const heroEnd =
        document.querySelector<HTMLElement>(".hero")?.offsetHeight ?? 0;
      setBacking(!home || current > 60 ? "solid" : current > 0 ? "menu" : "transparent");
      if (home && current < heroEnd) {
        setHidden(false);
        previous = current;
      } else if (alignment && !alignment.aborted) {
        // Keep the next manual scroll relative to the newly aligned heading.
        previous = current;
      } else if (Math.abs(current - previous) > 2) {
        setHidden(current > previous);
        previous = current;
      }
    };
    document.addEventListener("duka:hide-header", hideForAlignment);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      document.removeEventListener("duka:hide-header", hideForAlignment);
      window.removeEventListener("scroll", onScroll);
    };
  }, [home, pinned]);

  const beginClose = useCallback((href: string | null = null) => {
    destination.current = href;
    if (href) document.documentElement.dataset.menuTransition = "departing";
    else cancelMenuTransition();
    toggle.current?.focus({ preventScroll: true });
    setClosing(true);
  }, []);

  useEffect(() => {
    const clearDestination = () => {
      if (destination.current) cancelMenuTransition();
      destination.current = null;
    };
    window.addEventListener("pagehide", clearDestination);
    window.addEventListener("popstate", clearDestination);
    window.addEventListener("hashchange", clearDestination);
    return () => {
      window.removeEventListener("pagehide", clearDestination);
      window.removeEventListener("popstate", clearDestination);
      window.removeEventListener("hashchange", clearDestination);
    };
  }, []);

  useLayoutEffect(() => {
    const panel = overlay.current;
    const header = root.current;
    if (!open || !panel || !header) return;
    const controller = new AbortController();
    const { signal } = controller;
    flight.current ??= menuFlight(header, panel, departure.current, () => captureArtwork(panel), closing);
    departure.current = null;
    void flight.current.play(!closing, signal).then(async () => {
      if (signal.aborted) return;
      if (closing && destination.current) await coverMenuDestination();
      if (signal.aborted) return;
      flight.current?.dispose();
      flight.current = null;
      if (!closing) return;
      const href = destination.current;
      destination.current = null;
      if (href) document.dispatchEvent(new Event("duka:skip-intro"));
      // Unlock scrolling and remove inert before the browser follows a fragment.
      flushSync(() => {
        close();
        setClosing(false);
      });
      if (href) visitMenuDestination(href);
    });
    return () => controller.abort();
  }, [captureArtwork, close, closing, open]);

  useLayoutEffect(() => {
    if (!open) return;
    setLogoIntro(false);
    const background = Array.from(
      document.querySelectorAll<HTMLElement>(
        "main, footer, .skip",
      ),
    );
    background.forEach((element) => {
      element.inert = true;
    });
    document.body.classList.add("menu-open");
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        beginClose();
      }
      if (event.key !== "Tab") return;
      const items = Array.from(
        root.current?.querySelectorAll<HTMLElement>(
          "a[href], button, summary, input, select, textarea, [tabindex]",
        ) ?? [],
      ).filter((element) =>
        element.tabIndex >= 0 &&
        !element.matches(":disabled") &&
        !element.closest("[inert]") &&
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility === "visible",
      );
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      background.forEach((element) => {
        element.inert = false;
      });
      document.body.classList.remove("menu-open");
      document.removeEventListener("keydown", onKey);
    };
  }, [beginClose, open]);

  function closeForNavigation(event: MouseEvent<HTMLElement>) {
    if (!open || event.defaultPrevented || event.button !== 0 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link || link.origin !== window.location.origin || link.hasAttribute("download") ||
      (link.target && link.target !== "_self")) return;
    event.preventDefault();
    if (!closing) beginClose(link.href);
  }

  function handleMenuToggle() {
    if (expanded) {
      beginClose();
      return;
    }
    toggle.current?.focus({ preventScroll: true });
    if (closing) {
      destination.current = null;
      cancelMenuTransition();
      setClosing(false);
    } else {
      departure.current = root.current?.querySelector(".brand-mark")?.getBoundingClientRect() ?? null;
      toggleMenu();
    }
  }

  return (
    <header
      ref={root}
      onClick={closeForNavigation}
      role={open ? "dialog" : undefined}
      aria-modal={open ? true : undefined}
      aria-label={open ? "Website navigation" : undefined}
      className={`site-header ${hidden && !open ? "is-hidden" : ""} ${solid ? "is-solid" : ""} ${open ? "has-open-navigation" : ""}`}
    >
      <div className="header-bar">
        <button
          ref={toggle}
          className="menu-toggle"
          aria-label={expanded ? "Close navigation" : "Open navigation"}
          aria-expanded={expanded}
          aria-controls="site-navigation"
          onClick={handleMenuToggle}
        >
          <span className="menu-glyph" aria-hidden="true">
            <span className="menu-stroke" />
            <span className="menu-stroke" />
          </span>
        </button>
        <a className="wordmark" href="/" aria-label={`${copy.siteName} home`} data-expanded={logoIntro}>
          <span className="brand-art" aria-hidden="true">
            {home && !artwork.mark ? (
              <svg className="brand-mark" viewBox="54 58 163 150" aria-hidden="true">
                <use href="/identity/mark.svg#logo-mark" />
              </svg>
            ) : <NavbarLogoArt part="mark" />}
            <span className="brand-wipe">
              <NavbarLogoArt part="lettering" />
            </span>
          </span>
        </a>
        <div className="header-contact-links">
          <a className="header-contact" href={copy.contactHref} aria-label={`Contact ${copy.siteName}`}>
            <Phone size={22} strokeWidth={1.5} aria-hidden="true" />
          </a>
          {whatsApp && <a className="header-whatsapp" href={whatsApp.href} target="_blank" rel="noopener noreferrer"
            aria-label={`${whatsApp.label} (opens in a new tab)`}>
            <span className="header-whatsapp-mask" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d={socialPaths.whatsapp} />
              </svg>
            </span>
          </a>}
        </div>
      </div>
      {open && <div className="menu-dismiss" aria-hidden="true" onClick={() => beginClose()} />}
      <div
        id="site-navigation"
        ref={overlay}
        className={`navigation-overlay ${open ? "is-open" : ""} ${closing ? "is-closing" : ""}`}
        style={{ "--last-order": navigation.length - 1 } as CSSProperties}
        inert={!expanded}
        aria-hidden={!expanded}
      >
        <NavigationChladni open={open} showArtwork={showArtwork} dialog={root} reportArtwork={reportArtwork}
          selectCheckedInLook={selectCheckedInLook} replaceArtwork={replaceArtwork} />
        {(navigationStills.desktop || navigationStills.mobile) && (
          <picture hidden>
            <source media="(prefers-reduced-motion: reduce)" srcSet={blankImage} />
            <source media={`(width < ${navigationStills.breakpoint}px)`} srcSet={navigationStills.mobile ?? blankImage} />
            <img ref={stillImage} onLoad={decodeStill} src={navigationStills.desktop ?? blankImage} alt="" />
          </picture>
        )}
        {still && !showArtwork && (
          <div className="navigation-artwork navigation-starting-frame" aria-hidden="true">
            <img src={still} alt="" />
          </div>
        )}
        <img className="menu-mark-mask" crossOrigin="anonymous" src={artwork.mark ?? "/identity/navbar/mark-92.png"} alt="" hidden />
        <canvas className="menu-particles" width="0" height="0" aria-hidden="true" />
        <nav className="navigation-scroll" aria-label="Main navigation">
          <div className="overlay-content">
            <div className="menu-links" style={{ "--menu-rows": Math.ceil(navigation.length / 2) } as CSSProperties}>
              {navigation.map((item, index) => (
                <a key={item.href} href={item.href} style={{ "--order": index } as CSSProperties}
                  {...(/^https?:\/\//i.test(item.href) && { target: "_blank", rel: "noopener noreferrer" })}>
                  <span className="menu-wipe-mask">
                    <span className="menu-wipe-label hover-underline">{item.label}</span>
                  </span>
                </a>
              ))}
            </div>
            <div className="menu-note">
              <p className="eyebrow">
                <span className="menu-wipe-mask">
                  <span className="menu-wipe-label">{copy.menuKicker}</span>
                </span>
              </p>
              <p>
                <span className="menu-note-line">{copy.menuFirst}</span>
                <br />
                <span className="menu-note-line">{copy.menuSecond}</span>
              </p>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
