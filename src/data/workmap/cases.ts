import type { ProjectPhotos } from './intelligence-photos';
import { projectPhotos } from './intelligence-photos';

export type WorkType = 'Festivals' | 'Concerts' | 'Club and DJ nights' | 'Clubs' | 'Restaurants and hotels';

export interface CaseStudy {
  slug: string;
  title: string;
  city: string;
  coordinates: [longitude: number, latitude: number];
  edition?: { series: string; year: number; label?: string };
  approximateLocation?: boolean;
  tags: readonly string[];
  mapDescription?: string;
  summary: string;
  services: string | null;
  equipment: readonly string[] | null;
  workType?: WorkType;
  photos?: ProjectPhotos;
  mapPhotos?: ProjectPhotos;
  showTags?: boolean;
  showDescription?: boolean;
  photoCredit?: { name: string; url: string };
}

type CatalogEntry = Omit<CaseStudy, 'photos' | 'workType'> & {
  workType: WorkType;
};

const dokuKino: [number, number] = [20.74140, 42.20856];
const prizrenFortress: [number, number] = [20.74558, 42.20947];
const palaceOfYouth: [number, number] = [21.15666, 42.66094];
const rilindjaWarehouse: [number, number] = [21.15502, 42.65982];

const entries: readonly CatalogEntry[] = [
  {
    edition: { series: 'DokuFest', year: 2025 },
    slug: 'dokufest', title: 'DokuFest 2025', city: 'Prizren',
    workType: 'Festivals', coordinates: dokuKino,
    tags: ['festival', 'cinema', 'production'],
    mapDescription: 'Screenings and DokuNights concerts shared Prizren’s cinemas, squares and fortress.',
    summary: 'DokuFest brings cinema into Prizren’s squares and music up to the fortress. A tractor carries the equipment up the narrow hill road for DokuNights.',
    services: 'Duka handled sound and technical production for the screenings and DokuNights performances across the city.',
    equipment: [
      'Screening and concert sound systems, including a flown line array at Prizren Fortress',
      'Stage lighting and temporary stages',
      'LED screens and DJ equipment',
    ],
  },
  {
    slug: 'ngom-fest', title: 'NGOM Fest 2025', city: 'Prizren',
    workType: 'Festivals', coordinates: prizrenFortress,
    tags: ['festival', 'open air'],
    mapDescription: 'Sound, stage and lights went up by tractor for the festival at Prizren Fortress.',
    summary: 'Armen Miran was on the bill for NGOM’s 2025 edition. The open-air stage overlooked Prizren from the fortress.',
    services: 'Duka handled technical production at Prizren Fortress, hauling equipment up the narrow access road by tractor.',
    equipment: [
      'Line-array sound system and DJ booth equipment',
      'Stage lighting, LED screens and temporary staging',
    ],
  },
  {
    edition: { series: 'DokuFest', year: 2024 },
    slug: 'dokufest-2024', title: 'DokuFest 2024', city: 'Prizren',
    workType: 'Festivals', coordinates: dokuKino,
    tags: ['festival', 'cinema'],
    mapDescription: 'Blue projections and red stage light fill the DokuNights photographs from 2024.',
    summary: 'Prizren’s documentary and short-film festival extends into the evening with live music. This selection follows the 2024 edition. DokuKino is the map reference for a festival spread across several venues.',
    services: 'Duka supplied temporary sound, lighting, staging and video systems for the screenings and the DokuNights programme.',
    equipment: [
      'Sound systems for screenings and live shows',
      'Stage lighting and temporary stages',
      'LED screens and DJ equipment',
    ],
  },
  {
    edition: { series: 'DokuFest', year: 2022 },
    slug: 'dokufest-2022', title: 'DokuFest 2022', city: 'Prizren',
    workType: 'Festivals', coordinates: dokuKino,
    tags: ['festival', 'cinema'],
    mapDescription: 'The 2022 album follows the audience from the outdoor floor to the DJ booth.',
    summary: 'DokuFest’s 2022 photographs follow the outdoor audience and the performers at the decks. DokuKino marks the festival’s home in Prizren.',
    services: null,
    equipment: null,
  },
  {
    slug: 'prizren-rock-blues-2025', title: 'Prizren Rock and Blues 2025', city: 'Prizren',
    workType: 'Festivals', coordinates: [20.75158, 42.22105],
    tags: ['festival', 'rock', 'blues'],
    mapDescription: 'A three-night rock and blues bill at Prizren’s Innovation and Training Park.',
    summary: 'For three nights, the Innovation and Training Park in Prizren hosted a bill of rock and blues. The photographs follow the stage from setup to the live shows.',
    services: 'Duka supplied the technical systems for the festival’s three-night run. A separate supplier provided the stage, truss and scaffolding.',
    equipment: [
      'Sound system and DJ equipment',
      'Stage lighting and LED screens',
    ],
  },
  {
    slug: 'peja-outdoor-2026', title: 'Peja Outdoor Festival 2026', city: 'Peja',
    workType: 'Festivals', coordinates: [20.2924, 42.65919],
    tags: ['festival', 'open air'],
    mapDescription: 'Outdoor activities in the Rugova region gave way to live music in Peja’s city square.',
    summary: 'The festival ran from 11 to 14 June 2026. Its programme brought mountain activities and workshops into the same weekend as concerts in the city square. The client’s photographs follow the performances.',
    services: null,
    equipment: null,
  },
  {
    slug: 'hajkofest-2025', title: 'Hajkofest 2025', city: 'Hajkobillë',
    workType: 'Festivals', coordinates: [21.47404, 42.72727], approximateLocation: true,
    tags: ['festival', 'sound', 'open air'],
    mapDescription: 'Duka supplied the sound system and DJ booth for Speeex’s gathering in Hajkobillë.',
    summary: 'Speeex commissioned Duka directly for its events in Hajkobillë in 2025 and 2026. These photographs are from the 2025 album. The pin marks the village.',
    services: 'Duka supplied the live sound and DJ setup directly to Speeex for its 2025 event in Hajkobillë.',
    equipment: [
      'Flown line-array sound system',
      'DJ booth',
    ],
  },
  {
    slug: 'unum-2025', title: 'UNUM Festival', city: 'Shëngjin',
    workType: 'Festivals', coordinates: [19.5881, 41.8119], approximateLocation: true,
    tags: ['festival', 'electronic', 'open air'],
    mapDescription: 'UNUM’s pine-shaded dance floor on the Albanian coast, photographed in 2025.',
    summary: 'The 2025 album follows UNUM’s pine-shaded dance floor at Rana e Hedhun on the Albanian coast.',
    services: 'Duka worked with UNUM on earlier editions of the festival.',
    equipment: null,
  },
  {
    slug: 'beerfest-kosova-2018', title: 'Beerfest Kosova 2018', city: 'Prishtina',
    workType: 'Festivals', coordinates: palaceOfYouth,
    tags: ['festival', 'live music'],
    mapDescription: 'The eighth Beerfest filled the area behind Prishtina’s Palace of Youth in July 2018.',
    summary: 'The 2018 client album follows Beerfest from the performers on stage to the concert audience behind the Palace of Youth. Duka has also supplied DJ booth equipment to the festival.',
    services: null,
    equipment: null,
  },
  {
    slug: 'bamboo-mayfest', title: 'Bamboo Mayfest', city: 'Ulcinj',
    workType: 'Festivals', coordinates: [19.205, 41.924], approximateLocation: true,
    tags: ['festival', 'open air'],
    mapDescription: 'A beachside DJ booth and dance floor on Montenegro’s Ulcinj coast.',
    summary: 'Duka worked on an earlier edition of Bamboo Mayfest. The client photographs show the DJ booth under a palm-frond roof and the dance floor on the Ulcinj coast.',
    services: null,
    equipment: null,
  },
  {
    slug: 'dafina-supernova', title: 'Dafina Zeqiri / Supernova', city: 'Prishtina',
    workType: 'Concerts', coordinates: palaceOfYouth,
    tags: ['concert', 'live music'],
    mapDescription: 'Supernova brought Dafina Zeqiri and her band to the Palace of Youth in December 2025.',
    summary: 'The Supernova production ran over two nights in the Great Hall. The stage photographs and Duka’s own shots of the suspended arrays document the same production from the audience and technical sides.',
    services: null,
    equipment: [
      'Flown line arrays and ground-stacked subwoofers',
      'Yamaha digital mixing console',
    ],
  },
  {
    slug: 'dokunights-yll-limani', title: 'DokuNights / Yll Limani', city: 'Prizren',
    workType: 'Concerts', coordinates: prizrenFortress,
    tags: ['concert', 'open air'],
    mapDescription: 'Yll Limani played the Sonar stage at Prizren Fortress on 8 August 2025.',
    summary: 'DokuFest presented the concert as part of its 2025 DokuNights programme. Duka’s own photographs show the flown sound system by day and the crowd from the side of the fortress stage after dark.',
    services: 'Duka provided technical production for the concert as part of its work on DokuFest’s DokuNights programme.',
    equipment: [
      'Flown line-array sound system at the Sonar stage',
    ],
  },
  {
    edition: { series: 'RAVE 15 Years', year: 2025, label: 'Sven Väth' },
    slug: 'rave-15-years', title: 'RAVE 15 Years / Sven Väth', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: palaceOfYouth,
    tags: ['electronic', 'sound'],
    mapDescription: 'Two stages at the Palace of Youth, with flown line arrays and a DJ booth for Sven Väth.',
    summary: 'RAVE marked its fifteenth anniversary with a two-stage show at the Palace of Youth on 16 August 2025. Sven Väth played the main stage.',
    services: 'RAVE hired Duka to provide sound for both stages and the main-stage DJ booth. Duka also supplied extra beam lights to the event’s lighting contractor.',
    equipment: [
      'Main stage · TT+ Audio GTX 12 and GTX 10 line arrays with GTS 29 and GTS 19 subwoofers',
      'DJ booth · Monitors, CDJs and mixer',
      'Second stage · EAW line arrays and RCF subwoofers',
      'Additional beam lights',
    ],
  },
  {
    edition: { series: 'RAVE 15 Years', year: 2025, label: 'Yousuke Yukimatsu' },
    slug: 'rave-yousuke-yukimatsu', title: 'RAVE 15 Years / Yousuke Yukimatsu', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: palaceOfYouth,
    tags: ['electronic', 'DJ booth'],
    mapDescription: 'Yousuke Yukimatsu’s July anniversary night at the Palace of Youth used Duka’s DJ booth equipment.',
    summary: 'Yousuke Yukimatsu played the Palace of Youth on 25 July 2025, ahead of the August anniversary show with Sven Väth.',
    services: 'RAVE hired Duka to supply the DJ booth equipment for this July anniversary show.',
    equipment: [
      'Pioneer DJ CDJs',
      'DJ mixer',
    ],
  },
  {
    slug: 'rave-ben-klock', title: 'RAVE with Ben Klock', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: [21.12148, 42.70019],
    tags: ['techno', 'DJ booth'],
    mapDescription: 'Ben Klock played AMC Hall with CDJs and a mixer supplied by Duka.',
    summary: 'RAVE brought Ben Klock to AMC Hall on the outskirts of Prishtina.',
    services: 'Duka supplied the DJ booth equipment directly to RAVE for its Ben Klock night.',
    equipment: [
      'Pioneer DJ CDJs',
      'DJ mixer',
    ],
  },
  {
    slug: 'hapesira-boiler-room-2019', title: 'Hapësira x Boiler Room 2019', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: rilindjaWarehouse,
    tags: ['electronic', 'warehouse'],
    mapDescription: 'In May 2019, Boiler Room came to Hapësira’s floor in the former Rilindja printing works.',
    summary: 'Boiler Room’s Prishtina session took place on 8 May 2019. The photographs follow the performers and the floor of the former Rilindja printing works.',
    services: 'Duka was a sound and lighting production partner to Hapësira during this period.',
    equipment: null,
  },
  {
    slug: 'rilindja-warehouse-xv', title: 'Rilindja Warehouse XV', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: rilindjaWarehouse,
    tags: ['techno', 'warehouse'],
    mapDescription: 'Hapësira’s fifteenth warehouse night brought DVS1 to the former printing works in June 2019.',
    summary: 'Hapësira billed the show at Rilindja Warehouse for 8 June 2019. The client photographs capture the dark floor and the DJ booth under narrow beams of violet light.',
    services: null,
    equipment: null,
  },
  {
    slug: 'prelude-to-the-visions-2021', title: 'Prelude to the Visions 2021', city: 'Kukaj',
    workType: 'Club and DJ nights', coordinates: [21.34715, 42.6267],
    tags: ['electronic', 'open air'],
    mapDescription: 'Hapësira brought its August programme to the Ethno Village in Kukaj.',
    summary: 'On 13 August 2021, Sedef Adasi, Nene H, Uran B., ERA and Legoff were billed in Kukaj. The photographs show the canopy and stone walls around the dance floor.',
    services: null,
    equipment: null,
  },
  {
    slug: 'stop-club', title: 'Stop Club', city: 'Gjilan',
    workType: 'Club and DJ nights', coordinates: [21.48798, 42.47446],
    tags: ['club', 'equipment hire'],
    mapDescription: 'Stop Club hires sound, lighting and LED screens from Duka for nights in Gjilan.',
    summary: 'Stop Club hosts club nights in Gjilan with a rented sound and lighting rig.',
    services: 'Duka rents sound, lighting and video equipment to the club for individual nights.',
    equipment: [
      'EAW line arrays and RCF subwoofers',
      'Dage beam lights and LED screens',
    ],
  },
  {
    slug: 'duplex-club', title: 'Duplex Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.15624, 42.66206],
    tags: ['club', 'installation'],
    mapDescription: 'A permanent sound and lighting system for a city-centre club, with extra equipment hired for individual nights.',
    summary: 'Duka has worked with Duplex since the club opened. The photographs show the Duplex Futura interior designed by Maden Architects.',
    services: 'Duka provided Duplex’s permanent sound and lighting system and supplies additional rental equipment as needed.',
    equipment: [
      'EAW line arrays and RCF loudspeakers',
      'Permanent club lighting',
    ],
    photoCredit: { name: 'Leonit Ibrahimi / Maden Architects', url: 'https://www.madenarchitects.com/projects/duplex-futura' },
  },
  {
    slug: 'zone-club', title: 'Zone Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.12505, 42.65084],
    tags: ['club', 'installation'],
    mapDescription: 'Permanent line arrays, subwoofers and beam lights form the core of Zone’s club system.',
    summary: 'Zone has worked with Duka across two venues. The original EAW arrays are still in service. The map marks the industrial-zone location.',
    services: 'Duka supplied and installed permanent sound and lighting systems for both Zone Club locations. At the original venue, Duka continues to supply upgrades and rent out extra equipment for individual nights.',
    equipment: [
      'EAW line arrays and RCF loudspeakers',
      'JBL and RCF subwoofers',
      'Dage beam lights',
    ],
  },
  {
    slug: 'gate-club', title: 'Gate Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.12425, 42.65001],
    tags: ['club', 'installation'],
    mapDescription: 'Custom point-source speakers, EAW arrays and B22 subwoofers at Gate Club.',
    summary: 'Gate Club’s system grew in two phases, from its original opening through to its reopening in Prishtina.',
    services: 'Duka supplied and installed the sound systems for both openings. The team continues to upgrade the system and rent extra equipment to the club for individual nights.',
    equipment: [
      'Custom-built point-source loudspeakers',
      'EAW line arrays',
      'd&b audiotechnik B22 subwoofers',
    ],
  },
  {
    slug: 'venom-club', title: 'Venom Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.14, 42.62], approximateLocation: true,
    tags: ['club', 'acoustics', 'installation'],
    mapDescription: 'Duka advised on the room acoustics, then installed and tuned Venom’s sound system.',
    summary: 'At Venom, on the Prishtina–Ferizaj road, the sound system was part of the plans from the outset.',
    services: 'Duka advised on the room acoustics from the outset, then supplied, installed, tuned and operated the permanent sound system. Duka also supplied lighting and LED screens.',
    equipment: [
      'EAW line arrays and RCF subwoofers',
      'Dage beam lights and LED screens',
    ],
  },
  {
    slug: 'garden-hotel', title: 'Garden Hotel', city: 'Prishtina',
    workType: 'Restaurants and hotels', coordinates: [21.14442, 42.64267],
    tags: ['hospitality', 'installation'],
    mapDescription: 'RCF systems serve the hotel and its underground venue, Grape Club.',
    summary: 'Beneath Garden Hotel’s hospitality spaces is a separate nightlife venue, Grape Club. The installation spans both parts of the building.',
    services: 'Duka installed sound systems in the hotel and in Grape Club, its underground venue. The permanent installation at Grape Club also included club lighting.',
    equipment: [
      'Hotel and Grape Club · RCF loudspeakers and subwoofers',
      'Grape Club · Dage beam lights and LED bars',
    ],
    photoCredit: { name: 'Hotel Garden', url: 'https://hotelgarden-ks.com/' },
  },
  {
    slug: 'soma-book-station', title: 'Soma Book Station', city: 'Prishtina',
    workType: 'Restaurants and hotels', coordinates: [21.16258, 42.66402],
    tags: ['restaurant', 'hospitality'],
    mapDescription: 'Books, records and a piano share the room at this Prishtina hospitality client.',
    summary: 'Soma Book Station is one of Duka’s hospitality clients in Prishtina. The photographs are from the venue’s own collection.',
    services: null,
    equipment: null,
    photoCredit: { name: 'Soma Book Station', url: 'https://www.somabookstation.com/' },
  },
];

export const caseStudies = entries.map((study) => ({
  ...study, photos: projectPhotos(study.slug),
}));
