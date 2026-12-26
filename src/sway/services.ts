/** Directory services offered by models. Shared by client and server. */

export const MODEL_SERVICES = [
  'Acompañamiento',
  'Cenas y eventos',
  'Despedida de solteros',
  'Novia por un día',
  'Masajes',
  'Encuentro suave',
  'Encuentro completo',
  'Show privado',
  'Videollamada',
  'Viajes',
  'Solo conversar',
  'Tríos',
  'Parejas',
  'Oral',
  'Anal',
  'Juego de roles',
  'Fetichismo',
  'Dominación',
  'BDSM',
  'Orgías',
  'Otros',
] as const;

export type ModelService = (typeof MODEL_SERVICES)[number];

/** Nombres anteriores de tags que siguen llegando de datos guardados o enlaces viejos. */
const LEGACY_SERVICE_NAMES: Record<string, ModelService> = {
  Cena: 'Cenas y eventos',
  Masaje: 'Masajes',
  Soft: 'Encuentro suave',
  Full: 'Encuentro completo',
};

/** Principales: los que se ofrecen al elegir los 4 de la tarjeta. */
export const PRIMARY_SERVICES = [
  'Acompañamiento',
  'Cenas y eventos',
  'Despedida de solteros',
  'Novia por un día',
  'Masajes',
  'Encuentro suave',
  'Encuentro completo',
  'Show privado',
  'Videollamada',
  'Viajes',
] as const satisfies readonly ModelService[];

/** Secundarios: solo en el perfil completo. */
export const SECONDARY_SERVICES = ['Tríos', 'Parejas', 'Oral', 'Anal', 'Juego de roles', 'Fetichismo', 'Dominación', 'BDSM', 'Orgías', 'Otros'] as const satisfies readonly ModelService[];

export function isSecondaryService(service: string): boolean {
  return (SECONDARY_SERVICES as readonly string[]).includes(service);
}

/**
 * Explorar · Servicios, por importancia. Los más explícitos se abren con «Otros».
 * Filtra sobre principales + secundarios de cada modelo.
 */
export const EXPLORE_MAIN_SERVICES = ['Encuentro completo', 'Encuentro suave', 'Masajes', 'Cenas y eventos', 'Despedida de solteros', 'Acompañamiento', 'Show privado', 'Videollamada', 'Viajes'] as const satisfies readonly ModelService[];
export const EXPLORE_OTHER_SERVICES = ['Tríos', 'Parejas', 'Oral', 'Anal', 'Juego de roles', 'Fetichismo', 'Dominación', 'BDSM', 'Orgías', 'Otros'] as const satisfies readonly ModelService[];

/** Lugar de servicio: campo propio de la creadora (varios a la vez), nunca un tag. */
export const SERVICE_PLACES = ['domicilio', 'hotel', 'propio'] as const;

export type ServicePlace = (typeof SERVICE_PLACES)[number];

export const SERVICE_PLACE_LABELS: Record<ServicePlace, string> = {
  domicilio: 'A domicilio',
  hotel: 'Hotel',
  propio: 'Lugar propio',
};

/** Antes el lugar se guardaba como tag; estos nombres se convierten al campo propio. */
const LEGACY_PLACE_TAGS: Record<string, ServicePlace> = {
  'A domicilio': 'domicilio',
  Domicilio: 'domicilio',
  Hoteles: 'hotel',
  Hotel: 'hotel',
  'Sitio propio': 'propio',
  'Lugar propio': 'propio',
};

function rawList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim());
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item).trim()) : [];
  } catch {
    return value.split(',').map((item) => item.trim());
  }
}

/** Lugares válidos, sin repetir y en orden fijo. Acepta ids o nombres de tag anteriores. */
export function parseServicePlaces(value: unknown): ServicePlace[] {
  const picked = new Set<ServicePlace>();
  for (const item of rawList(value)) {
    const id = (SERVICE_PLACES as readonly string[]).includes(item.toLowerCase()) ? (item.toLowerCase() as ServicePlace) : LEGACY_PLACE_TAGS[item];
    if (id) picked.add(id);
  }
  return SERVICE_PLACES.filter((place) => picked.has(place));
}

/** Lugares que venían escondidos como tags (principales o secundarios) en datos guardados. */
export function placesFromLegacyTags(...lists: unknown[]): ServicePlace[] {
  return parseServicePlaces(lists.flatMap((list) => rawList(list).filter((item) => item in LEGACY_PLACE_TAGS)));
}

/** ¿La lista guardada todavía usa nombres viejos o lugares como tag? */
export function hasLegacyServiceTags(value: unknown): boolean {
  return rawList(value).some((item) => item in LEGACY_PLACE_TAGS || item in LEGACY_SERVICE_NAMES);
}

export function servicePlacesLabel(places: readonly ServicePlace[]): string {
  return places.map((place) => SERVICE_PLACE_LABELS[place]).join(' · ');
}

/** A quién presta servicio la acompañante (varios a la vez). */
export const SERVICE_AUDIENCES = ['mujeres', 'hombres', 'parejas', 'grupos'] as const;

export type ServiceAudience = (typeof SERVICE_AUDIENCES)[number];

export const SERVICE_AUDIENCE_LABELS: Record<ServiceAudience, string> = {
  mujeres: 'Mujeres',
  hombres: 'Hombres',
  parejas: 'Parejas',
  grupos: 'Grupos',
};

export function parseServiceAudiences(value: unknown): ServiceAudience[] {
  const picked = new Set<ServiceAudience>();
  for (const item of rawList(value)) {
    const id = item.toLowerCase();
    if ((SERVICE_AUDIENCES as readonly string[]).includes(id)) picked.add(id as ServiceAudience);
  }
  return SERVICE_AUDIENCES.filter((audience) => picked.has(audience));
}

export function serviceAudiencesLabel(audiences: readonly ServiceAudience[]): string {
  return audiences.map((audience) => SERVICE_AUDIENCE_LABELS[audience]).join(' · ');
}

/** Idiomas adicionales que habla la acompañante (opcional, máximo 2). */
export const MODEL_LANGUAGES = ['Inglés', 'Francés', 'Portugués', 'Italiano', 'Alemán'] as const;

export type ModelLanguage = (typeof MODEL_LANGUAGES)[number];

export const MAX_MODEL_LANGUAGES = 2;

export function parseModelLanguages(value: unknown): ModelLanguage[] {
  const picked = new Set<ModelLanguage>();
  for (const item of rawList(value)) {
    const clean = item.trim().toLowerCase();
    const match = MODEL_LANGUAGES.find((lang) => lang.toLowerCase() === clean);
    if (match) picked.add(match);
    if (picked.size >= MAX_MODEL_LANGUAGES) break;
  }
  return MODEL_LANGUAGES.filter((lang) => picked.has(lang)).slice(0, MAX_MODEL_LANGUAGES);
}

/** Etiqueta pública de idiomas: 1 idioma -> "Bilingüe · Inglés", 2 idiomas -> "Inglés · Francés", 0 -> "". */
export function languagesTagLabel(languages: readonly ModelLanguage[]): string {
  if (!languages || languages.length === 0) return '';
  if (languages.length === 1) return `Bilingüe · ${languages[0]}`;
  return `${languages[0]} · ${languages[1]}`;
}

/** Antigüedad aproximada de la cuenta para la vista limitada del perfil de usuario. */
export function memberSinceLabel(iso?: string): string {
  if (!iso) return '';
  const clean = iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`;
  const ts = Date.parse(clean);
  if (!Number.isFinite(ts)) return '';
  const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
  if (diffDays === 0) return 'Miembro desde hoy';
  if (diffDays === 1) return 'Miembro desde hace 1 día';
  if (diffDays < 30) return `Miembro desde hace ${diffDays} días`;
  const months = Math.floor(diffDays / 30);
  if (months === 1) return 'Miembro desde hace 1 mes';
  if (months < 12) return `Miembro desde hace ${months} meses`;
  const years = Math.floor(months / 12);
  return years === 1 ? 'Miembro desde hace 1 año' : `Miembro desde hace ${years} años`;
}

export function demoAudiencesFor(id: number, modelType?: unknown): ServiceAudience[] {
  if (modelType === 'pareja') {
    const couplePicks: ServiceAudience[][] = [
      ['parejas', 'mujeres'],
      ['parejas', 'hombres'],
      ['parejas', 'mujeres', 'hombres'],
      ['parejas', 'grupos'],
    ];
    return couplePicks[Math.abs(id) % couplePicks.length];
  }
  const picks: ServiceAudience[][] = [
    ['hombres'],
    ['hombres', 'parejas'],
    ['hombres', 'mujeres'],
    ['hombres', 'mujeres', 'parejas'],
    ['hombres', 'parejas', 'grupos'],
    ['mujeres', 'parejas'],
    ['hombres', 'grupos'],
    ['mujeres', 'hombres', 'parejas', 'grupos'],
  ];
  return picks[Math.abs(id) % picks.length];
}

/** Legacy service name. No longer a selectable tag: maps to the «Modo solo conversar» flag. */
export const SOLO_CONVERSAR: ModelService = 'Solo conversar';

/** Principal tags: exactly this many (shown on her Explorar card and highlighted in the profile). */
export const MAX_SERVICE_TAGS = 4;

export const SOLO_CONVERSAR_NOTICE = 'Con el modo solo conversar activo no puedes usar tags de servicio.';

/** Oferta «Novia por un día»: independiente del tag de servicio del mismo nombre. */
export const NOVIA_POR_UN_DIA_LABEL = 'Novia por un día';
export const NOVIA_DESC_MIN = 8;
export const NOVIA_DESC_MAX = 280;
export const NOVIA_PRICE_MAX = 100000;

export function parseNoviaEnabled(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

export function parseNoviaPrice(value: unknown): number {
  const n = Math.round(Number(value) || 0);
  if (n <= 0) return 0;
  return Math.min(n, NOVIA_PRICE_MAX);
}

export function parseNoviaDescription(value: unknown): string {
  return String(value || '').trim().slice(0, NOVIA_DESC_MAX);
}

/** Si la oferta está activa, precio y descripción son obligatorios. */
export function noviaOfferReady(enabled: boolean, price: unknown, description: unknown): boolean {
  if (!enabled) return true;
  return parseNoviaPrice(price) > 0 && parseNoviaDescription(description).length >= NOVIA_DESC_MIN;
}

export function noviaPriceLabel(price: unknown): string {
  const n = parseNoviaPrice(price);
  return n > 0 ? `$${n}` : 'A consultar';
}

/** True when the stored flag is on, or old data still carries the «Solo conversar» tag. */
export function isSoloConversar(flag: unknown, services?: unknown): boolean {
  if (flag === true || flag === 1 || flag === '1' || flag === 'true') return true;
  return parseServices(services).includes(SOLO_CONVERSAR);
}

/** Rules for what a model saves: never the old «Solo conversar» tag; at most MAX_SERVICE_TAGS. */
export function normalizeModelServices(value: unknown): ModelService[] {
  return parseServices(value).filter((item) => item !== SOLO_CONVERSAR).slice(0, MAX_SERVICE_TAGS);
}

/** Principal tags are complete: exactly MAX_SERVICE_TAGS. Solo-conversar mode skips this check. */
export function mainServicesReady(list: readonly string[], soloConversar = false): boolean {
  if (soloConversar) return true;
  const clean = list.filter((item) => item !== SOLO_CONVERSAR);
  return clean.length === MAX_SERVICE_TAGS;
}

/** UI toggle that applies the same rules as normalizeModelServices. */
export function toggleModelService(list: readonly string[], service: string): ModelService[] {
  const current = normalizeModelServices(list);
  if (service === SOLO_CONVERSAR) return current;
  if (current.includes(service as ModelService)) return current.filter((item) => item !== service);
  if (current.length >= MAX_SERVICE_TAGS) return current;
  return normalizeModelServices([...current, service]);
}

/** Secondary tags (profile only): any number, never a principal tag, none in solo-conversar mode. */
export function normalizeExtraServices(value: unknown, main: readonly string[], soloConversar = false): ModelService[] {
  if (soloConversar || main.includes(SOLO_CONVERSAR)) return [];
  return parseServices(value).filter((item) => item !== SOLO_CONVERSAR && !main.includes(item));
}

export function toggleExtraService(extra: readonly string[], main: readonly string[], service: string): ModelService[] {
  const current = normalizeExtraServices(extra, main);
  if (current.includes(service as ModelService)) return current.filter((item) => item !== service);
  return normalizeExtraServices([...current, service], main);
}

export type ProfileKind = 'acompanante' | 'cliente';

export function parseProfileKind(value: unknown): ProfileKind {
  return String(value || '').trim().toLowerCase() === 'cliente' ? 'cliente' : 'acompanante';
}

/** Tags válidos sin repetir. Los nombres anteriores se traducen; los lugares (ya no son tags) se descartan. */
export function parseServices(value: unknown): ModelService[] {
  const allowed = new Set<string>(MODEL_SERVICES);
  const out: ModelService[] = [];
  for (const raw of rawList(value)) {
    const item = LEGACY_SERVICE_NAMES[raw] ?? raw;
    if (!allowed.has(item) || out.includes(item as ModelService)) continue;
    out.push(item as ModelService);
  }
  return out;
}

/** Atributos físicos: una opción por atributo, todos opcionales. f/m = etiqueta femenina/masculina. */
export const ATTRIBUTE_KEYS = ['cuerpo', 'etnia', 'ojos', 'cabello', 'estatura', 'tatuajes', 'piercings'] as const;

export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];

export type ModelAttributes = Partial<Record<AttributeKey, string>>;

export interface AttributeOption {
  id: string;
  f: string;
  m?: string;
  /** Solo se ofrece a perfiles femeninos (f) o masculinos (m). */
  only?: 'f' | 'm';
}

export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  cuerpo: 'Tipo de cuerpo',
  etnia: 'Etnia',
  ojos: 'Ojos',
  cabello: 'Cabello',
  estatura: 'Estatura',
  tatuajes: 'Tatuajes',
  piercings: 'Piercings',
};

export const ATTRIBUTE_OPTIONS: Record<AttributeKey, AttributeOption[]> = {
  cuerpo: [
    { id: 'delgado', f: 'Delgada', m: 'Delgado' },
    { id: 'atletico', f: 'Atlética', m: 'Atlético' },
    { id: 'promedio', f: 'Promedio' },
    { id: 'curvy', f: 'Curvy', only: 'f' },
    { id: 'voluptuoso', f: 'Voluptuosa', only: 'f' },
    { id: 'musculoso', f: 'Musculoso', only: 'm' },
    { id: 'grande', f: 'Talla grande', m: 'Robusto' },
  ],
  etnia: [
    { id: 'latina', f: 'Latina', m: 'Latino' },
    { id: 'mestiza', f: 'Mestiza', m: 'Mestizo' },
    { id: 'blanca', f: 'Blanca', m: 'Blanco' },
    { id: 'morena', f: 'Morena', m: 'Moreno' },
    { id: 'afro', f: 'Afrodescendiente' },
    { id: 'asiatica', f: 'Asiática', m: 'Asiático' },
    { id: 'indigena', f: 'Indígena' },
  ],
  ojos: [
    { id: 'cafe', f: 'Café' },
    { id: 'negros', f: 'Negros' },
    { id: 'miel', f: 'Miel' },
    { id: 'verdes', f: 'Verdes' },
    { id: 'azules', f: 'Azules' },
    { id: 'grises', f: 'Grises' },
  ],
  cabello: [
    { id: 'negro', f: 'Negro' },
    { id: 'castano', f: 'Castaño' },
    { id: 'rubio', f: 'Rubio' },
    { id: 'pelirrojo', f: 'Pelirrojo' },
    { id: 'otro', f: 'Otro color' },
  ],
  estatura: [
    { id: 'baja', f: 'Baja · hasta 1,60 m', m: 'Bajo · hasta 1,65 m' },
    { id: 'media', f: 'Media · 1,60–1,70 m', m: 'Medio · 1,65–1,78 m' },
    { id: 'alta', f: 'Alta · más de 1,70 m', m: 'Alto · más de 1,78 m' },
  ],
  tatuajes: [
    { id: 'si', f: 'Con tatuajes' },
    { id: 'no', f: 'Sin tatuajes' },
  ],
  piercings: [
    { id: 'si', f: 'Con piercings' },
    { id: 'no', f: 'Sin piercings' },
  ],
};

/** Hombre usa etiquetas masculinas; chica, trans y pareja las femeninas. */
export function attributeGender(modelType: unknown): 'f' | 'm' {
  return modelType === 'hombre' ? 'm' : 'f';
}

export function attributeOptionsFor(key: AttributeKey, gender: 'f' | 'm'): AttributeOption[] {
  return ATTRIBUTE_OPTIONS[key].filter((option) => !option.only || option.only === gender);
}

export function attributeOptionLabel(key: AttributeKey, id: string, gender: 'f' | 'm'): string {
  const option = ATTRIBUTE_OPTIONS[key].find((item) => item.id === id);
  if (!option) return '';
  return (gender === 'm' && option.m) || option.f;
}

/** Etiqueta corta (sin rango en cm) para chips de la tarjeta. */
export function attributeChipLabel(key: AttributeKey, id: string, gender: 'f' | 'm'): string {
  const label = attributeOptionLabel(key, id, gender).split(' · ')[0];
  if (key === 'ojos') return `Ojos ${label.toLowerCase()}`;
  if (key === 'cabello') return id === 'otro' ? 'Cabello de color' : `Cabello ${label.toLowerCase()}`;
  if (key === 'estatura') return `Estatura ${attributeOptionLabel(key, id, 'f').split(' · ')[0].toLowerCase()}`;
  if (key === 'cuerpo' && id === 'promedio') return 'Cuerpo promedio';
  return label;
}

function attributeObject(value: unknown): Record<string, unknown> {
  let raw: unknown = value;
  if (typeof raw === 'string') {
    try {
      raw = raw.trim() ? JSON.parse(raw) : {};
    } catch {
      raw = {};
    }
  }
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

/**
 * Valida atributos enviados por la creadora: solo claves y opciones de la lista. Vacío = sin definir.
 * strict: una clave u opción desconocida es error (API); sin strict se descarta (datos guardados).
 */
export function parseAttributes(value: unknown, strict = false): { ok: true; attributes: ModelAttributes } | { ok: false; error: string } {
  if (value !== undefined && value !== null && value !== '' && (typeof value !== 'object' || Array.isArray(value)) && typeof value !== 'string') {
    return { ok: false, error: 'Atributos inválidos.' };
  }
  const input = attributeObject(value);
  const attributes: ModelAttributes = {};
  for (const [key, raw] of Object.entries(input)) {
    if (!(ATTRIBUTE_KEYS as readonly string[]).includes(key)) {
      if (strict) return { ok: false, error: `Atributo desconocido: ${key.slice(0, 24)}` };
      continue;
    }
    const id = raw === null || raw === undefined ? '' : String(raw).trim().toLowerCase();
    if (!id) continue;
    if (!ATTRIBUTE_OPTIONS[key as AttributeKey].some((option) => option.id === id)) {
      if (strict) return { ok: false, error: `${ATTRIBUTE_LABELS[key as AttributeKey]}: opción no válida.` };
      continue;
    }
    attributes[key as AttributeKey] = id;
  }
  return { ok: true, attributes };
}

export function attributesOf(value: unknown): ModelAttributes {
  const parsed = parseAttributes(value);
  return parsed.ok ? parsed.attributes : {};
}

/** Atributos destacados en la tarjeta de Explorar. */
export const MAX_FEATURED_ATTRS = 2;

/** Claves destacadas válidas: sin repetir, máx. 2 y solo de atributos que ella definió. */
export function normalizeFeaturedAttrs(value: unknown, attributes: ModelAttributes): AttributeKey[] {
  const out: AttributeKey[] = [];
  for (const item of rawList(value)) {
    const key = item.toLowerCase() as AttributeKey;
    if (!(ATTRIBUTE_KEYS as readonly string[]).includes(key) || !attributes[key] || out.includes(key)) continue;
    out.push(key);
    if (out.length >= MAX_FEATURED_ATTRS) break;
  }
  return out;
}

/** Filtro de Explorar por atributo: ids válidos por clave (query «cuerpo=delgado,curvy»). */
export function parseAttributeFilter(value: unknown, key: AttributeKey): string[] {
  const valid = new Set(ATTRIBUTE_OPTIONS[key].map((option) => option.id));
  return [...new Set(rawList(value).map((item) => item.toLowerCase()).filter((item) => valid.has(item)))];
}

/** Datos demo: atributos fijos por id para que los filtros tengan resultados. */
export function demoAttributesFor(id: number, modelType: unknown): { attributes: ModelAttributes; featured: AttributeKey[] } {
  const gender = attributeGender(modelType);
  // Hash por atributo: con módulos simples sobre el id, unas combinaciones (p. ej. ojos + tatuajes) nunca salían.
  const mix = (salt: number) => {
    let x = Math.imul(id + 1, 374761393) + Math.imul(salt, 668265263);
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return (x ^ (x >>> 16)) >>> 0;
  };
  const pick = (key: AttributeKey, salt: number) => {
    const options = attributeOptionsFor(key, gender);
    return options[mix(salt) % options.length].id;
  };
  const attributes: ModelAttributes = {
    cuerpo: pick('cuerpo', 1),
    etnia: pick('etnia', 2),
    ojos: pick('ojos', 3),
    cabello: pick('cabello', 4),
    estatura: pick('estatura', 5),
  };
  const ink = mix(6) % 3;
  if (ink) attributes.tatuajes = ink === 1 ? 'si' : 'no';
  const piercing = mix(7) % 4;
  if (piercing) attributes.piercings = piercing === 1 ? 'si' : 'no';
  const choices: AttributeKey[][] = [['cuerpo', 'ojos'], ['cabello'], ['etnia', 'estatura'], [], ['cuerpo'], ['ojos', 'cabello']];
  return { attributes, featured: normalizeFeaturedAttrs(choices[mix(8) % choices.length], attributes) };
}

export function demoPlacesFor(id: number): ServicePlace[] {
  const picks: ServicePlace[][] = [['hotel'], ['domicilio', 'hotel'], ['propio'], ['hotel', 'propio'], ['domicilio'], ['domicilio', 'hotel', 'propio']];
  return picks[Math.abs(id) % picks.length];
}

/** fantasma: explora sin cuenta completa · registrado: sigue, comenta, guarda · vip: además WhatsApp y verificación de comunidad. */
/** Estado de la cuenta: fantasma (sin cuenta) o registrado. La membresía va aparte (vencimiento propio). */
export type UserLevel = 'fantasma' | 'registrado';

export const USER_LEVEL_LABELS: Record<UserLevel, string> = {
  fantasma: 'Fantasma',
  registrado: 'Registrado',
};

export function parseUserLevel(value: unknown): UserLevel {
  return String(value || '').trim().toLowerCase() === 'fantasma' ? 'fantasma' : 'registrado';
}

/** Educación (solo creadoras): cada post pertenece a un área. Agregar un área = sumarla aquí. */
export type EducationArea = 'seguridad' | 'marketing' | 'finanzas' | 'bienestar';

export const EDUCATION_AREAS: EducationArea[] = ['seguridad', 'marketing', 'finanzas', 'bienestar'];

export const EDUCATION_AREA_LABELS: Record<EducationArea, string> = {
  seguridad: 'Seguridad',
  marketing: 'Marketing',
  finanzas: 'Finanzas',
  bienestar: 'Bienestar',
};

export function parseEducationArea(value: unknown): EducationArea | null {
  const raw = String(value || '').trim().toLowerCase();
  return (EDUCATION_AREAS as string[]).includes(raw) ? (raw as EducationArea) : null;
}

/** Economía unificada de tokens: ~$0.10 USD usuario / $0.05 USD acompañante. */
export const USER_USD_PER_TOKEN = 0.1;
export const CREATOR_USD_PER_TOKEN = 0.05;
export const TOKEN_PRICE_USD = USER_USD_PER_TOKEN;
export const TOKEN_CUSTOM_MIN = 1;
export const TOKEN_CUSTOM_MAX = 50000;

export const MIN_WITHDRAWAL_TOKENS = 900;
export const MIN_WITHDRAWAL_USD = 45;
export const PAYOUT_HOLD_DAYS = 10;
export const PAYOUT_ETA_LABEL = '2 a 5 días hábiles';

export const PAYOUT_CUTOFF_MESSAGE_LINES = [
  'Los cortes son el día 14 y el último día de cada mes.',
  'Si tienes $45 USD o más (900 tokens), puedes solicitar tu pago.',
  'El dinero llega a tu cuenta en 2 a 5 días hábiles. Sin retiros diarios.',
] as const;

const MONTHS_SHORT_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;

export interface CutoffDateInfo {
  date: Date;
  iso: string;
  label: string;
}

export interface CutoffWindow {
  periodStart: CutoffDateInfo;
  periodEnd: CutoffDateInfo;
  isCutoffToday: boolean;
  nextCutoff: CutoffDateInfo;
  nextCutoffs: [CutoffDateInfo, CutoffDateInfo];
  eligibleTokens: number;
  eligibleUsd: number;
  missingTokens: number;
  missingUsd: number;
  meetsMinimum: boolean;
  canRequestPayout: boolean;
  minWithdrawalTokens: number;
  minWithdrawalUsd: number;
  payoutEta: string;
}

/** Último día calendario del mes (28, 29, 30 o 31 según mes y año bisiesto). monthIndex es 0–11. */
export function lastDayOfMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function formatCutoffDateEs(date: Date): string {
  return `${date.getDate()} de ${MONTHS_SHORT_ES[date.getMonth()]}`;
}

function cutoffInfoFrom(year: number, monthIndex: number, day: number): CutoffDateInfo {
  const date = new Date(year, monthIndex, day);
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { date, iso, label: formatCutoffDateEs(date) };
}

function nextStrictCutoff(year: number, monthIndex: number, day: number): CutoffDateInfo {
  const last = lastDayOfMonth(year, monthIndex);
  if (day < 14) return cutoffInfoFrom(year, monthIndex, 14);
  if (day < last) return cutoffInfoFrom(year, monthIndex, last);
  const nextMonth = new Date(year, monthIndex + 1, 14);
  return cutoffInfoFrom(nextMonth.getFullYear(), nextMonth.getMonth(), 14);
}

/** True si la fecha corresponde al día 14 o al último día del mes (28, 29, 30 o 31). */
export function isCutoffDay(date: Date = new Date()): boolean {
  const day = date.getDate();
  return day === 14 || day === lastDayOfMonth(date.getFullYear(), date.getMonth());
}

/** Devuelve las próximas dos fechas de corte formateadas en español (ej. "31 de dic" y "14 de ene"). */
export function getNextCutoffDates(date: Date = new Date()): [CutoffDateInfo, CutoffDateInfo] {
  const first = nextStrictCutoff(date.getFullYear(), date.getMonth(), date.getDate());
  const second = nextStrictCutoff(first.date.getFullYear(), first.date.getMonth(), first.date.getDate());
  return [first, second];
}

/** Cierra el periodo en el día 14 o último día del mes y calcula el saldo elegible para pago. */
export function getCurrentCutoffWindow(date: Date = new Date(), earnedTokens = 0): CutoffWindow {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const last = lastDayOfMonth(year, month);
  const periodStart = day <= 14 ? cutoffInfoFrom(year, month, 1) : cutoffInfoFrom(year, month, 15);
  const periodEnd = day <= 14 ? cutoffInfoFrom(year, month, 14) : cutoffInfoFrom(year, month, last);
  const cutoffToday = isCutoffDay(date);
  const nextCutoffs = getNextCutoffDates(date);
  const eligibleTokens = Math.max(0, Math.round(Number(earnedTokens) || 0));
  const eligibleUsd = Number((eligibleTokens * CREATOR_USD_PER_TOKEN).toFixed(2));
  const missingTokens = Math.max(0, MIN_WITHDRAWAL_TOKENS - eligibleTokens);
  const missingUsd = Number((missingTokens * CREATOR_USD_PER_TOKEN).toFixed(2));
  const meetsMinimum = eligibleTokens >= MIN_WITHDRAWAL_TOKENS;
  return {
    periodStart,
    periodEnd,
    isCutoffToday: cutoffToday,
    nextCutoff: nextCutoffs[0],
    nextCutoffs,
    eligibleTokens,
    eligibleUsd,
    missingTokens,
    missingUsd,
    meetsMinimum,
    canRequestPayout: cutoffToday && meetsMinimum,
    minWithdrawalTokens: MIN_WITHDRAWAL_TOKENS,
    minWithdrawalUsd: MIN_WITHDRAWAL_USD,
    payoutEta: PAYOUT_ETA_LABEL,
  };
}

export const DAILY_RECHARGE_LIMIT_TOKENS = 5000;
export const DAILY_RECHARGE_LIMIT_USD = 500;
export const WEEKLY_RECHARGE_LIMIT_TOKENS = 15000;
export const WEEKLY_RECHARGE_LIMIT_USD = 1500;

export const TOKEN_PACKS = [
  { id: 'p100', label: '100 tokens', tokens: 100, priceUsd: 10, unitPrice: '$0.10' },
  { id: 'p500', label: '500 tokens', tokens: 500, priceUsd: 50, unitPrice: '$0.10' },
  { id: 'p1000', label: '1.000 tokens', tokens: 1000, priceUsd: 100, unitPrice: '$0.10' },
  { id: 'p2500', label: '2.500 tokens', tokens: 2500, priceUsd: 250, unitPrice: '$0.10' },
] as const;

export type TokenLedgerKind =
  | 'recharge'
  | 'gift_membership'
  | 'tip'
  | 'fan_club'
  | 'unlock'
  | 'boost'
  | 'withdrawal_request'
  | 'withdrawal_paid'
  | 'withdrawal_rejected'
  | 'gift_welcome';

export const TOKEN_LEDGER_LABELS: Record<TokenLedgerKind, string> = {
  recharge: 'Recarga de tokens',
  gift_membership: 'Regalo de membresía',
  tip: 'Propina',
  fan_club: 'Club de fans',
  unlock: 'Contenido exclusivo',
  boost: 'Impulsar perfil',
  withdrawal_request: 'Solicitud de pago',
  withdrawal_paid: 'Pago realizado',
  withdrawal_rejected: 'Pago rechazado (saldo devuelto)',
  gift_welcome: 'Tokens de bienvenida',
};

export const COMPANION_WELCOME_TOKENS = 20;

export function tokenPriceUsd(tokens: number): number {
  const n = Math.max(0, Math.round(Number(tokens) || 0));
  return Number((n * USER_USD_PER_TOKEN).toFixed(2));
}

/** Impulso de perfil (acompañante): 50 tokens por 24 horas. Preparado para precios por ciudad. */
export const BOOST_DEFAULT_COST_TOKENS = 50;
export const BOOST_DURATION_HOURS = 24;
export const BOOST_CITY_COSTS: Record<string, number> = {};

export function boostCostForCity(city?: string | null): number {
  const key = String(city || '').trim().toLowerCase();
  if (key && key in BOOST_CITY_COSTS) return BOOST_CITY_COSTS[key];
  return BOOST_DEFAULT_COST_TOKENS;
}

export function boostHoursLeft(boostUntil?: string | null, nowMs = Date.now()): number {
  const untilMs = Date.parse(String(boostUntil || ''));
  if (!Number.isFinite(untilMs) || untilMs <= nowMs) return 0;
  return Math.max(0, Math.ceil((untilMs - nowMs) / 3_600_000));
}

export function boostRemainingLabel(boostUntil?: string | null, nowMs = Date.now()): string {
  const untilMs = Date.parse(String(boostUntil || ''));
  if (!Number.isFinite(untilMs) || untilMs <= nowMs) return '';
  const totalSeconds = Math.max(0, Math.floor((untilMs - nowMs) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `Impulso activo · ${hh}:${mm}:${ss} restantes`;
}

/** Membresía Caballero: mensual o 6 meses. Opcional; no bloquea contenido. */
export type MembershipPlan = 'monthly' | 'semester';

/** Plan de 6 meses (oferta original). */
export const MEMBERSHIP_PRICE_COP = 54900;
export const MEMBERSHIP_DAYS = 182;
export const MEMBERSHIP_GIFT_TOKENS = 0;
/** Regalo único de la primera compra del plan más económico. */
export const FIRST_MEMBERSHIP_GIFT_TOKENS = 5;

/**
 * Plan mensual: 30 días (no mes calendario), $7.800 COP.
 * La primera compra de este plan, el más económico, regala 5 tokens una sola vez.
 * Mensual da nick de color, comentarios destacados y 15% en desbloqueos mientras esté activa.
 */
export const MEMBERSHIP_MONTHLY_PRICE_COP = 7800;
export const MEMBERSHIP_MONTHLY_DAYS = 30;
export const MEMBERSHIP_MONTHLY_GIFT_TOKENS = 0;

/** El descuento sale de la comisión de la app: la modelo recibe el precio completo. */
export const MEMBERSHIP_UNLOCK_DISCOUNT = 0.15;

export function parseMembershipPlan(value: unknown): MembershipPlan | '' {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'monthly' || raw === 'mensual' || raw === 'mes') return 'monthly';
  if (raw === 'semester' || raw === 'semestral' || raw === '6meses' || raw === 'six') return 'semester';
  return '';
}

export function membershipPlanMeta(plan: MembershipPlan) {
  if (plan === 'monthly') {
    return {
      plan,
      label: '1 mes',
      priceCop: MEMBERSHIP_MONTHLY_PRICE_COP,
      days: MEMBERSHIP_MONTHLY_DAYS,
      giftTokens: MEMBERSHIP_MONTHLY_GIFT_TOKENS,
    };
  }
  return {
    plan: 'semester' as const,
    label: '6 meses',
    priceCop: MEMBERSHIP_PRICE_COP,
    days: MEMBERSHIP_DAYS,
    giftTokens: MEMBERSHIP_GIFT_TOKENS,
  };
}

export function memberPrice(listPrice: number, member: boolean) {
  const price = Math.max(0, Math.round(Number(listPrice) || 0));
  if (!member || price <= 0) return price;
  return Math.max(1, Math.round(price * (1 - MEMBERSHIP_UNLOCK_DISCOUNT)));
}

/** Mensaje al fantasma cuando intenta una acción de cuenta. */
export const GUEST_SIGNUP_MESSAGE =
  'Con una cuenta puedes chatear, comentar y guardar lo que te gusta.';

/** Fantasma: propina, club de fans, desbloqueo u otra acción con tokens. */
export const GUEST_PAID_SIGNUP_MESSAGE =
  'Para enviar propinas, unirte al club de fans o desbloquear contenido, primero crea tu cuenta.';

/** Texto que abre WhatsApp cuando un fantasma toca un número público. */
export const WHATSAPP_GUEST_PREFILL =
  'Hola. Te escribo desde Scortsway. La app solo comparte este dato de contacto y no tiene relación con la acompañante ni con ningún acuerdo.';

/** Nivel visual con membresía activa, según los tokens que el usuario mantiene en su cuenta. */
export type MemberTier = 'caballero' | 'oro' | 'platino' | 'diamante';

/** Badge del usuario (cliente). Las modelos no llevan badge de membresía. */
export type MemberBadge = 'fantasma' | 'registrado' | MemberTier;

/** Mínimo de tokens en cuenta para cada nivel, de mayor a menor. */
export const MEMBER_TIER_MIN_TOKENS: [MemberTier, number][] = [
  ['diamante', 2000],
  ['platino', 500],
  ['oro', 100],
  ['caballero', 0],
];

export const MEMBER_BADGE_LABELS: Record<MemberBadge, string> = {
  fantasma: 'Usuario Fantasma',
  registrado: 'Registrado',
  caballero: 'Caballero',
  oro: 'Caballero Oro',
  platino: 'Caballero Platino',
  diamante: 'Caballero Diamante',
};

export function memberTierFor(tokens: number): MemberTier {
  const balance = Math.max(0, Number(tokens) || 0);
  return MEMBER_TIER_MIN_TOKENS.find(([, min]) => balance >= min)![0];
}

export function memberBadgeFor(input: { ghost: boolean; membershipActive: boolean; tokens: number }): MemberBadge {
  if (input.ghost) return 'fantasma';
  if (!input.membershipActive) return 'registrado';
  return memberTierFor(input.tokens);
}

/** Tokens que faltan para el siguiente nivel (null en Diamante). */
export function nextMemberTier(tokens: number): { tier: MemberTier; missing: number } | null {
  const balance = Math.max(0, Number(tokens) || 0);
  const ordered = [...MEMBER_TIER_MIN_TOKENS].reverse();
  const next = ordered.find(([, min]) => min > balance);
  return next ? { tier: next[0], missing: next[1] - balance } : null;
}

export function isMemberTier(badge: MemberBadge | null | undefined): badge is MemberTier {
  return badge === 'caballero' || badge === 'oro' || badge === 'platino' || badge === 'diamante';
}

/** Mensaje fijo que manda un usuario fantasma con «Pedir información». */
export const INFO_REQUEST_BODY = 'Hola, quisiera más información 🙂';

/** Si la modelo no configuró respuesta automática. */
export const INFO_REQUEST_FALLBACK = 'Gracias por tu interés. Crea tu cuenta gratis para conversar conmigo.';

/** Mensaje predefinido base: toda modelo tiene uno (obligatorio) para «Pedir información». */
export const DEFAULT_INFO_MESSAGE = 'Hola, gracias por tu interés 💋 Escríbeme y te cuento tarifas, disponibilidad y lo que incluye.';

export const INFO_MESSAGE_MIN = 10;
export const INFO_MESSAGE_MAX = 280;

const SERVICE_PHRASES: Partial<Record<ModelService, string>> = {
  'Masajes': 'masajes',
  'Cenas y eventos': 'cenas y eventos',
  'Despedida de solteros': 'despedidas de solteros',
  'Videollamada': 'videollamadas',
  'Novia por un día': 'Novia por un día',
  'Acompañamiento': 'acompañamiento',
  'Encuentro suave': 'encuentros suaves',
  'Encuentro completo': 'encuentros',
  'Show privado': 'shows privados',
  'Viajes': 'viajes',
  'Parejas': 'planes en pareja',
  'Tríos': 'tríos',
};

/** Sugerencia de mensaje predefinido adaptada a los servicios principales activos de la acompañante. */
export function suggestedInfoMessageFor(input: {
  services?: readonly string[] | null;
  soloConversar?: boolean;
  noviaPorUnDia?: boolean;
}): string {
  if (input.soloConversar) {
    return 'Hola, gracias por tu interés 💋 Estoy en modo solo conversar. Escríbeme y te cuento disponibilidad y cómo charlamos.';
  }
  const active = normalizeModelServices(input.services || []);
  const phrases: string[] = [];
  if (input.noviaPorUnDia && !active.includes('Novia por un día')) {
    phrases.push('Novia por un día');
  }
  for (const service of active) {
    const phrase = SERVICE_PHRASES[service];
    if (phrase && !phrases.includes(phrase)) phrases.push(phrase);
    if (phrases.length >= 3) break;
  }
  if (phrases.length === 0) return DEFAULT_INFO_MESSAGE;
  const joined =
    phrases.length === 1
      ? phrases[0]
      : phrases.length === 2
        ? `${phrases[0]} y ${phrases[1]}`
        : `${phrases[0]}, ${phrases[1]} y ${phrases[2]}`;
  const candidate = `Hola, gracias por tu interés 💋 Ofrezco ${joined}. Escríbeme y te cuento tarifas, disponibilidad y lo que incluye.`;
  return candidate.length <= INFO_MESSAGE_MAX ? candidate : DEFAULT_INFO_MESSAGE;
}

/** Quién ve el WhatsApp verificado. «miembros» es el valor antiguo y equivale a «registrados». */
export type WhatsappVisibility = 'publico' | 'registrados' | 'desactivado';

export const WHATSAPP_VISIBILITY_LABELS: Record<WhatsappVisibility, string> = {
  publico: 'Público',
  registrados: 'Solo registrados',
  desactivado: 'Desactivado',
};

export function parseWhatsappVisibility(value: unknown): WhatsappVisibility {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'publico') return 'publico';
  if (raw === 'desactivado') return 'desactivado';
  return 'registrados';
}

/** «publico»: cualquiera. «registrados»: cuenta registrada. «desactivado»: nadie, salvo la dueña. */
export function whatsappVisibleTo(visibility: WhatsappVisibility, viewerIsGhost: boolean): boolean {
  if (visibility === 'desactivado') return false;
  if (visibility === 'publico') return true;
  return !viewerIsGhost;
}

/**
 * Número de WhatsApp en formato internacional, solo dígitos (8–15, E.164).
 * Colombia (57): 57 + 10 dígitos de celular que empiezan por 3. Un celular colombiano de 10 dígitos sin indicativo se completa con 57.
 */
export function normalizeWhatsapp(raw: unknown): { ok: true; number: string } | { ok: false; error: string } {
  let digits = String(raw || '').replace(/[^\d]/g, '');
  if (/^3\d{9}$/.test(digits)) digits = `57${digits}`;
  if (digits.length < 8 || digits.length > 15 || digits.startsWith('0')) {
    return { ok: false, error: 'Escribe el número con indicativo de país (ej. 573001234567).' };
  }
  if (digits.startsWith('57') && !/^573\d{9}$/.test(digits)) {
    return { ok: false, error: 'Número de Colombia no válido: 57 + celular de 10 dígitos que empieza por 3.' };
  }
  return { ok: true, number: digits };
}

export const MODEL_TYPES = ['chica', 'hombre', 'pareja', 'trans'] as const;

export type ModelType = (typeof MODEL_TYPES)[number];

export const MODEL_TYPE_LABELS: Record<ModelType, string> = {
  chica: 'Chica',
  hombre: 'Hombre',
  pareja: 'Pareja',
  trans: 'Trans',
};

/** «Qué quiero ver»: etiquetas en plural para el selector de preferencias. */
export const WANT_TYPE_LABELS: Record<ModelType, string> = {
  chica: 'Mujeres',
  hombre: 'Hombres',
  pareja: 'Parejas',
  trans: 'Trans',
};

/** Preferencia «Qué quiero ver». Lista vacía = aún no elegida (se trata como todas). */
export function parseWantTypes(value: unknown): ModelType[] {
  let raw: unknown[] = [];
  if (Array.isArray(value)) raw = value;
  else if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      raw = Array.isArray(parsed) ? parsed : [];
    } catch {
      raw = value.split(',');
    }
  }
  const picked = new Set(raw.map((item) => String(item).trim().toLowerCase()));
  if (picked.has('todas')) return [...MODEL_TYPES];
  return MODEL_TYPES.filter((type) => picked.has(type));
}

export function parseModelType(value: unknown, fallbackProfileType?: unknown): ModelType {
  const raw = String(value || '').trim().toLowerCase();
  if ((MODEL_TYPES as readonly string[]).includes(raw)) return raw as ModelType;
  const legacy = String(fallbackProfileType || '').trim().toLowerCase();
  if (legacy === 'hombre') return 'hombre';
  if (legacy === 'pareja') return 'pareja';
  return 'chica';
}

export const RATE_MAX = 10000;

export interface ModelRate {
  rateMin: number;
  rateMax: number;
  rateOnRequest: boolean;
}

/** Normalizes an hourly rate. Missing or invalid numbers fall back to "a consultar". */
export function parseRate(min: unknown, max: unknown, onRequest: unknown): ModelRate {
  const lo = Math.round(Number(min) || 0);
  const hi = Math.round(Number(max) || 0);
  const ask = onRequest === true || onRequest === 1 || onRequest === '1' || onRequest === 'true';
  if (ask || lo <= 0 || lo > RATE_MAX) return { rateMin: 0, rateMax: 0, rateOnRequest: true };
  const top = hi >= lo && hi <= RATE_MAX ? hi : lo;
  return { rateMin: lo, rateMax: top, rateOnRequest: false };
}

export function rateLabel(rate: Partial<ModelRate> | null | undefined): string {
  if (!rate || rate.rateOnRequest || !rate.rateMin) return 'A consultar';
  if (!rate.rateMax || rate.rateMax === rate.rateMin) return `$${rate.rateMin} / h`;
  return `$${rate.rateMin}–${rate.rateMax} / h`;
}

/** Horario de atención. days: 0 = lunes … 6 = domingo. «to» antes que «from» = cruza la medianoche. */
export type ScheduleMode = 'consultar' | '24h' | 'horario';

export interface ModelSchedule {
  mode: ScheduleMode;
  days: number[];
  from: string;
  to: string;
}

export const SCHEDULE_DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const DEFAULT_SCHEDULE: ModelSchedule = { mode: 'consultar', days: ALL_DAYS, from: '10:00', to: '23:00' };

const TIME_RE = /^([01]\d|2[0-3]):(00|30)$/;

/** Validates a schedule sent by the model. Empty/unknown input means «A consultar». */
export function parseSchedule(value: unknown): { ok: true; schedule: ModelSchedule } | { ok: false; error: string } {
  let raw: unknown = value;
  if (typeof raw === 'string') {
    if (!raw.trim()) return { ok: true, schedule: { ...DEFAULT_SCHEDULE } };
    try {
      raw = JSON.parse(raw);
    } catch {
      return { ok: false, error: 'Horario inválido.' };
    }
  }
  if (!raw || typeof raw !== 'object') return { ok: true, schedule: { ...DEFAULT_SCHEDULE } };
  const input = raw as Partial<ModelSchedule>;
  const mode: ScheduleMode = input.mode === '24h' || input.mode === 'horario' ? input.mode : 'consultar';
  const days = Array.isArray(input.days)
    ? [...new Set(input.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b)
    : ALL_DAYS;
  const from = String(input.from || DEFAULT_SCHEDULE.from);
  const to = String(input.to || DEFAULT_SCHEDULE.to);
  if (mode === 'consultar') return { ok: true, schedule: { ...DEFAULT_SCHEDULE } };
  if (days.length === 0) return { ok: false, error: 'Elige al menos un día.' };
  if (mode === 'horario') {
    if (!TIME_RE.test(from) || !TIME_RE.test(to)) return { ok: false, error: 'Usa horas en punto o y media.' };
    if (from === to) return { ok: false, error: 'La hora de inicio y fin no pueden ser iguales.' };
  }
  return { ok: true, schedule: { mode, days, from: mode === 'horario' ? from : DEFAULT_SCHEDULE.from, to: mode === 'horario' ? to : DEFAULT_SCHEDULE.to } };
}

export function scheduleOf(value: unknown): ModelSchedule {
  const parsed = parseSchedule(value);
  return parsed.ok ? parsed.schedule : { ...DEFAULT_SCHEDULE };
}

/** "10 am", "11:30 pm". */
export function timeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'am' : 'pm';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? `:${String(m).padStart(2, '0')}` : ''} ${suffix}`;
}

/** "Todos los días", "Lun–Vie", "Lun, Mié, Sáb". */
export function daysLabel(days: readonly number[]): string {
  if (days.length === 7) return 'Todos los días';
  const contiguous = days.length > 2 && days.every((day, index) => index === 0 || day === days[index - 1] + 1);
  if (contiguous) return `${SCHEDULE_DAYS[days[0]]}–${SCHEDULE_DAYS[days[days.length - 1]]}`;
  return days.map((day) => SCHEDULE_DAYS[day]).join(', ');
}

export function scheduleLabel(schedule: ModelSchedule | null | undefined): string {
  if (!schedule || schedule.mode === 'consultar') return 'A consultar';
  const time = schedule.mode === '24h' ? '24 horas' : `${timeLabel(schedule.from)} – ${timeLabel(schedule.to)}`;
  return `${daysLabel(schedule.days)} · ${time}`;
}

export function defaultServicesFor(id: number): ModelService[] {
  const picks: ModelService[][] = [
    ['Cenas y eventos', 'Acompañamiento', 'Masajes', 'Novia por un día'],
    ['Encuentro suave', 'Masajes', 'Videollamada', 'Show privado'],
    ['Encuentro completo', 'Cenas y eventos', 'Viajes', 'Acompañamiento'],
    ['Masajes', 'Acompañamiento', 'Novia por un día', 'Encuentro suave'],
    ['Cenas y eventos', 'Encuentro suave', 'Show privado', 'Videollamada'],
    ['Encuentro completo', 'Acompañamiento', 'Masajes', 'Viajes'],
  ];
  return picks[Math.abs(id) % picks.length];
}
