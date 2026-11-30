import { splitRevealLines } from "../../lib/reveal-lines";

export function mountHomeReveals(root: HTMLElement) {
  if (!("IntersectionObserver" in window)) return;

  root.setAttribute("data-home-reveals", "");
  const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-home-reveal]"))
    .filter((element) => element.closest("[data-home-reveals]") === root);
  const passages = targets
    .filter((element) => element.matches('[data-home-reveal="title"], [data-home-reveal="body"]'))
    .map((element) => ({ element, text: element.textContent?.trim() ?? "" }));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const { signal } = listeners;
  let width = root.clientWidth;
  let viewportWidth = innerWidth;
  let frame = 0;
  let enabled = false;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target as HTMLElement);
    }
  }, { rootMargin: "0px 0px -56px 0px" });

  function reveal(element: HTMLElement, immediate = false) {
    observer.unobserve(element);
    const show = () => {
      if (!signal.aborted) element.setAttribute("data-shown", "");
    };
    if (immediate) element.setAttribute("data-immediate", "");
    if (immediate || element.hasAttribute("data-shown") || element.dataset.homeReveal !== "photo") {
      show();
      return;
    }

    const image = element.querySelector("img");
    if (image && !image.complete) {
      // A fast scroll can bring a lazy image into view before it has decoded.
      image.loading = "eager";
      void image.decode().then(show, show);
    } else show();
  }

  function layout() {
    frame = 0;
    const motion = !reduced.matches;
    if (!motion && !enabled) return;

    for (const { element, text } of passages) element.textContent = text;
    if (motion) splitRevealLines(passages);

    if (motion === enabled) return;
    enabled = motion;
    observer.disconnect();
    for (const element of targets) {
      element.toggleAttribute("data-ready", enabled);
      if (!enabled || element.hasAttribute("data-shown")) continue;
      if (element.getBoundingClientRect().bottom <= 0) reveal(element, true);
      else observer.observe(element);
    }
  }

  function queueLayout() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(layout);
  }

  function checkWidth() {
    const nextWidth = root.clientWidth;
    if (nextWidth !== width || innerWidth !== viewportWidth) queueLayout();
    width = nextWidth;
    viewportWidth = innerWidth;
  }

  root.addEventListener("focusin", (event) => {
    if (!(event.target instanceof Element)) return;
    const group = event.target.closest("[data-home-reveal-focus]");
    if (!group) return;
    for (const element of targets) {
      if (group.contains(element)) reveal(element, true);
    }
  }, { signal });
  window.addEventListener("resize", checkWidth, { signal });
  reduced.addEventListener("change", queueLayout, { signal });
  void document.fonts.ready.then(queueLayout);
  layout();

  return () => {
    listeners.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const { element, text } of passages) element.textContent = text;
    for (const element of targets) {
      element.removeAttribute("data-ready");
      element.removeAttribute("data-shown");
      element.removeAttribute("data-immediate");
    }
  };
}
