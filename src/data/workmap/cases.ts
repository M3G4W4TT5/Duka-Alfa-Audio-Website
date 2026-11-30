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
  workType?: WorkType;
  photos?: ProjectPhotos;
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
    summary: 'Duka’s festival production spans sound, lighting, staging, LED screens and DJ equipment. At the fortress, a tractor takes the equipment up the narrow approach. DokuKino marks the festival on the map.',
  },
  {
    slug: 'ngom-fest', title: 'NGOM Fest 2025', city: 'Prizren',
    workType: 'Festivals', coordinates: prizrenFortress,
    tags: ['festival', 'open air'],
    mapDescription: 'Sound, stage and lights went up by tractor for the festival at Prizren Fortress.',
    summary: 'NGOM hired Duka for the 2025 edition at Prizren Fortress. The crew supplied the sound system, lighting, staging, LED screens and DJ equipment. Armen Miran was on the bill.',
  },
  {
    edition: { series: 'DokuFest', year: 2024 },
    slug: 'dokufest-2024', title: 'DokuFest 2024', city: 'Prizren',
    workType: 'Festivals', coordinates: dokuKino,
    tags: ['festival', 'cinema'],
    mapDescription: 'Blue projections and red stage light fill the DokuNights photographs from 2024.',
    summary: 'Prizren’s documentary and short-film festival extends into the evening with live music. This selection follows the 2024 edition. DokuKino is the map reference for a festival spread across several venues.',
  },
  {
    edition: { series: 'DokuFest', year: 2022 },
    slug: 'dokufest-2022', title: 'DokuFest 2022', city: 'Prizren',
    workType: 'Festivals', coordinates: dokuKino,
    tags: ['festival', 'cinema'],
    mapDescription: 'The 2022 album follows the audience from the outdoor floor to the DJ booth.',
    summary: 'DokuFest’s 2022 photographs follow the outdoor audience and the performers at the decks. DokuKino marks the festival’s home in Prizren.',
  },
  {
    slug: 'prizren-rock-blues-2025', title: 'Prizren Rock and Blues 2025', city: 'Prizren',
    workType: 'Festivals', coordinates: [20.75158, 42.22105],
    tags: ['festival', 'rock', 'blues'],
    mapDescription: 'A three-night rock and blues bill at Prizren’s Innovation and Training Park.',
    summary: 'Duka supplied sound, lighting, LED screens and DJ equipment for the 2025 festival. A separate supplier provided the stage, truss and scaffolding. The album shows the stage both before a set and with the festival crowd.',
  },
  {
    slug: 'peja-outdoor-2026', title: 'Peja Outdoor Festival 2026', city: 'Peja',
    workType: 'Festivals', coordinates: [20.2924, 42.65919],
    tags: ['festival', 'open air'],
    mapDescription: 'Outdoor activities in the Rugova region gave way to live music in Peja’s city square.',
    summary: 'The festival ran from 11 to 14 June 2026. Its programme brought mountain activities and workshops into the same weekend as concerts in the city square. The client’s photographs follow the performances.',
  },
  {
    slug: 'hajkofest-2025', title: 'Hajkofest 2025', city: 'Hajkobillë',
    workType: 'Festivals', coordinates: [21.47404, 42.72727], approximateLocation: true,
    tags: ['festival', 'sound', 'open air'],
    mapDescription: 'Duka supplied the sound system and DJ booth for Speeex’s gathering in Hajkobillë.',
    summary: 'Speeex commissioned Duka directly for its events in Hajkobillë in 2025 and 2026. These photographs are from the 2025 album. The pin marks the village.',
  },
  {
    slug: 'unum-2025', title: 'UNUM Festival', city: 'Shëngjin',
    workType: 'Festivals', coordinates: [19.5881, 41.8119], approximateLocation: true,
    tags: ['festival', 'electronic', 'open air'],
    mapDescription: 'UNUM’s pine-shaded dance floor on the Albanian coast, photographed in 2025.',
    summary: 'Duka worked with UNUM some years before the edition pictured here. The 2025 album shows the festival at Rana e Hedhun. The pin marks the organiser’s published arrival point in Shëngjin.',
  },
  {
    slug: 'beerfest-kosova-2018', title: 'Beerfest Kosova 2018', city: 'Prishtina',
    workType: 'Festivals', coordinates: palaceOfYouth,
    tags: ['festival', 'live music'],
    mapDescription: 'The eighth Beerfest filled the area behind Prishtina’s Palace of Youth in July 2018.',
    summary: 'The 2018 client album follows Beerfest from the performers on stage to the concert audience behind the Palace of Youth. Duka has also supplied DJ booth equipment to the festival.',
  },
  {
    slug: 'bamboo-mayfest', title: 'Bamboo Mayfest', city: 'Ulcinj',
    workType: 'Festivals', coordinates: [19.205, 41.924], approximateLocation: true,
    tags: ['festival', 'open air'],
    mapDescription: 'A beachside DJ booth and dance floor on Montenegro’s Ulcinj coast.',
    summary: 'Duka worked on an earlier edition of Bamboo Mayfest. The client photographs show the DJ booth under a palm-frond roof and the dance floor on the Ulcinj coast.',
  },
  {
    slug: 'dafina-supernova', title: 'Dafina Zeqiri / Supernova', city: 'Prishtina',
    workType: 'Concerts', coordinates: palaceOfYouth,
    tags: ['concert', 'live music'],
    mapDescription: 'Supernova brought Dafina Zeqiri and her band to the Palace of Youth in December 2025.',
    summary: 'The Supernova production ran over two nights in the Great Hall. The stage photographs and Duka’s own shots of the suspended arrays document the same production from the audience and technical sides.',
  },
  {
    slug: 'dokunights-yll-limani', title: 'DokuNights / Yll Limani', city: 'Prizren',
    workType: 'Concerts', coordinates: prizrenFortress,
    tags: ['concert', 'open air'],
    mapDescription: 'Yll Limani played the Sonar stage at Prizren Fortress on 8 August 2025.',
    summary: 'DokuFest presented the concert as part of its 2025 DokuNights programme. Duka’s own photographs show the flown sound system by day and the crowd from the side of the fortress stage after dark.',
  },
  {
    edition: { series: 'RAVE 15 Years', year: 2025, label: 'Sven Väth' },
    slug: 'rave-15-years', title: 'RAVE 15 Years / Sven Väth', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: palaceOfYouth,
    tags: ['electronic', 'sound'],
    mapDescription: 'Two stages at the Palace of Youth, with flown line arrays and a DJ booth for Sven Väth.',
    summary: 'RAVE hired Duka for sound on both stages on 16 August 2025. The main stage used GTX line arrays and a full DJ booth. The second stage paired EAW arrays with RCF subwoofers.',
  },
  {
    edition: { series: 'RAVE 15 Years', year: 2025, label: 'Yousuke Yukimatsu' },
    slug: 'rave-yousuke-yukimatsu', title: 'RAVE 15 Years / Yousuke Yukimatsu', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: palaceOfYouth,
    tags: ['electronic', 'DJ booth'],
    mapDescription: 'Yousuke Yukimatsu’s July anniversary night at the Palace of Youth used Duka’s DJ booth equipment.',
    summary: 'RAVE booked this Prishtina date for 25 July 2025. Duka supplied the CDJs and mixer. The August anniversary show with Sven Väth was a separate engagement.',
  },
  {
    slug: 'rave-ben-klock', title: 'RAVE with Ben Klock', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: [21.12148, 42.70019],
    tags: ['techno', 'DJ booth'],
    mapDescription: 'Ben Klock played AMC Hall with CDJs and a mixer supplied by Duka.',
    summary: 'RAVE commissioned Duka for the DJ equipment at its Ben Klock night. The ticketing archive places the show at AMC Hall, on the outskirts of Prishtina.',
  },
  {
    slug: 'hapesira-boiler-room-2019', title: 'Hapësira x Boiler Room 2019', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: rilindjaWarehouse,
    tags: ['electronic', 'warehouse'],
    mapDescription: 'In May 2019, Boiler Room came to Hapësira’s floor in the former Rilindja printing works.',
    summary: 'Boiler Room’s Prishtina session took place on 8 May 2019. The photographs follow the performers and the floor of the former printing works. Duka was a sound and lighting partner for Hapësira during this period.',
  },
  {
    slug: 'rilindja-warehouse-xv', title: 'Rilindja Warehouse XV', city: 'Prishtina',
    workType: 'Club and DJ nights', coordinates: rilindjaWarehouse,
    tags: ['techno', 'warehouse'],
    mapDescription: 'Hapësira’s fifteenth warehouse night brought DVS1 to the former printing works in June 2019.',
    summary: 'Hapësira billed the show at Rilindja Warehouse for 8 June 2019. The client photographs capture the dark floor and the DJ booth under narrow beams of violet light.',
  },
  {
    slug: 'prelude-to-the-visions-2021', title: 'Prelude to the Visions 2021', city: 'Kukaj',
    workType: 'Club and DJ nights', coordinates: [21.34715, 42.6267],
    tags: ['electronic', 'open air'],
    mapDescription: 'Hapësira brought its August programme to the Ethno Village in Kukaj.',
    summary: 'On 13 August 2021, Sedef Adasi, Nene H, Uran B., ERA and Legoff were billed in Kukaj. The photographs show the canopy and stone walls around the dance floor.',
  },
  {
    slug: 'stop-club', title: 'Stop Club', city: 'Gjilan',
    workType: 'Club and DJ nights', coordinates: [21.48798, 42.47446],
    tags: ['club', 'equipment hire'],
    mapDescription: 'Stop Club hires sound, lighting and LED screens from Duka for nights in Gjilan.',
    summary: 'Duka supplies rental equipment to Stop Club, including EAW line arrays, RCF subwoofers, Dage beam lights and LED screens.',
  },
  {
    slug: 'duplex-club', title: 'Duplex Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.15624, 42.66206],
    tags: ['club', 'installation'],
    mapDescription: 'A permanent sound and lighting system for a city-centre club, with extra equipment hired for individual nights.',
    summary: 'Duka has worked with Duplex since the club opened. Its permanent installation combines EAW line arrays and RCF speakers with club lighting. The photographs show the Duplex Futura interior designed by Maden Architects.',
    photoCredit: { name: 'Leonit Ibrahimi / Maden Architects', url: 'https://www.madenarchitects.com/projects/duplex-futura' },
  },
  {
    slug: 'zone-club', title: 'Zone Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.12505, 42.65084],
    tags: ['club', 'installation'],
    mapDescription: 'Permanent line arrays, subwoofers and beam lights form the core of Zone’s club system.',
    summary: 'Duka equipped both Zone locations and continues to supply upgrades and equipment for individual nights. Its installations combine EAW line arrays, JBL and RCF subwoofers, RCF speakers and Dage beam lights. The map marks the industrial-zone venue.',
  },
  {
    slug: 'gate-club', title: 'Gate Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.12425, 42.65001],
    tags: ['club', 'installation'],
    mapDescription: 'Custom point-source speakers, EAW arrays and B22 subwoofers at Gate Club.',
    summary: 'Duka worked on the original club and its reopening. The venue combines systems bought and installed through Duka with extra equipment hired for particular nights.',
  },
  {
    slug: 'venom-club', title: 'Venom Club', city: 'Prishtina',
    workType: 'Clubs', coordinates: [21.14, 42.62], approximateLocation: true,
    tags: ['club', 'acoustics', 'installation'],
    mapDescription: 'Duka advised on the room acoustics, then installed and tuned Venom’s sound system.',
    summary: 'The venue on the Prishtina–Ferizaj road uses EAW line arrays, RCF subwoofers, Dage beam lights and LED screens supplied by Duka. The pin indicates the Çagllavicë area of the road.',
  },
  {
    slug: 'garden-hotel', title: 'Garden Hotel', city: 'Prishtina',
    workType: 'Restaurants and hotels', coordinates: [21.14442, 42.64267],
    tags: ['hospitality', 'installation'],
    mapDescription: 'RCF systems serve the hotel and its underground venue, Grape Club.',
    summary: 'Duka installed RCF speakers and subwoofers in the hotel and Grape Club. The underground club installation also includes Dage beam lights and LED bars. The photographs show the hotel’s hospitality spaces.',
    photoCredit: { name: 'Hotel Garden', url: 'https://hotelgarden-ks.com/' },
  },
  {
    slug: 'soma-book-station', title: 'Soma Book Station', city: 'Prishtina',
    workType: 'Restaurants and hotels', coordinates: [21.16258, 42.66402],
    tags: ['restaurant', 'hospitality'],
    mapDescription: 'Books, records and a piano share the room at this Prishtina hospitality client.',
    summary: 'Soma Book Station is one of Duka’s hospitality clients in Prishtina. The photographs are from the venue’s own collection.',
    photoCredit: { name: 'Soma Book Station', url: 'https://www.somabookstation.com/' },
  },
];

export const caseStudies = entries.map((study) => ({
  ...study, photos: projectPhotos(study.slug),
}));
