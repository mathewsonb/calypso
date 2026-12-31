# Calypso - Classic Northwestern Sailing Yacht
Holds code and resources for the Calypso profile website.

Repository Directory Structure
```
calypso/
├── index.html              # Main single-page storyboard
├── css/
│   └── styles.css          # Nautical typography, colors, and animations
├── js/
│   ├── app.js              # Main JS executable, consolidates and orchestrates all scripts
│   ├── voyage-trips.js     # Map markers, trip modal slideshows, and scroll triggers
│   └── walkaround.js       # Facilitates boat slideshows and walkaround video render
├── assets/
│   ├── hero/               # High-res hero image of Calypso under sail
│   ├── trips/              # Contains photos and logs for all trips
│   ├── maintenance/        # Bottom paint, engine room, shaft, brightwork photos
│   ├── walkaround/         # Contains images and video for the walkaround presentation
│   └── docs/               # PDFs (2025_Survey.pdf, Maintenance_Log.pdf, Specs_Sheet.pdf)
```

*Interactive web presentation for S/V Calypso (1988 Hans Christian 43, 46' LOA), built with static HTML, CSS, Leaflet, and vanilla JavaScript for local testing via VS Code Live Server and static hosting.*

## Architecture & Data Structure

`index.html`: 
Single-page layout covering the hero, vessel narrative and specifications, interactive PNW voyage map, buyer walkaround viewer, maintenance gallery, survey/documents, and inquiry form. Loads `js/voyage-trips.js`, `js/walkaround-data.js`, and `js/app.js` (with the legacy `voyage-points.js` reference removed).

`js/voyage-trips.js`: 
Single source of truth for map waypoints (`voyageTrips`), combining the 23 logged voyages with manually integrated photo/haul-out waypoints (such as `tripId` 24–27). Each day entry stores `coords`, `img`, `placeholder`, and optional `photoFilename`, `photoYear`, or `notes`.

`js/app.js`:
Renders per-trip Leaflet `L.layerGroup()` overlays with distinct colors and seamarks (`OpenSeaMap`) alongside `Esri World Topo` and `OpenStreetMap` base layers.

Guards modal image loads with a request-ID counter (`modalRequestId`) and stops marker click propagation (`L.DomEvent.stopPropagation`) to avoid overlapping opens or stale image swaps.

Automatically falls back to a text-only waypoint detail summary (`.waypoint-details`) when a day has no photo (`placeholder !== false` or missing `img`) or when an image fails to load (`onerror`).

Handles `null` metadata fields (`crewCount`, `engineHoursStart`, `engineHoursEnd`) safely.
`css/styles.css`: Uses aspect-ratio-aware, viewport-constrained framing for `#voyage-modal` (`.slideshow-stage` and `.is-tall-scroll` for tall portrait shots), plus styling for `.waypoint-details` and the walkaround slideshow.

## Waypoint Photo & Fallback Conventions

Waypoints with photos: 
Set `img` to the asset path (e.g., `assets/trips/photo-dumps/<filename>`) and `placeholder: false` (optionally adding `photoFilename` and `photoYear`).

Text-only waypoints: 
Set `placeholder: true` or omit `img`; optional `notes` appear in the modal detail list.
Missing files: If a referenced image returns an error at runtime, the modal hides the broken stage and displays the descriptive log fields.

## Local Testing

1. Open the project folder in VS Code.
2. Launch Live Server on `index.html`.
3. Verify the `#voyages` map layers, click both photographed and placeholder/text-only waypoints to confirm modal framing and fallback behavior, and test the `#walkaround` and `#pedigree` filters.
4. Confirm the `#inquire` form submits cleanly to the configured Web3Forms endpoint.
