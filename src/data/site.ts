import { media } from "./media";
import { publicContact, reelCopy } from "./home";
import type { EquipmentGroup, Partner, Service, Slide, Story } from "./types";

export const whatsApp = { label: "WhatsApp", href: publicContact.whatsapp };

// Temporary English review fixtures. Final projections will be derived after design.
export const site = {
  ...reelCopy,
  phone: publicContact.phone,
  email: publicContact.email,
  name: "Duka Alfa Audio",
  heroTitle: "18 years of sound excellence.",
  heroMessage:
    "DUKA powers the audiovisual experience of thousands of bars, festivals and events.",
  heroIntervalMs: 3000,
  about: [
    "In 2008, Duka Alfa Audio opened its first home audio shop in the centre of Prishtina. Since then, we have supplied sound and lighting systems to every major club in Kosovo, more than 1,000 bars, and 100s of festivals and cultural events across the country, Albania, Montenegro and Macedonia.",
    "Our services cover event production, permanent installations, sales and brand distribution, rental, and bespoke home audio.",
    "Expertise, passion and reliability guide everything we do.",
  ],
  social: [
    whatsApp,
    { label: "Facebook", href: "https://www.facebook.com/dukaalfaaudio/" },
    { label: "Instagram", href: "https://www.instagram.com/dukalfaudio/" },
  ],
};

export const heroSlides: Slide[] = [
  {
    id: "dokufest",
    image: media.dokufest,
    alt: "A red-lit festival stage and audience beneath beams of light.",
    position: "50% 48%",
  },
  {
    id: "unum",
    image: media.unum,
    alt: "A crowd facing an illuminated outdoor stage among palm trees.",
    position: "50% 48%",
  },
  {
    id: "gate",
    image: media.gate,
    alt: "A full club audience under magenta stage lights.",
    position: "50% 46%",
  },
  {
    id: "prizren",
    image: media.prizren,
    alt: "An audience watching a live stage with green lighting.",
    position: "50% 45%",
  },
  {
    id: "beerfest",
    image: media.beerfest,
    alt: "Stage lighting reaching across a festival crowd at night.",
    position: "50% 44%",
  },
  {
    id: "dokufest-2024",
    image: media["dokufest-2024"],
    alt: "A festival stage illuminated blue beyond a crowd and trees.",
    position: "50% 48%",
  },
  {
    id: "gate-blue",
    image: media["gate-blue"],
    alt: "A club crowd beneath bright blue beams and suspended decorations.",
    position: "50% 48%",
  },
  {
    id: "gate-red",
    image: media["gate-red"],
    alt: "An illuminated club interior with red hanging decorations.",
    position: "50% 48%",
  },
  {
    id: "unum-palms",
    image: media["unum-palms"],
    alt: "A festival crowd gathered among palm trees beneath green stage lights.",
    position: "50% 48%",
  },
  {
    id: "unum-stage",
    image: media["unum-stage"],
    alt: "An outdoor festival crowd in front of an orange-lit stage structure.",
    position: "50% 48%",
  },
  {
    id: "sven-vath",
    image: media["sven-vath"],
    alt: "A live DJ stage and audience under red lights.",
    position: "50% 48%",
  },
  {
    id: "ben-klock",
    image: media["ben-klock"],
    alt: "A crowded indoor stage lit in red and blue.",
    position: "50% 48%",
  },
  {
    id: "rave-magenta",
    image: media["rave-magenta"],
    alt: "An indoor festival audience beneath magenta stage lighting.",
    position: "50% 48%",
  },
  {
    id: "stop-club",
    image: media["stop-club"],
    alt: "A club audience surrounded by blue and white light beams.",
    position: "50% 48%",
  },
];

// Supplied service summaries, retained without expanding unsupported capabilities.
export const services: Service[] = [
  {
    slug: "sales-distribution",
    title: "Sales & Distribution",
    summary:
      "Professional audio and lighting equipment, with advice on system design, product selection and compatibility.",
    photo: {
      image: media["gtx-12"],
      alt: "TT+ Audio GTX 12 line array module.",
    },
  },
  {
    slug: "installations",
    title: "Installations",
    summary:
      "Sound and lighting systems designed and installed for clubs, hospitality and business spaces, with equipment selected for the room and its use.",
    photo: {
      image: media["gate-detail"],
      alt: "Lighting and sound equipment in a club setting.",
    },
  },
  {
    slug: "rental",
    title: "Rental",
    summary:
      "Audio, lighting and DJ equipment for hire, from individual items to complete event setups.",
    photo: { image: media.rental, alt: "DJ equipment in use at a live event." },
  },
  {
    slug: "event-production",
    title: "Event Production",
    summary:
      "Planning and delivery of sound, lighting, stages and LED screens, with technical support throughout the event.",
    photo: {
      image: media.dokufest,
      alt: "Festival stage and audience at night.",
    },
  },
  {
    slug: "bespoke-home-audio",
    title: "Bespoke Home Audio",
    parent: "installations",
    summary:
      "High-end hi-fi, whole-home audio and home cinema systems, designed and installed around your space, listening preferences and everyday life.",
  },
];

// Context comes from supplied project copy. Duka contribution/capacity stays optional.
export const stories: Story[] = [
  {
    slug: "dokufest",
    title: "DokuFest",
    introduction:
      "DokuFest brings documentary and short film to Prizren, alongside the DokuNights music programme and other festival activities.",
    tags: ["Festival", "Prizren"],
    photo: {
      image: media.dokufest,
      alt: "DokuFest stage and audience at night.",
      position: "50% 48%",
    },
    gallery: [
      {
        image: media["dokufest-detail"],
        alt: "A view of the DokuFest stage lighting from the audience.",
      },
    ],
  },
  {
    slug: "unum-festival",
    title: "UNUM Festival",
    introduction:
      "UNUM is an electronic music festival in Shëngjin, Albania, with stages set along the coast and among the pine trees.",
    tags: ["Festival", "Shëngjin", "Albania"],
    photo: {
      image: media.unum,
      alt: "UNUM festival crowd and illuminated stage.",
      position: "50% 48%",
    },
    gallery: [
      { image: media["unum-detail"], alt: "UNUM stage lit green at night." },
    ],
  },
  {
    slug: "gate-club",
    title: "Gate Club",
    introduction:
      "Gate Club is a Prishtina nightclub with a programme of DJ nights and guest performances.",
    tags: ["Club", "Prishtina"],
    photo: {
      image: media.gate,
      alt: "Gate Club audience beneath magenta lights.",
    },
    gallery: [
      {
        image: media["gate-detail"],
        alt: "Beams of light across the Gate Club ceiling.",
      },
    ],
  },
  {
    slug: "beerfest-kosova",
    title: "Beerfest Kosova",
    introduction:
      "Beerfest Kosova combines live music, local and international beers, and food in a festival setting in Prishtina.",
    tags: ["Festival", "Prishtina"],
    photo: {
      image: media.beerfest,
      alt: "Beerfest stage and crowd under white lights.",
    },
  },
];

export const partners: Partner[] = [
  {
    name: "TT+ Audio",
    logo: "/partners/tt-audio.png",
    website: "https://www.ttaudio.com/en/",
    relationship: "Duka Alfa Audio is an official distributor of TT+ Audio in Kosovo.",
    detail: "We first put TT+ Audio line arrays to work in 2024. In 2025, our GTX system covered the main stage for Sven Väth at RAVE 15 Years.",
  },
  {
    name: "RCF",
    logo: "/partners/rcf.png",
    website: "https://www.rcf.it/en/",
    relationship: "Duka Alfa Audio is an official distributor of RCF in Kosovo.",
    detail: "Our permanent installation at Grape Club includes RCF loudspeakers and subwoofers. We also installed RCF systems in other areas of the Garden Hotel.",
  },
  {
    name: "Electro-Voice",
    logo: "/partners/electro-voice.png",
    website: "https://www.electrovoice.com/",
    relationship: "Duka Alfa Audio is an official distributor of Electro-Voice in Kosovo.",
  },
  {
    name: "Dynacord",
    logo: "/partners/dynacord.png",
    website: "https://www.dynacord.com/",
    relationship: "Duka Alfa Audio is an official distributor of Dynacord in Kosovo.",
  },
  {
    name: "AUDAC",
    logo: "/partners/audac.png",
    website: "https://audac.eu/",
    relationship: "Duka Alfa Audio is an official distributor of AUDAC in Kosovo.",
  },
  {
    name: "HK Audio",
    logo: "/partners/hk-audio.png",
    website: "https://hkaudio.com/",
    relationship: "Duka Alfa Audio is an official distributor of HK Audio in Kosovo.",
  },
  {
    name: "WORK PRO",
    logo: "/partners/work-pro.png",
    lightBackgroundLogo: "/partners/work-pro-on-white.png",
    website: "https://workpro.es/",
    relationship: "Duka Alfa Audio is an official distributor of WORK PRO in Kosovo.",
  },
  {
    name: "AlphaTheta",
    logo: "/partners/alphatheta.png",
    website: "https://alphatheta.com/",
    relationship: "Duka Alfa Audio is a service partner for AlphaTheta in Kosovo.",
    detail: "We own and use AlphaTheta and Pioneer DJ equipment, including CDJs and mixers for DJ booths.",
  },
];

export const equipmentGroups: EquipmentGroup[] = [
  {
    title: "Audio",
    summary: "Line arrays, subwoofers, consoles and DJ gear",
    items: [
      {
        name: "TT+ Audio GTX 12",
        description: "Touring line-array module.",
        photo: {
          image: media["gtx-12"],
          alt: "TT+ Audio GTX 12 line array module.",
        },
      },
      {
        name: "TT+ Audio GTX 10",
        description: "Touring line-array module.",
        photo: { image: media["gtx-10"], alt: "TT+ Audio GTX 10 line array module." },
      },
      {
        name: "TT+ Audio GTS 29",
        description: "Ground-stacked subwoofer.",
        photo: { image: media["gts-29"], alt: "TT+ Audio GTS 29 subwoofer." },
      },
      {
        name: "TT+ Audio GTS 19G",
        description: "Subwoofer for flown arrays.",
        photo: { image: media["gts-19g"], alt: "TT+ Audio GTS 19G subwoofer." },
      },
      {
        name: "RCF XPS 16K",
        description: "Four-channel DSP amplifier.",
        photo: {
          image: media["xps-16k"],
          alt: "RCF XPS 16K amplifier.",
        },
      },
      {
        name: "Allen & Heath Avantis",
        description: "Digital mixing console with dPack.",
        photo: {
          image: media.avantis,
          alt: "Allen & Heath Avantis digital mixing console.",
        },
      },
      {
        name: "EAW line arrays",
        description: "KF740 shown.",
        photo: { image: media["eaw-kf740"], alt: "EAW KF740 line array module." },
      },
      {
        name: "RCF subwoofers",
        description: "SUB 8006-AS shown as an example.",
        photo: { image: media["rcf-sub-8006-as"], alt: "RCF SUB 8006-AS subwoofer." },
      },
      {
        name: "Midas M32 / M32R",
        description: "Digital mixing consoles. M32 LIVE pictured.",
        photo: { image: media["midas-m32-live"], alt: "Midas M32 LIVE digital mixing console." },
      },
      {
        name: "Behringer WING / WING Compact",
        description: "Digital mixing consoles. WING pictured.",
        photo: { image: media["behringer-wing"], alt: "Behringer WING digital mixing console." },
      },
      {
        name: "AlphaTheta / Pioneer DJ",
        description: "CDJs and mixers. DJM-A9 shown as an example.",
        photo: { image: media["pioneer-dj-djm-a9"], alt: "Pioneer DJ DJM-A9 mixer." },
      },
    ],
  },
  {
    title: "Rigging",
    summary: "Speaker suspension and stage hoists",
    items: [
      {
        name: "Flown TT+ Audio systems",
        description: "GTX line arrays and GTS 19 subwoofers.",
        photo: {
          image: media["gtx-array-system"],
          alt: "Example of a suspended TT+ Audio GTX line array.",
        },
      },
      { name: "Stage hoists" },
    ],
  },
  {
    title: "Stage",
    summary: "Decking, roof and support towers",
    items: [
      {
        name: "Aluminium stage system",
        description: "Stage decking, roof and support towers.",
      },
    ],
  },
  {
    title: "Lights",
    summary: "Beam fixtures, LED bars and lighting control",
    items: [
      { name: "Dage beam lights" },
      { name: "LED bars" },
      { name: "grandMA2", description: "Lighting control console." },
    ],
  },
  {
    title: "LED Screens",
    summary: "24 modular rental panels",
    items: [
      { name: "Modular LED panels", description: "Screen configurations sized to the event." },
    ],
  },
];
