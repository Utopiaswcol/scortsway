import { cityName } from './cityName';

export type GeoPoint = { lat: number; lng: number };

export type CitySector = {
  name: string;
  lat: number;
  lng: number;
};

export const NEAR_MARGINS = [
  { id: '5', km: 5, label: '5 km' },
  { id: '10', km: 10, label: '10 km' },
  { id: '20', km: 20, label: '20 km' },
  { id: 'city', km: 0, label: 'Toda la ciudad' },
] as const;

export type NearMarginId = (typeof NEAR_MARGINS)[number]['id'];

const SECTORS: Record<string, CitySector[]> = {
  bogota: [
    { name: 'Usaquén', lat: 4.695, lng: -74.031 },
    { name: 'Chapinero', lat: 4.648, lng: -74.063 },
    { name: 'Santa Fe', lat: 4.598, lng: -74.076 },
    { name: 'San Cristóbal', lat: 4.548, lng: -74.087 },
    { name: 'Usme', lat: 4.477, lng: -74.126 },
    { name: 'Tunjuelito', lat: 4.585, lng: -74.132 },
    { name: 'Bosa', lat: 4.618, lng: -74.19 },
    { name: 'Kennedy', lat: 4.628, lng: -74.153 },
    { name: 'Fontibón', lat: 4.678, lng: -74.146 },
    { name: 'Engativá', lat: 4.707, lng: -74.114 },
    { name: 'Suba', lat: 4.742, lng: -74.084 },
    { name: 'Barrios Unidos', lat: 4.67, lng: -74.078 },
    { name: 'Teusaquillo', lat: 4.641, lng: -74.086 },
    { name: 'Los Mártires', lat: 4.605, lng: -74.088 },
    { name: 'Antonio Nariño', lat: 4.589, lng: -74.1 },
    { name: 'Puente Aranda', lat: 4.616, lng: -74.113 },
    { name: 'La Candelaria', lat: 4.596, lng: -74.073 },
    { name: 'Rafael Uribe Uribe', lat: 4.563, lng: -74.11 },
    { name: 'Ciudad Bolívar', lat: 4.548, lng: -74.156 },
  ],
  medellin: [
    { name: 'El Poblado', lat: 6.208, lng: -75.567 },
    { name: 'Laureles', lat: 6.245, lng: -75.59 },
    { name: 'Centro', lat: 6.247, lng: -75.566 },
    { name: 'Belén', lat: 6.23, lng: -75.605 },
    { name: 'Estadio', lat: 6.252, lng: -75.59 },
    { name: 'La América', lat: 6.25, lng: -75.605 },
    { name: 'Robledo', lat: 6.275, lng: -75.59 },
    { name: 'Castilla', lat: 6.29, lng: -75.575 },
    { name: 'Aranjuez', lat: 6.275, lng: -75.555 },
    { name: 'Manrique', lat: 6.27, lng: -75.545 },
    { name: 'Buenos Aires', lat: 6.235, lng: -75.55 },
    { name: 'Guayabal', lat: 6.215, lng: -75.585 },
    { name: 'San Javier', lat: 6.255, lng: -75.615 },
  ],
  cali: [
    { name: 'Norte', lat: 3.48, lng: -76.52 },
    { name: 'Granada', lat: 3.455, lng: -76.535 },
    { name: 'Centro', lat: 3.452, lng: -76.532 },
    { name: 'San Fernando', lat: 3.43, lng: -76.54 },
    { name: 'Ciudad Jardín', lat: 3.37, lng: -76.53 },
    { name: 'Sur', lat: 3.4, lng: -76.54 },
    { name: 'Oeste', lat: 3.43, lng: -76.555 },
  ],
  barranquilla: [
    { name: 'Norte', lat: 11.02, lng: -74.82 },
    { name: 'Riomar', lat: 11.015, lng: -74.825 },
    { name: 'Alto Prado', lat: 11.005, lng: -74.81 },
    { name: 'El Prado', lat: 10.995, lng: -74.805 },
    { name: 'Centro', lat: 10.968, lng: -74.781 },
    { name: 'Boston', lat: 10.98, lng: -74.79 },
    { name: 'Sur', lat: 10.94, lng: -74.79 },
  ],
};

export const CITY_CENTERS: Record<string, GeoPoint> = {
  bogota: { lat: 4.65, lng: -74.08 },
  medellin: { lat: 6.25, lng: -75.57 },
  cali: { lat: 3.44, lng: -76.52 },
  barranquilla: { lat: 10.97, lng: -74.8 },
  cartagena: { lat: 10.39, lng: -75.51 },
  bucaramanga: { lat: 7.12, lng: -73.12 },
  pereira: { lat: 4.81, lng: -75.69 },
  manizales: { lat: 5.07, lng: -75.52 },
  'santa marta': { lat: 11.24, lng: -74.2 },
  cucuta: { lat: 7.89, lng: -72.5 },
  ibague: { lat: 4.44, lng: -75.23 },
  villavicencio: { lat: 4.14, lng: -73.63 },
  pasto: { lat: 1.21, lng: -77.28 },
  monteria: { lat: 8.75, lng: -75.88 },
  neiva: { lat: 2.93, lng: -75.28 },
  armenia: { lat: 4.53, lng: -75.68 },
  'santa marta d.t.c.h.': { lat: 11.24, lng: -74.2 },
};

export function foldPlace(value: string) {
  return String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(',')[0]
    .trim();
}

export function cityKey(raw: string) {
  return foldPlace(cityName(raw) || raw);
}

export function cityHasSectors(city: string) {
  return Boolean(SECTORS[cityKey(city)]);
}

export function sectorsForCity(city: string): CitySector[] {
  return SECTORS[cityKey(city)] || [];
}

export function sectorNamesForCity(city: string) {
  return sectorsForCity(city).map((item) => item.name);
}

export function findSector(city: string, sector: string): CitySector | null {
  const wanted = foldPlace(sector);
  if (!wanted) return null;
  return sectorsForCity(city).find((item) => foldPlace(item.name) === wanted) || null;
}

export function parseSector(city: string, sector: unknown) {
  const found = findSector(city, String(sector || ''));
  return found ? found.name : '';
}

export function cityCentroid(city: string): GeoPoint | null {
  return CITY_CENTERS[cityKey(city)] || null;
}

export function sectorCentroid(city: string, sector: string): GeoPoint | null {
  const found = findSector(city, sector);
  return found ? { lat: found.lat, lng: found.lng } : null;
}

export function closestSector(city: string, from: GeoPoint): CitySector | null {
  const list = sectorsForCity(city);
  if (list.length === 0) return null;
  let best = list[0];
  let bestKm = haversineKm(from, best);
  for (const item of list.slice(1)) {
    const km = haversineKm(from, item);
    if (km < bestKm) {
      best = item;
      bestKm = km;
    }
  }
  return best;
}

export function haversineKm(a: GeoPoint, b: GeoPoint) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Approximate point used only for sorting. Prefers a saved zone, then sector, then city. */
export function modelApproxPoint(city: string, sector: string, geoLat?: number | null, geoLng?: number | null): GeoPoint | null {
  if (geoLat != null && geoLng != null && Number.isFinite(geoLat) && Number.isFinite(geoLng)) {
    return { lat: geoLat, lng: geoLng };
  }
  return sectorCentroid(city, sector) || cityCentroid(city);
}

export function demoSectorFor(city: string, id: number) {
  const list = sectorsForCity(city);
  if (list.length === 0) return '';
  return list[Math.abs(id) % list.length].name;
}

export function marginKm(id: NearMarginId) {
  return NEAR_MARGINS.find((item) => item.id === id)?.km ?? 0;
}
