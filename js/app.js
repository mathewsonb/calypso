// 1. Initialize Interactive Leaflet Map
const map = L.map('pnw-map', { scrollWheelZoom: false }).setView([49.5, -124.5], 6);

const esriTopo = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
  { attribution: 'Tiles &copy; Esri' }
);

const openStreetMap = L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  { attribution: '&copy; OpenStreetMap contributors' }
);

const seamarks = L.tileLayer(
  'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png',
  { attribution: '&copy; OpenSeaMap' }
);

const photoLayer = L.layerGroup();
const tripRoutesLayer = L.layerGroup();

esriTopo.addTo(map);
seamarks.addTo(map);
tripRoutesLayer.addTo(map);
photoLayer.addTo(map);

L.control.layers(
  {
    'Esri World Topo': esriTopo,
    'OpenStreetMap': openStreetMap
  },
  {
    'Trip Routes (Day-by-Day)': tripRoutesLayer,
    'Photo Waypoints': photoLayer,
    'Nautical Seamarks (OpenSeaMap)': seamarks
  }
).addTo(map);

// 2. Modal Elements (reusing your existing HTML modal)
const modal = document.getElementById('voyage-modal');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const slideImg = document.getElementById('slide-image');
const slideCaption = document.getElementById('slide-caption');
const prevBtn = document.getElementById('prev-slide');
const nextBtn = document.getElementById('next-slide');
const closeBtn = document.getElementById('close-modal');
const stageEl = modal?.querySelector('.slideshow-stage');

let placeholderEl = stageEl?.querySelector('.modal-placeholder');
if (stageEl && !placeholderEl) {
  placeholderEl = document.createElement('div');
  placeholderEl.className = 'modal-placeholder hidden';
  stageEl.appendChild(placeholderEl);
}

if (prevBtn) prevBtn.style.display = 'none';
if (nextBtn) nextBtn.style.display = 'none';

function showModalImage(src, altText) {
  placeholderEl?.classList.add('hidden');
  slideImg.classList.remove('hidden');
  slideImg.alt = altText;
  slideImg.onerror = () => {
    slideImg.classList.add('hidden');
    if (placeholderEl) {
      placeholderEl.innerHTML = `<strong>Photo Placeholder</strong><span>${src}</span>`;
      placeholderEl.classList.remove('hidden');
    }
  };
  slideImg.src = src;
}

function openPhotoModal(point) {
  if (!modal) return;
  modalTitle.textContent = `Voyage Photo (${point.year})`;
  modalDesc.textContent = `${point.coords[0].toFixed(4)}°, ${point.coords[1].toFixed(4)}°`;
  slideCaption.textContent = point.filename;
  showModalImage(point.img, `${point.filename} (${point.year})`);
  modal.classList.remove('hidden');
}

function openTripDayModal(trip, dayObj) {
  if (!modal) return;
  const hrs = trip.engineHoursEnd != null
    ? ` • Engine hrs: ${trip.engineHoursStart ?? '?'}–${trip.engineHoursEnd}`
    : (trip.engineHoursStart != null ? ` • Engine hrs: ${trip.engineHoursStart}` : '');
  modalTitle.textContent = `Trip ${trip.tripId}: ${trip.title} — Day ${dayObj.day}`;
  modalDesc.textContent = `${trip.startDate} • Crew: ${trip.crewCount} • ${dayObj.coords[0].toFixed(4)}°, ${dayObj.coords[1].toFixed(4)}°${hrs}`;
  slideCaption.textContent = `Placeholder slot: ${dayObj.img}`;
  showModalImage(dayObj.img, `${trip.title} Day ${dayObj.day}`);
  modal.classList.remove('hidden');
}

function closeModal() {
  if (!modal) return;
  modal.classList.add('hidden');
  slideImg.onerror = null;
  slideImg.src = '';
  placeholderEl?.classList.add('hidden');
}

if (closeBtn) closeBtn.addEventListener('click', closeModal);
if (modal) {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

// 3a. Render Point-to-Point Trip Lines & Day Placeholders from js/voyage-trips.js
const yearColors = {
  '2022': '#8c5828',
  '2023': '#1f6feb',
  '2024': '#2e7d32',
  '2025': '#7b1fa2',
  '2026': '#c59b47'
};

const allBounds = [];

if (typeof voyageTrips !== 'undefined' && Array.isArray(voyageTrips)) {
  voyageTrips.forEach((trip) => {
    const days = Array.isArray(trip.days) ? trip.days : [];
    const latlngs = days.map((d) => d.coords).filter((c) => Array.isArray(c) && c.length === 2);
    if (!latlngs.length) return;

    const yr = (trip.startDate.match(/\b(20\d{2})\b/) || [])[1] || '2022';
    const color = yearColors[yr] || '#8c5828';

    const line = L.polyline(latlngs, {
      color,
      weight: 3,
      opacity: 0.78,
      dashArray: '5, 6'
    }).addTo(tripRoutesLayer);

    line.bindTooltip(
      `<strong>Trip ${trip.tripId}: ${trip.title}</strong><br>${trip.startDate} (${days.length} days, crew ${trip.crewCount})`,
      { sticky: true }
    );

    days.forEach((dayObj, idx) => {
      if (!Array.isArray(dayObj.coords) || dayObj.coords.length !== 2) return;
      allBounds.push(dayObj.coords);

      const isEndpoint = idx === 0 || idx === days.length - 1;
      const dayMarker = L.circleMarker(dayObj.coords, {
        radius: isEndpoint ? 6 : 4.5,
        fillColor: isEndpoint ? color : '#ffffff',
        color,
        weight: 2,
        opacity: 0.95,
        fillOpacity: 0.9
      }).addTo(tripRoutesLayer);

      dayMarker.bindTooltip(
        `<strong>Trip ${trip.tripId} — Day ${dayObj.day}</strong><br>Click for photo placeholder`,
        { direction: 'top' }
      );
      dayMarker.on('click', () => openTripDayModal(trip, dayObj));
    });
  });
}

// 3b. Render Geotagged Photo Markers from js/voyage-points.js
if (typeof voyagePoints !== 'undefined' && Array.isArray(voyagePoints)) {
  voyagePoints.forEach((point) => {
    if (!Array.isArray(point.coords) || point.coords.length !== 2) return;
    allBounds.push(point.coords);

    const marker = L.circleMarker(point.coords, {
      radius: 7,
      fillColor: '#0f2336',
      color: '#c59b47',
      weight: 2,
      opacity: 1,
      fillOpacity: 0.95
    }).addTo(photoLayer);

    marker.bindTooltip(`<strong>${point.year}</strong><br>${point.filename}`, {
      direction: 'top'
    });
    marker.on('click', () => openPhotoModal(point));
  });
}

if (allBounds.length > 0) {
  map.fitBounds(allBounds, { padding: [30, 30], maxZoom: 11 });
}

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

// 5. Inline Web3Forms Submission Handler
const inquiryForm = document.getElementById('calypso-inquiry-form');
const inquiryStatus = document.getElementById('inquiry-status');

if (inquiryForm && inquiryStatus) {
  inquiryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = inquiryForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    inquiryStatus.textContent = '';

    try {
      const response = await fetch(inquiryForm.action, {
        method: 'POST',
        body: new FormData(inquiryForm),
        headers: { Accept: 'application/json' }
      });
      const data = await response.json();

      if (response.ok && data.success) {
        inquiryStatus.textContent = 'Thank you—your inquiry has been sent.';
        inquiryForm.reset();
      } else {
        inquiryStatus.textContent = data.message || 'Could not send inquiry. Please try again.';
      }
    } catch {
      inquiryStatus.textContent = 'Network error while sending. Please try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

// 6. Buyer Walkaround Slideshow
(function initWalkaround() {
  const section = document.getElementById('walkaround');
  const slot = document.getElementById('walk-media-slot');
  const thumbsEl = document.getElementById('walk-thumbs');
  const titleEl = document.getElementById('walk-title');
  const captionEl = document.getElementById('walk-caption');
  const counterEl = document.getElementById('walk-counter');
  const prevWalkBtn = document.getElementById('walk-prev');
  const nextWalkBtn = document.getElementById('walk-next');
  const filterButtons = document.querySelectorAll('[data-walk-filter]');
  const viewer = document.querySelector('.walkaround-viewer');

  if (!section || !slot || typeof walkaroundItems === 'undefined') return;

  let activeFilter = 'all';
  let currentIndex = 0;

  function getFilteredItems() {
    if (activeFilter === 'all') return walkaroundItems;
    return walkaroundItems.filter((item) => item.category === activeFilter);
  }

  function renderMedia(item) {
    slot.innerHTML = '';

    if (item.type === 'video') {
      const video = document.createElement('video');
      video.src = item.src;
      video.controls = true;
      video.preload = 'metadata';
      if (item.poster) video.poster = item.poster;
      video.addEventListener('error', () => renderPlaceholder(item, 'Video file not uploaded yet'));
      slot.appendChild(video);
      return;
    }

    if (item.type === 'embed') {
      const iframe = document.createElement('iframe');
      iframe.src = item.src;
      iframe.title = item.title;
      iframe.loading = 'lazy';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      slot.appendChild(iframe);
      return;
    }

    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.title;
    img.addEventListener('error', () => renderPlaceholder(item, 'Photo pending upload'));
    slot.appendChild(img);
  }

  function renderPlaceholder(item, note) {
    slot.innerHTML = `
      <div class="walk-placeholder">
        <strong>${item.title}</strong>
        <span>${note}</span>
      </div>
    `;
  }

  function renderThumbs(items) {
    if (!thumbsEl) return;
    thumbsEl.innerHTML = '';

    items.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `walk-thumb ${idx === currentIndex ? 'active' : ''}`;
      btn.setAttribute('aria-label', `View ${item.title}`);

      const thumbSrc = item.poster || (item.type === 'image' ? item.src : '');
      if (thumbSrc) {
        const img = document.createElement('img');
        img.src = thumbSrc;
        img.alt = item.title;
        img.loading = 'lazy';
        img.addEventListener('error', () => img.remove());
        btn.appendChild(img);
      }

      const label = document.createElement('span');
      label.textContent = item.type === 'video' || item.type === 'embed' ? `▶ ${item.title}` : item.title;
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        currentIndex = idx;
        updateViewer();
      });
      thumbsEl.appendChild(btn);
    });
  }

  function updateViewer() {
    const items = getFilteredItems();
    if (!items.length) {
      titleEl.textContent = 'No media in this category yet';
      captionEl.textContent = 'Switch tabs or add items to js/walkaround-data.js.';
      counterEl.textContent = '0 / 0';
      slot.innerHTML = '<div class="walk-placeholder"><span>Nothing staged here yet</span></div>';
      if (thumbsEl) thumbsEl.innerHTML = '';
      return;
    }

    currentIndex = ((currentIndex % items.length) + items.length) % items.length;
    const item = items[currentIndex];

    titleEl.textContent = item.title;
    captionEl.textContent = item.caption || '';
    counterEl.textContent = `${currentIndex + 1} / ${items.length}`;

    renderMedia(item);
    renderThumbs(items);
  }

  function step(delta) {
    const items = getFilteredItems();
    if (!items.length) return;
    currentIndex = (currentIndex + delta + items.length) % items.length;
    updateViewer();
  }

  prevWalkBtn?.addEventListener('click', () => step(-1));
  nextWalkBtn?.addEventListener('click', () => step(1));

  viewer?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.walkFilter;
      currentIndex = 0;
      updateViewer();
    });
  });

  updateViewer();
})();