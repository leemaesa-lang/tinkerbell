#!/usr/bin/env python3
"""Build versioned, per-province browser assets from the reviewed admdongkor GeoJSON.

Source file: https://github.com/vuski/admdongkor/blob/master/ver20261001/HangJeongDong_ver20261001.geojson
The source is not committed; pass it with --source. Outputs contain only code, bbox, and geometry.
"""
from __future__ import annotations

import argparse
import gzip
import json
import re
from collections import defaultdict
from pathlib import Path
from typing import Any, Iterator

SOURCE_URL = "https://github.com/vuski/admdongkor/blob/master/ver20261001/HangJeongDong_ver20261001.geojson"
SOURCE_LICENSE_URL = "https://github.com/vuski/admdongkor/blob/master/LICENSE-DATA"
ATTRIBUTION = (
    "본 데이터는 통계청 통계지리정보서비스(SGIS, https://sgis.kostat.go.kr)에서 "
    "공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor, "
    "https://github.com/vuski/admdongkor), CC BY 4.0으로 배포됩니다."
)


def positions(value: Any) -> Iterator[tuple[float, float]]:
    if not isinstance(value, list):
        return
    if len(value) >= 2 and isinstance(value[0], (int, float)) and isinstance(value[1], (int, float)):
        yield float(value[0]), float(value[1])
        return
    for item in value:
        yield from positions(item)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path, help="Reviewed source GeoJSON file")
    parser.add_argument(
        "--regions", type=Path, default=Path("packages/region-picker/src/admin-regions.ts"),
        help="Canonical 10-digit region-code source",
    )
    parser.add_argument(
        "--output", type=Path,
        default=Path("consumer/client/public/geo/admin-dong/20261001"),
        help="Versioned public output directory",
    )
    args = parser.parse_args()

    region_text = args.regions.read_text(encoding="utf-8")
    canonical_codes = set(re.findall(r'\{"code":"(\d{10})"', region_text))
    if not canonical_codes:
        raise SystemExit(f"No canonical 10-digit region codes found in {args.regions}")

    source = json.loads(args.source.read_text(encoding="utf-8"))
    if source.get("type") != "FeatureCollection" or not isinstance(source.get("features"), list):
        raise SystemExit("Source must be a GeoJSON FeatureCollection")

    groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    seen_codes: set[str] = set()
    region_names: dict[str, str] = {}
    for feature in source["features"]:
        properties = feature.get("properties") or {}
        code = properties.get("adm_cd2")
        sido = properties.get("sido")
        sido_name = properties.get("sidonm")
        geometry = feature.get("geometry")
        if not isinstance(code, str) or not re.fullmatch(r"\d{10}", code):
            raise SystemExit(f"Invalid 10-digit adm_cd2 value: {code!r}")
        if code in seen_codes:
            raise SystemExit(f"Duplicate boundary code: {code}")
        seen_codes.add(code)
        if code not in canonical_codes:
            raise SystemExit(f"Boundary code is absent from canonical region list: {code}")
        if not isinstance(sido, str) or not re.fullmatch(r"\d{2}", sido) or not isinstance(sido_name, str):
            raise SystemExit(f"Invalid province metadata for boundary code {code}")
        if not isinstance(geometry, dict) or geometry.get("type") not in ("Polygon", "MultiPolygon"):
            raise SystemExit(f"Invalid polygon geometry for boundary code {code}")
        points = list(positions(geometry.get("coordinates")))
        if not points:
            raise SystemExit(f"Empty polygon coordinates for boundary code {code}")
        longitudes = [point[0] for point in points]
        latitudes = [point[1] for point in points]
        bbox = [min(longitudes), min(latitudes), max(longitudes), max(latitudes)]
        if not (124 <= bbox[0] <= bbox[2] <= 132 and 32 <= bbox[1] <= bbox[3] <= 40):
            raise SystemExit(f"Coordinates are not plausible Korean WGS84 values for boundary code {code}: {bbox}")
        groups[sido].append({
            "type": "Feature",
            "id": code,
            "bbox": bbox,
            "properties": {"code": code},
            "geometry": geometry,
        })
        region_names[sido] = sido_name

    if not seen_codes:
        raise SystemExit("No administrative-dong polygons found")

    args.output.mkdir(parents=True, exist_ok=True)
    province_entries: list[dict[str, Any]] = []
    total_bytes = 0
    for sido, features in sorted(groups.items()):
        features.sort(key=lambda item: item["properties"]["code"])
        province_points = [feature["bbox"] for feature in features]
        province_bbox = [
            min(box[0] for box in province_points),
            min(box[1] for box in province_points),
            max(box[2] for box in province_points),
            max(box[3] for box in province_points),
        ]
        collection = {"type": "FeatureCollection", "features": features}
        encoded = json.dumps(collection, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        filename = f"{sido}.geojson.gz"
        output_path = args.output / filename
        output_path.write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))
        total_bytes += output_path.stat().st_size
        province_entries.append({
            "code": sido,
            "name": region_names[sido],
            "file": filename,
            "bbox": province_bbox,
            "featureCount": len(features),
        })

    uncovered_codes = sorted(canonical_codes - seen_codes)
    manifest = {
        "version": "20261001",
        "coordinateSystem": "EPSG:4326",
        "polygonFeatureCount": len(seen_codes),
        "canonicalRegionCodeCount": len(canonical_codes),
        "canonicalCodesWithoutGeometry": len(uncovered_codes),
        "source": SOURCE_URL,
        "sourceLicense": SOURCE_LICENSE_URL,
        "license": "CC BY 4.0 with upstream KOGL Type 1 attribution retained",
        "attribution": ATTRIBUTION,
        "provinces": province_entries,
    }
    (args.output / "index.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (args.output / "NOTICE.txt").write_text(
        f"{ATTRIBUTION}\n\n데이터 이용 조건: {SOURCE_LICENSE_URL}\n", encoding="utf-8"
    )
    print(
        f"Built {len(seen_codes)} polygons across {len(province_entries)} files; "
        f"{len(uncovered_codes)} canonical codes have no polygon geometry; "
        f"compressed geometry total: {total_bytes:,} bytes; output: {args.output}"
    )


if __name__ == "__main__":
    main()
