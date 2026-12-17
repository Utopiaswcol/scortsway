import { scryptSync } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { BONDS, INTERESTS, LIMITS, PRACTICES, type Role, type Taste } from '../sway/affinity';

/** Shared password for all @sway.demo accounts — safe for trials only. */
export const DEMO_LOGIN_PASSWORD = 'SwayDemo2025!';

const DEMO_SALT = 'swaycolombiademo2025v1';
export const DEMO_PASSWORD_HASH = `${DEMO_SALT}:${scryptSync(DEMO_LOGIN_PASSWORD, DEMO_SALT, 32).toString('hex')}`;

export const DEMO_EMAIL_DOMAIN = '@sway.demo';
export const DEMO_TARGET_COUNT = 120;

type ProfileType = 'hombre' | 'mujer' | 'pareja' | '';

type SeekGender = 'hombres' | 'mujeres' | 'parejas';

interface ProfileRowSeed {
  id?: number;
  alias: string;
  role: Role;
  profile_type: ProfileType;
  city: string;
  age_min: number;
  age_max: number;
  seeks: string;
  seek_genders: string;
  visible_to: string;
  seek_age_min: number;
  seek_age_max: number;
  prefs_done: number;
  styles: string;
  bio: string;
  photo: string;
  affinity: number;
  axes: string;
  bond: string;
  limits: string;
  interests: string;
  taste_version: number;
  verified_app: number;
  verified_users: number;
  active: number;
  adaptive_answers: string;
  style_phrases: string;
  preview_profile_seen: number;
  preview_used: number;
  preview_profile_id: number;
  preview_ids: string;
  adaptive_done: number;
}

export interface DemoSeedHooks {
  insertUser: (email: string, passwordHash: string, isSuper: number, profile: Omit<ProfileRowSeed, 'id'>, demoSeed?: number) => number;
  person: (
    alias: string, city: string, ageMin: number, ageMax: number, bio: string, photo: string,
    taste: Taste, app: number, users: number, active: number, profileType?: ProfileType
  ) => Omit<ProfileRowSeed, 'id'>;
  upsertConnection: (fromId: number, toId: number, status: 'pending' | 'accepted' | 'rejected') => void;
}

const CITIES = [
  { slug: 'bogota', name: 'Bogotá' },
  { slug: 'cali', name: 'Cali' },
  { slug: 'medellin', name: 'Medellín' },
] as const;

const MALE_NAMES = [
  'Mateo', 'Santiago', 'Nicolás', 'Tomás', 'Sebastián', 'Daniel', 'Alejandro', 'Diego', 'Juan Pablo', 'Simón',
  'Emilio', 'Martín', 'Gabriel', 'Ricardo', 'Hernán', 'Óscar', 'Camilo', 'Esteban', 'Iván', 'Rodrigo',
  'Mauricio', 'Felipe', 'Andrés', 'Julián', 'César', 'Pablo', 'Luis', 'Carlos', 'Héctor', 'Álvaro',
  'Brayan', 'Stiven', 'Jeison', 'Yeferson', 'Duván', 'Cristian', 'Fabián', 'Leonardo', 'Samuel', 'David',
];

const FEMALE_NAMES = [
  'Valeria', 'Isabella', 'Mariana', 'Daniela', 'Laura', 'Paula', 'Carolina', 'Natalia', 'Andrea', 'Sara',
  'Juliana', 'Camila', 'Diana', 'Lorena', 'Manuela', 'Alejandra', 'Claudia', 'Tatiana', 'Melissa', 'Angélica',
  'Viviana', 'Lina', 'Sofía', 'Estefanía', 'Paola', 'Karen', 'Yina', 'Mayerly', 'Leidy', 'Jhoana',
  'Salomé', 'Antonella', 'Lucía', 'Gabriela', 'Fernanda', 'Ximena', 'Mónica', 'Eliana', 'Jimena', 'Catalina',
];

const COUPLE_NAMES = [
  'Felipe & Juliana', 'Laura & Andrés', 'Marina & Leo', 'Santi & Vale', 'Pablo & Dani', 'Camilo & Paula',
  'Diego & Lina', 'Tomás & Isa', 'Nico & Mara', 'Juan & Fer', 'Ricardo & Clau', 'Óscar & Taty',
  'Gabriel & Ale', 'Martín & Vale', 'Hernán & Pau', 'Emilio & Caro', 'Iván & Naty', 'Rodrigo & Dani',
  'Mauricio & Andrea', 'Cristian & Yina', 'Esteban & Leidy', 'Samuel & Lucho', 'David & Meli', 'Fabián & Jho',
  'Leonardo & Salomé', 'Brayan & Mayerly', 'Stiven & Angie', 'Jeison & Karen', 'Yeferson & Estef', 'Duván & Xime',
  'Mateo & Lucía', 'Santiago & Gabo', 'Daniel & Eliana', 'Alejandro & Jimena', 'Sebastián & Catalina', 'Simón & Antonella',
  'Carlos & Manuela', 'Luis & Lorena', 'Pablo & Sara', 'Andrés & Claudia',
];

const MALE_PHOTOS = [
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1539579156438-275a3cb17eea?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1552374196-1ab2a937643c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1583864697804-e63ff780956b?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1504257432389-52343af06c20?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1496345875659-11f7dd282d1d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1528892954713-f1a6e0d146e8?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1499996860823-5214fcc73f3d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1615109398623-88346a601842?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1618886614638-80e3c103d31a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1633332755192-727a05c4013d?auto=format&fit=crop&w=800&q=80',
];

const FEMALE_PHOTOS = [
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1520813792240-56fc4a3765a7?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1525134479668-1bee5c7efb65?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1502685104226-ee32379fefbe?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1592621385612-4d7129426424?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1607746882042-944635dfe10e?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1619895862022-09114b4ac4b4?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1554151228-14d9def656e4?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1546961329-78bef0414d7c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1557053910-d9eadeed1c58?auto=format&fit=crop&w=800&q=80',
];

const COUPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1511988617509-a57c8a288659?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1606800052052-a08af8348860?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1494774157368-9e508b6b7c3a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1516589091380-5d8e87df6999?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1474552226712-ac0f0961a954?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1513271778271-3f2f0c0d1e2f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80',
];

const LIFESTYLE = [
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1551218808-94e220e084d2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1528605105345-5344ea20e269?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
];

const BIO_OPENERS: Record<ProfileType, string[]> = {
  hombre: [
    'En {city}. Soft swap, cenas largas y acuerdo claro antes de cualquier plan.',
    'Hombre en {city}. Busco pareja o mujer con calma, vino y conversación honesta.',
    'Perfil en {city}: primero la charla, luego vemos hasta dónde llegamos.',
    'Solo selectivo en {city}. Me gusta el ritmo lento y los límites escritos.',
  ],
  mujer: [
    'En {city}. Me sumo a parejas con respeto, risas y acuerdo por escrito.',
    'Mujer en {city}. Tríos con calma, cena primero, química después.',
    'Diseño mi propio ritmo en {city}: conversación, vino, y cada uno decide.',
    'Unicornio con criterio en {city}. Busco parejas que juegan juntas y cuidan el espacio.',
  ],
  pareja: [
    'Pareja en {city}. Casa en calma, los dos participamos y hablamos claro.',
    'Somos pareja en {city}: cenas pequeñas, luz baja, sin prisa.',
    'En {city} buscamos mujer sola u otra pareja. Acuerdo antes del plan.',
    'Pareja estable en {city}. Full swap solo con química y confianza previa.',
  ],
};

const POST_TEXT = [
  'Esta semana abrimos la agenda para una cena pequeña. DM con calma.',
  'Buscamos gente que hable claro y ría fuerte. Nada de presiones.',
  'Hoy prefiero un vino largo antes que planes improvisados.',
  'Si ya leíste el perfil, escribe con intención. No con copy-paste.',
  'Domingo de jazz y conversación. Sin dirección pública.',
  'Quien diga que el acuerdo mata el deseo, no ha cenado bien.',
  'Foto del barrio esta noche. La ciudad también juega.',
  'Soft swap, risas y respeto. Eso es todo por ahora.',
  'Nuevo en la sala. Saludo corto y perfil completo.',
  'Plan hotel solo si la charla ya fluyó una semana.',
  'Galería actualizada: luces bajas y mesa puesta.',
  'Busco química primero. El resto se conversa.',
  'Hoy estoy en modo plan corto. Escribe si te late el ritmo.',
  'Privado para conexiones: una foto de la terraza.',
  '¿Cena el viernes o brunch el domingo? Tú decides el tono.',
  'Límites claros, humor fácil y cero prisa.',
];

const CHAT_LINES = [
  ['Hola. Leí tu bio y me cuadra el ritmo.', '¿Te parece una cena sin apuro el jueves?'],
  ['Buenas. Me gustó tu post del vino.', 'Si quieres, seguimos por aquí con calma.'],
  ['¿Sigues buscando pareja para plan corto?', 'Nosotros vamos despacio y con acuerdo escrito.'],
  ['Gracias por conectar.', 'Cuéntame qué límites son no negociables para ti.'],
  ['Me encantó tu galería.', '¿Café primero o cena directa?'],
  ['Flirty mode on 😏', 'Pero en serio: ¿preservativo siempre? Para mí sí.'],
  ['Te mando una foto solo si te parece.', 'Dime y la desbloqueo cuando quieras.'],
  ['Armamos algo para el finde?', 'Somos tres en la conversación si te late.'],
];

function pick<T>(list: readonly T[], index: number) {
  return list[index % list.length];
}

function roleFromType(type: ProfileType): Role {
  if (type === 'mujer') return 'solo_female';
  if (type === 'pareja') return 'couple';
  return 'solo_male';
}

function seeksFor(type: ProfileType, variant: number): string[] {
  if (type === 'hombre') {
    const opts = [['Pareja', 'Mujer'], ['Mujer'], ['Pareja'], ['Pareja', 'Mujer'], ['Mujer', 'Pareja']] as const;
    return [...pick(opts, variant)];
  }
  if (type === 'mujer') {
    const opts = [['Pareja', 'Hombre'], ['Hombre'], ['Pareja'], ['Hombre', 'Pareja']] as const;
    return [...pick(opts, variant)];
  }
  const opts = [['Mujer', 'Pareja'], ['Hombre', 'Pareja'], ['Mujer'], ['Hombre'], ['Pareja']] as const;
  return [...pick(opts, variant)];
}

function gendersFromSeeks(seeks: string[]): SeekGender[] {
  const out: SeekGender[] = [];
  if (seeks.includes('Hombre')) out.push('hombres');
  if (seeks.includes('Mujer')) out.push('mujeres');
  if (seeks.includes('Pareja')) out.push('parejas');
  return out;
}

function tasteFor(type: ProfileType, variant: number): Taste {
  const role = roleFromType(type);
  const seeks = seeksFor(type, variant);
  const bonds = BONDS.map((b) => b.id);
  const bond = pick(bonds, variant + (type === 'pareja' ? 1 : type === 'mujer' ? 2 : 0));
  const styleCount = 1 + (variant % 3);
  const styles = Array.from({ length: styleCount }, (_, i) => pick(PRACTICES, variant + i * 3))
    .filter((v, i, a) => a.indexOf(v) === i);
  const limitCount = 1 + (variant % 3);
  const limits = Array.from({ length: limitCount }, (_, i) => pick(LIMITS, variant + i * 2))
    .filter((v, i, a) => a.indexOf(v) === i);
  const interestCount = 1 + (variant % 4);
  const interests = Array.from({ length: interestCount }, (_, i) => pick(INTERESTS, variant + i * 5))
    .filter((v, i, a) => a.indexOf(v) === i);
  return { role, seeks, styles, bond, limits, interests };
}

function phrasesFor(taste: Taste): string[] {
  const seeks = taste.seeks.map((s) => {
    if (s === 'Hombre') return 'Busca hombres';
    if (s === 'Mujer') return 'Busca mujeres';
    return 'Busca parejas';
  });
  const style = taste.styles[0] ? taste.styles[0] : 'Cena';
  return [...seeks.slice(0, 2), `${style}, con calma`];
}

function emailFor(citySlug: string, index: number, type: ProfileType) {
  const tag = type === 'hombre' ? 'h' : type === 'mujer' ? 'm' : 'p';
  return `${citySlug}.${String(index).padStart(2, '0')}.${tag}${DEMO_EMAIL_DOMAIN}`;
}

export interface DemoSpec {
  email: string;
  alias: string;
  city: string;
  type: ProfileType;
  ageMin: number;
  ageMax: number;
  bio: string;
  photo: string;
  taste: Taste;
  phrases: string[];
  verifiedApp: number;
  verifiedUsers: number;
}

export function buildDemoSpecs(): DemoSpec[] {
  const specs: DemoSpec[] = [];
  let nameOffset = 0;
  for (const city of CITIES) {
    for (let i = 1; i <= 40; i++) {
      const type: ProfileType = i % 3 === 1 ? 'hombre' : i % 3 === 2 ? 'mujer' : 'pareja';
      const variant = i + nameOffset;
      const taste = tasteFor(type, variant);
      const cityTag = city.slug === 'medellin' ? 'Mde' : city.slug === 'cali' ? 'Cali' : 'Bta';
      const uniqueAlias =
        type === 'mujer'
          ? `${pick(FEMALE_NAMES, variant)}_${cityTag}`
          : type === 'hombre'
            ? `${pick(MALE_NAMES, variant)}_${cityTag}`
            : `${pick(COUPLE_NAMES, variant)} · ${cityTag}`;
      const ageBase = type === 'pareja' ? 30 + (variant % 12) : 24 + (variant % 18);
      const ageMin = type === 'pareja' ? ageBase : ageBase;
      const ageMax = type === 'pareja' ? ageBase + 3 + (variant % 4) : ageBase;
      const bio = `${pick(BIO_OPENERS[type], variant).replace('{city}', city.name)} ${
        variant % 2 === 0 ? 'Gustos propios y sin prisa.' : 'Cada encuentro es distinto.'
      }`;
      const photoPool = type === 'hombre' ? MALE_PHOTOS : type === 'mujer' ? FEMALE_PHOTOS : COUPLE_PHOTOS;
      // Spread faces across the pool so neighboring cards rarely share the same photo.
      const photo = photoPool[(variant * 3 + i + nameOffset) % photoPool.length];
      specs.push({
        email: emailFor(city.slug, i, type),
        alias: uniqueAlias,
        city: city.name,
        type,
        ageMin,
        ageMax,
        bio,
        photo,
        taste,
        phrases: phrasesFor(taste),
        // Buckets: 0–5 approved ✅ · 6–7 pending · 8 rejected · 9 none
        verifiedApp: (variant % 10) < 6 ? 1 : 0,
        verifiedUsers: variant % 3 === 0 ? 1 : 0,
      });
    }
    nameOffset += 40;
  }
  return specs;
}

function ensurePost(
  handle: DatabaseSync,
  authorId: number,
  body: string,
  mediaUrl = '',
  visibility = 'public',
  album = 0
) {
  const mediaKind = mediaUrl ? 'image' : '';
  const mediaJson = mediaUrl ? JSON.stringify([{ url: mediaUrl, kind: 'image' }]) : '[]';
  const exists = handle.prepare('SELECT id FROM posts WHERE author_id = ? AND body = ?').get(authorId, body) as { id: number } | undefined;
  if (exists) return exists.id;
  return Number(
    handle.prepare(
      'INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, album) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(authorId, body, mediaUrl, mediaKind, mediaJson, visibility, album).lastInsertRowid
  );
}

function ensureGallery(handle: DatabaseSync, ownerId: number, urls: string[]) {
  const stmt = handle.prepare(
    'INSERT INTO gallery (owner_id, url) SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM gallery WHERE owner_id = ? AND url = ?)'
  );
  for (const url of urls) stmt.run(ownerId, url, ownerId, url);
}

function ensureMessage(
  handle: DatabaseSync,
  senderId: number,
  recipientId: number,
  body: string,
  media = '[]',
  delivery = 'delivered',
  mediaAcceptance = ''
) {
  handle.prepare(
    `INSERT INTO messages (sender_id, recipient_id, body, media, delivery_state, media_acceptance)
     SELECT ?, ?, ?, ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM messages WHERE sender_id = ? AND recipient_id = ? AND body = ?)`
  ).run(senderId, recipientId, body, media, delivery, mediaAcceptance, senderId, recipientId, body);
}

export function furnishDemoProfiles(handle: DatabaseSync, hooks: DemoSeedHooks) {
  const existing = handle.prepare(
    `SELECT COUNT(*) AS n FROM users WHERE demo_seed = 1 OR email LIKE ?`
  ).get(`%${DEMO_EMAIL_DOMAIN}`) as { n: number };

  const specs = buildDemoSpecs();
  const idByEmail = new Map<string, number>();

  const updateProfile = handle.prepare(
    `UPDATE profiles SET alias = ?, city = ?, age_min = ?, age_max = ?, bio = ?, photo = ?, active = 1, prefs_done = 1,
      adaptive_done = 1, preview_used = 1, preview_profile_seen = 1, style_phrases = ?, adaptive_answers = ?,
      seeks = ?, styles = ?, bond = ?, limits = ?, interests = ?, role = ?, profile_type = ?,
      seek_genders = ?, visible_to = ?, seek_age_min = ?, seek_age_max = ?, verified_app = ?, verified_users = ?
     WHERE id = ?`
  );

  for (let specIndex = 0; specIndex < specs.length; specIndex++) {
    const spec = specs[specIndex];
    let rowId = (handle.prepare('SELECT id FROM users WHERE email = ?').get(spec.email) as { id: number } | undefined)?.id;
    if (!rowId) {
      const profile = hooks.person(
        spec.alias, spec.city, spec.ageMin, spec.ageMax, spec.bio, spec.photo,
        spec.taste, spec.verifiedApp, spec.verifiedUsers, 1, spec.type
      );
      rowId = hooks.insertUser(spec.email, DEMO_PASSWORD_HASH, 0, profile, 1);
    }
    const genders = gendersFromSeeks(spec.taste.seeks);
    const seekJson = JSON.stringify(genders);
    const visible =
      specIndex % 11 === 0
        ? JSON.stringify(['hombres', 'mujeres', 'parejas'] as SeekGender[])
        : seekJson;
    const seekAgeMin = 22 + (spec.ageMin % 6);
    const seekAgeMax = 42 + (spec.ageMax % 8);
    updateProfile.run(
      spec.alias, spec.city, spec.ageMin, spec.ageMax, spec.bio, spec.photo,
      JSON.stringify(spec.phrases), JSON.stringify({ picks: spec.taste.seeks.slice(0, 2), follow: 'Con calma' }),
      JSON.stringify(spec.taste.seeks), JSON.stringify(spec.taste.styles), spec.taste.bond,
      JSON.stringify(spec.taste.limits), JSON.stringify(spec.taste.interests),
      spec.taste.role, spec.type, seekJson, visible, seekAgeMin, seekAgeMax,
      spec.verifiedApp, spec.verifiedUsers, rowId
    );
    handle.prepare('UPDATE users SET demo_seed = 1 WHERE id = ?').run(rowId);
    idByEmail.set(spec.email, rowId);
  }

  if (existing.n < DEMO_TARGET_COUNT) {
    // fresh batch — stats already counted via upserts above
  }

  const allIds = [...idByEmail.values()];
  const markApp = handle.prepare(
    `INSERT INTO verifications (subject_id, author_id, kind) SELECT ?, NULL, 'app'
     WHERE NOT EXISTS (SELECT 1 FROM verifications WHERE subject_id = ? AND kind = 'app')`
  );
  const clearApp = handle.prepare(`DELETE FROM verifications WHERE subject_id = ? AND kind = 'app'`);
  const ensureReq = handle.prepare(
    `INSERT INTO verification_requests (user_id, photo, status, note, reviewed_at)
     SELECT ?, ?, ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM verification_requests WHERE user_id = ? AND status = ?)`
  );
  const markUser = handle.prepare(
    `INSERT INTO verifications (subject_id, author_id, kind) SELECT ?, ?, 'user'
     WHERE NOT EXISTS (SELECT 1 FROM verifications WHERE subject_id = ? AND author_id = ? AND kind = 'user')`
  );
  for (let idx = 0; idx < specs.length; idx++) {
    const spec = specs[idx];
    const id = idByEmail.get(spec.email);
    if (!id) continue;
    if (spec.verifiedApp) {
      markApp.run(id, id);
      handle.prepare(`DELETE FROM verification_requests WHERE user_id = ? AND status IN ('pending','rejected')`).run(id);
      ensureReq.run(
        id, spec.photo, 'approved', 'Aprobado: foto con nick legible junto al rostro.', '',
        id, 'approved'
      );
      handle.prepare(
        `UPDATE verification_requests SET reviewed_at = datetime('now'), note = 'Aprobado: foto con nick legible junto al rostro.'
         WHERE user_id = ? AND status = 'approved'`
      ).run(id);
    } else {
      clearApp.run(id);
      handle.prepare('UPDATE profiles SET verified_app = 0 WHERE id = ?').run(id);
      handle.prepare(`DELETE FROM verification_requests WHERE user_id = ? AND status = 'approved'`).run(id);
      const bucket = idx % 10;
      if (bucket === 6 || bucket === 7) {
        handle.prepare(`DELETE FROM verification_requests WHERE user_id = ? AND status = 'rejected'`).run(id);
        ensureReq.run(
          id, spec.photo, 'pending', 'En revisión asistida. Asegúrate de que el nick se lea bien.', '',
          id, 'pending'
        );
      } else if (bucket === 8) {
        handle.prepare(`DELETE FROM verification_requests WHERE user_id = ? AND status = 'pending'`).run(id);
        ensureReq.run(
          id, spec.photo, 'rejected', 'No se pudo leer el nick en la foto. Envía otra más clara.', '',
          id, 'rejected'
        );
        handle.prepare(
          `UPDATE verification_requests SET reviewed_at = datetime('now') WHERE user_id = ? AND status = 'rejected'`
        ).run(id);
      } else {
        // bucket 9: no official request yet
        handle.prepare(`DELETE FROM verification_requests WHERE user_id = ?`).run(id);
      }
    }
  }

  // Community “conozco en persona” vouchers — discrete from official ✅
  for (let i = 0; i < allIds.length; i += 4) {
    const subject = allIds[i];
    const a = allIds[(i + 1) % allIds.length];
    const b = allIds[(i + 2) % allIds.length];
    if (!subject || !a || subject === a) continue;
    markUser.run(subject, a, subject, a);
    if (b && b !== subject && i % 8 === 0) markUser.run(subject, b, subject, b);
    const userCount = handle.prepare(
      `SELECT COUNT(*) AS n FROM verifications WHERE subject_id = ? AND kind = 'user'`
    ).get(subject) as { n: number };
    handle.prepare('UPDATE profiles SET verified_users = ? WHERE id = ?').run(userCount.n > 0 ? 1 : 0, subject);
  }

  // Short “Busca plan” signals for trial liveliness
  try {
    handle.prepare(
      `UPDATE profiles SET plan_seeking = '', plan_until = ''
       WHERE id IN (SELECT id FROM users WHERE demo_seed = 1)`
    ).run();
    const stampPlan = handle.prepare(`UPDATE profiles SET plan_seeking = ?, plan_until = ? WHERE id = ?`);
    for (let i = 0; i < allIds.length; i += 5) {
      const id = allIds[i];
      if (!id) continue;
      const mode = i % 10 === 0 ? 'hoy' : 'semana';
      const until = new Date(Date.now() + (mode === 'hoy' ? 14 : 80) * 3600_000).toISOString();
      stampPlan.run(mode, until, id);
    }
  } catch {
    /* older DBs without plan columns — migrate adds them on boot */
  }

  for (let idx = 0; idx < specs.length; idx++) {
    const spec = specs[idx];
    const authorId = idByEmail.get(spec.email);
    if (!authorId) continue;
    const variant = idx;
    // Varied galleries: some sparse, some rich; always distinct lifestyle shots.
    const gallery: string[] = [spec.photo];
    const extraCount = variant % 5; // 0..4 extras
    for (let g = 0; g < extraCount; g++) {
      gallery.push(pick(LIFESTYLE, variant * 2 + g + 1));
    }
    if (variant % 7 === 0) gallery.push(pick(LIFESTYLE, variant + 9));
    ensureGallery(handle, authorId, [...new Set(gallery)]);

    const tag = `${spec.alias.split(/[_\s·]/)[0]} · ${spec.city}`;
    const postA = `${pick(POST_TEXT, variant)} — ${tag}`;
    const postB = `${pick(POST_TEXT, variant + 5)} (${spec.city})`;
    ensurePost(handle, authorId, postA, variant % 2 === 0 ? pick(LIFESTYLE, variant) : '', 'public');
    ensurePost(handle, authorId, postB, variant % 3 === 0 ? pick(LIFESTYLE, variant + 4) : '', 'public');
    if (variant % 3 === 1) {
      ensurePost(
        handle,
        authorId,
        `Privado · ${tag}: algo solo para quienes ya conectamos.`,
        pick(LIFESTYLE, variant + 2),
        'private'
      );
    }
    if (variant % 5 === 2) {
      ensurePost(
        handle,
        authorId,
        `Álbum · ${tag}`,
        pick(LIFESTYLE, variant + 1),
        'public',
        1
      );
    }
    if (variant % 8 === 0) {
      ensurePost(handle, authorId, `Texto corto sin foto · ${tag}`, '', 'public');
    }
  }

  for (let i = 0; i < allIds.length - 1; i += 3) {
    const a = allIds[i];
    const b = allIds[i + 1];
    const c = allIds[i + 2];
    if (!a || !b) continue;
    const status: 'accepted' | 'pending' = i % 6 === 0 ? 'accepted' : 'pending';
    hooks.upsertConnection(a, b, status);
    if (c && i % 9 === 0) hooks.upsertConnection(b, c, 'accepted');
  }

  for (let i = 0; i < specs.length; i += 7) {
    const specA = specs[i];
    const specB = specs[i + 3];
    if (!specA || !specB) continue;
    const idA = idByEmail.get(specA.email);
    const idB = idByEmail.get(specB.email);
    if (!idA || !idB) continue;
    const lines = pick(CHAT_LINES, i);
    ensureMessage(handle, idA, idB, lines[0]);
    ensureMessage(handle, idB, idA, lines[1] || 'Me parece bien. Hablemos con calma.');
    if (i % 14 === 0) {
      const media = JSON.stringify([{ url: pick(LIFESTYLE, i), kind: 'image', blur: true }]);
      ensureMessage(handle, idA, idB, 'Te comparto una foto en blur hasta que digas.', media, 'delivered', '');
    }
  }

  const reactStmt = handle.prepare(
    `INSERT INTO reactions (post_id, user_id, kind) SELECT ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM reactions WHERE post_id = ? AND user_id = ?)`
  );
  for (let i = 0; i < allIds.length; i += 5) {
    const authorId = allIds[i];
    const reactorId = allIds[(i + 2) % allIds.length];
    const post = handle.prepare('SELECT id FROM posts WHERE author_id = ? ORDER BY id LIMIT 1').get(authorId) as { id: number } | undefined;
    if (post && reactorId) reactStmt.run(post.id, reactorId, 'like', post.id, reactorId);
  }

  const eventHosts = [
    { city: 'Bogotá', title: 'Cena íntima Chapinero', day: 'Viernes, 8 pm', audience: 'Parejas', spots: 8 },
    { city: 'Bogotá', title: 'Brunch sin apuro Norte', day: 'Domingo, 11 am', audience: 'Todos', spots: 10 },
    { city: 'Cali', title: 'Tarde junto al río', day: 'Sábado, 5 pm', audience: 'Parejas', spots: 12 },
    { city: 'Cali', title: 'Noche de salsa y vino', day: 'Jueves, 9 pm', audience: 'Todos', spots: 14 },
    { city: 'Medellín', title: 'Rooftop El Poblado', day: 'Sábado, 7 pm', audience: 'Parejas', spots: 10 },
    { city: 'Medellín', title: 'Café y conversación', day: 'Miércoles, 6 pm', audience: 'Todos', spots: 8 },
  ];
  const ensureEvent = (
    hostId: number,
    city: string,
    title: string,
    day: string,
    audience: string,
    spots: number,
    mediaUrl: string,
    description: string
  ) => {
    const mediaJson = JSON.stringify([{ url: mediaUrl, kind: 'image' }]);
    const existingEv = handle.prepare('SELECT id FROM events WHERE host_id = ? AND title = ?').get(hostId, title) as { id: number } | undefined;
    if (existingEv) {
      handle.prepare(
        `UPDATE events SET day = ?, city = ?, audience = ?, spots = ?, visibility = 'public',
          media = ?, media_url = ?, media_kind = 'image', description = ?, closed = 0 WHERE id = ?`
      ).run(day, city, audience, spots, mediaJson, mediaUrl, description, existingEv.id);
      return;
    }
    handle.prepare(
      `INSERT INTO events (host_id, title, day, city, audience, spots, visibility, media, media_url, media_kind, description, closed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'public', ?, ?, 'image', ?, 0, datetime('now'))`
    ).run(hostId, title, day, city, audience, spots, mediaJson, mediaUrl, description);
  };

  for (let ei = 0; ei < eventHosts.length; ei++) {
    const ev = eventHosts[ei];
    const hostSpec = specs.find((s) => s.city === ev.city && s.type === 'pareja') || specs.find((s) => s.city === ev.city);
    const hostId = hostSpec ? idByEmail.get(hostSpec.email) : allIds[ei];
    if (!hostId) continue;
    const mediaUrl = pick(LIFESTYLE, ei + 2);
    ensureEvent(
      hostId, ev.city, ev.title, ev.day, ev.audience, ev.spots, mediaUrl,
      `Plan en ${ev.city}: ambiente sexosfera, poca gente, acuerdo claro. Sin dirección pública.`
    );
  }

  return { count: idByEmail.size, specs, idByEmail };
}

function hasAnyConnection(handle: DatabaseSync, a: number, b: number) {
  const row = handle.prepare(
    `SELECT 1 AS ok FROM connections
     WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) LIMIT 1`
  ).get(a, b, b, a) as { ok: number } | undefined;
  return Boolean(row);
}

/** Seed inbox, invites and chats around the real test account so the app feels full. */
export function enrichTestAccount(
  handle: DatabaseSync,
  viewerId: number,
  hooks: Pick<DemoSeedHooks, 'upsertConnection'>,
  demoIds: number[]
) {
  if (!viewerId || demoIds.length === 0) return;

  const pendingFrom = demoIds.filter((_, i) => i % 9 === 0).slice(0, 8);
  for (const fromId of pendingFrom) {
    if (fromId === viewerId || hasAnyConnection(handle, fromId, viewerId)) continue;
    hooks.upsertConnection(fromId, viewerId, 'pending');
  }

  const acceptedWith = demoIds.filter((_, i) => i % 11 === 2).slice(0, 10);
  for (const peerId of acceptedWith) {
    if (peerId === viewerId || hasAnyConnection(handle, viewerId, peerId)) continue;
    hooks.upsertConnection(viewerId, peerId, 'accepted');
  }

  const outgoingPending = demoIds.filter((_, i) => i % 13 === 1).slice(0, 4);
  for (const toId of outgoingPending) {
    if (toId === viewerId || hasAnyConnection(handle, viewerId, toId)) continue;
    hooks.upsertConnection(viewerId, toId, 'pending');
  }

  const chatPeers = demoIds.filter((_, i) => i % 6 === 0).slice(0, 12);
  for (let i = 0; i < chatPeers.length; i++) {
    const peerId = chatPeers[i];
    if (!peerId || peerId === viewerId) continue;
    const lines = pick(CHAT_LINES, i + 2);
    ensureMessage(handle, peerId, viewerId, lines[0], '[]', i % 3 === 0 ? 'delivered' : 'sent');
    if (i % 2 === 0) {
      ensureMessage(handle, viewerId, peerId, lines[1] || 'Me late. Hablemos con calma.');
    }
    if (i % 4 === 0) {
      const media = JSON.stringify([{ url: pick(LIFESTYLE, i + 3), kind: 'image' }]);
      ensureMessage(handle, peerId, viewerId, 'Te dejo una foto. Dime si la abrimos.', media, 'delivered', 'pending');
    }
  }

  // Make the test feed lively: likes + comments on the viewer's public posts.
  const viewerPosts = handle.prepare(
    `SELECT id FROM posts WHERE author_id = ? AND visibility = 'public' ORDER BY id DESC LIMIT 6`
  ).all(viewerId) as { id: number }[];
  const reactStmt = handle.prepare(
    `INSERT INTO reactions (post_id, user_id, kind) SELECT ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM reactions WHERE post_id = ? AND user_id = ?)`
  );
  const commentStmt = handle.prepare(
    `INSERT INTO comments (post_id, author_id, body)
     SELECT ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM comments WHERE post_id = ? AND author_id = ? AND body = ?)`
  );
  const commentBodies = [
    'Me gusta el tono. Escribe cuando quieras.',
    'Claro y sin prisa: eso se agradece.',
    'Si armamos cena, avísame.',
    'Buen ritmo. Conectemos.',
  ];
  for (let i = 0; i < viewerPosts.length; i++) {
    const postId = viewerPosts[i].id;
    const reactors = demoIds.filter((_, idx) => idx % 5 === i % 5).slice(0, 4);
    for (const reactorId of reactors) {
      if (reactorId === viewerId) continue;
      reactStmt.run(postId, reactorId, 'like', postId, reactorId);
    }
    const commenter = demoIds[(i * 7 + 3) % demoIds.length];
    if (commenter && commenter !== viewerId) {
      const body = pick(commentBodies, i);
      commentStmt.run(postId, commenter, body, postId, commenter, body);
    }
  }

  // A couple of demo people seeking plan today stay connected to the test viewer.
  try {
    const stampPlan = handle.prepare(`UPDATE profiles SET plan_seeking = ?, plan_until = ? WHERE id = ?`);
    const untilHoy = new Date(Date.now() + 18 * 3600_000).toISOString();
    stampPlan.run('hoy', untilHoy, viewerId);
    for (const peerId of demoIds.filter((_, i) => i % 5 === 0).slice(0, 6)) {
      stampPlan.run('hoy', untilHoy, peerId);
    }
  } catch {
    /* plan columns optional on old DBs */
  }
}