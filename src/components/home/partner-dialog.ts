// Both the white surface and the logo travel between their own measured bounds.
function transformFrom(source: Element, destination: Element) {
  const from = source.getBoundingClientRect();
  const to = destination.getBoundingClientRect();
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  return `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`;
}

export function mountPartner(partner: HTMLElement) {
  const tile = partner.querySelector<HTMLButtonElement>(".partner-tile")!;
  const dialog = partner.querySelector<HTMLDialogElement>("dialog")!;
  const closeButton = dialog.querySelector<HTMLButtonElement>(".partner-close")!;
  const paper = dialog.querySelector<HTMLElement>(".partner-paper")!;
  const logo = dialog.querySelector<HTMLImageElement>(".partner-detail-logo")!;
  const copy = dialog.querySelector<HTMLElement>(".partner-copy")!;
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
    const travel = (element: Element, source: Element) => element.animate([
      { transform: transformFrom(source, element) }, { transform: "none" },
    ], options);
    const appear = [{ opacity: 0 }, { opacity: 0, offset: .38 }, { opacity: 1 }];
    return [
      travel(paper, tile),
      travel(logo, tile.querySelector("img")!),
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
  });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    void close();
  });
}
