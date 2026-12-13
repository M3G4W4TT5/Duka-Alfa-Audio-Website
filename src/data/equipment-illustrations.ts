import type { EquipmentGroup } from "./types";

export const equipmentIllustrations = [
  { value: "Audio", title: "Array and subwoofers", src: "/identity/line-array.svg" },
  { value: "Rigging", title: "GTX array and MODE hoist", src: "/identity/rigging.svg" },
  { value: "Stage", title: "Festival stage", src: "/identity/festival-stage.svg" },
  { value: "Lights", title: "DAGE wash and beam", src: "/identity/moving-heads.svg" },
  { value: "LED Screens", title: "FOS modular wall and rear cabinet", src: "/identity/led-wall.svg" },
];

export function equipmentIllustration({ title, illustrationPreset, illustration }: EquipmentGroup) {
  if (illustrationPreset === "custom") return illustration;
  if (illustrationPreset === "none") return undefined;
  const preset = !illustrationPreset || illustrationPreset === "auto" ? title : illustrationPreset;
  return equipmentIllustrations.find(({ value }) => value === preset)?.src;
}
