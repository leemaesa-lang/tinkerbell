import { findAdminRegionByCode } from "@tinkerbell/region-picker";

export type Wgs84Point = { latitude: number; longitude: number };

const BOUNDARY_VERSION = "20261001";
const KOREA_BOUNDS = { minLon: 124, minLat: 32, maxLon: 132, maxLat: 40 };

type Bbox = [number, number, number, number];
type AdminBoundaryFeature = {
  type: "Feature";
  id?: string;
  bbox?: Bbox;
  properties?: { code?: string };
  geometry?: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
};
type AdminBoundaryCollection = {
  type: "FeatureCollection";
  features: AdminBoundaryFeature[];
};
type ProvinceBoundary = {
  code: string;
  name: string;
  file: string;
  bbox: Bbox;
  featureCount: number;
};
type BoundaryIndex = {
  version: string;
  coordinateSystem: string;
  provinces: ProvinceBoundary[];
};

let boundaryIndexPromise: Promise<BoundaryIndex> | undefined;
const provinceBoundaryPromises = new Map<string, Promise<AdminBoundaryCollection>>();
const administrativeDongCenterPromises = new Map<string, Promise<Wgs84Point | null>>();

function assetUrl(file: string): string {
  const base = new URL(import.meta.env.BASE_URL, window.location.href);
  return new URL(`geo/admin-dong/${BOUNDARY_VERSION}/${file}`, base).toString();
}

function isBbox(value: unknown): value is Bbox {
  return Array.isArray(value) && value.length === 4 && value.every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate));
}

function pointInsideBbox(point: Wgs84Point, bbox: Bbox): boolean {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  return point.longitude >= minLon && point.longitude <= maxLon
    && point.latitude >= minLat && point.latitude <= maxLat;
}

function readBoundaryIndex(): Promise<BoundaryIndex> {
  if (!boundaryIndexPromise) {
    boundaryIndexPromise = fetch(assetUrl("index.json"), { cache: "force-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Administrative boundary index could not be loaded");
        const value: unknown = await response.json();
        if (!value || typeof value !== "object") throw new Error("Invalid administrative boundary index");
        const index = value as Partial<BoundaryIndex>;
        if (index.version !== BOUNDARY_VERSION || index.coordinateSystem !== "EPSG:4326" || !Array.isArray(index.provinces)) {
          throw new Error("Unsupported administrative boundary index");
        }
        const provinces = index.provinces.filter((province): province is ProvinceBoundary => Boolean(
          province
          && typeof province.code === "string"
          && /^\d{2}$/.test(province.code)
          && typeof province.file === "string"
          && /^\d{2}\.geojson\.gz$/.test(province.file)
          && typeof province.name === "string"
          && isBbox(province.bbox)
          && typeof province.featureCount === "number"
          && Number.isInteger(province.featureCount)
          && province.featureCount > 0
        ));
        if (provinces.length === 0) throw new Error("No administrative boundary provinces are available");
        return { version: index.version, coordinateSystem: index.coordinateSystem, provinces };
      })
      .catch((error) => {
        boundaryIndexPromise = undefined;
        throw error;
      });
  }
  return boundaryIndexPromise;
}

async function loadProvinceBoundaries(province: ProvinceBoundary): Promise<AdminBoundaryCollection> {
  const cached = provinceBoundaryPromises.get(province.code);
  if (cached) return cached;

  const pending = fetch(assetUrl(province.file), { cache: "force-cache" }).then(async (response) => {
    if (!response.ok || !response.body) throw new Error(`Administrative boundary ${province.code} could not be loaded`);
    if (typeof DecompressionStream === "undefined") throw new Error("Gzip decompression is unavailable");
    const decompressed = response.body.pipeThrough(new DecompressionStream("gzip"));
    const value: unknown = await new Response(decompressed).json();
    if (!value || typeof value !== "object") throw new Error(`Invalid administrative boundary ${province.code}`);
    const collection = value as Partial<AdminBoundaryCollection>;
    if (collection.type !== "FeatureCollection" || !Array.isArray(collection.features) || collection.features.length !== province.featureCount) {
      throw new Error(`Incomplete administrative boundary ${province.code}`);
    }
    return collection as AdminBoundaryCollection;
  }).catch((error) => {
    provinceBoundaryPromises.delete(province.code);
    throw error;
  });

  provinceBoundaryPromises.set(province.code, pending);
  return pending;
}

/**
 * Returns a local proximity anchor for a registered administrative dong.
 * The current GPS position stays in the browser; this is an approximation because
 * Consumer coupon records do not contain exact store coordinates.
 */
export function getAdministrativeDongCenter(code: string): Promise<Wgs84Point | null> {
  const normalized = code.trim();
  if (!/^\d{10}$/.test(normalized)) return Promise.resolve(null);
  const cached = administrativeDongCenterPromises.get(normalized);
  if (cached) return cached;

  const pending = (async (): Promise<Wgs84Point | null> => {
    const index = await readBoundaryIndex();
    const province = index.provinces.find((entry) => entry.code === normalized.slice(0, 2));
    if (!province) return null;
    const collection = await loadProvinceBoundaries(province);
    const feature = collection.features.find((entry) => (entry.properties?.code ?? entry.id) === normalized);
    if (!feature || !isBbox(feature.bbox)) return null;
    const [minLongitude, minLatitude, maxLongitude, maxLatitude] = feature.bbox;
    return {
      latitude: (minLatitude + maxLatitude) / 2,
      longitude: (minLongitude + maxLongitude) / 2,
    };
  })().catch(() => null);

  administrativeDongCenterPromises.set(normalized, pending);
  return pending;
}

function isPointOnSegment(point: readonly [number, number], start: readonly [number, number], end: readonly [number, number]): boolean {
  const [x, y] = point;
  const [x1, y1] = start;
  const [x2, y2] = end;
  const cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
  if (Math.abs(cross) > 1e-10) return false;
  return x >= Math.min(x1, x2) - 1e-10 && x <= Math.max(x1, x2) + 1e-10
    && y >= Math.min(y1, y2) - 1e-10 && y <= Math.max(y1, y2) + 1e-10;
}

function pointInRing(point: readonly [number, number], ring: unknown): boolean {
  if (!Array.isArray(ring) || ring.length < 4) return false;
  let inside = false;
  for (let index = 0, previousIndex = ring.length - 1; index < ring.length; previousIndex = index, index += 1) {
    const current = ring[index];
    const previous = ring[previousIndex];
    if (!Array.isArray(current) || !Array.isArray(previous) || current.length < 2 || previous.length < 2) continue;
    const currentPoint: [number, number] = [Number(current[0]), Number(current[1])];
    const previousPoint: [number, number] = [Number(previous[0]), Number(previous[1])];
    if (![...currentPoint, ...previousPoint].every(Number.isFinite)) continue;
    if (isPointOnSegment(point, previousPoint, currentPoint)) return true;
    const crossesRay = (currentPoint[1] > point[1]) !== (previousPoint[1] > point[1]);
    if (crossesRay) {
      const crossingLongitude = ((previousPoint[0] - currentPoint[0]) * (point[1] - currentPoint[1]))
        / (previousPoint[1] - currentPoint[1]) + currentPoint[0];
      if (point[0] < crossingLongitude) inside = !inside;
    }
  }
  return inside;
}

function pointInPolygon(point: readonly [number, number], polygon: unknown): boolean {
  if (!Array.isArray(polygon) || !polygon.length || !pointInRing(point, polygon[0])) return false;
  return !polygon.slice(1).some((hole) => pointInRing(point, hole));
}

export function pointInAdministrativeFeature(point: Wgs84Point, feature: AdminBoundaryFeature): boolean {
  const geometry = feature.geometry;
  if (!geometry || !isBbox(feature.bbox) || !pointInsideBbox(point, feature.bbox)) return false;
  const coordinate: [number, number] = [point.longitude, point.latitude];
  if (geometry.type === "Polygon") return pointInPolygon(coordinate, geometry.coordinates);
  if (geometry.type === "MultiPolygon" && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates.some((polygon) => pointInPolygon(coordinate, polygon));
  }
  return false;
}

export function findAdministrativeDongCode(point: Wgs84Point, collections: readonly AdminBoundaryCollection[]): string | null {
  if (point.latitude < KOREA_BOUNDS.minLat || point.latitude > KOREA_BOUNDS.maxLat
    || point.longitude < KOREA_BOUNDS.minLon || point.longitude > KOREA_BOUNDS.maxLon) return null;

  const candidates = collections.flatMap((collection) => collection.features)
    .filter((feature) => {
      const code = feature.properties?.code ?? feature.id;
      return typeof code === "string" && /^\d{10}$/.test(code)
        && Boolean(findAdminRegionByCode(code))
        && pointInAdministrativeFeature(point, feature);
    })
    .map((feature) => feature.properties?.code ?? feature.id as string)
    .sort();
  return candidates[0] ?? null;
}

/**
 * Resolve a device position locally against the official-code polygons. Raw coordinates remain
 * in memory and are never included in an API request or persisted by this module.
 */
export async function resolveAdministrativeDongCode(point: Wgs84Point): Promise<string | null> {
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)
    || point.latitude < KOREA_BOUNDS.minLat || point.latitude > KOREA_BOUNDS.maxLat
    || point.longitude < KOREA_BOUNDS.minLon || point.longitude > KOREA_BOUNDS.maxLon) return null;

  const index = await readBoundaryIndex();
  const provinces = index.provinces.filter((province) => pointInsideBbox(point, province.bbox));
  if (provinces.length === 0) return null;
  const collections = await Promise.all(provinces.map(loadProvinceBoundaries));
  return findAdministrativeDongCode(point, collections);
}

/** One-shot device lookup; the browser/OS owns permission prompts and remembered grants. */
export function requestCurrentDevicePosition(): Promise<Wgs84Point | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) {
          resolve(null);
          return;
        }
        resolve({ latitude: coords.latitude, longitude: coords.longitude });
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  });
}
