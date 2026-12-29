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