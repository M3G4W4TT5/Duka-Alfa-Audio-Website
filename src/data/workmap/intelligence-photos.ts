import galleries from './project-galleries.json';

export type ProjectPhoto = { src: string; alt: string; position?: string };
export type ProjectPhotos = readonly ProjectPhoto[];

const albums: Record<string, readonly { file: string; alt: string }[]> = galleries;

export function projectPhotos(slug: string): ProjectPhotos {
  return (albums[slug] ?? []).map(({ file, alt }) => ({ src: `/workmap/photos/${slug}/${file}`, alt }));
}
