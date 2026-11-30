export interface RevealPassage {
  element: HTMLElement;
  text: string;
}

// Measure normal browser wrapping before masking each line. This preserves
// kerning, text balancing and the actual metrics of the locally hosted font.
export function splitRevealLines(passages: RevealPassage[]) {
  const fragments = passages.map(({ element, text }) => {
    const node = element.firstChild;
    if (!node) return;

    const range = document.createRange();
    const lineStarts: number[] = [];
    let lastTop = -Infinity;
    function recordLine(offset: number, top: number) {
      if (Math.abs(top - lastTop) > 1) lineStarts.push(offset);
      lastTop = top;
    }
    for (const match of text.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rects = range.getClientRects();
      if (rects.length === 1) {
        recordLine(match.index, rects[0].top);
        continue;
      }
      // Preserve a browser line break inside a word.
      let offset = match.index;
      for (const character of match[0]) {
        range.setStart(node, offset);
        range.setEnd(node, offset + character.length);
        recordLine(offset, range.getBoundingClientRect().top);
        offset += character.length;
      }
    }
    if (!lineStarts.length) return;

    const original = document.createElement("span");
    original.className = "sr-only";
    original.textContent = text;
    const visual = document.createElement("span");
    visual.className = "reveal-visual";
    visual.setAttribute("aria-hidden", "true");
    const title = (element.dataset.reveal ?? element.dataset.homeReveal) === "title";
    lineStarts.forEach((start, index) => {
      const ink = document.createElement("span");
      ink.className = title ? "reveal-line reveal-title-line" : "reveal-line reveal-body-line";
      ink.style.setProperty("--order", String(index));
      ink.textContent = text.slice(start, lineStarts[index + 1]);
      if (title) {
        const mask = document.createElement("span");
        mask.className = "reveal-line-mask";
        mask.append(ink);
        visual.append(mask);
      } else {
        visual.append(ink);
      }
    });
    return [original, visual];
  });
  passages.forEach(({ element }, index) => {
    const fragment = fragments[index];
    if (fragment) element.replaceChildren(...fragment);
  });
}
