// Everything you need to change is in this file.
// (The link preview text for WhatsApp is separate: see the top of index.html.)
window.INVITE = {
  bride: "Archana",
  groom: "Shayan",

  // Date and time of the wedding. +05:30 is Indian Standard Time.
  date: "2027-03-09T15:00:00+05:30",
  // First event, when the celebrations run over more than one day. Use "" for a single day.
  startDate: "2027-03-08T15:00:00+05:30",

  blessing: ["With the blessings of", "Lord Ganesha and our families,", "our forever begins."],
  tagline: ["Two souls, seven promises,", "a lifetime of love."],

  // Small line under the date on the first screen.
  place: "Shimla, in the hills",

  letter: {
    greeting: "Dear Friends and Family,",
    paragraphs: [
      "As we prepare to take our seven sacred steps, we are filled with gratitude for the love and blessings that have brought us together.",
      "With the blessings of our families, we begin a beautiful new chapter. We would be honoured to have you by our side as we begin our forever together.",
    ],
    // Two lines each, e.g. ["Daughter of Mrs ...", "and Mr ..."]. Left empty, nothing is shown.
    brideParents: ["D/o Sabita Rao", "& Ram Krishna Rao"],
    groomParents: ["S/o Namita Bagchi", "& Saroj Kumar Bagchi"],
  },

  // "picture" is the drawing beside each event. Leave it out for none.
  events: [
    { day: "Monday, 8 March", time: "3:00 pm", title: "Mehandi", picture: "assets/mehandi.webp", note: "Henna, music and a slow afternoon" },
    { day: "Monday, 8 March", time: "8:00 pm", title: "Engagement", picture: "assets/engagement.webp", note: "Rings, blessings and an evening together" },
    { day: "Tuesday, 9 March", time: "8:00 am", title: "Haldi", picture: "assets/haldi.webp", note: "Turmeric, marigolds and a little chaos" },
    { day: "Tuesday, 9 March", time: "3:00 pm", title: "Wedding", picture: "assets/wedding.webp", note: "Sacred vows and seven pheras beneath the mandap" },
  ],

  venue: {
    name: "Regenta Hill Top Resort",
    city: "Shimla, Himachal Pradesh",
    // What "View directions" searches for. You can paste a Google Maps link instead.
    map: "Regenta Hill Top Resort, Shimla",
  },

  closing: [
    "As we step into this new chapter, having you be a part of our journey would make our happiness even more special.",
    "We look forward to celebrating surrounded by your love, laughter and blessings.",
  ],

  // Put a music file (MP3 or M4A) in the assets folder and write its path here.
  // Left empty, the page plays a soft built-in melody.
  music: "assets/song.m4a",
  // Second of the song where it starts, and where it comes back to when it repeats.
  musicStart: 19,
};
