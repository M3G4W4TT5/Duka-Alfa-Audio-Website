import { getImage } from "astro:assets";
import type { BrowserPhoto, Photo } from "../data/types";

export async function browserPhoto(photo: Photo): Promise<BrowserPhoto> {
  const widths = [480, 960, 1440, 1920].filter(
    (width) => width <= photo.image.width,
  );
  if (!widths.includes(photo.image.width) && photo.image.width < 1920)
    widths.push(photo.image.width);
  if (photo.image.src.startsWith("https://cdn.sanity.io/")) {
    const source = (width: number) => {
      const url = new URL(photo.image.src);
      url.searchParams.set("w", String(width));
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "max");
      url.searchParams.set("q", "82");
      return url.href;
    };
    return {
      src: source(widths.at(-1)!),
      srcSet: widths.map((w) => `${source(w)} ${w}w`).join(", "),
      width: photo.image.width,
      height: photo.image.height,
      alt: photo.alt,
      position: photo.position,
    };
  }
  const images = await Promise.all(
    widths.map((width) =>
      getImage({ src: photo.image, width, format: "webp", quality: 82 }),
    ),
  );
  return {
    src: images.at(-1)!.src,
    srcSet: images
      .map((image, index) => `${image.src} ${widths[index]}w`)
      .join(", "),
    width: photo.image.width,
    height: photo.image.height,
    alt: photo.alt,
    position: photo.position,
  };
}
