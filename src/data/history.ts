import { legacy } from "./legacy";
import { media } from "./media";
import type { Photo } from "./types";

interface HistoryCopy {
  title: string;
  text: string;
}

interface HistoryChapter extends HistoryCopy {
  year: number;
  yearLabel?: string;
  note?: HistoryCopy & { signedByFounder?: boolean; asList?: boolean };
  photo: Photo;
  layout: "portrait" | "inset" | "full" | "wide";
  placement?: "standard" | "raised" | "reversed";
}

const photographs: Photo[] = [
  { image: media.rental, alt: "A hand reaches across a mixing desk in the light from the stage.", position: "54% 50%" },
  { image: media["gate-detail"], alt: "Blue beams cross a dark club ceiling beside a suspended loudspeaker." },
  { image: media["gate-blue"], alt: "A club crowd beneath blue light beams and suspended decorations." },
  { image: media.dokufest, alt: "A red-lit festival stage and audience beneath beams of light." },
];

export const history: HistoryChapter[] = legacy.map((chapter, i) => ({
  ...chapter,
  photo: photographs[i],
}));
