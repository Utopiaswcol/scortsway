/** Directory services offered by models. Shared by client and server. */

export const MODEL_SERVICES = ['Cena', 'Soft', 'Full', 'Masaje', 'Acompañamiento', 'Otros'] as const;

export type ModelService = (typeof MODEL_SERVICES)[number];

export type ProfileKind = 'modelo' | 'cliente';

export function parseProfileKind(value: unknown): ProfileKind {
  return String(value || '').trim().toLowerCase() === 'cliente' ? 'cliente' : 'modelo';
}

export function parseServices(value: unknown): ModelService[] {
  const raw = Array.isArray(value)
    ? value.map(String)
    : typeof value === 'string'
      ? (() => {
          try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed.map(String) : [];
          } catch {
            return value.split(',').map((item) => item.trim());
          }
        })()
      : [];
  const allowed = new Set<string>(MODEL_SERVICES);
  const out: ModelService[] = [];
  for (const item of raw) {
    if (!allowed.has(item) || out.includes(item as ModelService)) continue;
    out.push(item as ModelService);
  }
  return out;
}

export function defaultServicesFor(id: number): ModelService[] {
  const picks: ModelService[][] = [
    ['Cena', 'Acompañamiento'],
    ['Soft', 'Masaje'],
    ['Full', 'Cena'],
    ['Masaje', 'Acompañamiento'],
    ['Cena', 'Soft', 'Otros'],
    ['Full', 'Acompañamiento'],
  ];
  return picks[Math.abs(id) % picks.length];
}
