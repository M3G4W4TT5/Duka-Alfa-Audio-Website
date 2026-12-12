// The white surface and the artwork travel between their own measured bounds.
function travelFrames(source: Element, destination: Element) {
  const from = source.getBoundingClientRect();
  const to = destination.getBoundingClientRect();
  // Service photos change aspect ratio. Animate the crop so objects in the
  // picture keep their proportions all the way from the tile to the panel.
  if (destination.classList.contains("photo")) {
    const crop = (bounds: DOMRect) => ({
      transform: `translate(${bounds.left - to.left}px, ${bounds.top - to.top}px)`,
      width: `${bounds.width}px`, height: `${bounds.height}px`,
    });
    return [crop(from), crop(to)];
  }
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  const transform = `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  return [{ transform }, { transform: "none" }];
}

export function mountTileDialog(dialog: HTMLDialogElement) {
  const tile = document.querySelector<HTMLButtonElement>(`button[aria-controls="${dialog.id}"]`)!;
  const closeButton = dialog.querySelector<HTMLButtonElement>(".tile-close")!;
  const paper = dialog.querySelector<HTMLElement>(".tile-paper")!;
  const artwork = dialog.querySelector<HTMLElement>(".tile-artwork");
  const source = tile.querySelector<HTMLElement>("[data-tile-artwork]");
  const copy = dialog.querySelector<HTMLElement>(".tile-copy")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let animations: Animation[] = [];
  let closing = false;

  function transition(opening: boolean) {
    const options: KeyframeAnimationOptions = {
      duration: 520,
      easing: "cubic-bezier(.45, 0, .15, 1)",
      direction: opening ? "normal" : "reverse",
      fill: "both",
    };
    const travel = (element: Element, source: Element) => element.animate(travelFrames(source, element), options);
    const appear = [{ opacity: 0 }, { opacity: 0, offset: .38 }, { opacity: 1 }];
    return [
      travel(paper, tile),
      ...(artwork && source ? [travel(artwork, source)] : []),
      copy.animate(appear, options),
      closeButton.animate(appear, options),
      dialog.animate([{ backgroundColor: "transparent" }, { backgroundColor: "rgb(0 0 0 / 68%)" }], options),
    ];
  }

  function clearAnimations() {
    animations.forEach(animation => animation.cancel());
    animations = [];
  }

  tile.addEventListener("click", async () => {
    if (dialog.open) return;
    dialog.showModal();
    dialog.scrollTop = 0;
    closeButton.focus({ preventScroll: true });
    tile.dataset.active = "";
    if (reducedMotion.matches) return;
    animations = transition(true);
    await Promise.allSettled(animations.map(animation => animation.finished));
    if (!closing) clearAnimations();
  });

  async function close() {
    if (closing || !dialog.open) return;
    closing = true;
    if (!reducedMotion.matches) {
      if (animations.length) animations.forEach(animation => animation.reverse());
      else animations = transition(false);
      await Promise.allSettled(animations.map(animation => animation.finished));
    }
    clearAnimations();
    delete tile.dataset.active;
    dialog.close();
    tile.focus({ preventScroll: true });
    closing = false;
  }

  closeButton.addEventListener("click", close);
  dialog.addEventListener("click", event => {
    if (event.target === dialog) void close();
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (closing) return;
    void close().then(() => {
      if (location.hash === link.hash) document.getElementById(link.hash.slice(1))?.scrollIntoView();
      else location.hash = link.hash;
    });
  });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    void close();
  });
}
