// 1. Initialize Interactive Leaflet Map
const map = L.map('pnw-map', { scrollWheelZoom: false }).setView([49.5, -124.5], 6);

// Base Map Options (No API key required)
const esriTopo = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
  { attribution: 'Tiles &copy; Esri' }
);

const openStreetMap = L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  { attribution: '&copy; OpenStreetMap contributors' }
);

// Nautical Seamarks Overlay
const seamarks = L.tileLayer(
  'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png',
  { attribution: '&copy; OpenSeaMap' }
);

// Default active layers on page load
esriTopo.addTo(map);
seamarks.addTo(map);

// Layer switcher control in the top-right corner of the map
L.control.layers(
  {
    'Esri World Topo': esriTopo,
    'OpenStreetMap': openStreetMap
  },
  {
    'Nautical Seamarks (OpenSeaMap)': seamarks
  }
).addTo(map);

// 2. Photo Modal Elements (reusing your existing HTML modal)
const modal = document.getElementById('voyage-modal');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const slideImg = document.getElementById('slide-image');
const slideCaption = document.getElementById('slide-caption');
const prevBtn = document.getElementById('prev-slide');
const nextBtn = document.getElementById('next-slide');
const closeBtn = document.getElementById('close-modal');

// Hide slideshow arrows since each marker opens its single photo
if (prevBtn) prevBtn.style.display = 'none';
if (nextBtn) nextBtn.style.display = 'none';

function openPhotoModal(point) {
  if (!modal) return;
  modalTitle.textContent = `Voyage Photo (${point.year})`;
  modalDesc.textContent = `${point.coords[0].toFixed(4)}°, ${point.coords[1].toFixed(4)}°`;
  slideImg.src = point.img;
  slideImg.alt = `${point.filename} (${point.year})`;
  slideCaption.textContent = point.filename;
  modal.classList.remove('hidden');
}

function closeModal() {
  if (!modal) return;
  modal.classList.add('hidden');
  slideImg.src = '';
}

if (closeBtn) closeBtn.addEventListener('click', closeModal);
if (modal) {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

// 3. Render Markers from js/voyage-points.js
if (typeof voyagePoints !== 'undefined' && Array.isArray(voyagePoints) && voyagePoints.length > 0) {
  const bounds = [];

  voyagePoints.forEach((point) => {
    if (!point.coords || point.coords.length !== 2) return;
    bounds.push(point.coords);

    const marker = L.circleMarker(point.coords, {
      radius: 7,
      fillColor: '#0f2336',
      color: '#c59b47',
      weight: 2,
      opacity: 1,
      fillOpacity: 0.9
    }).addTo(map);

    marker.bindTooltip(`<strong>${point.year}</strong><br>Click to view photo`, {
      direction: 'top'
    });
    marker.on('click', () => openPhotoModal(point));
  });

  if (bounds.length > 0) {
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 11 });
  }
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