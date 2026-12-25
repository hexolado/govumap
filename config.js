/* Settings you may want to change. */
window.GOVU_CONFIG = {
  // Where the map opens. Default: Raghuvanahalli, Bengaluru.
  mapCentre: { lat: 12.8893, lng: 77.5470 },
  mapZoom: 15,

  // Leave empty to keep reports on each visitor's own phone (demo mode).
  // For shared reports, paste your Firebase Realtime Database address, e.g.
  // "https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app"
  firebaseUrl: "",

  // WhatsApp number for priority lists: country code + number, digits only.
  // Leave empty and WhatsApp will ask who to send to.
  whatsappNumber: "",

  // Reports this close together (metres) count as one hotspot.
  clusterRadius: 50,

  // Risk score, out of 100. These are starting assumptions; adjust after the pilot.
  weights: {
    foodInPlastic: 30, // food waste tied up in plastic bags
    cattleSeen: 25,    // cattle seen at or near the pile
    repeatReports: 20, // full points at 5 or more reports
    waiting: 15,       // full points after 72 hours uncleared
    pileSize: 10       // large = full, medium = half
  },
  highFrom: 65,
  mediumFrom: 40
};
