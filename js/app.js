// 1. Initialize Interactive Leaflet Map (vertical 4:7 Puget Sound -> BC corridor)
const map = L.map('pnw-map', { scrollWheelZoom: false }).setView([48.8, -123.3], 7);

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

esriTopo.addTo(map);
seamarks.addTo(map);
photoLayer.addTo(map);

const baseLayers = {
  'Esri World Topo': esriTopo,
  'OpenStreetMap': openStreetMap
};

const overlayLayers = {
  'Photo Waypoints': photoLayer,
  'Nautical Seamarks (OpenSeaMap)': seamarks
};

// Generate visually distinct colors per trip using golden-angle hue spacing
function getTripColor(index, total) {
  const hue = Math.round((index * 137.508) % 360);
  const sat = index % 2 === 0 ? 68 : 58;
  const light = total > 12 && index % 3 === 0 ? 38 : 48;
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

const allBounds = [];
const legendEl = document.getElementById('pnw-map-legend');

// 2. Render Trip Waypoints (no connector lines; distinct color per trip)
if (typeof voyageTrips !== 'undefined' && Array.isArray(voyageTrips)) {
  voyageTrips.forEach((trip, idx) => {
    const color = getTripColor(idx, voyageTrips.length);
    const tripLayer = L.layerGroup();
    const days = Array.isArray(trip.days) ? trip.days : [];

    days.forEach((dayObj) => {
      if (!Array.isArray(dayObj.coords) || dayObj.coords.length !== 2) return;
      allBounds.push(dayObj.coords);

      const marker = L.circleMarker(dayObj.coords, {
        radius: 6.5,
        fillColor: color,
        color: '#0f2336',
        weight: 1.75,
        opacity: 1,
        fillOpacity: 0.92
      }).addTo(tripLayer);

      marker.bindTooltip(
        `<strong>${trip.title}</strong><br>Day ${dayObj.day} • ${trip.startDate}`,
        { direction: 'top' }
      );
      marker.on('click', () => openTripDayModal(trip, dayObj));
    });

    tripLayer.addTo(map);
    overlayLayers[trip.title] = tripLayer;

    if (legendEl && days.length > 0) {
      const item = document.createElement('span');
      item.className = 'map-legend-item';
      item.innerHTML = `<span class="map-legend-swatch" style="background:${color}"></span><span>${trip.title}</span>`;
      legendEl.appendChild(item);
    }
  });
}

// 3. Render Geotagged Photo Markers from js/voyage-points.js
if (typeof voyagePoints !== 'undefined' && Array.isArray(voyagePoints)) {
  voyagePoints.forEach((point) => {
    if (!Array.isArray(point.coords) || point.coords.length !== 2) return;
    allBounds.push(point.coords);

    const marker = L.circleMarker(point.coords, {
      radius: 7.5,
      fillColor: '#0f2336',
      color: '#f8fafc',
      weight: 2.25,
      opacity: 1,
      fillOpacity: 0.95
    }).addTo(photoLayer);

    marker.bindTooltip(`<strong>${point.year}</strong><br>${point.filename}`, {
      direction: 'top'
    });
    marker.on('click', () => openPhotoModal(point));
  });
}

L.control.layers(baseLayers, overlayLayers, { collapsed: true }).addTo(map);

if (allBounds.length > 0) {
  map.fitBounds(allBounds, { padding: [24, 24], maxZoom: 11 });
}
requestAnimationFrame(() => map.invalidateSize());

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