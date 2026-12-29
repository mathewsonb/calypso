import csv
import json
import re
from pathlib import Path

CSV_PATH = Path("assets/trips/photo-dumps/image_metadata.csv")
OUTPUT_JS = Path("js/voyage-points.js")
IMAGE_BASE = "assets/trips/photo-dumps"


def extract_year(date_str: str) -> str:
    if not date_str:
        return "Unknown"
    match = re.search(r"\b(19|20)\d{2}\b", str(date_str))
    return match.group(0) if match else "Unknown"


def main():
    if not CSV_PATH.is_file():
        print(f"Could not find {CSV_PATH}")
        return

    points = []
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            lat_raw = (row.get("GPS_Latitude_Decimal") or "").strip()
            lon_raw = (row.get("GPS_Longitude_Decimal") or "").strip()
            filename = (row.get("filename") or "").strip()

            if not (lat_raw and lon_raw and filename):
                continue

            try:
                lat = float(lat_raw)
                lon = float(lon_raw)
            except ValueError:
                continue

            year = extract_year(row.get("DateTime", ""))

            points.append({
                "filename": filename,
                "img": f"{IMAGE_BASE}/{filename}",
                "year": year,
                "coords": [lat, lon],
            })

    OUTPUT_JS.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_JS, "w", encoding="utf-8") as f:
        f.write("// Generated from image_metadata.csv (one-time export)\n")
        f.write(f"const voyagePoints = {json.dumps(points, indent=2)};\n")

    print(f"Wrote {len(points)} geotagged points to {OUTPUT_JS}")


if __name__ == "__main__":
    main()