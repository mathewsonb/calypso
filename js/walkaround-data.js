// Populate as walkaround photos and clips are gathered.
// Supported types: "image" | "video" | "embed"
const walkaroundItems = [
  {
    id: 'wheelhouse-helm',
    category: 'wheelhouse',
    type: 'image',
    title: 'Stern Wheelhouse & Helm',
    src: 'assets/walkaround/wheelhouse-helm.jpg',
    poster: 'assets/walkaround/wheelhouse-helm.jpg',
    caption: 'Protected all-weather visibility with Garmin GPSmap 6212 radar/plotter, autopilot, and Maxwell windlass controls.'
  },
  {
    id: 'cockpit-winches',
    category: 'wheelhouse',
    type: 'image',
    title: 'Cockpit & Barient Sheet Winches',
    src: 'assets/walkaround/cockpit.jpg',
    caption: 'Deep coamings, canvas enclosure, and self-tailing Barient winches arranged for short-handed passages.'
  },
  {
    id: 'saloon-galley',
    category: 'interior',
    type: 'image',
    title: 'Saloon, Galley & Balmar Heater',
    src: 'assets/walkaround/saloon-galley.jpg',
    caption: 'Teak and holly joinery, island galley with gimbaled LPG stove/oven, and wall-mounted Balmar diesel drip stove.'
  },
  {
    id: 'foredeck-teak',
    category: 'decks',
    type: 'image',
    title: 'Foredeck, Furlers & Ground Tackle',
    src: 'assets/walkaround/foredeck.jpg',
    caption: 'Double Harken headsail furlers, 45 lb CQR plow on all-chain rode, and inset teak over FRP weather decks.'
  },
  {
    id: 'walkthrough-video',
    category: 'video',
    type: 'video', // Switch to "embed" with a YouTube/Vimeo embed URL if preferred
    title: 'Full Dockside Walkaround (Pending Clip)',
    src: 'assets/walkaround/calypso-walkthrough.mp4',
    poster: 'assets/maintenance/wheelhouse.jpg',
    caption: 'Planned continuous pan from cockpit through the wheelhouse, saloon, and forward Pullman cabin.'
  }
];