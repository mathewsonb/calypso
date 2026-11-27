// 1. Voyage Data (Olympia to Alaska)
const voyages = [
  {
    name: "Olympia & South Puget Sound",
    coords: [47.045, -122.901],
    summary: "Home waters: winter refits, sea trials, and calm morning departures through Budd Inlet.",
    slides: [
      { img: "assets/trips/olympia-1.jpg", caption: "Early morning departure from Olympia with mist lifting off the Olympics." },
      { img: "assets/trips/olympia-2.jpg", caption: "Anchored in quiet South Sound cove after rigging inspection." }
    ]
  },
  {
    name: "San Juan Islands & Strait of Juan de Fuca",
    coords: [48.551, -123.015],
    summary: "Testing her mettle in lively tide rips and afternoon westerlies.",
    slides: [
      { img: "assets/trips/sanjuan-1.jpg", caption: "Reaching across Rosario Strait in 22 knots—dry and comfortable from the wheelhouse." },
      { img: "assets/trips/sanjuan-2.jpg", caption: "Evening hook down in Sucia Island." }
    ]
  },
  {
    name: "Desolation Sound & Johnstone Strait",
    coords: [50.081, -124.745],
    summary: "Deep glacial fjords and heavy current passages where the watermaker shines.",
    slides: [
      { img: "assets/trips/desolation-1.jpg", caption: "Tied back to shore in Prideaux Haven." },
      { img: "assets/trips/desolation-2.jpg", caption: "Pushing north through Johnstone Strait swell." }
    ]
  },
  {
    name: "Queen Charlotte Strait & Dixon Entrance",
    coords: [54.350, -130.950],
    summary: "Open ocean exposure between Vancouver Island and Southeast Alaska.",
    slides: [
      { img: "assets/trips/dixon-1.jpg", caption: "Offshore watch from the stern wheelhouse in 8-foot Pacific rollers." }
    ]
  },
  {
    name: "Southeast Alaska — Sitka & Glacier Bay",
    coords: [57.053, -135.330],
    summary: "The northernmost cruising grounds: icebergs, anchorages, and total self-sufficiency.",
    slides: [
      { img: "assets/trips/alaska-1.jpg", caption: "Calypso at anchor beneath snow-covered peaks in Southeast Alaska." },
      { img: "assets/trips/alaska-2.jpg", caption: "Running the diesel heater and making fresh water miles from the nearest port." }
    ]
  }
];

// 2. Initialize Interactive Leaflet Map
const map = L.map('pnw-map', { scrollWheelZoom: false }).setView([52.2, -128.5], 5);

// Base ocean/topographic layer + OpenSeaMap nautical seamarks overlay
L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
  attribution: '&copy; OpenStreetMap &copy; CARTO'
}).addTo(map);

L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenSeaMap'
}).addTo(map);

// Draw approximate route line from Olympia to Alaska
const routeCoords = voyages.map(v => v.coords);
L.polyline(routeCoords, { color: '#8c5828', weight: 3, dashArray: '6, 8' }).addTo(map);

// Add clickable markers
voyages.forEach((voyage) => {
  const marker = L.circleMarker(voyage.coords, {
    radius: 9,
    fillColor: '#0f2336',
    color: '#c59b47',
    weight: 3,
    opacity: 1,
    fillOpacity: 0.95
  }).addTo(map);

  marker.bindTooltip(`<strong>${voyage.name}</strong><br>Click for trip photos`, { direction: 'top' });
  marker.on('click', () => openVoyageModal(voyage));
});

// 3. Voyage Slideshow Modal Logic
const modal = document.getElementById('voyage-modal');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const slideImg = document.getElementById('slide-image');
const slideCaption = document.getElementById('slide-caption');

let currentSlides = [];
let currentIndex = 0;

function openVoyageModal(voyage) {
  currentSlides = voyage.slides;
  currentIndex = 0;
  modalTitle.textContent = voyage.name;
  modalDesc.textContent = voyage.summary;
  renderSlide();
  modal.classList.remove('hidden');
}

function renderSlide() {
  const slide = currentSlides[currentIndex];
  slideImg.src = slide.img;
  slideCaption.textContent = `${slide.caption} (${currentIndex + 1} of ${currentSlides.length})`;
}

document.getElementById('prev-slide').addEventListener('click', () => {
  currentIndex = (currentIndex - 1 + currentSlides.length) % currentSlides.length;
  renderSlide();
});

document.getElementById('next-slide').addEventListener('click', () => {
  currentIndex = (currentIndex + 1) % currentSlides.length;
  renderSlide();
});

document.getElementById('close-modal').addEventListener('click', () => {
  modal.classList.add('hidden');
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.add('hidden');
});

// 4. Maintenance Gallery Category Filter
const filterBtns = document.querySelectorAll('.tab-btn');
const galleryItems = document.querySelectorAll('.gallery-item');

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;

    galleryItems.forEach(item => {
      if (filter === 'all' || item.dataset.category === filter) {
        item.style.display = 'block';
      } else {
        item.style.display = 'none';
      }
    });
  });
});