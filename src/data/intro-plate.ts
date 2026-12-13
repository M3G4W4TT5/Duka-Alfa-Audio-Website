import { parseConfiguration } from "#chladni-plate/configuration";
import preset from "./navigation.chladni.json";

// Validate the saved preset at the editor's 3 kHz limit. The live plate
// retains modes through 12 kHz and supports a wider sweep in the intro.
const menu = parseConfiguration(preset);
const minHz = 1120;
const maxHz = 3510;
const hz = (minHz + maxHz) / 2; // Scalloped diamond
const viewScale = 1.1;
export const introPlate = {
  ...menu,
  settings: {
    ...menu.settings,
    mode: "frequency",
    driveAxis: "vertical",
    patternPointerDisabled: false,
    minHz, maxHz,
    sandSpeed: 1.65,
    grainSize: 1.1,
    shakerStrength: 1.25,
  },
  start: {
    ...menu.start,
    arrangement: "loose",
    pointer: { x: .5, y: .5 },
    drive: { ...menu.start.drive, hz, targetHz: hz, filteredHz: hz, directHeight: .5 },
  },
  framing: {
    ...menu.framing,
    window: { centerX: .5, centerY: .55, width: .96 * viewScale, height: .9 * viewScale },
  },
} satisfies typeof menu;
