import type { ImageMetadata } from "astro";

export interface Photo {
  image: ImageMetadata;
  alt: string;
  position?: string;
}
export interface Slide extends Photo {
  videoSrc?: string;
  portraitVideoSrc?: string;
  id: string;
  durationMs?: number;
}
export interface BrowserPhoto {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  position?: string;
}
export interface Service {
  slug: string;
  title: string;
  summary: string;
  photo?: Photo;
  parent?: string;
  product?: boolean;
}
export interface Story {
  slug: string;
  title: string;
  introduction: string;
  tags: string[];
  photo: Photo;
  gallery?: Photo[];
  contribution?: string;
}
export interface Brand {
  name: string;
  logo: string;
  lightBackgroundLogo?: string;
  monochrome?: boolean;
  website: string;
}
export interface Partner extends Brand {
  relationship?: string;
  detail?: string;
}
interface EquipmentItem {
  name: string;
  description?: string;
  photo?: Photo;
}
export interface EquipmentGroup {
  title: string;
  summary: string;
  illustrationPreset?: string;
  illustration?: string;
  brandSet?: string;
  brands?: Brand[];
  items?: EquipmentItem[];
}
