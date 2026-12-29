import csv
import os
import sys
from pathlib import Path
from PIL import Image, ExifTags

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".heic"}


def dms_to_decimal(dms, ref):
    """Convert EXIF GPS degrees/minutes/seconds to decimal degrees."""
    try:
        degrees = float(dms[0])
        minutes = float(dms[1]) / 60.0
        seconds = float(dms[2]) / 3600.0
        decimal = degrees + minutes + seconds
        if ref in ("S", "W"):
            decimal = -decimal
        return round(decimal, 6)
    except Exception:
        return None


def clean_value(value):
    """Convert bytes, tuples, and rationals into clean CSV-friendly strings."""
    if isinstance(value, bytes):
        try:
            return value.decode("utf-8", errors="ignore").strip("\x00 ")
        except Exception:
            return str(value)
    if isinstance(value, (list, tuple)):
        return ", ".join(clean_value(v) for v in value)
    return str(value).strip()


def extract_metadata(image_path: Path, root_dir: Path) -> dict:
    """Extract basic file info plus all available EXIF and GPS metadata."""
    row = {
        "filename": image_path.name,
        "relative_path": str(image_path.relative_to(root_dir)),
        "file_size_bytes": image_path.stat().st_size,
    }

    try:
        with Image.open(image_path) as img:
            row["format"] = img.format
            row["width"] = img.width
            row["height"] = img.height
            row["mode"] = img.mode

            exif_data = img.getexif()
            if not exif_data:
                return row

            for tag_id, value in exif_data.items():
                tag_name = ExifTags.TAGS.get(tag_id, f"Tag_{tag_id}")

                if tag_name == "GPSInfo":
                    # Decode nested GPS IFD
                    try:
                        gps_ifd = exif_data.get_ifd(tag_id)
                        gps_parsed = {
                            ExifTags.GPSTAGS.get(k, f"GPS_{k}"): v
                            for k, v in gps_ifd.items()
                        }
                        for g_key, g_val in gps_parsed.items():
                            row[f"GPS_{g_key}"] = clean_value(g_val)

                        if "GPSLatitude" in gps_parsed and "GPSLongitude" in gps_parsed:
                            row["GPS_Latitude_Decimal"] = dms_to_decimal(
                                gps_parsed["GPSLatitude"],
                                gps_parsed.get("GPSLatitudeRef", "N"),
                            )
                            row["GPS_Longitude_Decimal"] = dms_to_decimal(
                                gps_parsed["GPSLongitude"],
                                gps_parsed.get("GPSLongitudeRef", "W"),
                            )
                    except Exception:
                        row["GPSInfo"] = clean_value(value)
                else:
                    row[tag_name] = clean_value(value)

    except Exception as e:
        row["error"] = str(e)

    return row


def main():
    if len(sys.argv) > 1:
        target_dir = Path(sys.argv[1]).expanduser().resolve()
    else:
        target_dir = Path.cwd()

    if not target_dir.is_dir():
        print(f"Error: '{target_dir}' is not a valid directory.")
        sys.exit(1)

    image_files = [
        p for p in target_dir.rglob("*")
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    ]

    if not image_files:
        print(f"No supported images found in '{target_dir}'.")
        return

    print(f"Found {len(image_files)} images. Extracting metadata...")
    rows = [extract_metadata(p, target_dir) for p in sorted(image_files)]

    # Collect all unique column names across all images, keeping key fields first
    priority_cols = [
        "filename",
        "relative_path",
        "format",
        "width",
        "height",
        "file_size_bytes",
        "DateTimeOriginal",
        "DateTime",
        "GPS_Latitude_Decimal",
        "GPS_Longitude_Decimal",
    ]
    all_keys = {k for r in rows for k in r.keys()}
    ordered_cols = [c for c in priority_cols if c in all_keys]
    remaining_cols = sorted(all_keys - set(ordered_cols))
    fieldnames = ordered_cols + remaining_cols

    output_csv = target_dir / "image_metadata.csv"
    with open(output_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Done! Saved {len(rows)} rows and {len(fieldnames)} columns to:\n  {output_csv}")


if __name__ == "__main__":
    main()