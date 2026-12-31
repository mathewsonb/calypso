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

esriTopo.addTo(map);
seamarks.addTo(map);

const baseLayers = {
  'Esri World Topo': esriTopo,
  'OpenStreetMap': openStreetMap
};

const overlayLayers = {
  'Nautical Seamarks (OpenSeaMap)': seamarks
};

// 2. Modal Elements & Photo / Text-Only Waypoint Helpers
const modal = document.getElementById('voyage-modal');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const slideImg = document.getElementById('slide-image');
const slideCaption = document.getElementById('slide-caption');
const prevBtn = document.getElementById('prev-slide');
const nextBtn = document.getElementById('next-slide');
const closeBtn = document.getElementById('close-modal');
const modalContentEl = modal?.querySelector('.modal-content');
const stageEl = modal?.querySelector('.slideshow-stage');

let placeholderEl = stageEl?.querySelector('.modal-placeholder');
if (stageEl && !placeholderEl) {
  placeholderEl = document.createElement('div');
  placeholderEl.className = 'modal-placeholder hidden';
  stageEl.appendChild(placeholderEl);
}

let detailsEl = modalContentEl?.querySelector('.waypoint-details');
if (modalContentEl && !detailsEl) {
  detailsEl = document.createElement('dl');
  detailsEl.className = 'waypoint-details hidden';
  slideCaption?.insertAdjacentElement('beforebegin', detailsEl);
}

if (prevBtn) prevBtn.style.display = 'none';
if (nextBtn) nextBtn.style.display = 'none';

let modalRequestId = 0;

function buildWaypointDetails(trip, dayObj) {
  const rows = [];
  if (trip.departure) rows.push(['Departure', trip.departure]);
  if (trip.destination) rows.push(['Destination', trip.destination]);
  if (trip.startDate) rows.push(['Start Date', trip.startDate]);
  if (trip.crewCount != null) rows.push(['Crew', String(trip.crewCount)]);
  if (Array.isArray(dayObj.coords) && dayObj.coords.length === 2) {
    rows.push(['Coordinates', `${dayObj.coords[0].toFixed(4)}°, ${dayObj.coords[1].toFixed(4)}°`]);
  }
  if (trip.engineHoursEnd != null) {
    rows.push(['Engine Hours', `${trip.engineHoursStart ?? '?'}–${trip.engineHoursEnd}`]);
  } else if (trip.engineHoursStart != null) {
    rows.push(['Engine Hours', String(trip.engineHoursStart)]);
  }
  if (dayObj.notes) rows.push(['Log Notes', dayObj.notes]);
  return rows;
}

function renderWaypointDetails(trip, dayObj) {
  if (!detailsEl) return;
  const rows = buildWaypointDetails(trip, dayObj);
  detailsEl.innerHTML = rows
    .map(([label, value]) => `<div class="waypoint-row"><dt>${label}</dt><dd>${value}</dd></div>`)
    .join('');
}

function showTextOnlyWaypoint(trip, dayObj, noteText) {
  modalRequestId += 1;
  stageEl?.classList.add('hidden');
  stageEl?.classList.remove('is-tall-scroll');
  placeholderEl?.classList.add('hidden');

  if (slideImg) {
    slideImg.onload = null;
    slideImg.onerror = null;
    slideImg.src = '';
    slideImg.classList.add('hidden');
  }

  renderWaypointDetails(trip, dayObj);
  detailsEl?.classList.remove('hidden');

  if (slideCaption) {
    slideCaption.textContent = noteText || 'Log entry only — no photo attached for this waypoint.';
  }
}

function openTripDayModal(trip, dayObj) {
  if (!modal) return;

  const metaParts = [];
  if (trip.startDate) metaParts.push(trip.startDate);
  if (trip.crewCount != null) metaParts.push(`Crew: ${trip.crewCount}`);
  if (Array.isArray(dayObj.coords) && dayObj.coords.length === 2) {
    metaParts.push(`${dayObj.coords[0].toFixed(4)}°, ${dayObj.coords[1].toFixed(4)}°`);
  }
  if (trip.engineHoursEnd != null) {
    metaParts.push(`Engine hrs: ${trip.engineHoursStart ?? '?'}–${trip.engineHoursEnd}`);
  } else if (trip.engineHoursStart != null) {
    metaParts.push(`Engine hrs: ${trip.engineHoursStart}`);
  }

  modalTitle.textContent = trip.photoWaypoint
    ? `${trip.title} (Photo Waypoint)`
    : `${trip.title} — Day ${dayObj.day}`;
  modalDesc.textContent = metaParts.join(' • ');

  const hasImage = Boolean(dayObj.img) && dayObj.placeholder !== true;
  if (!hasImage) {
    showTextOnlyWaypoint(trip, dayObj, 'Log entry only — no photo attached for this waypoint.');
    modal.classList.remove('hidden');
    return;
  }

  detailsEl?.classList.add('hidden');
  stageEl?.classList.remove('hidden');
  placeholderEl?.classList.add('hidden');

  const reqId = ++modalRequestId;
  if (slideImg) {
    slideImg.classList.remove('hidden');
    slideImg.alt = `${trip.title} Day ${dayObj.day}`;
    slideImg.onload = null;
    slideImg.onerror = null;

    slideImg.onload = () => {
      if (reqId !== modalRequestId) return;
      placeholderEl?.classList.add('hidden');
      slideImg.classList.remove('hidden');

      const ratio = slideImg.naturalWidth
        ? slideImg.naturalHeight / slideImg.naturalWidth
        : 1;
      stageEl?.classList.toggle('is-tall-scroll', ratio > 1.75);

      if (slideCaption) {
        const yearNote = dayObj.photoYear ? ` (${dayObj.photoYear})` : '';
        slideCaption.textContent = dayObj.photoFilename
          ? `${dayObj.photoFilename}${yearNote}`
          : dayObj.img;
      }
    };

    slideImg.onerror = () => {
      if (reqId !== modalRequestId) return;
      console.warn('[Calypso Map] Photo missing, falling back to text-only:', dayObj.img);
      showTextOnlyWaypoint(trip, dayObj, 'Photo file not found — showing waypoint log details.');
    };

    slideImg.src = dayObj.img;
  }

  modal.classList.remove('hidden');
}

function closeModal() {
  if (!modal) return;
  modal.classList.add('hidden');
  modalRequestId += 1;
  stageEl?.classList.remove('hidden', 'is-tall-scroll');
  detailsEl?.classList.add('hidden');
  placeholderEl?.classList.add('hidden');
  if (slideImg) {
    slideImg.onload = null;
    slideImg.onerror = null;
    slideImg.src = '';
    slideImg.classList.remove('hidden');
  }
}

closeBtn?.addEventListener('click', closeModal);
modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
    closeModal();
  }
});

// 3. Generate visually distinct colors per trip (no connector lines)
function getTripColor(index, total) {
  const hue = Math.round((index * 137.508) % 360);
  const sat = index % 2 === 0 ? 68 : 58;
  const light = total > 12 && index % 3 === 0 ? 38 : 48;
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

function uniqueLayerLabel(baseLabel, layersObj) {
  if (!Object.prototype.hasOwnProperty.call(layersObj, baseLabel)) return baseLabel;
  let n = 2;
  while (Object.prototype.hasOwnProperty.call(layersObj, `${baseLabel} (${n})`)) {
    n += 1;
  }
  return `${baseLabel} (${n})`;
}

const allBounds = [];

if (typeof voyageTrips !== 'undefined' && Array.isArray(voyageTrips)) {
  voyageTrips.forEach((trip, idx) => {
    const color = getTripColor(idx, voyageTrips.length);
    const tripLayer = L.layerGroup();
    const days = Array.isArray(trip.days) ? trip.days : [];

    days.forEach((dayObj) => {
      if (!Array.isArray(dayObj.coords) || dayObj.coords.length !== 2) return;
      allBounds.push(dayObj.coords);

      const isPhoto = dayObj.placeholder === false || Boolean(trip.photoWaypoint);
      const marker = L.circleMarker(dayObj.coords, {
        radius: isPhoto ? 7.5 : 6.5,
        fillColor: isPhoto ? '#0f2336' : color,
        color: isPhoto ? '#f8fafc' : '#0f2336',
        weight: isPhoto ? 2.25 : 1.75,
        opacity: 1,
        fillOpacity: 0.94
      }).addTo(tripLayer);

      const tooltipText = trip.photoWaypoint
        ? `<strong>${trip.title}</strong><br>${dayObj.photoFilename || 'Photo Waypoint'}`
        : `<strong>${trip.title}</strong><br>Day ${dayObj.day} • ${trip.startDate}`;

      marker.bindTooltip(tooltipText, { direction: 'top' });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        openTripDayModal(trip, dayObj);
      });
    });

    tripLayer.addTo(map);
    const label = uniqueLayerLabel(trip.title || `Trip ${idx + 1}`, overlayLayers);
    overlayLayers[label] = tripLayer;
  });
}

L.control.layers(baseLayers, overlayLayers, { collapsed: true }).addTo(map);

if (allBounds.length > 0) {
  map.fitBounds(allBounds, { padding: [24, 24], maxZoom: 11 });
}
requestAnimationFrame(() => map.invalidateSize());

// 5. Maintenance Gallery Category Filter (scoped to #pedigree)
const filterBtns = document.querySelectorAll('#pedigree .tab-btn');
const galleryItems = document.querySelectorAll('#maintenance-gallery .gallery-item');

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;

    galleryItems.forEach((item) => {
      item.style.display = (filter === 'all' || item.dataset.category === filter) ? 'block' : 'none';
    });
  });
});

// 6. Inline Web3Forms Submission Handler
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

// 7. Buyer Walkaround Slideshow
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