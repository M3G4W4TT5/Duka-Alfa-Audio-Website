// Raster heights cover the 17–23px lockup on standard and high-density displays.
export const rasterHeights = [17, 20, 23, 29, 34, 40, 46, 51, 60, 68, 69, 92];

export const logoCrops = {
  mark: { viewBox: "21.5 12.25 100.7 92.5", ratio: 100.7 / 92.5 },
  lettering: { viewBox: "128 36 267 46", ratio: 267 / 46 },
};

export type LogoPart = keyof typeof logoCrops;
