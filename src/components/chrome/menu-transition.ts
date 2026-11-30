const root = () => document.documentElement;

export function cancelMenuTransition() {
  delete root().dataset.menuTransition;
}

export async function coverMenuDestination() {
  root().dataset.menuTransition = "covered";
  const veil = document.querySelector(".menu-transition-veil");
  await Promise.allSettled((veil?.getAnimations() ?? []).map(animation => animation.finished));
}

export function revealMenuDestination() {
  // Give the browser a covered frame at the destination, including its fragment scroll.
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    if (!["arriving", "covered"].includes(root().dataset.menuTransition ?? "")) return;
    root().dataset.menuTransition = "revealing";
    const veil = document.querySelector(".menu-transition-veil");
    await Promise.allSettled((veil?.getAnimations() ?? []).map(animation => animation.finished));
    if (root().dataset.menuTransition === "revealing") cancelMenuTransition();
  }));
}

export function visitMenuDestination(href: string) {
  const next = new URL(href);
  if (next.pathname === location.pathname && next.search === location.search) {
    if (next.hash && next.hash !== location.hash) location.assign(href);
    else {
      if (location.href !== href) history.pushState(null, "", href);
      const target = document.getElementById(next.hash.slice(1));
      if (target) target.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    }
    revealMenuDestination();
    return;
  }
  try { sessionStorage.setItem("duka-menu-destination", href); } catch { /* Continue with standard navigation. */ }
  location.assign(href);
}
