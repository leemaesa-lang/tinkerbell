import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { adminRegions, findAdminRegionByCode } from "@tinkerbell/region-picker";
import { describe, expect, it } from "vitest";
import { findAdministrativeDongCode, pointInAdministrativeFeature } from "./admin-dong-location";

type TestFeature = Parameters<typeof pointInAdministrativeFeature>[1];
type TestCollection = Parameters<typeof findAdministrativeDongCode>[1][number];

function feature(code: string, geometry: TestFeature["geometry"], bbox: [number, number, number, number]): TestFeature {
  return { type: "Feature", id: code, properties: { code }, bbox, geometry };
}

function collection(features: TestFeature[]): TestCollection {
  return { type: "FeatureCollection", features } as TestCollection;
}

const box = feature(adminRegions[0].code, {
  type: "Polygon",
  coordinates: [[[126, 36], [128, 36], [128, 38], [126, 38], [126, 36]]],
}, [126, 36, 128, 38]);

describe("automatic administrative-dong location", () => {
  it("matches a point to a canonical polygon without using a radius", () => {
    const code = findAdministrativeDongCode({ latitude: 37, longitude: 127 }, [collection([box])]);
    expect(code).toBe(adminRegions[0].code);
    expect(findAdminRegionByCode(code ?? "")).toBeTruthy();
  });

  it("does not map points outside the polygon, outside Korea, or inside a polygon hole", () => {
    expect(findAdministrativeDongCode({ latitude: 38.5, longitude: 127 }, [collection([box])])).toBeNull();
    expect(findAdministrativeDongCode({ latitude: 37, longitude: 140 }, [collection([box])])).toBeNull();

    const withHole = feature(adminRegions[0].code, {
      type: "Polygon",
      coordinates: [
        [[126, 36], [128, 36], [128, 38], [126, 38], [126, 36]],
        [[126.5, 36.5], [127.5, 36.5], [127.5, 37.5], [126.5, 37.5], [126.5, 36.5]],
      ],
    }, [126, 36, 128, 38]);
    expect(findAdministrativeDongCode({ latitude: 37, longitude: 127 }, [collection([withHole])])).toBeNull();
  });

  it("matches valid regions represented by a multipolygon", () => {
    const islands = feature(adminRegions[1].code, {
      type: "MultiPolygon",
      coordinates: [
        [[[125, 35], [126, 35], [126, 36], [125, 36], [125, 35]]],
        [[[127, 35], [128, 35], [128, 36], [127, 36], [127, 35]]],
      ],
    }, [125, 35, 128, 36]);
    expect(findAdministrativeDongCode({ latitude: 35.5, longitude: 127.5 }, [collection([islands])])).toBe(adminRegions[1].code);
  });

  it("resolves a real Seoul location against the bundled WGS84 2026 boundary asset", () => {
    const indexUrl = new URL("../../public/geo/admin-dong/20261001/index.json", import.meta.url);
    const index = JSON.parse(readFileSync(indexUrl, "utf8")) as {
      version: string;
      coordinateSystem: string;
      polygonFeatureCount: number;
      provinces: Array<{ code: string; file: string; featureCount: number }>;
    };
    const seoul = index.provinces.find((province) => province.code === "11");
    expect(index.version).toBe("20261001");
    expect(index.coordinateSystem).toBe("EPSG:4326");
    expect(index.polygonFeatureCount).toBe(3_559);
    expect(seoul).toBeTruthy();

    const boundaryUrl = new URL(`../../public/geo/admin-dong/20261001/${seoul!.file}`, import.meta.url);
    const boundaries = JSON.parse(gunzipSync(readFileSync(boundaryUrl)).toString("utf8")) as TestCollection;
    expect(boundaries.features).toHaveLength(seoul!.featureCount);
    const code = findAdministrativeDongCode({ latitude: 37.5665, longitude: 126.978 }, [boundaries]);
    expect(code).toMatch(/^\d{10}$/);
    expect(findAdminRegionByCode(code ?? "")).toBeTruthy();
  });
});
