import menu from "./navigation.chladni.json";

// Keep the menu's lighting, but pour the grains into Duka's five bands.
// The square player shows the same central area in both reference crops.
const minHz = 2074;
const maxHz = 2680;
const hz = (minHz + maxHz) / 2;
const span = .97;
export const introPlate = {
  ...menu,
  settings: {
    ...menu.settings,
    svg: { ...menu.settings.svg, enabled: true, size: 42, returnToStencil: true, returnSpeed: 4 },
    mode: "frequency",
    driveAxis: "vertical",
    patternPointerDisabled: false,
    minHz, maxHz,
    sandSpeed: 1.25,
    grainCount: 32768,
    grainSize: 1.25,
    shakerStrength: 1.25,
  },
  start: {
    ...menu.start,
    arrangement: "stencil",
    pointer: { x: .5, y: .5 },
    drive: { ...menu.start.drive, hz, targetHz: hz, filteredHz: hz, directHeight: .5 },
  },
  framing: {
    ...menu.framing,
    desktop: {
      ...menu.framing.desktop,
      crop: { centerX: .5, centerY: .5, width: span * 16 / 9, height: span },
    },
    mobile: {
      ...menu.framing.mobile,
      crop: { centerX: .5, centerY: .5, width: span, height: span * 874 / 402 },
    },
  },
};
