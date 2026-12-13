// The founder's account for the offline timeline and initial import.
export const legacy = [
  {
    year: 1980,
    yearLabel: "The 1980s",
    title: "Where it all began",
    text: "I’ve been collecting vinyl and hi-fi equipment since the 1980s. I loved discovering new records and hearing how they sounded on equipment from some of my favourite audio brands. A lot of those records ended up being played at house parties we threw with friends, some of the first of their kind in Prishtina.",
    layout: "portrait",
  },
  {
    year: 2008,
    yearLabel: "2008–2011",
    title: "The first shop",
    text: "In 2008, I opened the first Duka Alfa Audio shop in the centre of Prishtina. I started with home audio, the equipment I’d spent years collecting and listening to myself. We stayed in that shop until 2011. Around that time, we also began working with local clubs. Spray Club was one of our first projects, and there are still photos of me from those days on YouTube.",
    layout: "inset",
  },
  {
    year: 2010,
    yearLabel: "2010–2015",
    title: "The early club years",
    text: "We were among the first to provide professional sound systems for clubs in Kosovo. We worked with Peppermint, Oda, Duplex and Depo, venues that helped shape the country’s nightlife. Years earlier, I’d been putting on records for friends at home. Now we were helping clubs build the sound systems a whole room would dance to.",
    layout: "wide",
  },
  {
    year: 2012,
    title: "A bigger shop in Dragodan",
    text: "In 2012, we moved into a larger shop in Dragodan. The extra space gave us room to expand into professional audio and lighting and bring in more equipment from brands like Electro-Voice, Dynacord and RCF.",
    layout: "full",
    note: {
      title: "Selected Event Highlights",
      text: [
        "DokuFest",
        "Kosovo’s first Boiler Room",
        "Hapësira × Manifesta closing party",
        "Visions of Beyond · Several years supporting a project dedicated to natural heritage",
      ].join("\n"),
      asList: true,
      signedByFounder: true,
    },
  },
] as const;
