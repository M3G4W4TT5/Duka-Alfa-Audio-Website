import type { Brand, Partner } from "./types";

function mark(file: string, name: string, website: string): Brand {
  return { name, website, logo: `/brands/${file}`, monochrome: true };
}

const equipson = mark("equipson.png", "Equipson", "https://equipson.es/home");
const fantek = mark("fantek.svg", "Fantek", "https://fantek.es/");
const guil = mark("guil.png", "GUIL", "https://guil.es/en/");
const fos = mark("fos.svg", "FOS Lighting", "https://www.fos-lighting.eu/");

export function equipmentBrands(audio: Partner[]): Record<string, Brand[]> {
  const workPro = audio.find(p => p.name?.toLowerCase().replace(/\s/g, "") === "workpro");
  return {
    Audio: audio,
    Rigging: [equipson, fantek, guil],
    Stage: [guil, fantek, fos, mark("skymear.svg", "Skymear", "https://www.skymear.com/")],
    Lights: [
      mark("dage.svg", "DAGE", "https://en.dagelight.com/"),
      mark("nightsun.png", "Nightsun", "https://www.nightsun.cn/"),
      mark("acme.svg", "ACME", "https://en.acmelighting.com/"),
      fos,
      equipson,
      workPro ?? {
        name: "WORK PRO",
        website: "https://workpro.es/",
        logo: "/partners/work-pro.png",
        lightBackgroundLogo: "/partners/work-pro-on-white.png",
      },
      mark("daslight.svg", "Daslight", "https://www.daslight.com/"),
    ],
    "LED Screens": [
      mark("dicolor.svg", "Dicolor", "https://www.dicolorled.com/"),
      fos,
      mark("unilumin.png", "Unilumin", "https://www.unilumin.com/"),
      mark("helvia.svg", "Helvia", "https://www.helviasystems.com/en/"),
    ],
  };
}
