/** Short city name used for exact filters. No distance. */
export function cityName(raw: string): string {
  const head = String(raw || '').split(/\s*[–—]\s*/)[0].trim();
  const stripped = head.replace(/,?\s*d\.?\s*c\.?$/i, '').trim();
  const folded = foldCity(stripped);
  if (folded === 'bogota') return 'Bogotá';
  if (folded === 'santiago de cali') return 'Cali';
  return stripped || head || '';
}

export function sameCity(a: string, b: string) {
  const left = foldCity(cityName(a));
  const right = foldCity(cityName(b));
  return Boolean(left) && left === right;
}

function foldCity(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
