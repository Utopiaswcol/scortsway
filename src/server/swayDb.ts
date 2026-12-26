import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Express, Request, Response, NextFunction } from 'express';
import { BONDS, INTERESTS, LIMITS, PRACTICES, ROOM, parseAge, parseEmail, readAffinity, readSelf, type Role, type Taste } from '../sway/affinity';
import { QUIZ_BLOCK, questionsFor, tasteFromAnswers, type ProfilePick } from '../sway/questions';
import { applyAdaptive, normalizeAdaptive, phrasesFrom, type AdaptiveAnswers } from '../sway/adaptive';
import { cityName, sameCity } from '../sway/cityName';
import { cityCentroid, cityHasSectors, demoSectorFor, parseSector, sectorCentroid } from '../sway/sectors';
import { validateNick } from '../sway/nickRules';
import { validatePassword } from '../sway/passwordRules';
import { BOOST_DURATION_HOURS, CREATOR_USD_PER_TOKEN, DAILY_RECHARGE_LIMIT_TOKENS, DAILY_RECHARGE_LIMIT_USD, DEFAULT_INFO_MESSAGE, INFO_MESSAGE_MAX, INFO_MESSAGE_MIN, INFO_REQUEST_BODY, INFO_REQUEST_FALLBACK, MAX_SERVICE_TAGS, MEMBERSHIP_DAYS, FIRST_MEMBERSHIP_GIFT_TOKENS, MEMBERSHIP_GIFT_TOKENS, MEMBERSHIP_PRICE_COP, MIN_WITHDRAWAL_TOKENS, MIN_WITHDRAWAL_USD, MODEL_TYPES, PAYOUT_ETA_LABEL, PAYOUT_HOLD_DAYS, PRIMARY_SERVICES, SECONDARY_SERVICES, SOLO_CONVERSAR, TOKEN_CUSTOM_MAX, TOKEN_CUSTOM_MIN, TOKEN_LEDGER_LABELS, TOKEN_PACKS, TOKEN_PRICE_USD, USER_USD_PER_TOKEN, WEEKLY_RECHARGE_LIMIT_TOKENS, WEEKLY_RECHARGE_LIMIT_USD, ATTRIBUTE_KEYS, MAX_FEATURED_ATTRS, NOVIA_DESC_MAX, NOVIA_DESC_MIN, attributesOf, boostCostForCity, boostHoursLeft, defaultServicesFor, demoAttributesFor, demoAudiencesFor, demoPlacesFor, getCurrentCutoffWindow, hasLegacyServiceTags, isCutoffDay, isSecondaryService, isSoloConversar, mainServicesReady, memberBadgeFor, memberPrice, membershipPlanMeta, normalizeFeaturedAttrs, noviaOfferReady, parseAttributeFilter, parseAttributes, parseMembershipPlan, parseModelLanguages, parseNoviaDescription, parseNoviaEnabled, parseNoviaPrice, parseServiceAudiences, parseServicePlaces, placesFromLegacyTags, normalizeExtraServices, parseEducationArea, normalizeModelServices, normalizeWhatsapp as normalizeModelWhatsapp, parseModelType, parseProfileKind, parseRate, parseSchedule, parseServices, parseUserLevel, parseWantTypes, parseWhatsappVisibility, scheduleOf, tokenPriceUsd, whatsappVisibleTo, isMemberTier, type AttributeKey, type EducationArea, type MemberBadge, type MembershipPlan, type ModelAttributes, type ModelLanguage, type ModelService, type ModelType, type ProfileKind, type ServiceAudience, type ServicePlace, type TokenLedgerKind, type UserLevel } from '../sway/services';
import { RASCA_DESC_MIN, RASCA_PHOTOS_MAX, RASCA_PHOTOS_MIN, RASCA_VIDEO_MAX_MB, gradeRascaKnowledge, parseRascaDescription, parseRascaPrice, parseRascaStatus, rascaApproved, rascaDescriptionReady } from '../sway/rasca';
import { enrichTestAccount, furnishDemoProfiles } from './demoSeed';
import {
  getBillingDescriptor,
  getCardPaymentsConfig,
  getMembershipConfig,
  getPayoutConfig,
  getPublicPaymentConfig,
  normalizeUsdtCurrency,
  PAYMENT_ECONOMY,
  usdtNetworkLabel,
} from './paymentConfig';
import {
  activePaymentProvider,
  initiatePaymentIntent,
  usdToCop,
  usdCopRate,
  parseNowPaymentsWebhook,
  parsePaymentWebhookEvent,
  paymentGatewaySummary,
  verifyCardWebhook,
  verifyNowPaymentsSignature,
  verifyPayuConfirmation,
  verifyWebhookSignature,
  verifyWompiEvent,
  gatewayPaidAmountCop,
} from './paymentProvider';
import { getActivePayoutProvider } from './payoutProvider';
import {
  getMediaStorage,
  isTrustedMediaUrl,
  parseDataUrlMedia,
  storeDataUrlIfNeeded,
  type MediaFolder,
} from './mediaStorage';
import { getMailStatus, sendAccountCreatedVerificationEmail, sendRecoveryEmail } from './swayMail';
import { probePostgres } from './swayPostgres';
import { openPostgresDatabase, type SwayDatabase } from './swayPgSync';
import { activeWhatsappProvider, sendWhatsappVerificationCode } from './whatsappProvider';
import {
  SECURITY_EVENT_LABELS,
  checkRateLimit,
  clearFailures,
  hashClientIp,
  isLockedOut,
  recordFailure,
  withTx,
} from './securityGuard';

type ProfileType = 'hombre' | 'mujer' | 'pareja' | '';

type SeekGender = 'hombres' | 'mujeres' | 'parejas';

interface ProfileRow {
  id: number;
  email: string;
  email_verified?: number;
  email_verified_at?: string;
  is_super: number;
  token_version?: number;
  suspended?: number;
  suspended_reason?: string;
  created_at?: string;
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
  plan_seeking: string;
  plan_until: string;
  partner_alias?: string;
  partner_email?: string;
  department?: string;
  age_band?: string;
  couple_composition?: string;
  last_active_at?: string;
  fan_club_price?: number;
  fan_club_enabled?: number;
  fan_club_bio?: string;
  payout_method?: string;
  payout_account?: string;
  profile_kind?: string;
  services?: string;
  solo_conversar?: number;
  novia_por_un_dia?: number;
  hugs_company?: number;
  novia_price?: number;
  novia_description?: string;
  rasca_status?: string;
  rasca_description?: string;
  rasca_price?: number;
  rasca_safety_accepted?: number;
  rasca_knowledge_ok?: number;
  rasca_knowledge_score?: number;
  rasca_applied_at?: string;
  rasca_reviewed_at?: string;
  rasca_review_note?: string;
  rasca_seeded?: number;
  user_level?: string;
  membership_until?: string;
  membership_plan?: string;
  model_type?: string;
  rate_min?: number;
  rate_max?: number;
  rate_on_request?: number;
  featured?: number;
  boost_until?: string;
  gift_tokens?: number;
  welcome_tokens_granted?: number;
  welcome_notice_seen?: number;
  first_membership_gift_granted?: number;
  first_membership_gift_notice_seen?: number;
  whatsapp?: string;
  auto_reply?: string;
  want_types?: string;
  online_toggle?: number;
  available?: number;
  whatsapp_verified?: number;
  whatsapp_visibility?: string;
  whatsapp_code?: string;
  whatsapp_code_expires?: string;
  live_links?: string;
  services_extra?: string;
  service_places?: string;
  serves_audiences?: string;
  languages?: string;
  attributes?: string;
  featured_attrs?: string;
  schedule?: string;
  intro_video_at?: string;
  geo_lat?: number | null;
  geo_lng?: number | null;
  sector?: string;
  official_account?: number;
  content_offer?: string;
  content_sale_enabled?: number;
  tips_enabled?: number;
  company_pref?: string;
  onboarding_test?: string;
  rasca_interest?: number;
  verification_note?: string;
  verification_submitted_at?: string;
  verification_reviewed_at?: string;
}

/** Soft onboarding: one quick profile peek on Explore, then complete-profile gate. */
const PREVIEW_MAX = 1;

interface PostMediaItem {
  url: string;
  kind: 'image' | 'video';
}

interface PostRow {
  id: number;
  author_id: number;
  body: string;
  created_at: string;
  media_url: string;
  media_kind: string;
  media: string;
  visibility: string;
  pinned: number;
  album: number;
  price_tokens?: number;
}

const POST_BODY_MAX = 140;
const MAX_POST_PHOTOS = 2;
const MAX_POST_MEDIA_CHARS = 12_000_000;

const SEEK_GENDERS = ['hombres', 'mujeres', 'parejas'] as const;

/** Default explorer targets by own profile role. */
function defaultSeekGenders(type: ProfileType): SeekGender[] {
  if (type === 'hombre') return ['mujeres', 'parejas'];
  if (type === 'mujer') return ['hombres', 'parejas'];
  return ['hombres', 'mujeres', 'parejas'];
}

function seeksFromGenders(genders: SeekGender[]) {
  const map: Record<SeekGender, string> = { hombres: 'Hombre', mujeres: 'Mujer', parejas: 'Pareja' };
  return genders.map((item) => map[item]);
}

function gendersFromSeeks(seeks: string[]): SeekGender[] {
  const out: SeekGender[] = [];
  if (seeks.includes('Hombre')) out.push('hombres');
  if (seeks.includes('Mujer')) out.push('mujeres');
  if (seeks.includes('Pareja')) out.push('parejas');
  return out;
}

function roleFromSeekGender(gender: SeekGender): Role {
  if (gender === 'mujeres') return 'solo_female';
  if (gender === 'parejas') return 'couple';
  return 'solo_male';
}

function seekGenderFromRole(role: Role): SeekGender | null {
  if (role === 'solo_female') return 'mujeres';
  if (role === 'couple') return 'parejas';
  if (role === 'solo_male') return 'hombres';
  return null;
}

function parseSeekGenders(value: string | undefined | null): SeekGender[] {
  const list = parseList(value || '[]');
  return SEEK_GENDERS.filter((item) => list.includes(item));
}

const PROFILE_TYPES = ['hombre', 'mujer', 'pareja'] as const;

function roleFromType(type: (typeof PROFILE_TYPES)[number]): Role {
  if (type === 'mujer') return 'solo_female';
  if (type === 'pareja') return 'couple';
  return 'solo_male';
}

function typeFromRole(role: Role): ProfileType {
  if (role === 'solo_female') return 'mujer';
  if (role === 'couple') return 'pareja';
  if (role === 'solo_male') return 'hombre';
  return '';
}

function resolveDbPath(): string {
  const configured = String(process.env.SWAY_DB_PATH || '').trim();
  if (configured) {
    const resolved = path.resolve(configured);
    try {
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
      return resolved;
    } catch (err) {
      console.warn(
        `[sway-db] No se pudo inicializar SWAY_DB_PATH=${resolved} (${(err as Error).message}). Usando fallback local ./data.`
      );
    }
  }
  if (process.env.NODE_ENV === 'production') {
    const renderDisk = '/var/data';
    try {
      if (fs.existsSync(renderDisk)) {
        fs.accessSync(renderDisk, fs.constants.W_OK);
        return path.join(renderDisk, 'scortsway.sqlite');
      }
    } catch {
      // Persistent disk not mounted or not writable.
    }
    console.warn(
      '[sway-db] Producción sin disco persistente en /var/data ni SWAY_DB_PATH. Los datos en ./data son efímeros; monta un Persistent Disk en Render o migra a PostgreSQL (DATABASE_URL).'
    );
  }
  const localDir = path.join(process.cwd(), 'data');
  const legacyLocal = path.join(localDir, 'sway.sqlite');
  if (fs.existsSync(legacyLocal)) return legacyLocal;
  return path.join(localDir, 'scortsway.sqlite');
}

const dbPath = resolveDbPath();
const dataDir = path.dirname(dbPath);
const secretPath = path.join(dataDir, 'session.secret');

const TEST_EMAIL = String(process.env.SWAY_SUPER_ADMIN_EMAIL || 'japyvivi@gmail.com').trim().toLowerCase();
const TEST_HASH = '20c2b28a8aae1303f7eda1fa5f4083fe:13b128c71711b86233b32640b1e53a77401be46823571a714002e8598a369c92';

function shouldSeedDemo(): boolean {
  const raw = String(process.env.SWAY_SEED_DEMO ?? '').trim().toLowerCase();
  if (raw === '1' || raw === 'true' || raw === 'yes') return true;
  if (raw === '0' || raw === 'false' || raw === 'no') return false;
  return process.env.NODE_ENV !== 'production';
}

let database: SwayDatabase | null = null;
let activeEngine: 'sqlite' | 'postgres' = 'sqlite';
let cachedSessionSecret: string | null = null;

function secret(): string {
  if (cachedSessionSecret) return cachedSessionSecret;
  const fromEnv = String(process.env.SWAY_SESSION_SECRET || '').trim();
  if (fromEnv) {
    if (process.env.NODE_ENV === 'production' && fromEnv.length < 32) {
      console.warn('[sway-auth] SWAY_SESSION_SECRET tiene menos de 32 caracteres. Usa un secreto más largo en producción.');
    }
    cachedSessionSecret = fromEnv;
    return cachedSessionSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    console.warn(
      `[sway-auth] SWAY_SESSION_SECRET no está definido en producción. Usando secreto persistente en ${secretPath} para no invalidar sesiones; defínelo como variable de entorno en Render.`
    );
  }
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(secretPath)) {
    fs.writeFileSync(secretPath, randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  cachedSessionSecret = fs.readFileSync(secretPath, 'utf8').trim();
  return cachedSessionSecret;
}

function ensureSuperAdminAccount() {
  const envEmail = String(process.env.SWAY_SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  const envPass = String(process.env.SWAY_SUPER_ADMIN_PASSWORD || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (envEmail && envPass) {
    if (envPass.length < 8) {
      console.warn('[sway-auth] SWAY_SUPER_ADMIN_PASSWORD debe tener al menos 8 caracteres. Se omitió su aplicación.');
      return;
    }
    const existing = db().prepare('SELECT id FROM users WHERE email = ?').get(envEmail) as { id: number } | undefined;
    const passHash = hashPassword(envPass);
    if (existing) {
      db().prepare('UPDATE users SET is_super = 1, password_hash = ? WHERE id = ?').run(passHash, existing.id);
      return;
    }
    const taste = ROOM[0]?.taste || {
      role: 'solo_male' as Role,
      seeks: ['Mujer', 'Pareja'],
      styles: ['Cena'],
      bond: 'social',
      limits: [],
      interests: [],
    };
    insertUser(
      envEmail,
      passHash,
      1,
      person('Admin', 'Bogotá', 30, 30, 'Cuenta de administración Scortsway.', '/brand/sexosfera-mark.png', taste, 1, 0, 1, 'hombre')
    );
    return;
  }

  if (isProd) {
    const anySuper = db().prepare('SELECT COUNT(*) AS n FROM users WHERE is_super = 1').get() as { n: number };
    if (!anySuper.n) {
      console.warn(
        '[sway-auth] Producción sin SWAY_SUPER_ADMIN_EMAIL / SWAY_SUPER_ADMIN_PASSWORD: no se creó ningún Super Admin automáticamente (no se usan claves hardcodeadas en producción).'
      );
    }
  }
}

function finishOpen() {
  migrate();
  if (activeEngine !== 'postgres' && shouldSeedDemo()) {
    seed();
  }
  ensureSuperAdminAccount();
  migrateCompanionKind();
  backfillModelTypes();
  clearLiveLinks();
  if (activeEngine !== 'postgres' && shouldSeedDemo()) {
    topUpDemoTags();
    seedDemoWhatsapp();
    seedDemoZones();
    seedDemoAttributes();
    seedDemoAudiences();
    seedShowcaseDemo();
    seedNoviaDemo();
    seedRascaDemo();
    seedDemoTestProfiles();
  }
  seedEducation();
  seedOfficialAccount();
  return database;
}

function db() {
  if (database) return database;
  const databaseUrl = String(process.env.DATABASE_URL || '').trim();
  if (databaseUrl) {
    try {
      database = openPostgresDatabase(databaseUrl);
      activeEngine = 'postgres';
      console.info('[sway-db] Motor activo: Postgres. SQLite queda como respaldo y no se borra.');
      return finishOpen();
    } catch (error) {
      database = null;
      activeEngine = 'sqlite';
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[sway-db] Postgres no abrió (${message}). Sigue SQLite en ${dbPath}.`);
    }
  }
  fs.mkdirSync(dataDir, { recursive: true });
  database = new DatabaseSync(dbPath);
  activeEngine = 'sqlite';
  database.exec('PRAGMA journal_mode = WAL');
  database.exec('PRAGMA synchronous = NORMAL');
  database.exec('PRAGMA busy_timeout = 5000');
  database.exec('PRAGMA temp_store = MEMORY');
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_super INTEGER NOT NULL DEFAULT 0,
      demo_seed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      alias TEXT NOT NULL,
      role TEXT NOT NULL,
      city TEXT NOT NULL,
      age_min INTEGER NOT NULL,
      age_max INTEGER NOT NULL,
      seeks TEXT NOT NULL,
      styles TEXT NOT NULL,
      bio TEXT NOT NULL,
      photo TEXT NOT NULL,
      affinity INTEGER NOT NULL,
      axes TEXT NOT NULL,
      bond TEXT NOT NULL DEFAULT 'social',
      limits TEXT NOT NULL DEFAULT '[]',
      interests TEXT NOT NULL DEFAULT '[]',
      taste_version INTEGER NOT NULL DEFAULT 0,
      verified_app INTEGER NOT NULL DEFAULT 0,
      verified_users INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS profiles_affinity_idx ON profiles (affinity DESC);
    CREATE INDEX IF NOT EXISTS profiles_city_idx ON profiles (city);
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY,
      author_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      media_url TEXT NOT NULL DEFAULT '',
      media_kind TEXT NOT NULL DEFAULT '',
      media TEXT NOT NULL DEFAULT '[]',
      visibility TEXT NOT NULL DEFAULT 'public',
      pinned INTEGER NOT NULL DEFAULT 0,
      album INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS posts_created_idx ON posts (created_at DESC);
    CREATE TABLE IF NOT EXISTS reactions (
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('like','dislike')),
      PRIMARY KEY (post_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS saved_posts (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, post_id)
    );
    CREATE INDEX IF NOT EXISTS saved_posts_user_idx ON saved_posts (user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS comments_post_idx ON comments (post_id, created_at);
    -- Legacy follows (pre-conexiones). Kept empty after migrateFollowsToConnections.
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      followed_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (follower_id, followed_id)
    );
    CREATE TABLE IF NOT EXISTS connections (
      from_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      to_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('pending','accepted','rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (from_id, to_id)
    );
    CREATE INDEX IF NOT EXISTS connections_to_idx ON connections (to_id, status);
    CREATE INDEX IF NOT EXISTS connections_from_idx ON connections (from_id, status);
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY,
      sender_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      recipient_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      media TEXT NOT NULL DEFAULT '[]',
      delivery_state TEXT NOT NULL DEFAULT 'sent',
      media_acceptance TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS messages_pair_idx ON messages (sender_id, recipient_id, created_at);
    CREATE TABLE IF NOT EXISTS gallery (
      id INTEGER PRIMARY KEY,
      owner_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY,
      host_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      day TEXT NOT NULL,
      city TEXT NOT NULL,
      audience TEXT NOT NULL,
      spots INTEGER NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'public',
      media TEXT NOT NULL DEFAULT '[]',
      media_url TEXT NOT NULL DEFAULT '',
      media_kind TEXT NOT NULL DEFAULT '',
      whatsapp TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      closed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS verifications (
      id INTEGER PRIMARY KEY,
      subject_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      author_id INTEGER REFERENCES profiles(id) ON DELETE SET NULL,
      kind TEXT NOT NULL CHECK (kind IN ('app','user')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS verifications_subject_idx ON verifications (subject_id, kind);
    CREATE TABLE IF NOT EXISTS verification_requests (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      photo TEXT NOT NULL,
      selfie TEXT NOT NULL DEFAULT '',
      document_photo TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')),
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at TEXT NOT NULL DEFAULT '',
      reviewed_by INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS verification_requests_user_idx ON verification_requests (user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS notice_reads (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      notice_id TEXT NOT NULL,
      read_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, notice_id)
    );
    CREATE TABLE IF NOT EXISTS event_requests (
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      PRIMARY KEY (event_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS affinity_answers (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      block INTEGER NOT NULL,
      q_index INTEGER NOT NULL,
      question_id TEXT NOT NULL,
      option_index INTEGER NOT NULL,
      option_label TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, block, q_index)
    );
    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  return finishOpen();
}

/**
 * Demo accounts only, once: a handful of creators (one or two per type) get everything switched on so the app
 * can be shown working end to end — Destacada, Disponible, mensaje predefinido and content for sale
 * (one Solo Fans post and one Exclusivo post), which makes «Venta de contenido» show on their card.
 */
/** Convierte el rol antiguo «modelo» y el valor por defecto de bases ya creadas. */
function migrateCompanionKind() {
  db().prepare(`UPDATE profiles SET profile_kind = 'acompanante' WHERE profile_kind IS NULL OR profile_kind = '' OR profile_kind = 'modelo'`).run();
}

/** Runs again after seeding: on a fresh database the demo creators are inserted after migrate() without a type. */
function backfillModelTypes() {
  db().prepare(`UPDATE profiles SET model_type = CASE profile_type WHEN 'hombre' THEN 'hombre' WHEN 'pareja' THEN 'pareja' ELSE 'chica' END WHERE model_type = '' AND profile_kind = 'acompanante'`).run();
}

const SHOWCASE_TYPES = ['chica', 'chica', 'trans', 'pareja', 'hombre', 'chica'];
const SHOWCASE_POSTS = [
  { visibility: 'fans', body: 'Sesión nueva solo para mis fans. Gracias por estar aquí 💋', price: 0 },
  { visibility: 'exclusive', body: 'Set exclusivo en alta calidad. Desbloqueo permanente.', price: 60 },
] as const;

function seedShowcaseDemo() {
  const pending = db().prepare(`SELECT COUNT(*) AS n FROM profiles WHERE showcase_seeded = 1`).get() as { n: number };
  if (Number(pending.n) > 0) return;
  const pickOne = db().prepare(`SELECT p.id, p.alias, p.auto_reply FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND u.email LIKE '%@sway.demo' AND p.model_type = ? AND p.photo != ''
      AND p.showcase_seeded = 0 AND COALESCE(u.suspended, 0) = 0
    ORDER BY p.id LIMIT 1`);
  const stamp = db().prepare(`UPDATE profiles SET showcase_seeded = 1, featured = 1, available = 1, online_toggle = 1,
    auto_reply = CASE WHEN TRIM(auto_reply) = '' THEN ? ELSE auto_reply END WHERE id = ?`);
  const hasPost = db().prepare('SELECT 1 AS ok FROM posts WHERE author_id = ? AND visibility = ? LIMIT 1');
  const insertPost = db().prepare(
    "INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, pinned, album, price_tokens) VALUES (?, ?, ?, 'image', ?, ?, 0, 0, ?)"
  );
  for (const type of SHOWCASE_TYPES) {
    const row = pickOne.get(type) as { id: number; alias: string; auto_reply: string } | undefined;
    if (!row) continue;
    stamp.run(`Hola, soy ${row.alias}. Gracias por escribirme; te respondo en un rato con disponibilidad y tarifas.`, row.id);
    SHOWCASE_POSTS.forEach((post, index) => {
      if (hasPost.get(row.id, post.visibility)) return;
      const img = `https://picsum.photos/seed/scortsway-showcase-${row.id}-${index}/900/1100`;
      insertPost.run(row.id, post.body, img, JSON.stringify([{ url: img, kind: 'image' }]), post.visibility, post.price);
    });
  }
}

const NOVIA_DEMO_OFFERS: { price: number; description: string }[] = [
  { price: 350, description: 'Un día completo de compañía: almuerzo, paseo por la ciudad y cena, con tiempo para conversar.' },
  { price: 420, description: 'Compañía de día: planes, conversación y tiempo juntos, sin prisa.' },
  { price: 280, description: 'Tarde de novia: café, caminata y una cena corta. Trato cercano y discreto.' },
  { price: 500, description: 'Día entero a tu ritmo: planes que elijas, compañía y buena conversación.' },
  { price: 390, description: 'Plan de día en la ciudad: compañía, fotos y una comida juntos.' },
  { price: 310, description: 'Media jornada de compañía: paseo, charla y un plan sencillo.' },
];

/**
 * Demo only: a few creators get «Novia por un día» so Explorar is not empty on a fresh DB.
 * Skips anyone who already configured the offer (flag, price or description).
 */
function seedNoviaDemo() {
  const pending = db().prepare(`SELECT p.id FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND u.email LIKE '%@sway.demo' AND p.photo != ''
      AND COALESCE(p.novia_por_un_dia, 0) = 0 AND COALESCE(p.novia_price, 0) = 0
      AND TRIM(COALESCE(p.novia_description, '')) = ''
      AND COALESCE(p.solo_conversar, 0) = 0 AND COALESCE(u.suspended, 0) = 0
    ORDER BY CASE p.model_type WHEN 'chica' THEN 0 WHEN 'trans' THEN 1 ELSE 2 END, p.id
    LIMIT 6`).all() as { id: number }[];
  if (pending.length === 0) return;
  const already = db().prepare(`SELECT COUNT(*) AS n FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND u.email LIKE '%@sway.demo' AND p.novia_por_un_dia = 1`).get() as { n: number };
  if (Number(already.n) >= 4) return;
  const stamp = db().prepare('UPDATE profiles SET novia_por_un_dia = 1, novia_price = ?, novia_description = ? WHERE id = ?');
  pending.forEach((row, index) => {
    const offer = NOVIA_DEMO_OFFERS[index % NOVIA_DEMO_OFFERS.length];
    stamp.run(offer.price, offer.description, row.id);
  });
}

const RASCA_DEMO_OFFERS: { price: number; description: string }[] = [
  { price: 80, description: 'Sesión calmada de cuidado de espalda: manos limpias, uñas cuidadas y ritmo suave. Paramos cuando lo pidas.' },
  { price: 95, description: 'Cuidado de espalda con higiene previa y presión a tu medida. El consentimiento y la señal de parar van primero.' },
  { price: 70, description: 'Rascado suave de espalda, sin prisa. Manos y herramientas limpias; no trabajo sobre piel irritada.' },
  { price: 110, description: 'Tiempo de cuidado: espalda, higiene visible y acuerdo claro. Puedes detener el servicio en cualquier momento.' },
];

/**
 * Demo only: a few creators appear as accepted for «Ráscame la espalda» so Explorar is not empty on a fresh DB.
 * Skips anyone who already has a status (pending, approved or rejected).
 */
function seedRascaDemo() {
  const already = db().prepare(`SELECT COUNT(*) AS n FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND u.email LIKE '%@sway.demo' AND p.rasca_status = 'approved'`).get() as { n: number };
  if (Number(already.n) >= 3) return;
  const pending = db().prepare(`SELECT p.id, p.photo FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND u.email LIKE '%@sway.demo' AND p.photo != ''
      AND TRIM(COALESCE(p.rasca_status, '')) = ''
      AND COALESCE(p.rasca_seeded, 0) = 0
      AND COALESCE(u.suspended, 0) = 0
    ORDER BY CASE WHEN p.city LIKE '%Bogot%' THEN 0 ELSE 1 END,
      CASE p.model_type WHEN 'chica' THEN 0 WHEN 'trans' THEN 1 ELSE 2 END, p.id
    LIMIT 4`).all() as { id: number; photo: string }[];
  if (pending.length === 0) return;
  const stamp = db().prepare(`UPDATE profiles SET rasca_status = 'approved', rasca_description = ?, rasca_price = ?,
    rasca_safety_accepted = 1, rasca_knowledge_ok = 1, rasca_knowledge_score = 4,
    rasca_applied_at = datetime('now'), rasca_reviewed_at = datetime('now'),
    rasca_review_note = ?, rasca_seeded = 1 WHERE id = ? AND TRIM(COALESCE(rasca_status, '')) = ''`);
  const media = db().prepare(`INSERT INTO rasca_media (profile_id, photos, video_mime, video, updated_at)
    VALUES (?, ?, '', NULL, datetime('now'))
    ON CONFLICT(profile_id) DO UPDATE SET photos = excluded.photos, updated_at = excluded.updated_at`);
  pending.forEach((row, index) => {
    const offer = RASCA_DEMO_OFFERS[index % RASCA_DEMO_OFFERS.length];
    stamp.run(offer.description, offer.price, 'Aceptada de muestra para ver el servicio terminado.', row.id);
    const photos = [row.photo, `https://picsum.photos/seed/scortsway-rasca-${row.id}/900/900`].filter(Boolean);
    media.run(row.id, JSON.stringify(photos));
  });
}

/**
 * Perfiles de prueba completos (solo cuando SWAY_SEED_DEMO=1 o en desarrollo local):
 * Garantiza cobertura de todos los filtros de Explorar y flujos de la app:
 * - model_type: chica (mujer), hombre, pareja, trans
 * - Ciudades principales + sectores reales (Bogotá: Chapinero/Usaquén, Medellín: El Poblado/Laureles,
 *   Cali: Granada/Ciudad Jardín, Barranquilla: Alto Prado)
 * - Servicios principales de EXPLORE_MAIN_SERVICES + servicios extra (Despedida de solteros) + solo_conversar = 1
 * - serves_audiences, service_places (propio, domicilio, hotel), idiomas bilingües
 * - Atributos completos, horarios activos, tarifas claras, verificadas, destacadas, venta de contenido,
 *   Novia por un día, Ráscame la espalda aprobado y publicaciones públicas + exclusivas por tokens.
 */
function seedDemoTestProfiles() {
  type TestCompanionSpec = {
    email: string;
    alias: string;
    modelType: ModelType;
    profileType: 'mujer' | 'hombre' | 'pareja';
    role: Role;
    city: string;
    sector: string;
    age: number;
    bio: string;
    photo: string;
    services: ModelService[];
    servicesExtra: ModelService[];
    soloConversar?: boolean;
    audiences: ServiceAudience[];
    places: ServicePlace[];
    languages: ModelLanguage[];
    attributes: ModelAttributes;
    featuredAttrs: AttributeKey[];
    schedule: { mode: '24h' | 'horario'; days: number[]; from: string; to: string };
    rateMin: number;
    rateMax: number;
    verifiedApp: number;
    featured: number;
    sellsContent?: boolean;
    novia?: { price: number; description: string };
    rasca?: { price: number; description: string };
    publicPost: string;
    exclusivePost?: { body: string; price: number };
    fansPost?: string;
  };

  const specs: TestCompanionSpec[] = [
    {
      email: 'qa.valeria.bog@sway.demo',
      alias: 'Valeria_ZonaT',
      modelType: 'chica',
      profileType: 'mujer',
      role: 'solo_female',
      city: 'Bogotá',
      sector: 'Chapinero',
      age: 26,
      bio: 'Acompañante verificada en Chapinero / Zona T. Cenas ejecutivas, masajes y encuentros con discreción total.',
      photo: 'https://randomuser.me/api/portraits/women/44.jpg',
      services: ['Encuentro completo', 'Cenas y eventos', 'Masajes', 'Acompañamiento'],
      servicesExtra: ['Despedida de solteros', 'Parejas', 'Juego de roles'],
      audiences: ['hombres', 'parejas'],
      places: ['propio', 'hotel', 'domicilio'],
      languages: ['Inglés', 'Francés'],
      attributes: { cuerpo: 'curvy', etnia: 'latina', ojos: 'miel', cabello: 'castano', estatura: 'media', tatuajes: 'no', piercings: 'no' },
      featuredAttrs: ['cuerpo', 'ojos'],
      schedule: { mode: 'horario', days: [0, 1, 2, 3, 4, 5, 6], from: '11:00', to: '23:30' },
      rateMin: 140,
      rateMax: 220,
      verifiedApp: 1,
      featured: 1,
      sellsContent: true,
      novia: { price: 420, description: 'Jornada completa en Bogotá: brunch en Usaquén, paseo y cena en Zona T con trato cercano.' },
      rasca: { price: 90, description: 'Sesión relajante de cuidado de espalda con higiene impecable y ritmo a tu medida.' },
      publicPost: 'Disponible hoy en Chapinero / Zona T. Escríbeme para coordinar cena o encuentro.',
      fansPost: 'Galería semanal exclusiva para mi Club de Fans en Bogotá 💋',
      exclusivePost: { body: 'Set fotográfico privado en estudio · desbloqueo permanente.', price: 50 },
    },
    {
      email: 'qa.camila.usa@sway.demo',
      alias: 'Camila_Usaquen',
      modelType: 'chica',
      profileType: 'mujer',
      role: 'solo_female',
      city: 'Bogotá',
      sector: 'Usaquén',
      age: 24,
      bio: 'En Usaquén, Bogotá. Modo solo conversar: compañía virtual, charla profunda y buen humor sin prisas.',
      photo: 'https://randomuser.me/api/portraits/women/68.jpg',
      services: [],
      servicesExtra: [],
      soloConversar: true,
      audiences: ['hombres', 'mujeres', 'parejas'],
      places: ['hotel'],
      languages: ['Inglés'],
      attributes: { cuerpo: 'delgado', etnia: 'blanca', ojos: 'verdes', cabello: 'rubio', estatura: 'alta', tatuajes: 'si', piercings: 'no' },
      featuredAttrs: ['ojos', 'cabello'],
      schedule: { mode: 'horario', days: [0, 1, 2, 3, 4, 5], from: '14:00', to: '23:00' },
      rateMin: 60,
      rateMax: 100,
      verifiedApp: 1,
      featured: 0,
      sellsContent: true,
      publicPost: 'Activa en modo solo conversar desde Usaquén. Café virtual y buena charla.',
      exclusivePost: { body: 'Audio y fotos privadas de mi tarde en Usaquén.', price: 35 },
    },
    {
      email: 'qa.sofia.med@sway.demo',
      alias: 'Sofi_Poblado',
      modelType: 'chica',
      profileType: 'mujer',
      role: 'solo_female',
      city: 'Medellín',
      sector: 'El Poblado',
      age: 25,
      bio: 'Verificada en El Poblado, Medellín. Viajes, despedidas de solteros, masajes y show privado.',
      photo: 'https://randomuser.me/api/portraits/women/32.jpg',
      services: ['Encuentro suave', 'Masajes', 'Show privado', 'Viajes'],
      servicesExtra: ['Despedida de solteros', 'Oral', 'Fetichismo'],
      audiences: ['hombres', 'mujeres', 'parejas'],
      places: ['propio', 'hotel'],
      languages: ['Inglés', 'Portugués'],
      attributes: { cuerpo: 'atletico', etnia: 'latina', ojos: 'cafe', cabello: 'negro', estatura: 'media', tatuajes: 'si', piercings: 'si' },
      featuredAttrs: ['cuerpo', 'etnia'],
      schedule: { mode: '24h', days: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '23:00' },
      rateMin: 150,
      rateMax: 250,
      verifiedApp: 1,
      featured: 1,
      sellsContent: true,
      novia: { price: 480, description: 'Día entero en Medellín: café en Provenza, mirador y cena privada.' },
      rasca: { price: 85, description: 'Rascado suave de espalda con manos limpias, presión gradual y consentimiento claro.' },
      publicPost: 'Fin de semana en El Poblado. Agenda abierta para cenas, viajes y shows.',
      fansPost: 'Nuevo set desde El Poblado solo para miembros de mi Club de Fans.',
      exclusivePost: { body: 'Video corto exclusivo en alta definición desde Medellín.', price: 70 },
    },
    {
      email: 'qa.mateo.med@sway.demo',
      alias: 'Mateo_Laureles',
      modelType: 'hombre',
      profileType: 'hombre',
      role: 'solo_male',
      city: 'Medellín',
      sector: 'Laureles',
      age: 29,
      bio: 'Acompañante masculino en Laureles. Atención a mujeres y parejas, cenas, masajes y viajes.',
      photo: 'https://randomuser.me/api/portraits/men/32.jpg',
      services: ['Acompañamiento', 'Masajes', 'Encuentro completo', 'Cenas y eventos'],
      servicesExtra: ['Despedida de solteros', 'Parejas', 'Tríos'],
      audiences: ['mujeres', 'parejas'],
      places: ['domicilio', 'hotel'],
      languages: ['Inglés'],
      attributes: { cuerpo: 'musculoso', etnia: 'latina', ojos: 'cafe', cabello: 'castano', estatura: 'alta', tatuajes: 'si', piercings: 'no' },
      featuredAttrs: ['cuerpo', 'estatura'],
      schedule: { mode: 'horario', days: [0, 1, 2, 3, 4, 5, 6], from: '12:00', to: '01:00' },
      rateMin: 120,
      rateMax: 190,
      verifiedApp: 1,
      featured: 1,
      sellsContent: true,
      publicPost: 'Disponible en Laureles y El Poblado para mujeres y parejas. Trato impecable.',
      exclusivePost: { body: 'Sesión privada fitness y backstages para desbloquear.', price: 45 },
    },
    {
      email: 'qa.pareja.cali@sway.demo',
      alias: 'LunaYDiego_Cali',
      modelType: 'pareja',
      profileType: 'pareja',
      role: 'couple',
      city: 'Cali',
      sector: 'Granada',
      age: 28,
      bio: 'Pareja real y verificada en Granada, Cali. Experiencias con parejas, mujeres y hombres con acuerdos claros.',
      photo: 'https://picsum.photos/seed/sway-qa-couple-cali/800/800',
      services: ['Encuentro completo', 'Show privado', 'Videollamada', 'Cenas y eventos'],
      servicesExtra: ['Parejas', 'Tríos', 'Despedida de solteros'],
      audiences: ['parejas', 'mujeres', 'hombres'],
      places: ['propio', 'hotel'],
      languages: ['Inglés', 'Italiano'],
      attributes: { cuerpo: 'atletico', etnia: 'mestiza', ojos: 'miel', cabello: 'castano', estatura: 'media', tatuajes: 'no', piercings: 'no' },
      featuredAttrs: ['cuerpo', 'etnia'],
      schedule: { mode: 'horario', days: [3, 4, 5, 6], from: '17:00', to: '02:00' },
      rateMin: 200,
      rateMax: 320,
      verifiedApp: 1,
      featured: 1,
      sellsContent: true,
      publicPost: 'Noches de fin de semana en Granada, Cali. Escríbannos con respeto y claridad.',
      fansPost: 'Detrás de cámaras solo para el Club de Fans de Luna & Diego.',
      exclusivePost: { body: 'Set exclusivo en pareja · desbloqueo permanente.', price: 80 },
    },
    {
      email: 'qa.renata.cali@sway.demo',
      alias: 'Renata_Jardin',
      modelType: 'trans',
      profileType: 'mujer',
      role: 'solo_female',
      city: 'Cali',
      sector: 'Ciudad Jardín',
      age: 27,
      bio: 'Chica trans verificada en Ciudad Jardín, Cali. Femenina, bilingüe, sitio propio y atención a hoteles.',
      photo: 'https://randomuser.me/api/portraits/women/75.jpg',
      services: ['Encuentro completo', 'Masajes', 'Videollamada', 'Acompañamiento'],
      servicesExtra: ['Dominación', 'Juego de roles', 'Fetichismo'],
      audiences: ['hombres', 'mujeres', 'parejas'],
      places: ['propio', 'hotel', 'domicilio'],
      languages: ['Inglés', 'Francés'],
      attributes: { cuerpo: 'voluptuoso', etnia: 'morena', ojos: 'negros', cabello: 'negro', estatura: 'alta', tatuajes: 'no', piercings: 'si' },
      featuredAttrs: ['cuerpo', 'estatura'],
      schedule: { mode: '24h', days: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '23:00' },
      rateMin: 130,
      rateMax: 210,
      verifiedApp: 1,
      featured: 1,
      sellsContent: true,
      novia: { price: 380, description: 'Plan de día completo en Ciudad Jardín: almuerzo, música y compañía sin afán.' },
      rasca: { price: 80, description: 'Sesión delicada de cuidado de espalda en espacio privado e higiénico.' },
      publicPost: 'Atendiendo hoy en Ciudad Jardín, Cali. Sitio propio cómodo y discreto.',
      fansPost: 'Contenido exclusivo semanal para mis fans en Scortsway.',
      exclusivePost: { body: 'Álbum exclusivo de Renata en alta resolución.', price: 55 },
    },
    {
      email: 'qa.isabella.baq@sway.demo',
      alias: 'Isa_AltoPrado',
      modelType: 'chica',
      profileType: 'mujer',
      role: 'solo_female',
      city: 'Barranquilla',
      sector: 'Alto Prado',
      age: 26,
      bio: 'En Alto Prado, Barranquilla. Acompañamiento a cenas, viajes por la costa y encuentros suaves.',
      photo: 'https://randomuser.me/api/portraits/women/51.jpg',
      services: ['Acompañamiento', 'Cenas y eventos', 'Encuentro suave', 'Viajes'],
      servicesExtra: ['Despedida de solteros', 'Parejas'],
      audiences: ['hombres', 'parejas'],
      places: ['hotel', 'domicilio', 'propio'],
      languages: ['Portugués'],
      attributes: { cuerpo: 'curvy', etnia: 'morena', ojos: 'cafe', cabello: 'negro', estatura: 'media', tatuajes: 'no', piercings: 'no' },
      featuredAttrs: ['cuerpo', 'etnia'],
      schedule: { mode: 'horario', days: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '22:00' },
      rateMin: 130,
      rateMax: 200,
      verifiedApp: 1,
      featured: 1,
      sellsContent: true,
      novia: { price: 360, description: 'Plan de día por Barranquilla o la costa: almuerzo, brisa y buena compañía.' },
      publicPost: 'Disponible en Alto Prado, Barranquilla. Pregunta por planes de cena o viaje.',
      exclusivePost: { body: 'Fotos exclusivas frente al mar · desbloqueo permanente.', price: 40 },
    },
  ];

  const baseTaste = ROOM[0]?.taste || {
    role: 'solo_female' as Role,
    seeks: ['Hombre', 'Pareja'],
    styles: ['Cena'],
    bond: 'social',
    limits: [],
    interests: [],
  };

  const updateFull = db().prepare(`
    UPDATE profiles SET
      profile_kind = 'acompanante',
      user_level = 'registrado',
      alias = ?,
      model_type = ?,
      profile_type = ?,
      role = ?,
      city = ?,
      sector = ?,
      geo_lat = ?,
      geo_lng = ?,
      age_min = ?,
      age_max = ?,
      bio = ?,
      photo = ?,
      services = ?,
      services_extra = ?,
      solo_conversar = ?,
      serves_audiences = ?,
      service_places = ?,
      languages = ?,
      attributes = ?,
      featured_attrs = ?,
      attributes_seeded = 1,
      schedule = ?,
      rate_min = ?,
      rate_max = ?,
      rate_on_request = 0,
      verified_app = ?,
      featured = ?,
      available = 1,
      online_toggle = 1,
      content_offer = ?,
      fan_club_enabled = 1,
      fan_club_price = 120,
      auto_reply = ?,
      whatsapp = CASE WHEN TRIM(COALESCE(whatsapp, '')) = '' THEN ? ELSE whatsapp END,
      whatsapp_verified = 1,
      whatsapp_visibility = 'registrados',
      novia_por_un_dia = ?,
      novia_price = ?,
      novia_description = ?,
      active = 1,
      prefs_done = 1,
      adaptive_done = 1
    WHERE id = ?
  `);

  const stampRasca = db().prepare(`
    UPDATE profiles SET
      rasca_status = 'approved',
      rasca_description = ?,
      rasca_price = ?,
      rasca_safety_accepted = 1,
      rasca_knowledge_ok = 1,
      rasca_knowledge_score = 4,
      rasca_applied_at = COALESCE(NULLIF(rasca_applied_at, ''), datetime('now')),
      rasca_reviewed_at = COALESCE(NULLIF(rasca_reviewed_at, ''), datetime('now')),
      rasca_review_note = 'Aprobado para pruebas QA.',
      rasca_seeded = 1
    WHERE id = ?
  `);

  const upsertRascaMedia = db().prepare(`
    INSERT INTO rasca_media (profile_id, photos, video_mime, video, updated_at)
    VALUES (?, ?, '', NULL, datetime('now'))
    ON CONFLICT(profile_id) DO UPDATE SET photos = excluded.photos, updated_at = excluded.updated_at
  `);

  const ensureVerifyMark = db().prepare(`
    INSERT INTO verifications (subject_id, author_id, kind)
    SELECT ?, NULL, 'app'
    WHERE NOT EXISTS (SELECT 1 FROM verifications WHERE subject_id = ? AND kind = 'app')
  `);

  const ensurePost = (authorId: number, visibility: 'public' | 'fans' | 'exclusive', body: string, img: string, price = 0) => {
    const exists = db()
      .prepare('SELECT id FROM posts WHERE author_id = ? AND visibility = ? AND body = ? LIMIT 1')
      .get(authorId, visibility, body) as { id: number } | undefined;
    if (exists) return;
    db().prepare(
      `INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, pinned, album, price_tokens)
       VALUES (?, ?, ?, 'image', ?, ?, 0, 0, ?)`
    ).run(authorId, body, img, JSON.stringify([{ url: img, kind: 'image' }]), visibility, price);
  };

  specs.forEach((spec, idx) => {
    let userId = (db().prepare('SELECT id FROM users WHERE email = ?').get(spec.email) as { id: number } | undefined)?.id;
    if (!userId) {
      const taste: Taste = { ...baseTaste, role: spec.role };
      const profile = person(
        spec.alias,
        spec.city,
        spec.age,
        spec.age,
        spec.bio,
        spec.photo,
        taste,
        spec.verifiedApp,
        1,
        1,
        spec.profileType
      );
      userId = insertUser(spec.email, hashPassword('SwayDemo2025!'), 0, profile, 1);
    }

    const sector = parseSector(spec.city, spec.sector) || demoSectorFor(spec.city, userId);
    const point = sectorCentroid(spec.city, sector) || cityCentroid(spec.city) || { lat: 4.65, lng: -74.08 };
    const waNumber = `57301990${String(1000 + idx).slice(-4)}`;

    updateFull.run(
      spec.alias,
      spec.modelType,
      spec.profileType,
      spec.role,
      spec.city,
      sector,
      point.lat,
      point.lng,
      spec.age,
      spec.age,
      spec.bio,
      spec.photo,
      JSON.stringify(spec.soloConversar ? [] : spec.services),
      JSON.stringify(spec.soloConversar ? [] : spec.servicesExtra),
      spec.soloConversar ? 1 : 0,
      JSON.stringify(spec.audiences),
      JSON.stringify(spec.places),
      JSON.stringify(spec.languages),
      JSON.stringify(spec.attributes),
      JSON.stringify(spec.featuredAttrs),
      JSON.stringify(spec.schedule),
      spec.rateMin,
      spec.rateMax,
      spec.verifiedApp,
      spec.featured,
      spec.sellsContent ? 'si' : '',
      `Hola, soy ${spec.alias} (${spec.city} · ${sector}). Escríbeme y te cuento disponibilidad y tarifas.`,
      waNumber,
      spec.novia ? 1 : 0,
      spec.novia ? spec.novia.price : 0,
      spec.novia ? spec.novia.description : '',
      userId
    );

    if (spec.verifiedApp) {
      ensureVerifyMark.run(userId, userId);
    }

    if (spec.rasca) {
      stampRasca.run(spec.rasca.description, spec.rasca.price, userId);
      upsertRascaMedia.run(userId, JSON.stringify([spec.photo, `https://picsum.photos/seed/sway-qa-rasca-${userId}/900/900`]));
    }

    ensurePost(userId, 'public', spec.publicPost, `https://picsum.photos/seed/sway-qa-pub-${userId}/900/1100`, 0);
    if (spec.fansPost) {
      ensurePost(userId, 'fans', spec.fansPost, `https://picsum.photos/seed/sway-qa-fans-${userId}/900/1100`, 0);
    }
    if (spec.exclusivePost) {
      ensurePost(
        userId,
        'exclusive',
        spec.exclusivePost.body,
        `https://picsum.photos/seed/sway-qa-ex-${userId}/900/1100`,
        spec.exclusivePost.price
      );
    }
  });
}

/** Fichas base de Educación (una por área). INSERT OR IGNORE por slug: no pisa ediciones ni duplica. */
const EDUCATION_SEED: { slug: string; area: EducationArea; title: string; summary: string; url: string }[] = [
  {
    slug: 'base-seguridad',
    area: 'seguridad',
    title: 'Cómo proteger tu identidad y datos',
    summary: 'Consejos prácticos para mantener tu privacidad al trabajar en línea.',
    url: '',
  },
  {
    slug: 'base-marketing',
    area: 'marketing',
    title: 'Cómo atraer más clientes sin gastar de más',
    summary: 'Estrategias simples para mejorar tu perfil y aumentar contactos.',
    url: '',
  },
  {
    slug: 'base-finanzas',
    area: 'finanzas',
    title: 'Cómo organizar tus ingresos y ahorrar',
    summary: 'Guía básica para llevar control de lo que ganas y planificar.',
    url: '',
  },
  {
    slug: 'base-bienestar',
    area: 'bienestar',
    title: 'Cuidado personal y límites saludables',
    summary: 'Recomendaciones para mantener equilibrio emocional y físico.',
    url: '',
  },
];

const EDUCATION_PLACEHOLDER_BODY = 'Guía en preparación. Muy pronto encontrarás aquí el contenido completo o el enlace a la guía.';

function seedEducation() {
  const insert = db().prepare(
    'INSERT OR IGNORE INTO education_posts (slug, area, title, summary, url, body, sort) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  EDUCATION_SEED.forEach((item, index) =>
    insert.run(item.slug, item.area, item.title, item.summary, item.url, item.url ? '' : EDUCATION_PLACEHOLDER_BODY, index)
  );
}

/**
 * Demo accounts only: assign a sector in the 4 big cities and stamp the sector or city centroid
 * so «Cerca de mí» can sort without showing distance. Real accounts choose a sector themselves.
 */
function seedDemoZones() {
  const demos = db().prepare(`SELECT p.id, p.city, p.sector FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante'
      AND (u.email LIKE '%@sway.demo' OR u.email LIKE '%@sway.local')`).all() as { id: number; city: string; sector: string }[];
  const stamp = db().prepare('UPDATE profiles SET sector = ?, geo_lat = ?, geo_lng = ? WHERE id = ?');
  for (const row of demos) {
    const city = cityName(row.city) || row.city;
    const sector = cityHasSectors(city) ? (parseSector(city, row.sector) || demoSectorFor(city, row.id)) : '';
    const point = sectorCentroid(city, sector) || cityCentroid(city);
    if (!point) continue;
    stamp.run(sector, point.lat, point.lng, row.id);
  }
}

/** Scortsway no redirige a plataformas externas: se vacían los enlaces de transmisión guardados. */
function clearLiveLinks() {
  db().prepare(`UPDATE profiles SET live_links = '[]', live_links_seeded = 1 WHERE live_links IS NOT NULL AND live_links != '[]'`).run();
}

/**
 * Demo accounts only: if a creator has no WhatsApp yet, give a verified sample number
 * and one of the three visibilities so a fresh Render database can show the contact flow.
 * A creator who already saved a number is left alone.
 */
function seedDemoWhatsapp() {
  const demos = db().prepare(`SELECT p.id, p.whatsapp FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND u.email LIKE '%@sway.demo'`).all() as { id: number; whatsapp: string }[];
  const stamp = db().prepare(`UPDATE profiles SET whatsapp = ?, whatsapp_verified = 1, whatsapp_visibility = ? WHERE id = ?`);
  for (const row of demos) {
    if (String(row.whatsapp || '').trim()) continue;
    const number = `57300${String(row.id).padStart(7, '0')}`;
    const parsed = normalizeModelWhatsapp(number);
    if (!parsed.ok) continue;
    const visibility = row.id % 7 === 0 ? 'publico' : row.id % 7 === 1 ? 'desactivado' : 'registrados';
    stamp.run(parsed.number, visibility, row.id);
  }
}

/**
 * Tags guardados con nombres viejos («Cena», «Full»…) pasan al nombre actual, y los lugares que estaban como tag
 * (principal o secundario) pasan a service_places. Solo toca filas que aún tienen valores viejos: idempotente.
 */
function migrateLegacyServiceTags() {
  const rows = db().prepare(`SELECT id, services, services_extra, service_places FROM profiles`).all() as { id: number; services: string; services_extra: string; service_places: string }[];
  const stamp = db().prepare('UPDATE profiles SET services = ?, services_extra = ?, service_places = ? WHERE id = ?');
  for (const row of rows) {
    if (!hasLegacyServiceTags(row.services) && !hasLegacyServiceTags(row.services_extra)) continue;
    const places = parseServicePlaces([...parseServicePlaces(row.service_places), ...placesFromLegacyTags(row.services, row.services_extra)]);
    const services = normalizeModelServices(row.services);
    stamp.run(JSON.stringify(services), JSON.stringify(normalizeExtraServices(row.services_extra, services)), JSON.stringify(places), row.id);
  }
}

/** El tag antiguo «Solo conversar» pasa al modo; se quita de services / services_extra. Idempotente. */
function migrateSoloConversar() {
  const rows = db().prepare(`SELECT id, services, services_extra, solo_conversar FROM profiles`).all() as { id: number; services: string; services_extra: string; solo_conversar: number }[];
  const stamp = db().prepare('UPDATE profiles SET solo_conversar = ?, services = ?, services_extra = ? WHERE id = ?');
  for (const row of rows) {
    const tagged = parseServices(row.services).includes(SOLO_CONVERSAR) || parseServices(row.services_extra).includes(SOLO_CONVERSAR);
    const on = Boolean(row.solo_conversar) || tagged;
    if (!on && !tagged) {
      const services = normalizeModelServices(row.services);
      const extra = normalizeExtraServices(row.services_extra, services);
      if (JSON.stringify(parseServices(row.services)) === JSON.stringify(services) && JSON.stringify(parseServices(row.services_extra)) === JSON.stringify(extra)) continue;
      stamp.run(0, JSON.stringify(services), JSON.stringify(extra), row.id);
      continue;
    }
    stamp.run(1, '[]', '[]', row.id);
  }
}

/**
 * Demo accounts only, once per profile: sample physical attributes, 0–2 featured on the card and a place of
 * service when none is set, so the Explorar filters have results. Marked as seeded so clearing them sticks.
 */
function seedDemoAttributes() {
  const demos = db().prepare(`SELECT p.id, p.model_type, p.profile_type, p.attributes, p.service_places FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND (${DEMO_CREATOR_EMAILS_SQL} OR u.email = ?) AND p.attributes_seeded = 0`).all(TEST_EMAIL) as { id: number; model_type: string; profile_type: string; attributes: string; service_places: string }[];
  const stamp = db().prepare('UPDATE profiles SET attributes = ?, featured_attrs = ?, service_places = ?, attributes_seeded = 1 WHERE id = ?');
  for (const row of demos) {
    const current = attributesOf(row.attributes);
    const demo = demoAttributesFor(row.id, parseModelType(row.model_type, row.profile_type));
    const attributes = Object.keys(current).length > 0 ? current : demo.attributes;
    const places = parseServicePlaces(row.service_places);
    stamp.run(
      JSON.stringify(attributes),
      JSON.stringify(normalizeFeaturedAttrs(demo.featured, attributes)),
      JSON.stringify(places.length > 0 ? places : demoPlacesFor(row.id)),
      row.id,
    );
  }
}

/**
 * Demo accounts only: populates «¿A quién prestas servicio?» and sample «Despedida de solteros» tags
 * when empty so Explorar filters immediately return real matches. Idempotent.
 */
function seedDemoAudiences() {
  const demos = db().prepare(`SELECT p.id, p.model_type, p.profile_type, p.serves_audiences, p.services, p.services_extra, p.solo_conversar
    FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND (${DEMO_CREATOR_EMAILS_SQL} OR u.email = ?)`).all(TEST_EMAIL) as {
      id: number;
      model_type: string;
      profile_type: string;
      serves_audiences: string;
      services: string;
      services_extra: string;
      solo_conversar: number;
    }[];
  const stampAud = db().prepare('UPDATE profiles SET serves_audiences = ? WHERE id = ?');
  const stampExtra = db().prepare('UPDATE profiles SET services_extra = ? WHERE id = ?');
  const hasDespedida = demos.some((row) => {
    const offered = [...parseServices(row.services), ...parseServices(row.services_extra)];
    return offered.includes('Despedida de solteros');
  });
  for (const row of demos) {
    const current = parseServiceAudiences(row.serves_audiences);
    if (current.length === 0) {
      const mtype = parseModelType(row.model_type, row.profile_type);
      stampAud.run(JSON.stringify(demoAudiencesFor(row.id, mtype)), row.id);
    }
    if (!hasDespedida && !isSoloConversar(row.solo_conversar, row.services) && row.id % 6 === 0) {
      const main = normalizeModelServices(row.services);
      const extra = normalizeExtraServices([...parseServices(row.services_extra), 'Despedida de solteros'], main);
      stampExtra.run(JSON.stringify(extra), row.id);
    }
  }
}

/**
 * Demo accounts only: models without 4 suggested main tags get them completed (secondary ones move to
 * secondary), plus secondary tags and a sample schedule. Runs on every boot (fresh databases are seeded after
 * migrate); models already at 4 suggested main tags are untouched.
 */
const DEMO_CREATOR_EMAILS_SQL = `(u.email LIKE '%@sway.demo' OR u.email LIKE '%@sway.local' OR u.email IN ('distisexmen@sway.com', 'distrisexella@sway.com'))`;

function topUpDemoTags() {
  const demos = db().prepare(`SELECT p.id, p.services, p.services_extra, p.schedule, p.solo_conversar FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.profile_kind = 'acompanante' AND (${DEMO_CREATOR_EMAILS_SQL} OR (u.email = ? AND p.services IN ('', '[]')))`).all(TEST_EMAIL) as { id: number; services: string; services_extra: string; schedule: string; solo_conversar: number }[];
  const pool: string[] = [...PRIMARY_SERVICES];
  const secondaryPool: string[] = [...SECONDARY_SERVICES];
  const schedules = [
    { mode: 'horario', days: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '23:00' },
    { mode: '24h', days: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '23:00' },
    { mode: 'horario', days: [0, 1, 2, 3, 4], from: '18:00', to: '02:00' },
    { mode: 'consultar', days: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '23:00' },
  ];
  const stamp = db().prepare('UPDATE profiles SET services = ?, services_extra = ?, schedule = ? WHERE id = ?');
  for (const row of demos) {
    if (isSoloConversar(row.solo_conversar, row.services)) continue;
    const saved = normalizeModelServices(row.services);
    const moved = saved.filter((tag) => isSecondaryService(tag));
    if (moved.length === 0 && saved.length === MAX_SERVICE_TAGS) continue;
    const main = saved.filter((tag) => !isSecondaryService(tag));
    const rotated = [...pool.slice(row.id % pool.length), ...pool.slice(0, row.id % pool.length)];
    const full = normalizeModelServices([...main, ...rotated.filter((tag) => !main.includes(tag as ModelService))]);
    const currentExtra = [...moved, ...parseServices(row.services_extra)];
    const rotatedSecondary = [...secondaryPool.slice(row.id % secondaryPool.length), ...secondaryPool.slice(0, row.id % secondaryPool.length)];
    const extra = normalizeExtraServices(currentExtra.length > 0 ? currentExtra : rotatedSecondary.slice(0, row.id % 4), full);
    const schedule = row.schedule?.trim() ? row.schedule : JSON.stringify(schedules[row.id % schedules.length]);
    stamp.run(JSON.stringify(full), JSON.stringify(extra), schedule, row.id);
  }
}

function migrate() {
  const names = new Set((db().prepare('PRAGMA table_info(profiles)').all() as { name: string }[]).map((column) => column.name));
  const add = (name: string, ddl: string) => {
    if (!names.has(name)) db().exec(`ALTER TABLE profiles ADD COLUMN ${ddl}`);
    names.add(name);
  };
  add('bond', "bond TEXT NOT NULL DEFAULT 'social'");
  add('limits', "limits TEXT NOT NULL DEFAULT '[]'");
  add('interests', "interests TEXT NOT NULL DEFAULT '[]'");
  add('taste_version', 'taste_version INTEGER NOT NULL DEFAULT 0');
  add('profile_type', "profile_type TEXT NOT NULL DEFAULT ''");
  add('couple_composition', "couple_composition TEXT NOT NULL DEFAULT ''");
  add('last_active_at', "last_active_at TEXT NOT NULL DEFAULT ''");
  add('fan_club_price', 'fan_club_price INTEGER NOT NULL DEFAULT 150');
  add('fan_club_enabled', 'fan_club_enabled INTEGER NOT NULL DEFAULT 1');
  add('hugs_company', 'hugs_company INTEGER NOT NULL DEFAULT 0');
  add('fan_club_bio', "fan_club_bio TEXT NOT NULL DEFAULT ''");
  add('payout_method', "payout_method TEXT NOT NULL DEFAULT ''");
  add('payout_account', "payout_account TEXT NOT NULL DEFAULT ''");
  const postCols = new Set(
    (db().prepare('PRAGMA table_info(posts)').all() as { name: string }[]).map((c) => c.name)
  );
  if (!postCols.has('price_tokens')) {
    db().exec('ALTER TABLE posts ADD COLUMN price_tokens INTEGER NOT NULL DEFAULT 0');
  }
  const userCols = new Set(
    (db().prepare('PRAGMA table_info(users)').all() as { name: string }[]).map((c) => c.name)
  );
  if (!userCols.has('token_version')) {
    db().exec('ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1');
  }
  if (!userCols.has('suspended')) {
    db().exec('ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0');
  }
  if (!userCols.has('suspended_reason')) {
    db().exec("ALTER TABLE users ADD COLUMN suspended_reason TEXT NOT NULL DEFAULT ''");
  }
  if (!userCols.has('email_verified')) {
    db().exec('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0');
    // Mantener compatibilidad con cuentas previas, demo y super admin existentes.
    db().exec("UPDATE users SET email_verified = 1 WHERE email_verified = 0");
  }
  if (!userCols.has('email_verified_at')) {
    db().exec("ALTER TABLE users ADD COLUMN email_verified_at TEXT NOT NULL DEFAULT ''");
  }
  db().exec(`
    CREATE TABLE IF NOT EXISTS email_verification_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT NOT NULL DEFAULT '',
      resend_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS email_verification_codes_user_idx ON email_verification_codes (user_id, id DESC);
  `);
  add('partner_alias', "partner_alias TEXT NOT NULL DEFAULT ''");
  add('partner_email', "partner_email TEXT NOT NULL DEFAULT ''");
  add('age_band', "age_band TEXT NOT NULL DEFAULT ''");
  add('department', "department TEXT NOT NULL DEFAULT ''");
  add('seek_genders', "seek_genders TEXT NOT NULL DEFAULT '[]'");
  add('visible_to', "visible_to TEXT NOT NULL DEFAULT '[]'");
  add('seek_age_min', 'seek_age_min INTEGER NOT NULL DEFAULT 0');
  add('seek_age_max', 'seek_age_max INTEGER NOT NULL DEFAULT 0');
  add('prefs_done', 'prefs_done INTEGER NOT NULL DEFAULT 0');
  const freshAdaptive = !names.has('adaptive_done');
  add('adaptive_answers', "adaptive_answers TEXT NOT NULL DEFAULT ''");
  add('style_phrases', "style_phrases TEXT NOT NULL DEFAULT '[]'");
  add('preview_profile_seen', 'preview_profile_seen INTEGER NOT NULL DEFAULT 0');
  add('preview_used', 'preview_used INTEGER NOT NULL DEFAULT 0');
  add('preview_profile_id', 'preview_profile_id INTEGER NOT NULL DEFAULT 0');
  add('preview_ids', "preview_ids TEXT NOT NULL DEFAULT '[]'");
  add('adaptive_done', 'adaptive_done INTEGER NOT NULL DEFAULT 0');
  add('plan_seeking', "plan_seeking TEXT NOT NULL DEFAULT ''");
  add('plan_until', "plan_until TEXT NOT NULL DEFAULT ''");
  add('profile_kind', "profile_kind TEXT NOT NULL DEFAULT 'acompanante'");
  // El rol visible y guardado pasa de «modelo» a «acompanante». Las filas viejas se convierten aquí.
  add('services', "services TEXT NOT NULL DEFAULT '[]'");
  add('solo_conversar', 'solo_conversar INTEGER NOT NULL DEFAULT 0');
  add('novia_por_un_dia', 'novia_por_un_dia INTEGER NOT NULL DEFAULT 0');
  add('novia_price', 'novia_price INTEGER NOT NULL DEFAULT 0');
  add('novia_description', "novia_description TEXT NOT NULL DEFAULT ''");
  add('rasca_status', "rasca_status TEXT NOT NULL DEFAULT ''");
  add('rasca_description', "rasca_description TEXT NOT NULL DEFAULT ''");
  add('rasca_price', 'rasca_price INTEGER NOT NULL DEFAULT 0');
  add('rasca_safety_accepted', 'rasca_safety_accepted INTEGER NOT NULL DEFAULT 0');
  add('rasca_knowledge_ok', 'rasca_knowledge_ok INTEGER NOT NULL DEFAULT 0');
  add('rasca_knowledge_score', 'rasca_knowledge_score INTEGER NOT NULL DEFAULT 0');
  add('rasca_applied_at', "rasca_applied_at TEXT NOT NULL DEFAULT ''");
  add('rasca_reviewed_at', "rasca_reviewed_at TEXT NOT NULL DEFAULT ''");
  add('rasca_review_note', "rasca_review_note TEXT NOT NULL DEFAULT ''");
  add('rasca_seeded', 'rasca_seeded INTEGER NOT NULL DEFAULT 0');
  db().exec(`
    CREATE TABLE IF NOT EXISTS rasca_media (
      profile_id INTEGER PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      photos TEXT NOT NULL DEFAULT '[]',
      video_mime TEXT NOT NULL DEFAULT '',
      video BLOB,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  add('user_level', "user_level TEXT NOT NULL DEFAULT 'registrado'");
  db().prepare(`UPDATE profiles SET profile_kind = 'acompanante' WHERE profile_kind IS NULL OR profile_kind = '' OR profile_kind = 'modelo'`).run();
  db().prepare(`UPDATE profiles SET user_level = 'registrado' WHERE user_level IS NULL OR user_level = ''`).run();
  // Membresía Caballero: vencimiento en el perfil + historial de compras. El antiguo nivel «vip» pasa a membresía.
  add('membership_until', "membership_until TEXT NOT NULL DEFAULT ''");
  add('membership_plan', "membership_plan TEXT NOT NULL DEFAULT ''");
  db().exec(`
    CREATE TABLE IF NOT EXISTS membership_purchases (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      price_cop INTEGER NOT NULL DEFAULT 0,
      days INTEGER NOT NULL,
      starts_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'compra',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_membership_purchases_user ON membership_purchases(user_id, id DESC);
  `);
  const membershipPurchaseCols = new Set(
    (db().prepare('PRAGMA table_info(membership_purchases)').all() as { name: string }[]).map((column) => column.name)
  );
  if (!membershipPurchaseCols.has('plan')) {
    db().exec("ALTER TABLE membership_purchases ADD COLUMN plan TEXT NOT NULL DEFAULT ''");
  }
  const legacyVip = db().prepare(`SELECT id FROM profiles WHERE user_level = 'vip'`).all() as { id: number }[];
  for (const row of legacyVip) grantMembership(row.id, MEMBERSHIP_DAYS, 0, 'migracion');
  db().prepare(`UPDATE profiles SET user_level = 'registrado' WHERE user_level = 'vip'`).run();
  // Lugar de servicio y atributos físicos: campos propios. Va antes de normalizar tags para no perder los lugares
  // que antes se guardaban como tag («A domicilio», «Sitio propio», «Hoteles»).
  add('services_extra', "services_extra TEXT NOT NULL DEFAULT '[]'");
  add('service_places', "service_places TEXT NOT NULL DEFAULT '[]'");
  add('serves_audiences', "serves_audiences TEXT NOT NULL DEFAULT '[]'");
  add('languages', "languages TEXT NOT NULL DEFAULT '[]'");
  add('attributes', "attributes TEXT NOT NULL DEFAULT '{}'");
  add('featured_attrs', "featured_attrs TEXT NOT NULL DEFAULT '[]'");
  add('attributes_seeded', 'attributes_seeded INTEGER NOT NULL DEFAULT 0');
  // Primero el modo: si se normalizan tags antes, se perdería el antiguo «Solo conversar».
  migrateSoloConversar();
  migrateLegacyServiceTags();
  const galleryCols = new Set((db().prepare('PRAGMA table_info(gallery)').all() as { name: string }[]).map((column) => column.name));
  if (!galleryCols.has('caption')) db().exec("ALTER TABLE gallery ADD COLUMN caption TEXT NOT NULL DEFAULT ''");
  const emptyServices = db().prepare(`SELECT id, services, profile_kind, solo_conversar FROM profiles`).all() as { id: number; services: string; profile_kind: string; solo_conversar: number }[];
  const stampServices = db().prepare('UPDATE profiles SET services = ? WHERE id = ?');
  for (const row of emptyServices) {
    if (parseProfileKind(row.profile_kind) !== 'acompanante') continue;
    if (isSoloConversar(row.solo_conversar, row.services)) continue;
    if (parseServices(row.services).length > 0) continue;
    stampServices.run(JSON.stringify(defaultServicesFor(row.id)), row.id);
  }
  const listingIsNew = !names.has('model_type');
  add('model_type', "model_type TEXT NOT NULL DEFAULT ''");
  add('rate_min', 'rate_min INTEGER NOT NULL DEFAULT 0');
  add('rate_max', 'rate_max INTEGER NOT NULL DEFAULT 0');
  add('rate_on_request', 'rate_on_request INTEGER NOT NULL DEFAULT 1');
  add('featured', 'featured INTEGER NOT NULL DEFAULT 0');
  if (listingIsNew) {
    // One-time demo listing data so Explorar has types, rates and Destacadas to show.
    const rows = db().prepare(`SELECT id, profile_type, profile_kind FROM profiles`).all() as { id: number; profile_type: string; profile_kind: string }[];
    const stamp = db().prepare('UPDATE profiles SET model_type = ?, rate_min = ?, rate_max = ?, rate_on_request = ?, featured = ? WHERE id = ?');
    const rates: [number, number][] = [[100, 150], [150, 250], [80, 120], [200, 300], [120, 180]];
    for (const row of rows) {
      if (parseProfileKind(row.profile_kind) !== 'acompanante') continue;
      const base = parseModelType('', row.profile_type);
      const type = base !== 'pareja' && row.id % 9 === 0 ? 'trans' : base;
      const ask = row.id % 4 === 0;
      const [lo, hi] = rates[row.id % rates.length];
      stamp.run(type, ask ? 0 : lo, ask ? 0 : hi, ask ? 1 : 0, row.id % 7 === 0 ? 1 : 0, row.id);
    }
  }
  add('whatsapp', "whatsapp TEXT NOT NULL DEFAULT ''");
  add('auto_reply', "auto_reply TEXT NOT NULL DEFAULT ''");
  add('want_types', "want_types TEXT NOT NULL DEFAULT '[]'");
  add('boost_until', "boost_until TEXT NOT NULL DEFAULT ''");
  add('gift_tokens', 'gift_tokens INTEGER NOT NULL DEFAULT 0');
  add('welcome_tokens_granted', 'welcome_tokens_granted INTEGER NOT NULL DEFAULT 0');
  add('welcome_notice_seen', 'welcome_notice_seen INTEGER NOT NULL DEFAULT 0');
  add('first_membership_gift_granted', 'first_membership_gift_granted INTEGER NOT NULL DEFAULT 0');
  add('first_membership_gift_notice_seen', 'first_membership_gift_notice_seen INTEGER NOT NULL DEFAULT 0');
  // Estados que la modelo controla: «En línea» (manual, se combina con actividad real) y «Disponible».
  const statusIsNew = !names.has('available');
  add('online_toggle', 'online_toggle INTEGER NOT NULL DEFAULT 1');
  add('available', 'available INTEGER NOT NULL DEFAULT 0');
  if (statusIsNew) {
    db().prepare(`UPDATE profiles SET available = 1 WHERE profile_kind = 'acompanante' AND id % 3 = 1`).run();
  }
  // WhatsApp de la modelo: verificación por código y visibilidad.
  const waIsNew = !names.has('whatsapp_verified');
  add('whatsapp_verified', 'whatsapp_verified INTEGER NOT NULL DEFAULT 0');
  add('whatsapp_visibility', "whatsapp_visibility TEXT NOT NULL DEFAULT 'registrados'");
  db().prepare(`UPDATE profiles SET whatsapp_visibility = 'registrados' WHERE whatsapp_visibility = 'miembros' OR whatsapp_visibility IS NULL OR whatsapp_visibility = ''`).run();
  add('whatsapp_code', "whatsapp_code TEXT NOT NULL DEFAULT ''");
  add('whatsapp_code_expires', "whatsapp_code_expires TEXT NOT NULL DEFAULT ''");
  add('live_links', "live_links TEXT NOT NULL DEFAULT '[]'");
  add('live_links_seeded', 'live_links_seeded INTEGER NOT NULL DEFAULT 0');
  add('showcase_seeded', 'showcase_seeded INTEGER NOT NULL DEFAULT 0');
  if (waIsNew) {
    // Números cargados antes de existir la verificación (datos demo) quedan como verificados.
    db().prepare(`UPDATE profiles SET whatsapp_verified = 1 WHERE whatsapp != ''`).run();
  }
  // 4 tags principales + secundarios (solo perfil) y horario de atención.
  add('services_extra', "services_extra TEXT NOT NULL DEFAULT '[]'");
  add('schedule', "schedule TEXT NOT NULL DEFAULT ''");
  // Vídeo de presentación y zona aproximada (centro redondeado ~1 km) para «Cerca de mí».
  add('intro_video_at', "intro_video_at TEXT NOT NULL DEFAULT ''");
  add('geo_lat', 'geo_lat REAL');
  add('geo_lng', 'geo_lng REAL');
  add('sector', "sector TEXT NOT NULL DEFAULT ''");
  add('official_account', 'official_account INTEGER NOT NULL DEFAULT 0');
  add('content_offer', "content_offer TEXT NOT NULL DEFAULT ''");
  add('content_sale_enabled', 'content_sale_enabled INTEGER NOT NULL DEFAULT 0');
  add('tips_enabled', 'tips_enabled INTEGER NOT NULL DEFAULT 1');
  add('company_pref', "company_pref TEXT NOT NULL DEFAULT ''");
  add('onboarding_test', "onboarding_test TEXT NOT NULL DEFAULT ''");
  add('rasca_interest', 'rasca_interest INTEGER NOT NULL DEFAULT 0');
  add('verification_note', "verification_note TEXT NOT NULL DEFAULT ''");
  add('verification_submitted_at', "verification_submitted_at TEXT NOT NULL DEFAULT ''");
  add('verification_reviewed_at', "verification_reviewed_at TEXT NOT NULL DEFAULT ''");
  const verifyNames = new Set((db().prepare('PRAGMA table_info(verification_requests)').all() as { name: string }[]).map((column) => column.name));
  const addVerify = (name: string, ddl: string) => {
    if (!verifyNames.has(name)) db().exec(`ALTER TABLE verification_requests ADD COLUMN ${ddl}`);
    verifyNames.add(name);
  };
  addVerify('selfie', "selfie TEXT NOT NULL DEFAULT ''");
  addVerify('document_photo', "document_photo TEXT NOT NULL DEFAULT ''");
  addVerify('reviewed_by', 'reviewed_by INTEGER NOT NULL DEFAULT 0');
  // «Busca plan» se retiró: se limpian los avisos que quedaran guardados.
  db().prepare(`UPDATE profiles SET plan_seeking = '', plan_until = '' WHERE plan_seeking != ''`).run();
  topUpDemoTags();
  // «Pedir información» necesita un mensaje predefinido: las modelos sin mensaje reciben uno base.
  db().prepare(`UPDATE profiles SET auto_reply = ? WHERE profile_kind = 'acompanante' AND TRIM(auto_reply) = ''`).run(DEFAULT_INFO_MESSAGE);
  backfillModelTypes();
  db().prepare('UPDATE profiles SET adaptive_done = 1 WHERE adaptive_done = 0').run();
  const commentNames = new Set((db().prepare('PRAGMA table_info(comments)').all() as { name: string }[]).map((column) => column.name));
  if (!commentNames.has('reply_to')) db().exec('ALTER TABLE comments ADD COLUMN reply_to INTEGER NOT NULL DEFAULT 0');
  // Migrate single preview id into the allow-list so soft onboarding keeps working.
  const previewBackfill = db().prepare(`SELECT id, preview_profile_id, preview_ids FROM profiles WHERE preview_profile_id > 0`).all() as { id: number; preview_profile_id: number; preview_ids: string }[];
  const stampPreview = db().prepare('UPDATE profiles SET preview_ids = ? WHERE id = ?');
  for (const row of previewBackfill) {
    const ids = parseList(row.preview_ids || '[]').map(Number).filter((n) => Number.isFinite(n) && n > 0);
    if (!ids.includes(row.preview_profile_id)) {
      ids.push(row.preview_profile_id);
      stampPreview.run(JSON.stringify(ids), row.id);
    }
  }
  const postNames = new Set((db().prepare('PRAGMA table_info(posts)').all() as { name: string }[]).map((column) => column.name));
  const addPost = (name: string, ddl: string) => {
    if (!postNames.has(name)) db().exec(`ALTER TABLE posts ADD COLUMN ${ddl}`);
  };
  addPost('media_url', "media_url TEXT NOT NULL DEFAULT ''");
  addPost('media_kind', "media_kind TEXT NOT NULL DEFAULT ''");
  addPost('media', "media TEXT NOT NULL DEFAULT '[]'");
  addPost('visibility', "visibility TEXT NOT NULL DEFAULT 'public'");
  addPost('pinned', 'pinned INTEGER NOT NULL DEFAULT 0');
  addPost('album', 'album INTEGER NOT NULL DEFAULT 0');
  const legacyMedia = db().prepare(`SELECT id, media_url, media_kind, media FROM posts
    WHERE (media IS NULL OR media = '' OR media = '[]') AND media_url != ''`).all() as { id: number; media_url: string; media_kind: string; media: string }[];
  const fillMedia = db().prepare('UPDATE posts SET media = ? WHERE id = ?');
  for (const row of legacyMedia) {
    const kind = row.media_kind === 'video' ? 'video' : 'image';
    fillMedia.run(JSON.stringify([{ url: row.media_url, kind }]), row.id);
  }
  const messageNames = new Set((db().prepare('PRAGMA table_info(messages)').all() as { name: string }[]).map((column) => column.name));
  const addMessage = (name: string, ddl: string) => {
    if (!messageNames.has(name)) db().exec(`ALTER TABLE messages ADD COLUMN ${ddl}`);
  };
  addMessage('media', "media TEXT NOT NULL DEFAULT '[]'");
  addMessage('delivery_state', "delivery_state TEXT NOT NULL DEFAULT 'sent'");
  addMessage('media_acceptance', "media_acceptance TEXT NOT NULL DEFAULT ''");
  // Events: visibility / media / contact — keep ADD COLUMN for existing DBs.
  const eventNames = new Set((db().prepare('PRAGMA table_info(events)').all() as { name: string }[]).map((column) => column.name));
  const addEvent = (name: string, ddl: string) => {
    if (!eventNames.has(name)) db().exec(`ALTER TABLE events ADD COLUMN ${ddl}`);
  };
  addEvent('visibility', "visibility TEXT NOT NULL DEFAULT 'public'");
  addEvent('media', "media TEXT NOT NULL DEFAULT '[]'");
  addEvent('media_url', "media_url TEXT NOT NULL DEFAULT ''");
  addEvent('media_kind', "media_kind TEXT NOT NULL DEFAULT ''");
  addEvent('whatsapp', "whatsapp TEXT NOT NULL DEFAULT ''");
  addEvent('description', "description TEXT NOT NULL DEFAULT ''");
  addEvent('closed', 'closed INTEGER NOT NULL DEFAULT 0');
  addEvent('created_at', "created_at TEXT NOT NULL DEFAULT ''");
  db().prepare(`UPDATE events SET created_at = datetime('now') WHERE created_at IS NULL OR created_at = ''`).run();
  const legacyEventMedia = db().prepare(`SELECT id, media_url, media_kind, media FROM events
    WHERE (media IS NULL OR media = '' OR media = '[]') AND media_url != ''`).all() as { id: number; media_url: string; media_kind: string; media: string }[];
  const fillEventMedia = db().prepare('UPDATE events SET media = ? WHERE id = ?');
  for (const row of legacyEventMedia) {
    const kind = row.media_kind === 'video' ? 'video' : 'image';
    fillEventMedia.run(JSON.stringify([{ url: row.media_url, kind }]), row.id);
  }
  db().exec(`CREATE INDEX IF NOT EXISTS events_created_idx ON events (created_at DESC, id DESC)`);
  const userNames = new Set((db().prepare('PRAGMA table_info(users)').all() as { name: string }[]).map((column) => column.name));
  if (!userNames.has('demo_seed')) {
    db().exec('ALTER TABLE users ADD COLUMN demo_seed INTEGER NOT NULL DEFAULT 0');
  }
  db().exec(`
    CREATE TABLE IF NOT EXISTS connections (
      from_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      to_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('pending','accepted','rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (from_id, to_id)
    );
    CREATE INDEX IF NOT EXISTS connections_to_idx ON connections (to_id, status);
    CREATE INDEX IF NOT EXISTS connections_from_idx ON connections (from_id, status);
    CREATE TABLE IF NOT EXISTS chat_limits (
      sender_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      recipient_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      muted_until TEXT NOT NULL DEFAULT '',
      warned INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (sender_id, recipient_id)
    );
    CREATE TABLE IF NOT EXISTS saved_posts (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, post_id)
    );
    CREATE INDEX IF NOT EXISTS saved_posts_user_idx ON saved_posts (user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS verification_requests (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      photo TEXT NOT NULL,
      selfie TEXT NOT NULL DEFAULT '',
      document_photo TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')),
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at TEXT NOT NULL DEFAULT '',
      reviewed_by INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS verification_requests_user_idx ON verification_requests (user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS notice_reads (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      notice_id TEXT NOT NULL,
      read_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, notice_id)
    );
    CREATE TABLE IF NOT EXISTS hidden_posts (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, post_id)
    );
    CREATE TABLE IF NOT EXISTS blocks (
      blocker_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      blocked_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (blocker_id, blocked_id)
    );
    CREATE TABLE IF NOT EXISTS feed_follows (
      follower_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      followed_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (follower_id, followed_id)
    );
    CREATE TABLE IF NOT EXISTS post_reports (
      id INTEGER PRIMARY KEY,
      reporter_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS conversation_mutes (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      peer_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, peer_id)
    );
    CREATE TABLE IF NOT EXISTS conversation_hides (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      peer_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, peer_id)
    );
    CREATE TABLE IF NOT EXISTS user_reports (
      id INTEGER PRIMARY KEY,
      reporter_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      subject_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      reason TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS token_wallets (
      user_id INTEGER PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      balance INTEGER NOT NULL DEFAULT 0,
      earned_tokens INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS token_transactions (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      tokens INTEGER NOT NULL,
      usd_amount REAL NOT NULL DEFAULT 0,
      peer_id INTEGER,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS fan_memberships (
      fan_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      creator_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (fan_id, creator_id)
    );
    CREATE TABLE IF NOT EXISTS payout_requests (
      id INTEGER PRIMARY KEY,
      creator_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      tokens INTEGER NOT NULL,
      usd_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS token_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER,
      to_user_id INTEGER,
      kind TEXT NOT NULL,
      tokens INTEGER NOT NULL,
      user_tokens INTEGER NOT NULL DEFAULT 0,
      usd_user REAL NOT NULL DEFAULT 0,
      usd_creator REAL NOT NULL DEFAULT 0,
      usd_platform REAL NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      available_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_token_ledger_from ON token_ledger(from_user_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_token_ledger_to ON token_ledger(to_user_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_token_ledger_kind ON token_ledger(kind, created_at);
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT '',
      tokens_amount INTEGER NOT NULL DEFAULT 0,
      amount_usd REAL NOT NULL DEFAULT 0,
      amount_cop INTEGER NOT NULL DEFAULT 0,
      provider TEXT NOT NULL DEFAULT 'simulated',
      provider_ref TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      fulfilled_at TEXT NOT NULL DEFAULT '',
      ledger_id INTEGER,
      pay_address TEXT NOT NULL DEFAULT '',
      pay_amount REAL NOT NULL DEFAULT 0,
      pay_currency TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL DEFAULT '',
      billing_descriptor TEXT NOT NULL DEFAULT '',
      country_code TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      confirmed_at TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status, id DESC);
    CREATE INDEX IF NOT EXISTS idx_payments_provider_ref ON payments(provider_ref);
    CREATE TABLE IF NOT EXISTS payment_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payment_id INTEGER,
      provider TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT '',
      signature_valid INTEGER NOT NULL DEFAULT 0,
      payload_json TEXT NOT NULL DEFAULT '{}',
      error_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_payment_events_payment ON payment_events(payment_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_payment_events_provider ON payment_events(provider, id DESC);
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      kind TEXT NOT NULL DEFAULT 'system',
      title TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      meta_json TEXT NOT NULL DEFAULT '{}',
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, id DESC);
    CREATE TABLE IF NOT EXISTS token_withdrawals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      tokens INTEGER NOT NULL,
      usd_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      method TEXT NOT NULL DEFAULT '',
      account TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      reviewed_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_token_withdrawals_creator ON token_withdrawals(creator_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_token_withdrawals_status ON token_withdrawals(status, id DESC);
    CREATE TABLE IF NOT EXISTS post_unlocks (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      tokens INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, post_id)
    );
    -- «Mis compras»: copia permanente de lo comprado; sobrevive aunque la creadora borre el post o la cuenta.
    CREATE TABLE IF NOT EXISTS content_purchases (
      id INTEGER PRIMARY KEY,
      buyer_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      creator_id INTEGER NOT NULL,
      post_id INTEGER NOT NULL,
      creator_alias TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      media TEXT NOT NULL DEFAULT '[]',
      tokens INTEGER NOT NULL DEFAULT 0,
      purchased_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (buyer_id, post_id)
    );
    CREATE INDEX IF NOT EXISTS idx_content_purchases_buyer ON content_purchases(buyer_id, purchased_at DESC);
    CREATE INDEX IF NOT EXISTS idx_content_purchases_creator ON content_purchases(creator_id, id DESC);
    -- Educación para creadoras: link externo (url) y/o contenido interno (body). slug identifica las fichas base.
    CREATE TABLE IF NOT EXISTS education_posts (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE,
      area TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      sort INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_education_posts_area ON education_posts(active, area, sort);
    -- Vídeo de presentación aparte de profiles: los listados no cargan el binario.
    CREATE TABLE IF NOT EXISTS profile_intro_videos (
      profile_id INTEGER PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      mime TEXT NOT NULL,
      data BLOB NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS security_audit_logs (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      event TEXT NOT NULL,
      ip_hash TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_posts_author_created ON posts(author_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_posts_visibility ON posts(visibility);
    CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(sender_id, recipient_id);
    CREATE INDEX IF NOT EXISTS idx_connections_pair ON connections(from_id, to_id, status);
    CREATE INDEX IF NOT EXISTS idx_fan_memberships_creator ON fan_memberships(creator_id, expires_at);
    CREATE INDEX IF NOT EXISTS idx_token_tx_user ON token_transactions(user_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_payout_creator ON payout_requests(creator_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON blocks(blocked_id, blocker_id);
    CREATE INDEX IF NOT EXISTS idx_user_reports_subject ON user_reports(subject_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_security_audit_user ON security_audit_logs(user_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_security_audit_event ON security_audit_logs(event, created_at DESC);
  `);
  const ledgerCols = new Set((db().prepare('PRAGMA table_info(token_ledger)').all() as { name: string }[]).map((c) => c.name));
  if (!ledgerCols.has('user_tokens')) db().exec('ALTER TABLE token_ledger ADD COLUMN user_tokens INTEGER NOT NULL DEFAULT 0');
  if (!ledgerCols.has('usd_platform')) db().exec('ALTER TABLE token_ledger ADD COLUMN usd_platform REAL NOT NULL DEFAULT 0');
  const paymentCols = new Set((db().prepare('PRAGMA table_info(payments)').all() as { name: string }[]).map((c) => c.name));
  if (!paymentCols.has('pay_address')) db().exec("ALTER TABLE payments ADD COLUMN pay_address TEXT NOT NULL DEFAULT ''");
  if (!paymentCols.has('breb_note')) db().exec("ALTER TABLE payments ADD COLUMN breb_note TEXT NOT NULL DEFAULT ''");
  if (!paymentCols.has('breb_reported_at')) db().exec("ALTER TABLE payments ADD COLUMN breb_reported_at TEXT NOT NULL DEFAULT ''");
  db().exec('CREATE INDEX IF NOT EXISTS idx_profiles_unico_v2 ON profiles (profile_kind, rasca_status, solo_conversar, novia_por_un_dia, hugs_company)');
  if (!paymentCols.has('pay_amount')) db().exec('ALTER TABLE payments ADD COLUMN pay_amount REAL NOT NULL DEFAULT 0');
  if (!paymentCols.has('pay_currency')) db().exec("ALTER TABLE payments ADD COLUMN pay_currency TEXT NOT NULL DEFAULT ''");
  if (!paymentCols.has('expires_at')) db().exec("ALTER TABLE payments ADD COLUMN expires_at TEXT NOT NULL DEFAULT ''");
  if (!paymentCols.has('billing_descriptor')) db().exec("ALTER TABLE payments ADD COLUMN billing_descriptor TEXT NOT NULL DEFAULT ''");
  if (!paymentCols.has('country_code')) db().exec("ALTER TABLE payments ADD COLUMN country_code TEXT NOT NULL DEFAULT ''");
  if (!paymentCols.has('confirmed_at')) db().exec("ALTER TABLE payments ADD COLUMN confirmed_at TEXT NOT NULL DEFAULT ''");
  db().exec(`
    CREATE TABLE IF NOT EXISTS conversation_pins (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      peer_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, peer_id)
    );
    CREATE TABLE IF NOT EXISTS notice_mutes (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      peer_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, peer_id)
    );
    CREATE TABLE IF NOT EXISTS notice_hides (
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      notice_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, notice_id)
    );
    CREATE INDEX IF NOT EXISTS idx_messages_recipient_state ON messages(recipient_id, delivery_state);
    CREATE INDEX IF NOT EXISTS idx_feed_follows_followed ON feed_follows(followed_id, created_at DESC);
  `);
  const reactionNames = new Set((db().prepare('PRAGMA table_info(reactions)').all() as { name: string }[]).map((column) => column.name));
  if (!reactionNames.has('created_at')) db().exec("ALTER TABLE reactions ADD COLUMN created_at TEXT NOT NULL DEFAULT ''");
  db().exec(`
    INSERT OR IGNORE INTO content_purchases (buyer_id, creator_id, post_id, creator_alias, body, media, tokens, purchased_at)
    SELECT u.user_id, p.author_id, p.id, COALESCE(a.alias, ''), p.body, p.media, u.tokens, u.created_at
    FROM post_unlocks u
    JOIN posts p ON p.id = u.post_id
    LEFT JOIN profiles a ON a.id = p.author_id
  `);
  migrateFollowsToConnections();
  // Legacy follows → connections; keep table shell, clear orphan rows.
  db().exec('DELETE FROM follows');
  db().prepare(`UPDATE profiles SET profile_type = CASE role
    WHEN 'solo_male' THEN 'hombre'
    WHEN 'solo_female' THEN 'mujer'
    WHEN 'couple' THEN 'pareja'
    ELSE profile_type END
    WHERE profile_type = '' OR profile_type IS NULL`).run();
  // Backfill explorer prefs for existing accounts so they are not blocked at the prefs gate.
  const legacy = db().prepare(`SELECT id, profile_type, seeks, seek_genders, visible_to, prefs_done FROM profiles`).all() as {
    id: number;
    profile_type: ProfileType;
    seeks: string;
    seek_genders: string;
    visible_to: string;
    prefs_done: number;
  }[];
  const fill = db().prepare(
    `UPDATE profiles SET seek_genders = ?, visible_to = ?, seek_age_min = ?, seek_age_max = ?, prefs_done = 1 WHERE id = ?`
  );
  const fillVisible = db().prepare(`UPDATE profiles SET visible_to = ? WHERE id = ?`);
  for (const row of legacy) {
    if (row.prefs_done) {
      const visible = parseSeekGenders(row.visible_to);
      if (visible.length === 0) {
        const seek = parseSeekGenders(row.seek_genders);
        const genders = seek.length > 0 ? seek : defaultSeekGenders(row.profile_type || '');
        fillVisible.run(JSON.stringify(genders), row.id);
      }
      continue;
    }
    const fromSeeks = gendersFromSeeks(parseList(row.seeks));
    const genders = fromSeeks.length > 0 ? fromSeeks : defaultSeekGenders(row.profile_type || '');
    fill.run(JSON.stringify(genders), JSON.stringify(genders), 25, 45, row.id);
  }
  if (freshAdaptive) {
    db().prepare(`UPDATE profiles SET adaptive_done = 1, preview_used = 1, preview_profile_seen = 1 WHERE prefs_done = 1`).run();
  }
}

function nickTaken(alias: string, exceptId?: number) {
  const needle = alias.trim().toLowerCase();
  if (!needle) return false;
  const row = db().prepare(
    `SELECT id FROM profiles WHERE lower(alias) = ? OR lower(partner_alias) = ? LIMIT 1`
  ).get(needle, needle) as { id: number } | undefined;
  if (!row) return false;
  return exceptId ? row.id !== exceptId : true;
}

function emailTaken(email: string, exceptId?: number) {
  const needle = email.trim().toLowerCase();
  if (!needle) return false;
  const row = db().prepare('SELECT id FROM users WHERE lower(email) = ? LIMIT 1').get(needle) as { id: number } | undefined;
  if (!row) {
    const partner = db().prepare(
      `SELECT id FROM profiles WHERE lower(partner_email) = ? LIMIT 1`
    ).get(needle) as { id: number } | undefined;
    if (!partner) return false;
    return exceptId ? partner.id !== exceptId : true;
  }
  return exceptId ? row.id !== exceptId : true;
}

function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, 'hex');
  return prev.length === next.length && timingSafeEqual(prev, next);
}

function sign(id: number, tokenVersion?: number) {
  const tv =
    typeof tokenVersion === 'number' && tokenVersion >= 1
      ? tokenVersion
      : ((db().prepare('SELECT token_version FROM users WHERE id = ?').get(id) as { token_version?: number } | undefined)?.token_version ?? 1);
  const body = Buffer.from(JSON.stringify({ id, tv, exp: Date.now() + 1000 * 60 * 60 * 12 })).toString('base64url');
  const mac = createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${mac}`;
}

function readToken(header?: string): { id: number; tv?: number } | null {
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7);
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const expected = createHmac('sha256', secret()).update(body).digest('base64url');
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as { id: number; tv?: number; exp: number };
    if (!payload.id || !payload.exp || payload.exp < Date.now()) return null;
    return { id: payload.id, tv: payload.tv };
  } catch {
    return null;
  }
}

function logSecurityEvent(userId: number | null, event: string, req: Request, detail = '') {
  try {
    db().prepare(
      'INSERT INTO security_audit_logs (user_id, event, ip_hash, detail) VALUES (?, ?, ?, ?)'
    ).run(userId, event, hashClientIp(req), detail.slice(0, 180));
  } catch {
    /* audit logging never crashes user requests */
  }
}

function isBlockedEitherWay(a: number, b: number): boolean {
  if (a === b) return false;
  const hit = db().prepare(
    'SELECT 1 AS ok FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?) LIMIT 1'
  ).get(a, b, b, a) as { ok: number } | undefined;
  return Boolean(hit?.ok);
}

function blockedIdsBothWays(userId: number): Set<number> {
  const rows = db().prepare(
    'SELECT CASE WHEN blocker_id = ? THEN blocked_id ELSE blocker_id END AS other_id FROM blocks WHERE blocker_id = ? OR blocked_id = ?'
  ).all(userId, userId, userId) as { other_id: number }[];
  return new Set(rows.map((r) => r.other_id));
}

function checkReportRiskThreshold(subjectId: number, req: Request) {
  const count = (db().prepare(
    "SELECT COUNT(DISTINCT reporter_id) AS n FROM user_reports WHERE subject_id = ? AND created_at >= datetime('now', '-24 hours')"
  ).get(subjectId) as { n: number }).n;
  if (count >= 3) {
    logSecurityEvent(subjectId, 'high_risk_reports', req, `${count} reportes distintos en 24h`);
  }
}

function insertUser(
  email: string,
  passwordHash: string,
  isSuper: number,
  profile: Omit<ProfileRow, 'id' | 'email' | 'is_super'>,
  demoSeed = 0,
  emailVerified = 1,
) {
  const handle = db();
  const initialVerified = isSuper || demoSeed || emailVerified ? 1 : 0;
  const user = handle.prepare(
    `INSERT INTO users (email, password_hash, is_super, demo_seed, email_verified, email_verified_at)
     VALUES (?, ?, ?, ?, ?, CASE WHEN ? = 1 THEN datetime('now') ELSE '' END)`
  ).run(email, passwordHash, isSuper, demoSeed, initialVerified, initialVerified);
  const id = Number(user.lastInsertRowid);
  handle.prepare(`INSERT INTO profiles
    (id, alias, role, profile_type, city, age_min, age_max, seeks, seek_genders, visible_to, seek_age_min, seek_age_max, prefs_done, styles, bio, photo, affinity, axes, bond, limits, interests, taste_version, verified_app, verified_users, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    id, profile.alias, profile.role, profile.profile_type, profile.city, profile.age_min, profile.age_max,
    profile.seeks, profile.seek_genders || '[]', profile.visible_to || profile.seek_genders || '[]',
    profile.seek_age_min || 0, profile.seek_age_max || 0, profile.prefs_done || 0,
    profile.styles, profile.bio, profile.photo, profile.affinity, profile.axes,
    profile.bond, profile.limits, profile.interests, profile.taste_version,
    profile.verified_app, profile.verified_users, profile.active
  );
  handle.prepare(`UPDATE profiles SET profile_kind = 'acompanante' WHERE id = ?`).run(id);
  return id;
}

const CANON: Record<string, { alias: string; city: string; ageMin: number; ageMax: number; bio: string; photo: string; app: number; users: number }> = {
  [TEST_EMAIL]: {
    alias: 'Javier',
    city: 'Bogotá',
    ageMin: 43,
    ageMax: 43,
    bio: 'Hombre en Bogotá. Soft swap y cenas con calma. Busco pareja o mujer con acuerdo claro.',
    // Reserved high slots so demo portraits (0–39) never collide with canon.
    photo: 'https://randomuser.me/api/portraits/men/85.jpg',
    app: 1,
    users: 1
  },
  'felipe@sway.local': { alias: 'Felipe & Juliana', city: 'Bogotá', ageMin: 32, ageMax: 35, bio: 'Felipe (35) y Juliana (32). Cenas, vino y encuentros privados. La conversación va primero.', photo: 'https://picsum.photos/seed/sway-canon-felipe/800/800', app: 1, users: 1 },
  'valentina@sway.local': { alias: 'Valentina', city: 'Bogotá', ageMin: 29, ageMax: 29, bio: 'Diseñadora. Me gusta la conversación larga y el acuerdo escrito antes de vernos.', photo: 'https://randomuser.me/api/portraits/women/85.jpg', app: 1, users: 1 },
  'camila@sway.local': { alias: 'Camila', city: 'Bogotá', ageMin: 31, ageMax: 31, bio: 'Organizo tardes pequeñas en La Candelaria. Poca gente, luz baja, sin apuro.', photo: 'https://randomuser.me/api/portraits/women/86.jpg', app: 1, users: 0 },
  'laura@sway.local': { alias: 'Laura & Andrés', city: 'Bogotá', ageMin: 34, ageMax: 38, bio: 'Casa en Chapinero. Cena de ocho, copa de vino, y cada quien decide hasta dónde.', photo: 'https://picsum.photos/seed/sway-canon-laura/800/800', app: 1, users: 1 },
  'andres@sway.local': { alias: 'Andrés', city: 'Bogotá', ageMin: 36, ageMax: 36, bio: 'Perfil todavía sin la verificación de la app. Puede mirar. Escribir espera esa marca.', photo: 'https://randomuser.me/api/portraits/men/86.jpg', app: 0, users: 1 }
};

function tasteByAlias(alias: string) {
  return ROOM.find((item) => item.alias === alias)?.taste;
}

type ConnectionKind = 'none' | 'pending_out' | 'pending_in' | 'connected';

type ProfileListWarm = {
  viewerId: number;
  connections: Map<number, ConnectionKind>;
  galleryCount: Map<number, number>;
  gallery: Map<number, { id: number; url: string; caption: string }[]>;
  voices: Map<number, string[]>;
  latestReq: Map<number, { status: string; note: string; at: string; reviewedAt: string }>;
  knows: Set<number>;
  quizCount: Map<number, number>;
  fanCount: Map<number, number>;
  followerCount: Map<number, number>;
  followed: Set<number>;
  fanMembership: Map<number, string>;
  fanPosts: Set<number>;
  sells: Set<number>;
};

let profileListWarm: ProfileListWarm | null = null;

function idList(ids: number[]) {
  return ids.filter((id) => Number.isInteger(id) && id > 0).join(',');
}

function warmProfileList(viewerId: number, ids: number[]) {
  const list = idList(ids);
  const warm: ProfileListWarm = {
    viewerId,
    connections: new Map(),
    galleryCount: new Map(),
    gallery: new Map(),
    voices: new Map(),
    latestReq: new Map(),
    knows: new Set(),
    quizCount: new Map(),
    fanCount: new Map(),
    followerCount: new Map(),
    followed: new Set(),
    fanMembership: new Map(),
    fanPosts: new Set(),
    sells: new Set(),
  };
  for (const id of ids) {
    warm.connections.set(id, 'none');
    warm.galleryCount.set(id, 0);
    warm.gallery.set(id, []);
    warm.voices.set(id, []);
    warm.quizCount.set(id, 0);
    warm.fanCount.set(id, 0);
    warm.followerCount.set(id, 0);
  }
  if (!list) {
    profileListWarm = warm;
    return;
  }
  const links = db().prepare(
    `SELECT from_id, to_id, status FROM connections WHERE from_id = ? OR to_id = ?`
  ).all(viewerId, viewerId) as { from_id: number; to_id: number; status: string }[];
  const outgoing = new Map<number, string>();
  const incoming = new Map<number, string>();
  for (const link of links) {
    if (link.from_id === viewerId) outgoing.set(link.to_id, link.status);
    if (link.to_id === viewerId) incoming.set(link.from_id, link.status);
  }
  for (const id of ids) {
    const out = outgoing.get(id);
    const inn = incoming.get(id);
    if (out === 'accepted' || inn === 'accepted') warm.connections.set(id, 'connected');
    else if (out === 'pending') warm.connections.set(id, 'pending_out');
    else if (inn === 'pending') warm.connections.set(id, 'pending_in');
  }
  for (const row of db().prepare(`SELECT owner_id, COUNT(*) AS n FROM gallery WHERE owner_id IN (${list}) GROUP BY owner_id`).all() as { owner_id: number; n: number }[]) {
    warm.galleryCount.set(row.owner_id, Number(row.n) || 0);
  }
  for (const row of db().prepare(`SELECT id, owner_id, url, caption FROM gallery WHERE owner_id IN (${list})`).all() as { id: number; owner_id: number; url: string; caption: string }[]) {
    const bucket = warm.gallery.get(row.owner_id) || [];
    bucket.push({ id: row.id, url: row.url, caption: String(row.caption || '').trim() });
    warm.gallery.set(row.owner_id, bucket);
  }
  for (const row of db().prepare(`SELECT v.subject_id, p.alias FROM verifications v JOIN profiles p ON p.id = v.author_id WHERE v.kind = 'user' AND v.subject_id IN (${list}) ORDER BY v.id`).all() as { subject_id: number; alias: string }[]) {
    const bucket = warm.voices.get(row.subject_id) || [];
    bucket.push(row.alias);
    warm.voices.set(row.subject_id, bucket);
  }
  for (const row of db().prepare(`SELECT user_id, status, note, created_at AS at, reviewed_at AS reviewedAt FROM verification_requests WHERE user_id IN (${list}) ORDER BY id DESC`).all() as { user_id: number; status: string; note: string; at: string; reviewedAt: string }[]) {
    if (!warm.latestReq.has(row.user_id)) warm.latestReq.set(row.user_id, { status: row.status, note: row.note, at: row.at, reviewedAt: row.reviewedAt });
  }
  for (const row of db().prepare(`SELECT subject_id FROM verifications WHERE kind = 'user' AND author_id = ? AND subject_id IN (${list})`).all(viewerId) as { subject_id: number }[]) {
    warm.knows.add(row.subject_id);
  }
  for (const row of db().prepare(`SELECT user_id, COUNT(*) AS n FROM affinity_answers WHERE block = ? AND user_id IN (${list}) GROUP BY user_id`).all(QUIZ_BLOCK) as { user_id: number; n: number }[]) {
    warm.quizCount.set(row.user_id, Number(row.n) || 0);
  }
  const nowIso = new Date().toISOString();
  for (const row of db().prepare(`SELECT creator_id, COUNT(*) AS n FROM fan_memberships WHERE creator_id IN (${list}) AND expires_at > ? GROUP BY creator_id`).all(nowIso) as { creator_id: number; n: number }[]) {
    warm.fanCount.set(row.creator_id, Number(row.n) || 0);
  }
  for (const row of db().prepare(`SELECT followed_id, COUNT(*) AS n FROM feed_follows WHERE followed_id IN (${list}) GROUP BY followed_id`).all() as { followed_id: number; n: number }[]) {
    warm.followerCount.set(row.followed_id, Number(row.n) || 0);
  }
  for (const row of db().prepare(`SELECT followed_id FROM feed_follows WHERE follower_id = ? AND followed_id IN (${list})`).all(viewerId) as { followed_id: number }[]) {
    warm.followed.add(row.followed_id);
  }
  for (const row of db().prepare(`SELECT creator_id, expires_at FROM fan_memberships WHERE fan_id = ? AND creator_id IN (${list})`).all(viewerId) as { creator_id: number; expires_at: string }[]) {
    warm.fanMembership.set(row.creator_id, row.expires_at);
  }
  for (const row of db().prepare(`SELECT DISTINCT author_id FROM posts WHERE visibility = 'fans' AND author_id IN (${list})`).all() as { author_id: number }[]) {
    warm.fanPosts.add(row.author_id);
  }
  for (const row of db().prepare(`SELECT DISTINCT author_id FROM posts WHERE visibility IN ('fans', 'exclusive') AND author_id IN (${list})`).all() as { author_id: number }[]) {
    warm.sells.add(row.author_id);
  }
  profileListWarm = warm;
}

function connectionState(viewerId: number, otherId: number): ConnectionKind {
  if (!viewerId || !otherId || viewerId === otherId) return 'none';
  if (profileListWarm && profileListWarm.viewerId === viewerId && profileListWarm.connections.has(otherId)) {
    return profileListWarm.connections.get(otherId) || 'none';
  }
  const out = db().prepare(`SELECT status FROM connections WHERE from_id = ? AND to_id = ?`).get(viewerId, otherId) as { status: string } | undefined;
  const inn = db().prepare(`SELECT status FROM connections WHERE from_id = ? AND to_id = ?`).get(otherId, viewerId) as { status: string } | undefined;
  if (out?.status === 'accepted' || inn?.status === 'accepted') return 'connected';
  if (out?.status === 'pending') return 'pending_out';
  if (inn?.status === 'pending') return 'pending_in';
  return 'none';
}

function isConnected(a: number, b: number) {
  return connectionState(a, b) === 'connected';
}

function clearConnectionPair(a: number, b: number) {
  db().prepare('DELETE FROM connections WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)').run(a, b, b, a);
}

function upsertConnection(fromId: number, toId: number, status: 'pending' | 'accepted' | 'rejected') {
  db().prepare(
    `INSERT INTO connections (from_id, to_id, status, created_at, updated_at) VALUES (?, ?, ?, datetime('now'), datetime('now'))
     ON CONFLICT(from_id, to_id) DO UPDATE SET status = excluded.status, updated_at = datetime('now')`
  ).run(fromId, toId, status);
}

/** One-time / ongoing: mutual follows → accepted; one-way → pending. */
function migrateFollowsToConnections() {
  const follows = db().prepare('SELECT follower_id, followed_id, created_at FROM follows').all() as {
    follower_id: number;
    followed_id: number;
    created_at: string;
  }[];
  if (follows.length === 0) return;
  const seen = new Set<string>();
  for (const row of follows) {
    const a = row.follower_id;
    const b = row.followed_id;
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (isConnected(a, b)) continue;
    const reverse = follows.some((item) => item.follower_id === b && item.followed_id === a);
    if (reverse) {
      clearConnectionPair(a, b);
      upsertConnection(a, b, 'accepted');
    } else {
      const state = connectionState(a, b);
      if (state === 'none') upsertConnection(a, b, 'pending');
    }
  }
}

function ensureAcceptedConnection(a: number, b: number) {
  if (isConnected(a, b)) return;
  clearConnectionPair(a, b);
  upsertConnection(a, b, 'accepted');
}

function seed() {
  const count = db().prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
  if (count.n === 0) {
    const envSuperPass = String(process.env.SWAY_SUPER_ADMIN_PASSWORD || '').trim();
    const superHash =
      envSuperPass.length >= 8
        ? hashPassword(envSuperPass)
        : process.env.NODE_ENV === 'production'
          ? hashPassword(randomBytes(24).toString('hex'))
          : TEST_HASH;
    const people = Object.entries(CANON).map(([email, card]) => ({
      email,
      hash: email === TEST_EMAIL ? superHash : hashPassword(randomBytes(12).toString('hex')),
      super: email === TEST_EMAIL ? 1 : 0,
      profile: person(card.alias, card.city, card.ageMin, card.ageMax, card.bio, card.photo, tasteByAlias(card.alias)!, card.app, card.users, 1)
    }));
    const ids = Object.fromEntries(people.map((item) => [item.profile.alias, insertUser(item.email, item.hash, item.super, item.profile)]));
    const handle = db();
    const post = handle.prepare('INSERT INTO posts (author_id, body) VALUES (?, ?)');
    post.run(ids['Felipe & Juliana'], 'La ciudad también puede ser un lienzo. Esta noche la casa está en calma.');
    post.run(ids.Valentina, 'Busco una cena corta en Chapinero. Sin prisa y con el acuerdo encima de la mesa.');
    post.run(ids.Camila, 'El domingo hay tarde en La Candelaria. Quedan pocos lugares.');
    post.run(ids.Javier, 'Llegué a la sala. Prefiero escribir poco y claro.');
    handle.prepare(`INSERT INTO connections (from_id, to_id, status) VALUES (?, ?, 'accepted')`).run(ids.Javier, ids.Valentina);
    handle.prepare(`INSERT INTO connections (from_id, to_id, status) VALUES (?, ?, 'pending')`).run(ids.Javier, ids['Felipe & Juliana']);
    const dinnerMedia = JSON.stringify([{
      url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80',
      kind: 'image',
    }]);
    const afternoonMedia = JSON.stringify([{
      url: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80',
      kind: 'image',
    }]);
    handle.prepare(
      `INSERT INTO events (host_id, title, day, city, audience, spots, visibility, media, media_url, media_kind, description, closed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'public', ?, ?, 'image', ?, 0, datetime('now'))`
    ).run(
      ids['Laura & Andrés'], 'Cena en casa', 'Sábado, 8 pm', 'Bogotá', 'Parejas', 8,
      dinnerMedia, 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80',
      'Ambiente lento, vino y conversación. Sin dirección pública.'
    );
    handle.prepare(
      `INSERT INTO events (host_id, title, day, city, audience, spots, visibility, media, media_url, media_kind, description, closed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'public', ?, ?, 'image', ?, 0, datetime('now'))`
    ).run(
      ids.Camila, 'Tarde en La Candelaria', 'Domingo, 4 pm', 'Bogotá', 'Todos', 12,
      afternoonMedia, 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80',
      'Tarde pequeña, poca gente, luz baja. Pide info con «Me interesa».'
    );
    handle.prepare('INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)').run(ids.Valentina, ids.Javier, 'Vi tu perfil. Si quieres, empezamos por una cena.');
  }
  paintRoom();
  furnish();
}

function paintRoom() {
  // Keep seeded CANON tastes aligned with ROOM so affinity % stays coherent for demos.
  const update = db().prepare(
    `UPDATE profiles SET seeks = ?, styles = ?, bond = ?, limits = ?, interests = ?,
      taste_version = CASE WHEN taste_version < 1 THEN 1 ELSE taste_version END
     WHERE id = ?`
  );
  for (const [email, card] of Object.entries(CANON)) {
    const taste = tasteByAlias(card.alias);
    const row = db().prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
    if (!row || !taste) continue;
    update.run(
      JSON.stringify(taste.seeks),
      JSON.stringify(taste.styles),
      taste.bond,
      JSON.stringify(taste.limits),
      JSON.stringify(taste.interests),
      row.id
    );
  }
}

function furnish() {
  const idOf = (email: string) => (db().prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined)?.id;
  // Keep CANON cards coherent on every boot so demo review always matches.
  const refresh = db().prepare(
    `UPDATE profiles SET alias = ?, city = ?, age_min = ?, age_max = ?, bio = ?, photo = ?,
      verified_app = ?, verified_users = ?, role = ?, profile_type = ?, active = 1, prefs_done = 1
     WHERE id = ?`
  );
  for (const [email, card] of Object.entries(CANON)) {
    const rowId = idOf(email);
    const taste = tasteByAlias(card.alias);
    if (!rowId || !taste) continue;
    refresh.run(
      card.alias, card.city, card.ageMin, card.ageMax, card.bio, card.photo,
      card.app, card.users, taste.role, typeFromRole(taste.role), rowId
    );
  }
  const javier = idOf(TEST_EMAIL);
  const felipe = idOf('felipe@sway.local');
  const valentina = idOf('valentina@sway.local');
  const camila = idOf('camila@sway.local');
  const laura = idOf('laura@sway.local');
  if (!javier || !felipe || !valentina || !camila || !laura) return;
  const photo = db().prepare('INSERT INTO gallery (owner_id, url) SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM gallery WHERE owner_id = ? AND url = ?)');
  const valentinaFace = 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80';
  const valentinaRoom = 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=800&q=80';
  const felipeFace = 'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=800&q=80';
  const felipeTable = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80';
  const javierFace = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80';
  const javierCafe = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80';
  const javierCity = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80';
  photo.run(valentina, valentinaFace, valentina, valentinaFace);
  photo.run(valentina, valentinaRoom, valentina, valentinaRoom);
  photo.run(felipe, felipeFace, felipe, felipeFace);
  photo.run(felipe, felipeTable, felipe, felipeTable);
  photo.run(javier, javierFace, javier, javierFace);
  photo.run(javier, javierCafe, javier, javierCafe);
  photo.run(javier, javierCity, javier, javierCity);
  const ensurePost = (authorId: number, body: string, mediaUrl = '', mediaKind = '', visibility = 'public') => {
    const mediaJson = mediaUrl
      ? JSON.stringify([{ url: mediaUrl, kind: mediaKind === 'video' ? 'video' : 'image' }])
      : '[]';
    const exists = db().prepare('SELECT id FROM posts WHERE author_id = ? AND body = ?').get(authorId, body) as { id: number } | undefined;
    if (exists) {
      db().prepare('UPDATE posts SET media_url = ?, media_kind = ?, media = ?, visibility = ? WHERE id = ?').run(
        mediaUrl, mediaKind, mediaJson, visibility, exists.id
      );
      return exists.id;
    }
    return Number(
      db().prepare('INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility) VALUES (?, ?, ?, ?, ?, ?)').run(
        authorId, body, mediaUrl, mediaKind, mediaJson, visibility
      ).lastInsertRowid
    );
  };
  ensurePost(javier, 'Llegué a la sala. Prefiero escribir poco y claro.', javierCafe, 'image', 'public');
  ensurePost(javier, 'En Chapinero, una cena corta. Sin prisa.', javierCity, 'image', 'public');
  ensurePost(javier, 'Busco pareja con calma. Soft swap, vino y acuerdo encima de la mesa.');
  ensurePost(javier, 'Una foto que no va en el muro.', javierFace, 'image', 'private');
  const phraseBook: Record<string, { phrases: string[]; answers: AdaptiveAnswers }> = {
    [TEST_EMAIL]: {
      phrases: ['Busca parejas', 'Busca mujeres', 'Con ella, según el momento'],
      answers: { picks: ['Parejas', 'Mujeres'], follow: 'Depende' },
    },
    'valentina@sway.local': {
      phrases: ['Busca parejas', 'Busca hombres', 'Más de dos, según el momento'],
      answers: { picks: ['Parejas', 'Hombres'], follow: 'Depende del momento' },
    },
    'camila@sway.local': {
      phrases: ['Busca parejas', 'Prefiere de a dos'],
      answers: { picks: ['Parejas'], follow: 'Prefiero de a dos' },
    },
    'felipe@sway.local': {
      phrases: ['Mujeres solas', 'Otras parejas', 'Ambos participan'],
      answers: { picks: ['Mujeres solas', 'Otras parejas'], follow: 'Ambos' },
    },
    'laura@sway.local': {
      phrases: ['Mujeres solas', 'Encuentros con más personas', 'Ambos participan'],
      answers: { picks: ['Mujeres solas', 'Encuentros con más personas'], follow: 'Ambos' },
    },
    'andres@sway.local': {
      phrases: ['Busca parejas', 'Busca mujeres', 'Rol de observador'],
      answers: { picks: ['Parejas', 'Mujeres'], follow: 'Prefiero un rol más de observador' },
    },
  };
  const stamp = db().prepare(`UPDATE profiles SET style_phrases = ?, adaptive_answers = ?, adaptive_done = 1, preview_used = 1, preview_profile_seen = 1 WHERE id = ?`);
  for (const [email, card] of Object.entries(phraseBook)) {
    const rowId = idOf(email);
    if (!rowId) continue;
    stamp.run(JSON.stringify(card.phrases), JSON.stringify(card.answers), rowId);
  }
  const ensurePerson = (
    email: string, alias: string, city: string, ageMin: number, ageMax: number, bio: string, photo: string, taste: Taste, phrases: string[]
  ) => {
    let rowId = idOf(email);
    if (!rowId) {
      rowId = insertUser(email, hashPassword(randomBytes(12).toString('hex')), 0, person(alias, city, ageMin, ageMax, bio, photo, taste, 1, 0, 1));
    }
    const genders = gendersFromSeeks(taste.seeks);
    const audience = JSON.stringify(genders.length > 0 ? genders : defaultSeekGenders(typeFromRole(taste.role)));
    db().prepare(`UPDATE profiles SET alias = ?, city = ?, age_min = ?, age_max = ?, bio = ?, photo = ?, active = 1, prefs_done = 1,
      adaptive_done = 1, preview_used = 1, preview_profile_seen = 1, style_phrases = ?, adaptive_answers = ?,
      seeks = ?, styles = ?, bond = ?, limits = ?, interests = ?, role = ?, profile_type = ?,
      seek_genders = ?, visible_to = ?, seek_age_min = 25, seek_age_max = 45 WHERE id = ?`).run(
      alias, city, ageMin, ageMax, bio, photo, JSON.stringify(phrases), '',
      JSON.stringify(taste.seeks), JSON.stringify(taste.styles), taste.bond, JSON.stringify(taste.limits), JSON.stringify(taste.interests),
      taste.role, typeFromRole(taste.role), audience, audience, rowId
    );
    return rowId;
  };
  const sofiaTaste = tasteByAlias('Valentina');
  const caliTaste = tasteByAlias('Felipe & Juliana');
  if (sofiaTaste) {
    ensurePerson(
      'sofia@sway.local', 'Sofía', 'Medellín', 30, 30,
      'En Medellín. Conversación larga, vino y un acuerdo claro antes de vernos.',
      'https://randomuser.me/api/portraits/women/87.jpg',
      sofiaTaste,
      ['Busca parejas', 'Busca hombres', 'Más de dos, según el momento']
    );
  }
  if (caliTaste) {
    ensurePerson(
      'marina@sway.local', 'Marina & Leo', 'Cali', 33, 36,
      'Pareja en Cali. Casa en calma, los dos participan, y cada quien dice hasta dónde.',
      'https://picsum.photos/seed/sway-canon-marina/800/800',
      { ...caliTaste, seeks: ['Mujer', 'Pareja'] },
      ['Mujeres solas', 'Otras parejas', 'Ambos participan']
    );
  }
  const ensureComment = (postFragment: string, authorId: number, body: string) => {
    const post = db().prepare('SELECT id FROM posts WHERE body LIKE ?').get(`${postFragment}%`) as { id: number } | undefined;
    if (!post) return;
    const exists = db().prepare('SELECT id FROM comments WHERE post_id = ? AND author_id = ? AND body = ?').get(post.id, authorId, body) as { id: number } | undefined;
    if (exists) return;
    db().prepare('INSERT INTO comments (post_id, author_id, body) VALUES (?, ?, ?)').run(post.id, authorId, body);
  };
  ensureComment('Llegué a la sala', valentina, 'Bienvenido. Si quieres, empezamos por una cena.');
  ensureComment('En Chapinero', felipe, 'Nosotros también. Escribe cuando quieras.');
  const react = (userId: number, fragment: string, kind: 'like' | 'dislike') => {
    const post = db().prepare('SELECT id FROM posts WHERE body LIKE ?').get(`${fragment}%`) as { id: number } | undefined;
    if (!post) return;
    db().prepare(
      `INSERT INTO reactions (post_id, user_id, kind) SELECT ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM reactions WHERE post_id = ? AND user_id = ?)`
    ).run(post.id, userId, kind, post.id, userId);
  };
  react(valentina, 'La ciudad también', 'like');
  react(javier, 'Busco una cena', 'like');
  react(felipe, 'Llegué a la sala', 'like');
  react(valentina, 'En Chapinero', 'like');
  react(camila, 'Llegué a la sala', 'like');
  react(laura, 'Llegué a la sala', 'like');
  react(camila, 'En Chapinero', 'like');
  react(felipe, 'En Chapinero', 'dislike');
  react(laura, 'Busco pareja con calma', 'like');
  react(valentina, 'Busco pareja con calma', 'like');
  react(camila, 'Busco pareja con calma', 'dislike');
  ensureAcceptedConnection(javier, valentina);
  ensureAcceptedConnection(javier, felipe);
  ensureAcceptedConnection(javier, camila);
  ensureAcceptedConnection(javier, laura);
  const sofia = idOf('sofia@sway.local');
  if (sofia && connectionState(sofia, javier) === 'none') upsertConnection(sofia, javier, 'pending');
  migrateFollowsToConnections();
  db().exec('DELETE FROM follows');
  // Keep demo events coherent with media + description (safe upsert by title+host).
  const ensureEvent = (
    hostId: number,
    title: string,
    day: string,
    audience: string,
    spots: number,
    mediaUrl: string,
    description: string
  ) => {
    const mediaJson = JSON.stringify([{ url: mediaUrl, kind: 'image' }]);
    const existing = db().prepare('SELECT id FROM events WHERE host_id = ? AND title = ?').get(hostId, title) as { id: number } | undefined;
    if (existing) {
      db().prepare(
        `UPDATE events SET day = ?, audience = ?, spots = ?, visibility = 'public',
          media = ?, media_url = ?, media_kind = 'image', description = ?, closed = 0
         WHERE id = ?`
      ).run(day, audience, spots, mediaJson, mediaUrl, description, existing.id);
      return;
    }
    db().prepare(
      `INSERT INTO events (host_id, title, day, city, audience, spots, visibility, media, media_url, media_kind, description, closed, created_at)
       VALUES (?, ?, ?, 'Bogotá', ?, ?, 'public', ?, ?, 'image', ?, 0, datetime('now'))`
    ).run(hostId, title, day, audience, spots, mediaJson, mediaUrl, description);
  };
  ensureEvent(
    laura, 'Cena en casa', 'Sábado, 8 pm', 'Parejas', 8,
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80',
    'Ambiente lento, vino y conversación. Sin dirección pública.'
  );
  ensureEvent(
    camila, 'Tarde en La Candelaria', 'Domingo, 4 pm', 'Todos', 12,
    'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80',
    'Tarde pequeña, poca gente, luz baja. Pide info con «Me interesa».'
  );
  db().prepare('INSERT INTO messages (sender_id, recipient_id, body) SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM messages WHERE sender_id = ? AND recipient_id = ? AND body = ?)').run(valentina, javier, 'Vi tu perfil. Si quieres, empezamos por una cena.', valentina, javier, 'Vi tu perfil. Si quieres, empezamos por una cena.');
  const marks = db().prepare('SELECT COUNT(*) AS n FROM verifications').get() as { n: number };
  if (marks.n === 0) {
    const mark = db().prepare('INSERT INTO verifications (subject_id, author_id, kind) VALUES (?, ?, ?)');
    for (const subject of [javier, felipe, valentina, camila, laura]) mark.run(subject, null, 'app');
    mark.run(javier, valentina, 'user');
    mark.run(javier, camila, 'user');
    mark.run(valentina, felipe, 'user');
    mark.run(valentina, laura, 'user');
    mark.run(felipe, valentina, 'user');
    mark.run(laura, javier, 'user');
    const andres = idOf('andres@sway.local');
    if (andres) mark.run(andres, felipe, 'user');
  }
  const demo = furnishDemoProfiles(db(), { insertUser, person, upsertConnection });
  const demoIds = demo?.idByEmail ? [...demo.idByEmail.values()] : [];
  if (javier && demoIds.length > 0) {
    enrichTestAccount(db(), javier, { upsertConnection }, demoIds);
  }
  seedFanClubDemo(javier);
  seedDistriSexAccounts();
}

/** Cuenta oficial: existe tras cada wipe de Render y deja al menos un post en Importante. */
function seedOfficialAccount() {
  let id = (db().prepare('SELECT id FROM users WHERE email = ?').get(OFFICIAL_EMAIL) as { id: number } | undefined)?.id;
  if (!id) {
    id = insertUser(OFFICIAL_EMAIL, hashPassword(randomBytes(18).toString('hex')), 0, {
      alias: 'Scortsway',
      role: 'solo_female',
      profile_type: 'mujer',
      city: 'Bogotá',
      age_min: 18,
      age_max: 70,
      seeks: '[]',
      seek_genders: '[]',
      visible_to: '[]',
      seek_age_min: 18,
      seek_age_max: 70,
      prefs_done: 1,
      styles: '[]',
      bio: 'Cuenta oficial de Scortsway. Avisos, novedades y guías para la comunidad.',
      photo: '/brand/sexosfera-mark.png',
      affinity: 0,
      axes: '[]',
      bond: 'social',
      limits: '[]',
      interests: '[]',
      taste_version: 2,
      verified_app: 1,
      verified_users: 0,
      active: 1,
      adaptive_answers: '',
      style_phrases: '[]',
      preview_profile_seen: 1,
      preview_used: 1,
      preview_profile_id: 0,
      preview_ids: '[]',
      adaptive_done: 1,
      plan_seeking: '',
      plan_until: '',
    });
  }
  db().prepare(`UPDATE profiles SET official_account = 1, profile_kind = 'acompanante', user_level = 'registrado', alias = 'Scortsway',
    bio = CASE WHEN TRIM(bio) = '' THEN 'Cuenta oficial de Scortsway. Avisos, novedades y guías para la comunidad.' ELSE bio END,
    photo = CASE WHEN TRIM(photo) = '' THEN '/brand/sexosfera-mark.png' ELSE photo END,
    verified_app = 1, active = 1, prefs_done = 1, adaptive_done = 1 WHERE id = ?`).run(id);
  const posts = db().prepare('SELECT COUNT(*) AS n FROM posts WHERE author_id = ?').get(id) as { n: number };
  if (posts.n === 0) {
    db().prepare(
      `INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, pinned, album, price_tokens, created_at)
       VALUES (?, ?, '', '', '[]', 'public', 1, 0, 0, datetime('now'))`
    ).run(id, OFFICIAL_POST_BODY);
  }
}

function seedDistriSexAccounts() {
  const idOf = (email: string) =>
    (db().prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined)?.id ?? null;

  const allAudience = JSON.stringify(['hombre', 'mujer', 'pareja']);
  const accounts: {
    email: string;
    alias: string;
    type: 'hombre' | 'mujer';
    role: 'solo_male' | 'solo_female';
    city: string;
    ageMin: number;
    ageMax: number;
    bio: string;
    photo: string;
    taste: Taste;
    posts: { body: string; img: string }[];
  }[] = [
    {
      email: 'distisexmen@sway.com',
      alias: 'DistriSex Men',
      type: 'hombre',
      role: 'solo_male',
      city: 'Medellín',
      ageMin: 30,
      ageMax: 35,
      bio: 'Buena conversación, vino y conexiones reales sin afán.',
      photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80',
      taste: {
        role: 'solo_male',
        seeks: ['Mujer', 'Pareja', 'Hombre'],
        styles: ['Soft Swap', 'Cena'],
        bond: 'solo_selectivo',
        limits: ['Preservativo', 'Derecho a parar', 'Sin fotos'],
        interests: ['Cena', 'Vino', 'Conversación', 'Música'],
      },
      posts: [
        {
          body: 'Noche tranquila en Medellín. Abierto a conocer gente con buena energía.',
          img: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80',
        },
        {
          body: 'Vino y buena música para empezar el fin de semana.',
          img: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1000&q=80',
        },
      ],
    },
    {
      email: 'distrisexella@sway.com',
      alias: 'DistriSex Ella',
      type: 'mujer',
      role: 'solo_female',
      city: 'Medellín',
      ageMin: 27,
      ageMax: 32,
      bio: 'Elegante, curiosa y selectiva. Me gustan los planes con química y discreción.',
      photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80',
      taste: {
        role: 'solo_female',
        seeks: ['Pareja', 'Hombre', 'Mujer'],
        styles: ['Soft Swap', 'Cena'],
        bond: 'unicornio',
        limits: ['Preservativo', 'Derecho a parar', 'Sin fotos'],
        interests: ['Cena', 'Vino', 'Arte', 'Conversación'],
      },
      posts: [
        {
          body: 'Atardecer y copa en la terraza. Buscando planes con buena química.',
          img: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1000&q=80',
        },
        {
          body: 'Un poco de arte y café antes de que caiga la noche.',
          img: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1000&q=80',
        },
      ],
    },
  ];

  for (const acc of accounts) {
    let uid = idOf(acc.email);
    if (!uid) {
      uid = insertUser(
        acc.email,
        hashPassword('DistriSex123'),
        0,
        person(acc.alias, acc.city, acc.ageMin, acc.ageMax, acc.bio, acc.photo, acc.taste, 1, 0, 1, acc.type)
      );
    }
    db().prepare(
      `UPDATE profiles SET
         alias = ?, role = ?, profile_type = ?, city = ?, age_min = ?, age_max = ?, bio = ?,
         photo = CASE WHEN photo = '' THEN ? ELSE photo END,
         seeks = ?, styles = ?, bond = ?, limits = ?, interests = ?,
         seek_genders = ?, visible_to = ?, seek_age_min = 18, seek_age_max = 80,
         prefs_done = 1, adaptive_done = 1, preview_used = 1, preview_profile_seen = 1,
         taste_version = 2, active = 1
       WHERE id = ?`
    ).run(
      acc.alias, acc.role, acc.type, acc.city, acc.ageMin, acc.ageMax, acc.bio, acc.photo,
      JSON.stringify(acc.taste.seeks), JSON.stringify(acc.taste.styles), acc.taste.bond,
      JSON.stringify(acc.taste.limits), JSON.stringify(acc.taste.interests),
      allAudience, allAudience, uid
    );
    ensureWallet(uid);
    const existing = (db().prepare('SELECT COUNT(*) AS n FROM posts WHERE author_id = ?').get(uid) as { n: number }).n;
    if (existing === 0) {
      for (const item of acc.posts) {
        const media = JSON.stringify([{ url: item.img, kind: 'image' }]);
        db().prepare(
          "INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, pinned, album, price_tokens) VALUES (?, ?, ?, 'image', ?, 'public', 0, 0, 0)"
        ).run(uid, item.body, item.img, media);
      }
    }
  }
}

const FAN_CLUB_PRICE_TOKENS = 150;
const FAN_CLUB_MIN_TOKENS = 50;
const FAN_CLUB_MAX_TOKENS = 500;
const EXCLUSIVE_MIN_TOKENS = 20;
const EXCLUSIVE_MAX_TOKENS = 500;
const FAN_CLUB_DAYS = 30;
const MIN_PAYOUT_USD = MIN_WITHDRAWAL_USD;

function holdAvailableIso(now = new Date()): string {
  return getCurrentCutoffWindow(now).periodEnd.iso;
}

function logLedger(entry: {
  fromUserId?: number | null;
  toUserId?: number | null;
  kind: TokenLedgerKind;
  tokens: number;
  userTokens?: number;
  usdUser?: number;
  usdCreator?: number;
  usdPlatform?: number;
  note?: string;
  availableAt?: string;
}): number {
  const tokens = Math.round(Number(entry.tokens) || 0);
  const userTokens = entry.userTokens !== undefined ? Math.round(Number(entry.userTokens) || 0) : tokens;
  const usdUser = Number((entry.usdUser || 0).toFixed(2));
  const usdCreator = Number((entry.usdCreator || 0).toFixed(2));
  const isSpendKind = entry.kind === 'unlock' || entry.kind === 'tip' || entry.kind === 'fan_club' || entry.kind === 'boost';
  const computedPlatform = isSpendKind ? Math.max(0, Number((usdUser - usdCreator).toFixed(2))) : 0;
  const usdPlatform = entry.usdPlatform !== undefined ? Number(Math.max(0, entry.usdPlatform).toFixed(2)) : computedPlatform;
  const info = db().prepare(
    `INSERT INTO token_ledger (from_user_id, to_user_id, kind, tokens, user_tokens, usd_user, usd_creator, usd_platform, note, available_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.fromUserId ?? null,
    entry.toUserId ?? null,
    entry.kind,
    tokens,
    userTokens,
    usdUser,
    usdCreator,
    usdPlatform,
    String(entry.note || '').slice(0, 240),
    entry.availableAt || ''
  );
  return Number(info.lastInsertRowid);
}

function giftTokensOf(userId: number): number {
  const row = db().prepare('SELECT gift_tokens FROM profiles WHERE id = ?').get(userId) as { gift_tokens?: number } | undefined;
  return Math.max(0, Number(row?.gift_tokens) || 0);
}

/** Descuenta tokens del saldo gastable consumiendo primero los tokens de regalo (no transferibles). */
function spendUserTokens(userId: number, amount: number): { ok: true; giftUsed: number } | { ok: false; balance: number } {
  ensureWallet(userId);
  const wRow = db().prepare('SELECT balance FROM token_wallets WHERE user_id = ?').get(userId) as { balance: number } | undefined;
  const balance = Math.max(0, Number(wRow?.balance) || 0);
  if (balance < amount) return { ok: false, balance };
  const currentGift = Math.min(balance, giftTokensOf(userId));
  const giftUsed = Math.min(currentGift, amount);
  db().prepare("UPDATE token_wallets SET balance = balance - ?, updated_at = datetime('now') WHERE user_id = ?").run(amount, userId);
  if (giftUsed > 0) {
    db().prepare('UPDATE profiles SET gift_tokens = MAX(0, COALESCE(gift_tokens, 0) - ?) WHERE id = ?').run(giftUsed, userId);
  }
  return { ok: true, giftUsed };
}

function rechargeUsageOf(userId: number) {
  const dayRow = db().prepare(
    "SELECT COALESCE(SUM(tokens), 0) AS n FROM token_ledger WHERE to_user_id = ? AND kind = 'recharge' AND created_at >= datetime('now', '-1 day')"
  ).get(userId) as { n: number };
  const weekRow = db().prepare(
    "SELECT COALESCE(SUM(tokens), 0) AS n FROM token_ledger WHERE to_user_id = ? AND kind = 'recharge' AND created_at >= datetime('now', '-7 days')"
  ).get(userId) as { n: number };
  const dailyTokens = Math.max(0, Number(dayRow?.n) || 0);
  const weeklyTokens = Math.max(0, Number(weekRow?.n) || 0);
  return {
    dailyTokens,
    weeklyTokens,
    dailyLimit: DAILY_RECHARGE_LIMIT_TOKENS,
    weeklyLimit: WEEKLY_RECHARGE_LIMIT_TOKENS,
    dailyRemaining: Math.max(0, DAILY_RECHARGE_LIMIT_TOKENS - dailyTokens),
    weeklyRemaining: Math.max(0, WEEKLY_RECHARGE_LIMIT_TOKENS - weeklyTokens),
  };
}

function hasPostUnlock(userId: number, postId: number): boolean {
  const row = db().prepare('SELECT 1 AS ok FROM post_unlocks WHERE user_id = ? AND post_id = ?').get(userId, postId) as { ok: number } | undefined;
  return Boolean(row?.ok);
}

function fanClubPriceOf(row: Pick<ProfileRow, 'fan_club_price'>): number {
  const n = Math.round(Number(row.fan_club_price) || 0);
  if (n < FAN_CLUB_MIN_TOKENS || n > FAN_CLUB_MAX_TOKENS) return FAN_CLUB_PRICE_TOKENS;
  return n;
}

function fanClubEnabledOf(row: Pick<ProfileRow, 'fan_club_enabled'>): boolean {
  return row.fan_club_enabled === undefined || row.fan_club_enabled === null ? true : Boolean(row.fan_club_enabled);
}

const LEGACY_PACK_ALIASES: Record<string, string> = {
  small: 'p100',
  medium: 'p500',
  large: 'p1000',
};

function ensureWallet(userId: number) {
  db().prepare('INSERT OR IGNORE INTO token_wallets (user_id, balance, earned_tokens) VALUES (?, 0, 0)').run(userId);
}

const COMPANION_WELCOME_TOKENS = 20;

/** 20 tokens de bienvenida, una sola vez, al crear la cuenta de acompañante. Son de regalo: se usan en la app y no se retiran. */
function grantCompanionWelcomeTokens(userId: number) {
  const row = db().prepare('SELECT profile_kind, welcome_tokens_granted FROM profiles WHERE id = ?').get(userId) as
    | { profile_kind?: string; welcome_tokens_granted?: number }
    | undefined;
  if (!row || parseProfileKind(row.profile_kind) !== 'acompanante') return false;
  if (Number(row.welcome_tokens_granted || 0) === 1) return false;
  ensureWallet(userId);
  db().prepare("UPDATE token_wallets SET balance = balance + ?, updated_at = datetime('now') WHERE user_id = ?").run(COMPANION_WELCOME_TOKENS, userId);
  db().prepare('UPDATE profiles SET gift_tokens = COALESCE(gift_tokens, 0) + ?, welcome_tokens_granted = 1, welcome_notice_seen = 0 WHERE id = ?').run(
    COMPANION_WELCOME_TOKENS,
    userId
  );
  db().prepare(
    "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, note) VALUES (?, 'buy', ?, 0, ?)"
  ).run(userId, COMPANION_WELCOME_TOKENS, `Tokens de bienvenida: ${COMPANION_WELCOME_TOKENS} (no retirables)`);
  logLedger({
    fromUserId: null,
    toUserId: userId,
    kind: 'gift_welcome',
    tokens: COMPANION_WELCOME_TOKENS,
    usdUser: 0,
    usdCreator: 0,
    note: `Tokens de bienvenida (${COMPANION_WELCOME_TOKENS} · solo uso en la app)`,
  });
  try {
    db().prepare(
      `INSERT INTO notifications (user_id, kind, title, body, meta_json, read)
       VALUES (?, 'welcome_tokens', ?, ?, ?, 0)`
    ).run(
      userId,
      'Recibiste 20 tokens de bienvenida',
      `Puedes verlos en tokens y en dólares. Equivalente aproximado: $10 USD (≈ $${usdToCop(10).toLocaleString('es-CO')} COP). Para retirar dinero debes verificar tu cuenta. El mínimo de retiro es de $45 USD.`,
      JSON.stringify({ tokens: COMPANION_WELCOME_TOKENS })
    );
  } catch (err) {
    console.warn('[sway-welcome] No se pudo guardar el aviso:', err);
  }
  return true;
}

function walletOf(userId: number, now = new Date()) {
  ensureWallet(userId);
  const row = db().prepare('SELECT balance, earned_tokens FROM token_wallets WHERE user_id = ?').get(userId) as {
    balance: number;
    earned_tokens: number;
  };
  const balance = Math.max(0, Number(row?.balance) || 0);
  const giftTokens = Math.min(balance, giftTokensOf(userId));
  const earnedTokens = Math.max(0, Number(row?.earned_tokens) || 0);
  const earnedUsd = Number((earnedTokens * CREATOR_USD_PER_TOKEN).toFixed(2));
  const cutoff = getCurrentCutoffWindow(now, earnedTokens);
  const availableTokens = cutoff.eligibleTokens;
  const availableUsd = cutoff.eligibleUsd;
  const heldTokens = 0;
  const heldUsd = 0;
  return {
    balance,
    giftTokens,
    earnedTokens,
    earnedUsd,
    availableTokens,
    availableUsd,
    heldTokens,
    heldUsd,
    minPayoutTokens: MIN_WITHDRAWAL_TOKENS,
    minPayoutUsd: MIN_PAYOUT_USD,
    holdDays: PAYOUT_HOLD_DAYS,
    canRequestPayout: cutoff.canRequestPayout,
    isCutoffToday: cutoff.isCutoffToday,
    currentCutoffLabel: cutoff.periodEnd.label,
    nextCutoffDate: cutoff.nextCutoff.iso,
    nextCutoffLabel: cutoff.nextCutoff.label,
    nextCutoffs: cutoff.nextCutoffs.map((c) => ({ iso: c.iso, label: c.label })),
    payoutEta: PAYOUT_ETA_LABEL,
  };
}

function activeFanMembership(fanId: number, creatorId: number): { active: boolean; expiresAt: string | null } {
  if (fanId === creatorId) return { active: true, expiresAt: null };
  if (profileListWarm && profileListWarm.viewerId === fanId && profileListWarm.fanMembership.has(creatorId)) {
    const expires = profileListWarm.fanMembership.get(creatorId) || '';
    const ts = Date.parse(expires);
    if (!Number.isFinite(ts) || ts <= Date.now()) return { active: false, expiresAt: null };
    return { active: true, expiresAt: expires };
  }
  if (profileListWarm && profileListWarm.viewerId === fanId && profileListWarm.connections.has(creatorId) && !profileListWarm.fanMembership.has(creatorId)) {
    return { active: false, expiresAt: null };
  }
  const row = db().prepare('SELECT expires_at FROM fan_memberships WHERE fan_id = ? AND creator_id = ?').get(fanId, creatorId) as {
    expires_at: string;
  } | undefined;
  if (!row?.expires_at) return { active: false, expiresAt: null };
  const ts = Date.parse(row.expires_at);
  if (!Number.isFinite(ts) || ts <= Date.now()) return { active: false, expiresAt: null };
  return { active: true, expiresAt: row.expires_at };
}

function fanCountOf(creatorId: number): number {
  if (profileListWarm?.fanCount.has(creatorId)) return profileListWarm.fanCount.get(creatorId) || 0;
  const row = db().prepare(
    'SELECT COUNT(*) AS n FROM fan_memberships WHERE creator_id = ? AND expires_at > ?'
  ).get(creatorId, new Date().toISOString()) as { n: number };
  return Number(row?.n) || 0;
}

function hasFanPosts(creatorId: number): boolean {
  if (profileListWarm?.galleryCount.has(creatorId)) return profileListWarm.fanPosts.has(creatorId);
  const row = db().prepare("SELECT 1 AS ok FROM posts WHERE author_id = ? AND visibility = 'fans' LIMIT 1").get(creatorId) as { ok: number } | undefined;
  return Boolean(row?.ok);
}

function sellsContent(creatorId: number): boolean {
  if (profileListWarm?.galleryCount.has(creatorId)) return profileListWarm.sells.has(creatorId);
  const row = db().prepare("SELECT 1 AS ok FROM posts WHERE author_id = ? AND visibility IN ('fans', 'exclusive') LIMIT 1").get(creatorId) as { ok: number } | undefined;
  return Boolean(row?.ok);
}

function seedFanClubDemo(javierId: number | null) {
  const idOf = (email: string) =>
    (db().prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined)?.id ?? null;

  const testUserId = idOf(TEST_EMAIL) ?? javierId;
  if (testUserId) {
    ensureWallet(testUserId);
    const has777Grant = Boolean(
      (db().prepare("SELECT 1 AS ok FROM token_transactions WHERE user_id = ? AND note = 'Tokens de prueba (777)' LIMIT 1").get(testUserId) as { ok: number } | undefined)?.ok
    );
    if (!has777Grant) {
      db().prepare(
        "UPDATE token_wallets SET balance = 777, earned_tokens = CASE WHEN earned_tokens = 0 THEN 150 ELSE earned_tokens END, updated_at = datetime('now') WHERE user_id = ?"
      ).run(testUserId);
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, note) VALUES (?, 'buy', 777, 0, 'Tokens de prueba (777)')"
      ).run(testUserId);
    }
  }

  const creators: { email: string; posts: { body: string; img: string }[] }[] = [
    {
      email: 'felipe@sway.local',
      posts: [
        {
          body: 'Noche privada de vino y juegos en pareja. Galería exclusiva para nuestro Club de fans.',
          img: 'https://picsum.photos/seed/sway-fans-felipe-1/900/1100',
        },
        {
          body: 'Detrás de cámaras de nuestra última escapada — contenido Solo Fans.',
          img: 'https://picsum.photos/seed/sway-fans-felipe-2/900/1100',
        },
        {
          body: 'Sesión nocturna en Bogotá solo para fans activos.',
          img: 'https://picsum.photos/seed/sway-fans-felipe-3/900/1100',
        },
      ],
    },
    {
      email: 'valentina@sway.local',
      posts: [
        {
          body: 'Sesión privada de esta noche solo para mis fans. Gracias por apoyar el club.',
          img: 'https://picsum.photos/seed/sway-fans-valentina-1/900/1100',
        },
        {
          body: 'Detrás de cámaras en Chapinero — galería exclusiva Solo Fans.',
          img: 'https://picsum.photos/seed/sway-fans-valentina-2/900/1100',
        },
        {
          body: 'Luz tenue y fotos sin filtro únicamente para mi Club de fans.',
          img: 'https://picsum.photos/seed/sway-fans-valentina-3/900/1100',
        },
      ],
    },
    {
      email: TEST_EMAIL,
      posts: [
        {
          body: 'Álbum reservado para quienes hacen parte de mi Club de fans este mes.',
          img: 'https://picsum.photos/seed/sway-fans-javier-1/900/1100',
        },
        {
          body: 'Noche tranquila en la terraza — publicación exclusiva Solo Fans.',
          img: 'https://picsum.photos/seed/sway-fans-javier-2/900/1100',
        },
      ],
    },
    {
      email: 'andres@sway.local',
      posts: [
        {
          body: 'Sesión exclusiva en estudio para miembros activos de mi Club de fans.',
          img: 'https://picsum.photos/seed/sway-fans-andres-1/900/1100',
        },
        {
          body: 'Segundo adelanto Solo Fans — disponible por 30 días.',
          img: 'https://picsum.photos/seed/sway-fans-andres-2/900/1100',
        },
      ],
    },
    {
      email: 'camila@sway.local',
      posts: [
        {
          body: 'Contenido exclusivo Solo Fans desde Medellín. Nos vemos en el chat privado.',
          img: 'https://picsum.photos/seed/sway-fans-camila-1/900/1100',
        },
        {
          body: 'Atardecer en El Poblado — fotos exclusivas para fans.',
          img: 'https://picsum.photos/seed/sway-fans-camila-2/900/1100',
        },
      ],
    },
    {
      email: 'sofia@sway.local',
      posts: [
        {
          body: 'Un adelanto especial para quienes están en mi Club de fans este mes.',
          img: 'https://picsum.photos/seed/sway-fans-sofia-1/900/1100',
        },
      ],
    },
  ];

  for (const creator of creators) {
    const cid = idOf(creator.email);
    if (!cid) continue;
    ensureWallet(cid);
    const existing = (db().prepare("SELECT COUNT(*) AS n FROM posts WHERE author_id = ? AND visibility = 'fans'").get(cid) as { n: number }).n;
    if (existing < creator.posts.length) {
      for (const item of creator.posts.slice(existing)) {
        const media = JSON.stringify([{ url: item.img, kind: 'image' }]);
        db().prepare(
          "INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, pinned, album, price_tokens) VALUES (?, ?, ?, 'image', ?, 'fans', 0, 0, 0)"
        ).run(cid, item.body, item.img, media);
      }
    }
  }

  const demoFanConfig: { email: string; enabled: number; price: number }[] = [
    { email: 'felipe@sway.local', enabled: 1, price: 200 },
    { email: 'valentina@sway.local', enabled: 1, price: 150 },
    { email: 'sofia@sway.local', enabled: 1, price: 120 },
    { email: 'camila@sway.local', enabled: 1, price: 100 },
    { email: 'andres@sway.local', enabled: 1, price: 150 },
    { email: TEST_EMAIL, enabled: 1, price: 150 },
  ];
  for (const cfg of demoFanConfig) {
    const cid = idOf(cfg.email);
    if (!cid) continue;
    db().prepare(
      'UPDATE profiles SET fan_club_enabled = ?, fan_club_price = CASE WHEN fan_club_price = 150 THEN ? ELSE fan_club_price END WHERE id = ?'
    ).run(cfg.enabled, cfg.price, cid);
  }

  const exclusives: { email: string; body: string; img: string; price: number }[] = [
    {
      email: 'valentina@sway.local',
      body: 'Set exclusivo individual sin recorte — desbloqueo permanente.',
      img: 'https://picsum.photos/seed/sway-excl-valentina-1/900/1100',
      price: 50,
    },
    {
      email: 'felipe@sway.local',
      body: 'Foto especial de nuestra escapada — contenido exclusivo individual.',
      img: 'https://picsum.photos/seed/sway-excl-felipe-1/900/1100',
      price: 75,
    },
    {
      email: 'sofia@sway.local',
      body: 'Retrato íntimo de estudio — contenido exclusivo permanente.',
      img: 'https://picsum.photos/seed/sway-excl-sofia-1/900/1100',
      price: 40,
    },
  ];
  for (const ex of exclusives) {
    const cid = idOf(ex.email);
    if (!cid) continue;
    const hasEx = (db().prepare("SELECT COUNT(*) AS n FROM posts WHERE author_id = ? AND visibility = 'exclusive'").get(cid) as { n: number }).n;
    if (hasEx > 0) continue;
    const media = JSON.stringify([{ url: ex.img, kind: 'image' }]);
    db().prepare(
      "INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, pinned, album, price_tokens) VALUES (?, ?, ?, 'image', ?, 'exclusive', 0, 0, ?)"
    ).run(cid, ex.body, ex.img, media, ex.price);
  }

  if (testUserId) {
    const sampleFans = ['valentina@sway.local', 'camila@sway.local'];
    const expires = new Date(Date.now() + 24 * 24 * 60 * 60 * 1000).toISOString();
    for (const email of sampleFans) {
      const fid = idOf(email);
      if (!fid || fid === testUserId) continue;
      db().prepare(
        'INSERT OR IGNORE INTO fan_memberships (fan_id, creator_id, expires_at) VALUES (?, ?, ?)'
      ).run(fid, testUserId, expires);
    }
  }
}

function person(
  alias: string, city: string, ageMin: number, ageMax: number, bio: string, photo: string,
  taste: Taste, app: number, users: number, active: number, profileType?: ProfileType
): Omit<ProfileRow, 'id' | 'email' | 'is_super'> {
  const type = profileType ?? typeFromRole(taste.role);
  const genders = gendersFromSeeks(taste.seeks);
  const seekGenders = genders.length > 0 ? genders : defaultSeekGenders(type);
  const gendersJson = JSON.stringify(seekGenders);
  return {
    alias, role: taste.role, profile_type: type, city, age_min: ageMin, age_max: ageMax,
    seeks: JSON.stringify(taste.seeks),
    seek_genders: gendersJson,
    visible_to: gendersJson,
    seek_age_min: 25,
    seek_age_max: 45,
    prefs_done: 1,
    styles: JSON.stringify(taste.styles), bio, photo,
    affinity: 0, axes: '[]', bond: taste.bond, limits: JSON.stringify(taste.limits),
    interests: JSON.stringify(taste.interests), taste_version: 1,
    verified_app: app, verified_users: users, active,
    adaptive_answers: '', style_phrases: '[]', preview_profile_seen: 0, preview_used: 0, preview_profile_id: 0, preview_ids: '[]', adaptive_done: 0
  };
}

function parseList(value: string) {
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
}

function tasteOf(row: ProfileRow): Taste {
  return {
    role: row.role,
    seeks: parseList(row.seeks),
    styles: parseList(row.styles),
    bond: row.bond || 'social',
    limits: parseList(row.limits || '[]'),
    interests: parseList(row.interests || '[]')
  };
}

function pick(list: unknown, allowed: readonly string[]) {
  if (!Array.isArray(list)) return [];
  return allowed.filter((item) => list.includes(item));
}

function readAge(value: unknown) {
  return parseAge(value);
}

function readEmail(value: unknown) {
  return parseEmail(value);
}

/** Mientras dura una lista, el mismo perfil se reutiliza para no repetir la consulta. */
let rowCache: Map<number, ProfileRow | undefined> | null = null;

function rowById(id: number) {
  if (rowCache?.has(id)) return rowCache.get(id);
  const row = db().prepare(`SELECT u.email, u.email_verified, u.email_verified_at, u.is_super, u.token_version, u.suspended, u.suspended_reason, u.created_at, p.* FROM profiles p JOIN users u ON u.id = p.id WHERE p.id = ?`).get(id) as ProfileRow | undefined;
  rowCache?.set(id, row);
  return row;
}

function warmAllRows() {
  if (!rowCache) rowCache = new Map();
  const rows = db().prepare(`SELECT u.email, u.email_verified, u.email_verified_at, u.is_super, u.token_version, u.suspended, u.suspended_reason, u.created_at, p.* FROM profiles p JOIN users u ON u.id = p.id`).all() as ProfileRow[];
  for (const row of rows) rowCache.set(row.id, row);
}

function publicProfile(row: ProfileRow, viewerId?: number, viewerRow?: ProfileRow) {
  const taste = tasteOf(row);
  const mine = viewerId === row.id;
  const viewer = viewerId && !mine ? (viewerRow && viewerRow.id === viewerId ? viewerRow : rowById(viewerId)) : undefined;
  const reading = viewer ? readAffinity(tasteOf(viewer), taste) : readSelf();
  const connected = viewerId ? isConnected(viewerId, row.id) : false;
  const link = viewerId && !mine ? connectionState(viewerId, row.id) : 'none';
  const isModel = parseProfileKind(row.profile_kind) === 'acompanante';
  const open = connected || mine || isModel;
  const warmed = profileListWarm?.galleryCount.has(row.id) ? profileListWarm : null;
  const galleryCount = warmed ? (warmed.galleryCount.get(row.id) || 0) : (db().prepare('SELECT COUNT(*) AS n FROM gallery WHERE owner_id = ?').get(row.id) as { n: number }).n;
  const gallery = open
    ? (warmed ? (warmed.gallery.get(row.id) || []) : (db().prepare('SELECT id, url, caption FROM gallery WHERE owner_id = ?').all(row.id) as { id: number; url: string; caption: string }[]).map((item) => ({ id: item.id, url: item.url, caption: String(item.caption || '').trim() })))
    : [];
  const voices = warmed
    ? (warmed.voices.get(row.id) || []).map((alias) => ({ alias }))
    : db().prepare(`SELECT p.alias FROM verifications v JOIN profiles p ON p.id = v.author_id WHERE v.subject_id = ? AND v.kind = 'user' ORDER BY v.id`).all(row.id) as { alias: string }[];
  const latestReq = warmed
    ? warmed.latestReq.get(row.id)
    : db().prepare(
      `SELECT status, note, created_at AS at, reviewed_at AS reviewedAt FROM verification_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1`
    ).get(row.id) as { status: string; note: string; at: string; reviewedAt: string } | undefined;
  const verificationStatus = row.verified_app
    ? 'approved'
    : latestReq?.status === 'pending' || latestReq?.status === 'rejected'
      ? latestReq.status
      : 'none';
  const verificationReviewNote = mine ? String(latestReq?.note || row.verification_note || '').trim() : '';
  const verificationSubmittedAt = mine ? String(latestReq?.at || row.verification_submitted_at || '').trim() : '';
  const verificationReviewedAt = mine ? String(latestReq?.reviewedAt || row.verification_reviewed_at || '').trim() : '';
  const iKnowThem = Boolean(
    viewerId && !mine
    && (warmed ? warmed.knows.has(row.id) : db().prepare(`SELECT 1 AS ok FROM verifications WHERE subject_id = ? AND author_id = ? AND kind = 'user'`).get(row.id, viewerId))
  );
  const note = [
    row.verified_app ? '✅ Oficial: Scortsway revisó tu selfie y tu cédula.' : '',
    verificationStatus === 'pending' ? 'Tu solicitud de verificación está pendiente de revisión.' : '',
    verificationStatus === 'rejected' ? 'La última solicitud fue rechazada. Puedes enviar otra selfie y cédula.' : '',
    voices.length > 0 || row.verified_users
      ? 'Verificada por la comunidad'
      : ''
  ].filter(Boolean).join(' ');
  const seekGenders = parseSeekGenders(row.seek_genders);
  const visibleTo = parseSeekGenders(row.visible_to);
  // Privacy: Conexiones list and count only for the account owner (mutual accepted only).
  const connectionsPeople = mine
    ? (db().prepare(`
        SELECT p.id, p.alias, p.photo, c.updated_at AS at FROM connections c
        JOIN profiles p ON p.id = CASE WHEN c.from_id = ? THEN c.to_id ELSE c.from_id END
        WHERE c.status = 'accepted' AND (c.from_id = ? OR c.to_id = ?)
        ORDER BY c.updated_at DESC
      `).all(row.id, row.id, row.id) as { id: number; alias: string; photo: string; at: string }[])
    : [];
  // Owner-only: people who sent a pending connection request to me.
  const pendingInvitesPeople = mine
    ? (db().prepare(`
        SELECT p.id, p.alias, p.photo, c.created_at AS at FROM connections c
        JOIN profiles p ON p.id = c.from_id
        WHERE c.to_id = ? AND c.status = 'pending'
        ORDER BY c.created_at DESC
      `).all(row.id) as { id: number; alias: string; photo: string; at: string }[])
    : [];
  return {
    id: row.id,
    alias: row.alias,
    email: mine ? String(row.email || '') : '',
    emailVerified: mine ? Boolean(row.email_verified) : undefined,
    role: row.role,
    profileKind: parseProfileKind(row.profile_kind),
    services: parseProfileKind(row.profile_kind) === 'acompanante' && !isSoloConversar(row.solo_conversar, row.services) ? normalizeModelServices(row.services) : [],
    soloConversar: parseProfileKind(row.profile_kind) === 'acompanante' && isSoloConversar(row.solo_conversar, row.services),
    servicesExtra: parseProfileKind(row.profile_kind) === 'acompanante' && !isSoloConversar(row.solo_conversar, row.services) ? normalizeExtraServices(row.services_extra, parseServices(row.services)) : [],
    languages: parseProfileKind(row.profile_kind) === 'acompanante' ? parseModelLanguages(row.languages) : [],
    memberSince: row.created_at !== undefined
      ? String(row.created_at || '')
      : String((db().prepare('SELECT created_at FROM users WHERE id = ?').get(row.id) as { created_at?: string } | undefined)?.created_at || ''),
    ...placeAndAttributesOf(row),
    schedule: parseProfileKind(row.profile_kind) === 'acompanante' ? scheduleOf(row.schedule) : null,
    userLevel: userLevelOf(row),
    memberBadge: memberBadgeOf(row),
    membershipActive: membershipActive(row),
    membershipUntil: mine && membershipActive(row) ? String(row.membership_until) : '',
    membershipPlan: mine && membershipActive(row) ? membershipPlanOf(row) : '',
    nickTone: nickToneOf(row),
    ...listingFieldsOf(row),
    boostUntil: isModel && isBoostActive(row) ? String(row.boost_until || '') : '',
    boostActive: isModel && isBoostActive(row),
    boostHoursLeft: isModel && isBoostActive(row) ? boostHoursLeft(row.boost_until) : 0,
    profileType: (row.profile_type || '') as ProfileType,
    coupleComposition: (row.couple_composition || '') as '' | 'hombre_mujer' | 'dos_mujeres' | 'dos_hombres',
    quizDone: row.taste_version >= 2 || (warmed ? (warmed.quizCount.get(row.id) || 0) : (db().prepare('SELECT COUNT(*) AS n FROM affinity_answers WHERE user_id = ? AND block = ?').get(row.id, QUIZ_BLOCK) as { n: number }).n) >= 8,
    prefsDone: parseProfileKind(row.profile_kind) === 'acompanante'
      ? Boolean(row.prefs_done) || Boolean(row.profile_type)
      : Boolean(row.prefs_done) && seekGenders.length > 0,
    // Scortsway no usa el cuestionario de afinidad: nadie queda limitado a «un perfil y completa tu perfil».
    adaptiveDone: true,
    previewUsed: Boolean(row.preview_used || row.preview_profile_seen) || previewIdsOf(row).length > 0,
    previewProfileId: row.preview_profile_id || 0,
    previewCount: previewIdsOf(row).length,
    previewMax: PREVIEW_MAX,
    stylePhrases: parseList(row.style_phrases || '[]').slice(0, 3),
    city: cityName(row.city),
    sector: parseProfileKind(row.profile_kind) === 'acompanante' ? parseSector(row.city, row.sector) : '',
    ageMin: row.age_min,
    ageMax: row.age_max,
    seeks: taste.seeks,
    seekGenders,
    visibleTo: visibleTo.length > 0 ? visibleTo : seekGenders,
    seekAgeMin: row.seek_age_min || 0,
    seekAgeMax: row.seek_age_max || 0,
    styles: taste.styles,
    bond: taste.bond,
    limits: taste.limits,
    interests: taste.interests,
    bio: row.bio,
    photo: row.photo,
    affinity: reading.score,
    bars: reading.bars,
    reason: reading.reason,
    because: reading.because,
    self: reading.self,
    verifiedApp: Boolean(row.verified_app),
    verifiedUsers: Boolean(row.verified_users) || voices.length > 0,
    verificationStatus: verificationStatus as 'none' | 'pending' | 'approved' | 'rejected',
    communityCount: voices.length,
    // «Verificada por la comunidad» se muestra sin nombres de quienes la confirman.
    communityNames: [] as string[],
    iKnowThem,
    verificationNote: note,
    verificationReviewNote,
    verificationSubmittedAt,
    verificationReviewedAt,
    active: Boolean(row.active),
    online: isOnlineNow(row),
    available: isAvailableNow(row),
    // Interruptores propios (solo la dueña los ve).
    onlineToggle: mine ? row.online_toggle !== 0 : undefined,
    availableToggle: mine ? Boolean(row.available) : undefined,
    connectionStatus: link as ConnectionKind,
    connected,
    limited: false,
    connectionsPeople,
    connectionsCount: mine ? connectionsPeople.length : null,
    pendingInvitesPeople,
    pendingInvitesCount: mine ? pendingInvitesPeople.length : null,
    galleryOpen: open,
    galleryCount,
    gallery,
    fanClubPrice: fanClubPriceOf(row),
    fanClubEnabled: fanClubEnabledOf(row),
    fanClubBio: String(row.fan_club_bio || '').trim(),
    fanCount: mine || isModel ? fanCountOf(row.id) : null,
    followerCount: isModel ? (warmed ? (warmed.followerCount.get(row.id) || 0) : followerCountOf(row.id)) : null,
    followedByMe: Boolean(
      viewerId && !mine
      && (warmed ? warmed.followed.has(row.id) : db().prepare('SELECT 1 AS ok FROM feed_follows WHERE follower_id = ? AND followed_id = ?').get(viewerId, row.id))
    ),
    availability: isModel ? availabilityOf(row) : null,
    // WhatsApp: solo si está verificado y la visibilidad que eligió la modelo incluye el nivel del visitante.
    ...whatsappFieldsOf(row, mine, isModel, viewer),
    introVideo: isModel && row.intro_video_at ? `/api/sway/intro-video/${row.id}?v=${encodeURIComponent(row.intro_video_at)}` : '',
    autoReply: mine ? String(row.auto_reply || '') : '',
    hasAutoReply: isModel && Boolean(String(row.auto_reply || '').trim()),
    wantTypes: mine ? parseWantTypes(row.want_types) : [],
    companyPref: mine ? String(row.company_pref || '') : '',
    contentOffer: mine ? String(row.content_offer || '') : '',
    contentSaleEnabled: Boolean(row.content_sale_enabled) || String(row.content_offer || '') === 'si',
    tipsEnabled: row.tips_enabled === undefined || row.tips_enabled === null ? true : Boolean(row.tips_enabled),
    officialAccount: Boolean(row.official_account),
    rascaInterest: mine ? Boolean(row.rasca_interest) : false,
    isFan: mine ? false : activeFanMembership(viewerId, row.id).active,
    fanExpiresAt: mine ? null : activeFanMembership(viewerId, row.id).expiresAt,
    hasFanContent: hasFanPosts(row.id),
    sellsContent: isModel && sellsContent(row.id),
    ...noviaOfferFieldsOf(row, mine, isModel),
    ...rascaOfferFieldsOf(row, mine, isModel),
    ...(mine ? (() => {
      const w = walletOf(row.id);
      // El fantasma no compra ni gasta: siempre ve 0 tokens.
      if (isGhost(row)) return { tokenBalance: 0, giftTokens: 0, earnedTokens: 0, earnedUsd: 0 };
      return { tokenBalance: w.balance, giftTokens: w.giftTokens, earnedTokens: w.earnedTokens, earnedUsd: w.earnedUsd };
    })() : {}),
  };
}

/** Full profile view: hide sensitive parts until mutual connection. */
function userLevelOf(row: Pick<ProfileRow, 'user_level' | 'profile_kind'> | undefined | null): UserLevel {
  const level = parseUserLevel(row?.user_level);
  // Fantasma solo aplica a cuentas de usuario (cliente); una modelo nunca es fantasma.
  return level === 'fantasma' && parseProfileKind(row?.profile_kind) === 'acompanante' ? 'registrado' : level;
}

function whatsappFieldsOf(row: ProfileRow, mine: boolean, isModel: boolean, viewer: ProfileRow | undefined) {
  const number = String(row.whatsapp || '').trim();
  const verified = isModel && Boolean(number) && Boolean(row.whatsapp_verified);
  const visibility = parseWhatsappVisibility(row.whatsapp_visibility);
  const visible = verified && visibility !== 'desactivado' && (mine || whatsappVisibleTo(visibility, isGhost(viewer)));
  return {
    whatsapp: mine ? number : visible ? number : '',
    /** Verified number exists (visitor may still be outside the chosen audience). */
    hasWhatsapp: verified,
    whatsappVisibility: isModel ? visibility : null,
    whatsappVerified: mine ? verified : undefined,
    /** Owner-only: a number is saved and a code is still waiting. */
    whatsappPending: mine ? Boolean(number) && !row.whatsapp_verified && Boolean(String(row.whatsapp_code || '').trim()) : undefined,
    /** Owner-only: number saved for manual review, with no code to type. */
    whatsappAwaitingReview: mine ? Boolean(number) && !row.whatsapp_verified && !String(row.whatsapp_code || '').trim() : undefined,
  };
}

const INTRO_VIDEO_MAX_MB = 20;
const INTRO_VIDEO_MAX_CHARS = Math.ceil((INTRO_VIDEO_MAX_MB * 1024 * 1024 * 4) / 3) + 64;

function stampApproxPoint(id: number, city: string, sector: string) {
  const point = sectorCentroid(city, sector) || cityCentroid(city);
  if (point) db().prepare('UPDATE profiles SET geo_lat = ?, geo_lng = ? WHERE id = ?').run(point.lat, point.lng, id);
  else db().prepare('UPDATE profiles SET geo_lat = NULL, geo_lng = NULL WHERE id = ?').run(id);
}

/** Membresía Caballero vigente (solo clientes con cuenta; el vencimiento manda). */
function membershipActive(row: Pick<ProfileRow, 'membership_until' | 'user_level' | 'profile_kind'> | undefined | null): boolean {
  if (!row || parseProfileKind(row.profile_kind) === 'acompanante' || isGhost(row)) return false;
  const until = Date.parse(String(row.membership_until || ''));
  return Number.isFinite(until) && until > Date.now();
}

/** Impulso de acompañante vigente (24 horas). */
function isBoostActive(row: Pick<ProfileRow, 'boost_until' | 'profile_kind'> | undefined | null): boolean {
  if (!row || parseProfileKind(row.profile_kind) !== 'acompanante') return false;
  const until = Date.parse(String(row.boost_until || ''));
  return Number.isFinite(until) && until > Date.now();
}

/** Plan persistido. Filas antiguas con vencimiento y plan vacío se tratan como 6 meses. */
function membershipPlanOf(row: Pick<ProfileRow, 'membership_until' | 'membership_plan' | 'user_level' | 'profile_kind'> | undefined | null): MembershipPlan | '' {
  if (!membershipActive(row)) return '';
  return parseMembershipPlan(row?.membership_plan) || 'semester';
}

/** Suma días desde el vencimiento vigente (o desde ahora) y deja constancia en el historial. */
function grantMembership(
  userId: number,
  days: number,
  priceCop: number,
  source: 'compra' | 'admin' | 'migracion',
  plan: MembershipPlan = 'semester',
  giftTokens = 0
): { until: string; ledgerId: number | null; purchaseId: number } {
  const row = db().prepare('SELECT membership_until FROM profiles WHERE id = ?').get(userId) as { membership_until: string } | undefined;
  const current = Date.parse(String(row?.membership_until || ''));
  const start = Number.isFinite(current) && current > Date.now() ? new Date(current) : new Date();
  const expires = new Date(start.getTime() + days * 86_400_000);
  db().prepare('UPDATE profiles SET membership_until = ?, membership_plan = ? WHERE id = ?').run(expires.toISOString(), plan, userId);
  const purchaseInfo = db().prepare(
    'INSERT INTO membership_purchases (user_id, price_cop, days, starts_at, expires_at, source, plan) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(userId, priceCop, days, start.toISOString(), expires.toISOString(), source, plan);
  let ledgerId: number | null = null;
  if (source === 'compra' && giftTokens > 0) {
    ensureWallet(userId);
    db().prepare("UPDATE token_wallets SET balance = balance + ?, updated_at = datetime('now') WHERE user_id = ?").run(giftTokens, userId);
    db().prepare('UPDATE profiles SET gift_tokens = COALESCE(gift_tokens, 0) + ? WHERE id = ?').run(giftTokens, userId);
    db().prepare(
      "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, note) VALUES (?, 'buy', ?, 0, ?)"
    ).run(userId, giftTokens, `Regalo de membresía: ${giftTokens} tokens (no transferibles)`);
    ledgerId = logLedger({
      fromUserId: null,
      toUserId: userId,
      kind: 'gift_membership',
      tokens: giftTokens,
      usdUser: 0,
      usdCreator: 0,
      note: `Regalo de membresía (${giftTokens} tokens · no transferibles, solo uso en la app)`,
    });
  }
  return { until: expires.toISOString(), ledgerId, purchaseId: Number(purchaseInfo.lastInsertRowid) };
}

function clearMembership(userId: number) {
  db().prepare("UPDATE profiles SET membership_until = '', membership_plan = '' WHERE id = ?").run(userId);
}

function tokenBalanceOf(userId: number): number {
  const row = db().prepare('SELECT balance FROM token_wallets WHERE user_id = ?').get(userId) as { balance: number } | undefined;
  return Math.max(0, Number(row?.balance) || 0);
}

/** Badge visible del cliente: Fantasma / Registrado / Caballero (Oro, Platino, Diamante según tokens en cuenta). */
function memberBadgeOf(row: ProfileRow | undefined | null): MemberBadge | null {
  if (!row || parseProfileKind(row.profile_kind) === 'acompanante') return null;
  return memberBadgeFor({ ghost: isGhost(row), membershipActive: membershipActive(row), tokens: tokenBalanceOf(row.id) });
}

/** Usuario fantasma: ve lo público y usa «Pedir información». El resto pide cuenta. */
function isGhost(row: Pick<ProfileRow, 'user_level' | 'profile_kind'> | undefined | null) {
  return userLevelOf(row) === 'fantasma';
}

function isOfficial(row: Pick<ProfileRow, 'official_account'> | undefined | null) {
  return Boolean(row?.official_account);
}

const OFFICIAL_EMAIL = 'oficial@scortsway.local';
const OFFICIAL_POST_BODY = 'Bienvenida a Scortsway. Completa tu perfil para aparecer mejor y recibir más contactos.';

function parseContentOffer(value: unknown): '' | 'si' | 'no' | 'luego' {
  const raw = String(value || '').trim().toLowerCase();
  return raw === 'si' || raw === 'no' || raw === 'luego' ? raw : '';
}

function parseCompanyPref(value: unknown): string {
  const raw = String(value || '').trim().toLowerCase();
  return ['encuentro', 'cenas', 'conversacion', 'contenido', 'flexible'].includes(raw) ? raw : '';
}

function companyPrefScore(viewer: ProfileRow, author: ProfileRow): number {
  const pref = parseCompanyPref(viewer.company_pref);
  if (!pref || pref === 'flexible') return 0;
  const services = [...parseServices(author.services), ...parseServices(author.services_extra)];
  if (pref === 'encuentro') return services.some((item) => item === 'Encuentro completo' || item === 'Encuentro suave') ? 2 : 0;
  if (pref === 'cenas') return services.includes('Cenas y eventos') ? 2 : 0;
  if (pref === 'conversacion') return isSoloConversar(author.solo_conversar, author.services) || services.includes('Acompañamiento') ? 2 : 0;
  if (pref === 'contenido') return String(author.content_offer || '') === 'si' || sellsContent(author.id) ? 2 : 0;
  return 0;
}

function agePrefScore(viewer: ProfileRow, author: ProfileRow): number {
  const min = viewer.seek_age_min || 0;
  const max = viewer.seek_age_max || 0;
  if (min <= 0 || max <= 0) return 0;
  return author.age_max >= min && author.age_min <= max ? 1 : 0;
}

const GHOST_BLOCKED = 'Crea tu cuenta para continuar. El registro es rápido y puedes seguir explorando cuando quieras.';
const GHOST_PAID_BLOCKED = 'Para enviar propinas, unirte al club de fans o desbloquear contenido, primero crea tu cuenta.';

function nickToneOf(row: ProfileRow): 'plain' | 'tokens' | 'member' {
  if (parseProfileKind(row.profile_kind) === 'acompanante' || isGhost(row)) return 'plain';
  if (membershipActive(row)) return 'member';
  if (tokenBalanceOf(row.id) > 0) return 'tokens';
  return 'plain';
}

function ghostBlock(res: Response, paid = false) {
  return res.status(403).json({ error: paid ? GHOST_PAID_BLOCKED : GHOST_BLOCKED, field: 'ghost' });
}

function followerCountOf(id: number): number {
  return (db().prepare('SELECT COUNT(*) AS n FROM feed_follows WHERE followed_id = ?').get(id) as { n: number }).n;
}

/** Disponibilidad pública de la modelo: Ahora (interruptor «Disponible») o A consultar. */
function availabilityOf(row: ProfileRow): 'ahora' | 'consultar' {
  return row.available ? 'ahora' : 'consultar';
}

/**
 * «En línea» = la modelo no lo apagó (online_toggle, encendido por defecto) Y tuvo actividad real reciente.
 * Apagarlo la oculta como conectada aunque esté usando la app; encenderlo no la muestra si lleva rato sin entrar.
 */
function isOnlineNow(row: ProfileRow): boolean {
  return row.online_toggle !== 0 && isRecentlyActive(row);
}

/** «Disponible» para servicios: interruptor manual. Solo modelos. */
function isAvailableNow(row: ProfileRow): boolean {
  if (parseProfileKind(row.profile_kind) !== 'acompanante') return false;
  return Boolean(row.available);
}

/** «Qué quiero ver» del visitante. Sin elegir todavía = todos los tipos. */
function wantedTypesOf(row: Pick<ProfileRow, 'want_types'>): Set<ModelType> {
  const picked = parseWantTypes(row.want_types);
  return new Set(picked.length > 0 ? picked : MODEL_TYPES);
}

function matchesWantedType(author: ProfileRow, wanted: Set<ModelType>) {
  return wanted.has(parseModelType(author.model_type, author.profile_type));
}

/** "Activa" in the directory: online now or marked Disponible. */
function isListedActive(person: { online?: boolean; available?: boolean }) {
  return Boolean(person.online) || Boolean(person.available);
}

/** Explorar: 2 = En línea y Disponible, 1 = solo una de las dos, 0 = ninguna. */
function exploreStatusRank(person: { online?: boolean; available?: boolean }) {
  return (person.online ? 1 : 0) + (person.available ? 1 : 0);
}

/** Lugar de servicio, audiencias, atributos físicos y los (máx. 2) destacados en la tarjeta. Solo modelos. */
function placeAndAttributesOf(row: ProfileRow) {
  if (parseProfileKind(row.profile_kind) !== 'acompanante') return { places: [] as ServicePlace[], servesAudiences: [] as ServiceAudience[], attributes: {} as ModelAttributes, featuredAttrs: [] as AttributeKey[] };
  const attributes = attributesOf(row.attributes);
  return {
    places: parseServicePlaces(row.service_places),
    servesAudiences: parseServiceAudiences(row.serves_audiences),
    attributes,
    featuredAttrs: normalizeFeaturedAttrs(row.featured_attrs, attributes),
  };
}

type ProfileExtras = { places: ServicePlace[]; servesAudiences: ServiceAudience[]; attributes: ModelAttributes; featuredAttrs: AttributeKey[] };

/**
 * Lugar, audiencias, atributos y destacados que envía la creadora. Valores fuera de lista = error. Lo que no venga se conserva;
 * si quita un atributo destacado, el destacado se cae solo.
 */
function parseProfileExtras(body: Record<string, unknown>, current?: ProfileRow): { ok: true; extras: ProfileExtras } | { ok: false; error: string; field: string } {
  let places = parseServicePlaces(current?.service_places);
  if (body.places !== undefined) {
    if (!Array.isArray(body.places) || body.places.some((item) => parseServicePlaces([item]).length === 0)) {
      return { ok: false, error: 'Lugar de servicio no válido.', field: 'places' };
    }
    places = parseServicePlaces(body.places);
  }
  let servesAudiences = parseServiceAudiences(current?.serves_audiences);
  if (body.servesAudiences !== undefined) {
    if (!Array.isArray(body.servesAudiences) || body.servesAudiences.some((item) => parseServiceAudiences([item]).length === 0)) {
      return { ok: false, error: 'Audiencia no válida.', field: 'servesAudiences' };
    }
    servesAudiences = parseServiceAudiences(body.servesAudiences);
    if (servesAudiences.length === 0) {
      return { ok: false, error: 'Selecciona al menos una opción en «¿A quién prestas servicio?».', field: 'servesAudiences' };
    }
  }
  let attributes = attributesOf(current?.attributes);
  if (body.attributes !== undefined) {
    const parsed = parseAttributes(body.attributes, true);
    if (parsed.ok === false) return { ok: false, error: parsed.error, field: 'attributes' };
    attributes = parsed.attributes;
  }
  let featuredAttrs = normalizeFeaturedAttrs(current?.featured_attrs, attributes);
  if (body.featuredAttrs !== undefined) {
    const raw = Array.isArray(body.featuredAttrs) ? body.featuredAttrs.map((item) => String(item)) : null;
    if (!raw || raw.length > MAX_FEATURED_ATTRS) {
      return { ok: false, error: `Destaca hasta ${MAX_FEATURED_ATTRS} atributos en tu tarjeta.`, field: 'featuredAttrs' };
    }
    featuredAttrs = normalizeFeaturedAttrs(raw, attributes);
    if (featuredAttrs.length !== new Set(raw).size) {
      return { ok: false, error: 'Solo puedes destacar atributos que ya elegiste.', field: 'featuredAttrs' };
    }
  }
  return { ok: true, extras: { places, servesAudiences, attributes, featuredAttrs } };
}

/** Directory listing fields. Clients never carry type, rate or featured. */
function noviaOfferFieldsOf(row: ProfileRow, mine: boolean, isModel: boolean) {
  if (!isModel) return { noviaPorUnDia: false, noviaPrice: 0, noviaDescription: '' };
  const enabled = parseNoviaEnabled(row.novia_por_un_dia);
  const price = parseNoviaPrice(row.novia_price);
  const description = parseNoviaDescription(row.novia_description);
  const ready = enabled && noviaOfferReady(true, price, description);
  return {
    noviaPorUnDia: ready,
    noviaPrice: mine || ready ? price : 0,
    noviaDescription: mine || ready ? description : '',
  };
}

/** Servicio exclusivo: el público solo ve oferta aceptada. Pendiente o rechazada queda oculta. */
function rascaOfferFieldsOf(row: ProfileRow, mine: boolean, isModel: boolean) {
  if (!isModel) {
    return mine
      ? { rascaApproved: false, rascaPrice: 0, rascaDescription: '', rascaStatus: 'none' as const, rascaReviewNote: '' }
      : { rascaApproved: false, rascaPrice: 0, rascaDescription: '' };
  }
  const status = parseRascaStatus(row.rasca_status);
  const approved = rascaApproved(status);
  const price = parseRascaPrice(row.rasca_price);
  const description = parseRascaDescription(row.rasca_description);
  if (mine) {
    return {
      rascaApproved: approved,
      rascaPrice: price,
      rascaDescription: description,
      rascaStatus: status,
      rascaReviewNote: String(row.rasca_review_note || ''),
    };
  }
  return {
    rascaApproved: approved,
    rascaPrice: approved ? price : 0,
    rascaDescription: approved ? description : '',
  };
}

function listingFieldsOf(row: ProfileRow) {
  if (parseProfileKind(row.profile_kind) !== 'acompanante') {
    return { modelType: null, rateMin: 0, rateMax: 0, rateOnRequest: true, featured: false };
  }
  const rate = parseRate(row.rate_min, row.rate_max, row.rate_on_request);
  return {
    modelType: parseModelType(row.model_type, row.profile_type),
    ...rate,
    featured: Boolean(row.featured),
  };
}

function limitedProfileView(profile: ReturnType<typeof publicProfile>, mine: boolean) {
  if (mine) return { ...profile, limited: false };
  if (profile.profileKind === 'acompanante') {
    // Perfil de modelo: público completo (las visibilidades se aplican por post).
    return { ...profile, limited: false, bars: [], reason: '', because: '' };
  }
  // Perfil de cliente visto por acompañante/otro usuario: solo nick, ciudad (si tiene) y si tiene membresía activa.
  return {
    ...profile,
    limited: true,
    photo: '',
    bio: '',
    stylePhrases: [] as string[],
    seeks: [] as string[],
    styles: [] as string[],
    bond: '',
    limits: [] as string[],
    interests: [] as string[],
    reason: '',
    because: '',
    bars: [],
    city: profile.city || '',
    memberSince: profile.memberSince || '',
    membershipActive: Boolean(profile.membershipActive),
    memberBadge: null,
    tokenBalance: 0,
    giftTokens: 0,
    wantTypes: [] as ModelType[],
    gallery: [] as { id: number; url: string; caption?: string }[],
    galleryOpen: false,
    galleryCount: 0,
    communityNames: [] as string[],
    verificationNote: '',
  };
}

function previewIdsOf(row: Pick<ProfileRow, 'preview_ids' | 'preview_profile_id'>) {
  const ids = parseList(row.preview_ids || '[]')
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0);
  if (row.preview_profile_id > 0 && !ids.includes(row.preview_profile_id)) ids.push(row.preview_profile_id);
  return ids;
}

function canWrite(a: ProfileRow, b: ProfileRow) {
  if (!a.active || !b.active) return false;
  // Scortsway: a las modelos se les escribe directo desde su perfil.
  if (parseProfileKind(a.profile_kind) === 'acompanante' || parseProfileKind(b.profile_kind) === 'acompanante') return true;
  // Chat opens with official ✅ on either side, or once both are connected.
  if (a.verified_app || b.verified_app) return true;
  return isConnected(a.id, b.id);
}

type MessageMediaKind = 'image' | 'video';
type MessageMediaStatus = 'pending' | 'accepted' | 'rejected';
type DeliveryState = 'sent' | 'delivered' | 'seen';

interface MessageMediaItem {
  url: string;
  kind: MessageMediaKind;
  status: MessageMediaStatus;
}

interface MessageRow {
  id: number;
  sender_id: number;
  recipient_id: number;
  body: string;
  created_at: string;
  media: string;
  delivery_state: string;
  media_acceptance: string;
}

const SPAM_STREAK = 4;
const SPAM_MUTE_MINUTES = 12;
const MAX_MESSAGE_MEDIA = 2;
const MAX_MEDIA_DATA_CHARS = 6_000_000;

function parseMessageMedia(raw: string): MessageMediaItem[] {
  try {
    const list = JSON.parse(raw || '[]');
    if (!Array.isArray(list)) return [];
    return list
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const kind = (item as { kind?: string }).kind === 'video' ? 'video' : (item as { kind?: string }).kind === 'image' ? 'image' : '';
        const url = String((item as { url?: string }).url || '').trim();
        const statusRaw = String((item as { status?: string }).status || 'pending');
        const status: MessageMediaStatus = statusRaw === 'accepted' || statusRaw === 'rejected' ? statusRaw : 'pending';
        if (!kind || !url) return null;
        return { url, kind, status } as MessageMediaItem;
      })
      .filter((item): item is MessageMediaItem => Boolean(item))
      .slice(0, MAX_MESSAGE_MEDIA);
  } catch {
    return [];
  }
}

function normalizeMediaAcceptance(media: MessageMediaItem[], stored: string): '' | MessageMediaStatus {
  if (media.length === 0) return '';
  if (media.some((item) => item.status === 'rejected') || stored === 'rejected') return 'rejected';
  if (media.every((item) => item.status === 'accepted') || stored === 'accepted') return 'accepted';
  return 'pending';
}

function sanitizeIncomingMedia(raw: unknown): { ok: true; media: MessageMediaItem[] } | { ok: false; error: string } {
  if (raw == null) return { ok: true, media: [] };
  if (!Array.isArray(raw)) return { ok: false, error: 'El adjunto no es válido.' };
  if (raw.length > MAX_MESSAGE_MEDIA) return { ok: false, error: 'Máximo dos fotos por mensaje.' };
  const media: MessageMediaItem[] = [];
  let hasVideo = false;
  for (const item of raw) {
    if (!item || typeof item !== 'object') return { ok: false, error: 'El adjunto no es válido.' };
    const kind = (item as { kind?: string }).kind === 'video' ? 'video' : (item as { kind?: string }).kind === 'image' ? 'image' : '';
    let url = String((item as { url?: string }).url || '').trim();
    if (!kind || !url) return { ok: false, error: 'El adjunto no es válido.' };
    if (kind === 'video') {
      if (hasVideo || media.length > 0) return { ok: false, error: 'Un video por mensaje, sin mezclar con fotos.' };
      hasVideo = true;
    } else if (hasVideo) {
      return { ok: false, error: 'Un video por mensaje, sin mezclar con fotos.' };
    }
    if (url.startsWith('data:')) {
      const imageOk = kind === 'image' && /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(url);
      const videoOk = kind === 'video' && /^data:video\/[a-z0-9.+-]+;base64,/i.test(url);
      if (!imageOk && !videoOk) return { ok: false, error: 'El formato del archivo no es válido.' };
      if (url.length > MAX_MEDIA_DATA_CHARS) return { ok: false, error: 'El archivo es demasiado grande.' };
    } else if (!/^https:\/\//i.test(url)) {
      return { ok: false, error: 'El adjunto no es válido.' };
    }
    media.push({ url, kind, status: 'pending' });
  }
  return { ok: true, media };
}

function consecutiveOutgoing(meId: number, otherId: number) {
  const rows = db().prepare(`SELECT sender_id AS senderId FROM messages
    WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)
    ORDER BY id DESC LIMIT 12`).all(meId, otherId, otherId, meId) as { senderId: number }[];
  let streak = 0;
  for (const row of rows) {
    if (row.senderId !== meId) break;
    streak += 1;
  }
  return streak;
}

function chatMuteUntil(meId: number, otherId: number) {
  const row = db().prepare('SELECT muted_until AS mutedUntil, warned FROM chat_limits WHERE sender_id = ? AND recipient_id = ?')
    .get(meId, otherId) as { mutedUntil: string; warned: number } | undefined;
  if (!row?.mutedUntil) return { muted: false, mutedUntil: '', warned: Boolean(row?.warned) };
  const until = Date.parse(row.mutedUntil.includes('T') ? row.mutedUntil : `${row.mutedUntil.replace(' ', 'T')}Z`);
  if (!Number.isFinite(until) || until <= Date.now()) {
    if (row.mutedUntil) {
      db().prepare('UPDATE chat_limits SET muted_until = ? WHERE sender_id = ? AND recipient_id = ?').run('', meId, otherId);
    }
    return { muted: false, mutedUntil: '', warned: Boolean(row.warned) };
  }
  return { muted: true, mutedUntil: row.mutedUntil, warned: Boolean(row.warned) };
}

function markChatWarned(meId: number, otherId: number) {
  db().prepare(`INSERT INTO chat_limits (sender_id, recipient_id, muted_until, warned) VALUES (?, ?, '', 1)
    ON CONFLICT(sender_id, recipient_id) DO UPDATE SET warned = 1`).run(meId, otherId);
}

function muteChat(meId: number, otherId: number) {
  const until = new Date(Date.now() + SPAM_MUTE_MINUTES * 60_000).toISOString();
  db().prepare(`INSERT INTO chat_limits (sender_id, recipient_id, muted_until, warned) VALUES (?, ?, ?, 1)
    ON CONFLICT(sender_id, recipient_id) DO UPDATE SET muted_until = excluded.muted_until, warned = 1`).run(meId, otherId, until);
  return until;
}

function clearChatWarned(meId: number, otherId: number) {
  db().prepare('DELETE FROM chat_limits WHERE sender_id = ? AND recipient_id = ?').run(meId, otherId);
}

/** SQLite datetime('now') is UTC without zone; avisos and threads travel as ISO so «hace 5 min» is right in any zone. */
function noticeIso(at: string | null | undefined): string {
  const raw = String(at || '').trim();
  if (!raw) return '';
  const normalized = /(?:[zZ]|[+-]\d\d:\d\d)$/.test(raw) ? raw : `${raw.replace(' ', 'T')}Z`;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? '' : new Date(ms).toISOString();
}

function packMessage(row: MessageRow, viewerId: number) {
  const media = parseMessageMedia(row.media);
  const mediaAcceptance = normalizeMediaAcceptance(media, row.media_acceptance || '');
  const mine = row.sender_id === viewerId;
  const delivery = (['sent', 'delivered', 'seen'].includes(row.delivery_state) ? row.delivery_state : 'sent') as DeliveryState;
  const safeMedia = media.map((item) => {
    const accepted = item.status === 'accepted';
    const rejected = item.status === 'rejected';
    const reveal = mine || accepted;
    const showBlurredPreview = !mine && !accepted && !rejected;
    return {
      url: reveal || showBlurredPreview ? item.url : '',
      kind: item.kind,
      status: item.status,
      blurred: !reveal
    };
  });
  return {
    id: row.id,
    senderId: row.sender_id,
    body: row.body,
    at: row.created_at,
    media: safeMedia,
    delivery,
    mediaAcceptance,
    deliveryLabel: delivery === 'seen' ? 'Visto' : delivery === 'delivered' ? 'Entregado' : 'Enviado'
  };
}

const ACTIVE_WINDOW_MS = 10 * 60 * 1000;
const touchCache = new Map<number, number>();

function touchActive(id: number) {
  const now = Date.now();
  const prev = touchCache.get(id) || 0;
  if (now - prev < 60_000) return;
  touchCache.set(id, now);
  try {
    db().prepare('UPDATE profiles SET last_active_at = ? WHERE id = ?').run(new Date(now).toISOString(), id);
  } catch {
    /* ignore */
  }
}

function isRecentlyActive(row: ProfileRow): boolean {
  if (row.last_active_at) {
    const ts = Date.parse(row.last_active_at);
    if (Number.isFinite(ts)) return Date.now() - ts <= ACTIVE_WINDOW_MS;
  }
  return Boolean(row.active) && row.id % 3 === 0;
}

function auth(req: Request, res: Response, next: NextFunction) {
  rowCache = null;
  const tok = readToken(req.header('authorization'));
  if (!tok) return res.status(401).json({ error: 'Entra de nuevo.' });
  const row = rowById(tok.id);
  if (!row) return res.status(401).json({ error: 'Entra de nuevo.' });
  const expectedTv = Number(row.token_version ?? 1);
  const tokenTv = typeof tok.tv === 'number' ? tok.tv : 1;
  if (tokenTv !== expectedTv) {
    return res.status(401).json({ error: 'Tu sesión expiró por seguridad. Entra de nuevo.' });
  }
    if (row.suspended) {
    return res.status(403).json({ error: 'Tu cuenta se encuentra suspendida temporalmente por seguridad.' });
  }
  // Las cuentas nuevas no entran al producto hasta verificar el correo.
  if (!row.email_verified && !row.is_super) {
    const path = String(req.path || '');
    const allowed =
      path === '/api/sway/me' ||
      path === '/api/sway/email/verify' ||
      path === '/api/sway/email/resend' ||
      path === '/api/sway/security/logout-all';
    if (!allowed) {
      return res.status(403).json({
        error: 'Verifica tu correo para entrar a tu perfil.',
        code: 'email_unverified',
      });
    }
  }
  touchActive(row.id);
  (req as Request & { sway?: ProfileRow }).sway = row;
  next();
}

function viewer(req: Request) {
  return (req as Request & { sway: ProfileRow }).sway;
}

function superMode(req: Request, res: Response, next: NextFunction) {
  const row = viewer(req);
  if (!row.is_super || req.header('x-sway-mode') !== 'super') {
    return res.status(403).json({ error: 'Esto es del super usuario.' });
  }
  next();
}

export function mountSway(app: Express) {
  db();
  app.get('/api/sway/health', async (_req, res) => {
    const postgres = await probePostgres();
    res.json({
      ok: true,
      build: 'sway-249',
      database: {
        engine: activeEngine,
        fallback: 'sqlite',
        postgresConfigured: postgres.configured,
        postgresReachable: postgres.reachable,
        postgresUsers: postgres.users,
        postgresError: postgres.error,
        note: activeEngine === 'postgres'
          ? 'Postgres es el motor activo. SQLite queda como respaldo.'
          : 'SQLite sigue activo porque Postgres no está abierto.',
      },
      payment: paymentGatewaySummary(),
      mail: getMailStatus(),
      whatsappProvider: activeWhatsappProvider(),
      mediaDriver: getMediaStorage().driver,
    });
  });

  app.get('/api/sway/nick', (req, res) => {
    const rl = checkRateLimit('lookup', hashClientIp(req), 45, 60_000);
    if (!rl.allowed) return res.status(429).json({ available: false, reason: 'rate', message: 'Demasiadas consultas. Espera unos segundos.' });
    const nick = String(req.query.q || '').trim();
    const shape = validateNick(nick);
    if (!shape.ok) {
      return res.json({ available: false, reason: shape.reason, message: shape.message });
    }
    if (nickTaken(nick)) {
      return res.json({ available: false, reason: 'taken', message: 'Ya está en uso' });
    }
    res.json({ available: true, reason: 'ok', message: 'Disponible' });
  });

  app.get('/api/sway/email', (req, res) => {
    const rl = checkRateLimit('lookup', hashClientIp(req), 45, 60_000);
    if (!rl.allowed) return res.status(429).json({ available: false, reason: 'rate', message: 'Demasiadas consultas. Espera unos segundos.' });
    const raw = String(req.query.q || '').trim().toLowerCase();
    const parsed = readEmail(raw);
    if (parsed.error) {
      return res.json({ available: false, reason: 'format', message: parsed.error });
    }
    if (emailTaken(parsed.email!)) {
      return res.json({ available: false, reason: 'taken', message: 'Este correo ya está en uso' });
    }
    res.json({ available: true, reason: 'ok', message: 'Disponible' });
  });

  /** Usuario fantasma: cuenta de usuario sin correo real para explorar y filtrar sin registrarse. */
  app.post('/api/sway/guest', (req, res) => {
    const rl = checkRateLimit('guest', hashClientIp(req), 6, 60 * 60 * 1000);
    if (!rl.allowed) return res.status(429).json({ error: 'Demasiadas visitas desde esta red. Intenta más tarde.' });
    const tag = randomBytes(6).toString('hex');
    try {
      const id = insertUser(`fantasma-${tag}@invitado.scortsway`, hashPassword(randomBytes(16).toString('hex')), 0, {
        alias: `Fantasma ${tag.slice(0, 4)}`,
        role: 'solo_male',
        profile_type: '',
        city: '',
        age_min: 18,
        age_max: 70,
        seeks: '[]',
        seek_genders: '[]',
        visible_to: '[]',
        seek_age_min: 18,
        seek_age_max: 70,
        prefs_done: 1,
        styles: '[]',
        bio: '',
        photo: '',
        affinity: 0,
        axes: '[]',
        bond: 'social',
        limits: '[]',
        interests: '[]',
        taste_version: 2,
        verified_app: 0,
        verified_users: 0,
        active: 1,
        adaptive_answers: '',
        style_phrases: '[]',
        preview_profile_seen: 1,
        preview_used: 1,
        preview_profile_id: 0,
        preview_ids: '[]',
        adaptive_done: 1,
        plan_seeking: '',
        plan_until: ''
      });
      db().prepare(`UPDATE profiles SET profile_kind = 'cliente', services = '[]', user_level = 'fantasma' WHERE id = ?`).run(id);
      const wantTypes = parseWantTypes(req.body?.wantTypes);
      if (wantTypes.length > 0) {
        db().prepare('UPDATE profiles SET want_types = ? WHERE id = ?').run(JSON.stringify(wantTypes), id);
      }
      const row = rowById(id)!;
      res.json({ token: sign(id, row.token_version), profile: publicProfile(row, id), canSuper: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[sway-db] visita fantasma:', message.replace(/postgresql:\/\/\S+/gi, '[oculto]'));
      res.status(500).json({ error: 'No pudimos abrir la visita. Intenta de nuevo.' });
    }
  });

const EMAIL_VERIFY_TTL_MS = 30 * 60 * 1000;
const EMAIL_VERIFY_MAX_RESENDS = 3;

function hashEmailVerificationCode(code: string): string {
  return createHash('sha256').update(String(code).trim()).digest('hex');
}

function createEmailVerificationCode(userId: number, email: string, resendCount = 0): {
  code: string;
  expiresAt: string;
  resendCount: number;
} {
  const code = String(randomInt(100000, 1000000));
  const codeHash = hashEmailVerificationCode(code);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS).toISOString();
  withTx(db(), () => {
    db().prepare(`UPDATE email_verification_codes SET used_at = datetime('now') WHERE user_id = ? AND used_at = ''`).run(userId);
    db().prepare(
      `INSERT INTO email_verification_codes (user_id, email, code_hash, expires_at, used_at, resend_count)
       VALUES (?, ?, ?, ?, '', ?)`
    ).run(userId, email, codeHash, expiresAt, resendCount);
  });
  return { code, expiresAt, resendCount };
}

/** Devuelve el código solo en desarrollo y solo si el correo no está configurado. Nunca en producción. */
function verificationInfo(email: string, code: string, sent: boolean, resendsLeft: number) {
  const mailReady = getMailStatus().configured;
  const delivered = Boolean(sent && mailReady);
  const devCode = process.env.NODE_ENV !== 'production' && !mailReady ? code : undefined;
  return {
    required: true,
    email,
    sent: delivered,
    maxResends: EMAIL_VERIFY_MAX_RESENDS,
    resendsLeft,
    ...(devCode ? { devCode } : {}),
  };
}

function isUniqueEmailError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return msg.includes('UNIQUE constraint failed') && msg.includes('users.email');
}

function signupBodyBool(value: unknown): boolean {
  return value === true || value === 'true' || value === 1 || value === '1';
}

  app.post('/api/sway/signup', async (req, res) => {
    const ipHash = hashClientIp(req);
    const rl = checkRateLimit('signup', ipHash, 8, 60 * 60 * 1000);
    const signupLock = isLockedOut('signup_fail', ipHash, 8, 15 * 60_000);
    if (signupLock.locked) {
      return res.status(429).json({ error: 'Demasiados intentos de registro. Espera unos minutos antes de intentar de nuevo.' });
    }
    if (!rl.allowed) {
      return res.status(429).json({ error: 'Demasiados registros recientes desde esta red. Intenta más tarde.' });
    }
    // En producción no se crea una cuenta que luego no pueda verificar el correo.
    if (process.env.NODE_ENV === 'production' && !getMailStatus().configured) {
      return res.status(503).json({ error: 'El registro no está disponible hasta configurar el correo de verificación.' });
    }
    const body = req.body || {};
    const email = readEmail(body.email);
    if (email.error) return res.status(400).json({ error: email.error, field: 'email' });
    if (emailTaken(email.email!)) {
      return res.status(400).json({ error: 'Este correo ya está en uso', field: 'email' });
    }
    const password = String(body.password || '');
    const passwordShape = validatePassword(password);
    if (!passwordShape.ok) {
      recordFailure('signup_fail', ipHash, 15 * 60_000);
      return res.status(400).json({ error: passwordShape.message, field: 'password' });
    }
    const nick = String(body.nick || body.alias || '').trim();
    const nickShape = validateNick(nick);
    if (!nickShape.ok) {
      recordFailure('signup_fail', ipHash, 15 * 60_000);
      return res.status(400).json({ error: nickShape.message || 'Confirma tu nick.', field: 'nick' });
    }
    if (nickTaken(nick)) return res.status(400).json({ error: 'El nick ya está en uso', field: 'nick' });
    const profileKind: ProfileKind = parseProfileKind(body.profileKind);
    if (profileKind === 'cliente') {
      try {
        const wantTypes = parseWantTypes(body.wantTypes);
        const seekAgeMin = Math.max(18, Math.min(70, Number(body.seekAgeMin) || 18));
        const seekAgeMax = Math.max(seekAgeMin, Math.min(70, Number(body.seekAgeMax) || 70));
        const companyPref = parseCompanyPref(body.companyPref);
        const id = withTx(db(), () => {
          const createdId = insertUser(email.email!, hashPassword(password), 0, {
            alias: nick,
            role: 'solo_male',
            profile_type: '',
            city: '',
            age_min: 18,
            age_max: 70,
            seeks: '[]',
            seek_genders: '[]',
            visible_to: '[]',
            seek_age_min: 18,
            seek_age_max: 70,
            prefs_done: 1,
            styles: '[]',
            bio: '',
            photo: '',
            affinity: 0,
            axes: '[]',
            bond: 'social',
            limits: '[]',
            interests: '[]',
            taste_version: 2,
            verified_app: 0,
            verified_users: 0,
            active: 1,
            adaptive_answers: '',
            style_phrases: '[]',
            preview_profile_seen: 1,
            preview_used: 1,
            preview_profile_id: 0,
            preview_ids: '[]',
            adaptive_done: 1,
            plan_seeking: '',
            plan_until: ''
          }, 0, 0);
          db().prepare(`UPDATE profiles SET profile_kind = 'cliente', services = '[]', user_level = 'registrado' WHERE id = ?`).run(createdId);
          db().prepare('UPDATE profiles SET want_types = ?, seek_age_min = ?, seek_age_max = ?, company_pref = ?, prefs_done = 1, onboarding_test = ? WHERE id = ?').run(
            JSON.stringify(wantTypes),
            seekAgeMin,
            seekAgeMax,
            companyPref,
            JSON.stringify({ wantTypes, seekAgeMin, seekAgeMax, companyPref }),
            createdId
          );
          return createdId;
        });
        const row = rowById(id)!;
        clearFailures('signup_fail', ipHash);
        logSecurityEvent(id, 'signup', req);
        const { code } = createEmailVerificationCode(id, email.email!, 0);
        let sent = false;
        try {
          const mail = await sendAccountCreatedVerificationEmail({ to: email.email!, nick, code });
          sent = Boolean(mail.ok);
        } catch (mailErr) {
          console.error('[sway-signup] email verification send failed:', mailErr);
        }
        return res.json({
          token: sign(id, row.token_version),
          profile: publicProfile(row, id),
          canSuper: false,
          emailVerification: verificationInfo(email.email!, code, sent, EMAIL_VERIFY_MAX_RESENDS),
        });
      } catch (err) {
        recordFailure('signup_fail', ipHash, 15 * 60_000);
        console.error('[sway-signup] cliente failed:', err);
        if (isUniqueEmailError(err)) {
          return res.status(400).json({ error: 'Este correo ya está en uso', field: 'email' });
        }
        return res.status(500).json({ error: 'No se pudo completar el registro. Intenta nuevamente.' });
      }
    }
    const type = String(body.profileType || '').trim().toLowerCase();
    if (!PROFILE_TYPES.includes(type as (typeof PROFILE_TYPES)[number])) {
      return res.status(400).json({ error: 'Selecciona el tipo de perfil para continuar', field: 'profileType' });
    }
    const onboarding = Boolean(body.onboarding);
    const COUPLE_COMPOSITIONS = ['hombre_mujer', 'dos_mujeres', 'dos_hombres'] as const;
    const coupleCompositionRaw = String(body.coupleComposition || '').trim().toLowerCase();
    const coupleComposition = COUPLE_COMPOSITIONS.includes(coupleCompositionRaw as (typeof COUPLE_COMPOSITIONS)[number])
      ? coupleCompositionRaw
      : '';
    if (type === 'pareja' && !coupleComposition) {
      return res.status(400).json({ error: 'Selecciona la composición de la pareja para continuar', field: 'coupleComposition' });
    }
    const partnerEmailRaw = String(body.partnerEmail || '').trim();
    let partnerEmail = '';
    if (type === 'pareja' && partnerEmailRaw) {
      const partnerMail = readEmail(partnerEmailRaw);
      if (partnerMail.error) return res.status(400).json({ error: partnerMail.error, field: 'partnerEmail' });
      if (partnerMail.email === email.email) {
        return res.status(400).json({ error: 'Usa un correo distinto para tu pareja.', field: 'partnerEmail' });
      }
      if (emailTaken(partnerMail.email!)) {
        return res.status(400).json({ error: 'Este correo ya está en uso', field: 'partnerEmail' });
      }
      partnerEmail = partnerMail.email!;
    }
    const ageBand = String(body.ageBand || '').trim();
    const partnerAgeBand = String(body.partnerAgeBand || '').trim();
    const bandMap: Record<string, { min: number; max: number }> = {
      '18-24': { min: 18, max: 24 },
      '25-29': { min: 25, max: 29 },
      '30-34': { min: 30, max: 34 },
      '35-39': { min: 35, max: 39 },
      '40-44': { min: 40, max: 44 },
      '45-49': { min: 45, max: 49 },
      '50+': { min: 50, max: 70 },
      '18-21': { min: 18, max: 21 },
      '22-25': { min: 22, max: 25 },
      '26-30': { min: 26, max: 30 },
      '31-35': { min: 31, max: 35 },
      '36+': { min: 36, max: 70 },
      // Legacy ranges kept for compatibility.
      '25-34': { min: 25, max: 34 },
      '35-44': { min: 35, max: 44 },
      '45-54': { min: 45, max: 54 },
      '55+': { min: 55, max: 70 },
    };
    const band = bandMap[ageBand];
    if (!band) return res.status(400).json({ error: 'Elige un rango de edad.', field: 'ageBand' });
    let ageMin = band.min;
    let ageMax = band.max;
    let ageBandLabel = ageBand;
    if (type === 'pareja') {
      const effectivePartnerBand = partnerAgeBand || (onboarding ? '' : '');
      const partnerBand = bandMap[effectivePartnerBand];
      if (!partnerBand) return res.status(400).json({ error: 'Elige el rango de edad de tu pareja.', field: 'partnerAgeBand' });
      ageMin = Math.min(band.min, partnerBand.min);
      ageMax = Math.max(band.max, partnerBand.max);
      ageBandLabel = `${ageBand}|${effectivePartnerBand}`;
    }
    const city = String(body.city || '').trim();
    const department = String(body.department || '').trim();
    if (!city || !department) return res.status(400).json({ error: 'Elige dónde estás.', field: 'place' });
    const signupAudiences = parseServiceAudiences(body.servesAudiences);
    if (onboarding && signupAudiences.length === 0) {
      return res.status(400).json({ error: 'Selecciona a quién prestas servicio para continuar.', field: 'servesAudiences' });
    }
    const questions = questionsFor(type as ProfilePick);
    const rawAnswers = Array.isArray(body.answers) ? body.answers.map((item: unknown) => Number(item)) : [];
    if (!onboarding && (rawAnswers.length !== questions.length || rawAnswers.some((item: number) => !Number.isInteger(item) || item < 0 || item > 3))) {
      return res.status(400).json({ error: 'Completa las preguntas de afinidad antes de crear la cuenta.' });
    }
    const taste = onboarding
      ? tasteFromAnswers(type as ProfilePick, questions.map(() => 0))
      : tasteFromAnswers(type as ProfilePick, rawAnswers);
    const alias = nick;
    const placeLabel = `${city} – ${department}`;
    const noviaPorUnDia = parseNoviaEnabled(body.noviaPorUnDia);
    const noviaPrice = parseNoviaPrice(body.noviaPrice);
    const noviaDescription = parseNoviaDescription(body.noviaDescription);
    if (noviaPorUnDia && !noviaOfferReady(true, noviaPrice, noviaDescription)) {
      if (noviaPrice <= 0) return res.status(400).json({ error: 'Para activar Novia por un día indica el precio.', field: 'noviaPrice' });
      return res.status(400).json({ error: `Para activar Novia por un día escribe qué incluye (mín. ${NOVIA_DESC_MIN} caracteres, máx. ${NOVIA_DESC_MAX}).`, field: 'noviaDescription' });
    }
    const soloConversarWanted = isSoloConversar(body.soloConversar, body.services);
    const normalizedMainServices = normalizeModelServices(body.services);
    if (onboarding && !mainServicesReady(normalizedMainServices, soloConversarWanted)) {
      return res.status(400).json({ error: 'Selecciona tus servicios principales para continuar', field: 'services' });
    }
    const signupPlaces = parseServicePlaces(body.places ?? body.servicePlaces);
    if (onboarding && signupPlaces.length === 0) {
      return res.status(400).json({ error: 'Selecciona al menos un lugar de atención', field: 'places' });
    }
    const rawContentOfferInput = String(body.contentOffer || (signupBodyBool(body.contentSaleEnabled) ? 'si' : '')).trim().toLowerCase();
    if (onboarding && !['si', 'no', 'luego'].includes(rawContentOfferInput)) {
      return res.status(400).json({ error: 'Indica si ofreces contenido (Sí, No o Más adelante) para continuar', field: 'contentOffer' });
    }
    if (onboarding && !signupBodyBool(body.termsAccepted)) {
      return res.status(400).json({ error: 'Debes aceptar los términos y condiciones para continuar', field: 'termsAccepted' });
    }
    try {
      const id = withTx(db(), () => {
        const createdId = insertUser(email.email!, hashPassword(password), 0, {
          alias,
          role: taste.role,
          profile_type: type as ProfileType,
          city: placeLabel,
          age_min: ageMin,
          age_max: ageMax,
          seeks: JSON.stringify(taste.seeks),
          seek_genders: '[]',
          visible_to: '[]',
          seek_age_min: 0,
          seek_age_max: 0,
          prefs_done: onboarding ? 1 : 0,
          styles: JSON.stringify(taste.styles),
          bio: `En ${placeLabel}.`,
          photo: '',
          affinity: 0,
          axes: '[]',
          bond: taste.bond,
          limits: JSON.stringify(taste.limits),
          interests: JSON.stringify(taste.interests),
          taste_version: 2,
          verified_app: 0,
          verified_users: 0,
          active: 1,
          adaptive_answers: '',
          style_phrases: '[]',
          preview_profile_seen: 0,
          preview_used: 0,
          preview_profile_id: 0,
          preview_ids: '[]',
          adaptive_done: 1,
          plan_seeking: '',
          plan_until: '',
        }, 0, 0);
        db().prepare(`UPDATE profiles SET partner_alias = ?, partner_email = ?, age_band = ?, department = ?, couple_composition = ? WHERE id = ?`).run(
          '',
          type === 'pareja' ? partnerEmail : '',
          ageBandLabel,
          department,
          type === 'pareja' ? coupleComposition : '',
          createdId
        );
        const soloConversar = soloConversarWanted;
        const services = soloConversar ? [] : (normalizedMainServices.length > 0 ? normalizedMainServices : defaultServicesFor(createdId));
        const rate = parseRate(body.rateMin, body.rateMax, body.rateOnRequest);
        db().prepare(`UPDATE profiles SET profile_kind = 'acompanante', services = ?, services_extra = ?, solo_conversar = ?, user_level = 'registrado',
          model_type = ?, rate_min = ?, rate_max = ?, rate_on_request = ?, featured = 0, auto_reply = ? WHERE id = ?`).run(
          JSON.stringify(services),
          JSON.stringify(normalizeExtraServices(body.servicesExtra, services, soloConversar)),
          soloConversar ? 1 : 0,
          parseModelType(body.modelType, type),
          rate.rateMin,
          rate.rateMax,
          rate.rateOnRequest ? 1 : 0,
          DEFAULT_INFO_MESSAGE,
          createdId
        );
        // Paso opcional del registro: lo que no esté en la lista se descarta sin frenar la cuenta.
        const signupAttributes = attributesOf(body.attributes);
        db().prepare('UPDATE profiles SET service_places = ?, serves_audiences = ?, attributes = ?, featured_attrs = ? WHERE id = ?').run(
          JSON.stringify(signupPlaces),
          JSON.stringify(signupAudiences),
          JSON.stringify(signupAttributes),
          JSON.stringify(normalizeFeaturedAttrs(body.featuredAttrs, signupAttributes)),
          createdId
        );
        db().prepare('UPDATE profiles SET novia_por_un_dia = ?, novia_price = ?, novia_description = ? WHERE id = ?').run(
          noviaPorUnDia ? 1 : 0,
          noviaPrice,
          noviaDescription,
          createdId
        );
        const parsedContentOffer = parseContentOffer(rawContentOfferInput);
        const fanClubEnabled = body.fanClubEnabled === undefined ? true : Boolean(body.fanClubEnabled);
        const contentSaleEnabled = body.contentSaleEnabled === undefined ? parsedContentOffer === 'si' : Boolean(body.contentSaleEnabled);
        const tipsEnabled = body.tipsEnabled === undefined ? true : Boolean(body.tipsEnabled);
        const contentOffer = contentSaleEnabled ? 'si' : (parsedContentOffer === 'si' ? 'luego' : parsedContentOffer);
        const rascaInterest = Boolean(body.rascaInterest) && !soloConversar;
        db().prepare(
          'UPDATE profiles SET content_offer = ?, content_sale_enabled = ?, fan_club_enabled = ?, tips_enabled = ?, rasca_interest = ?, onboarding_test = ?, model_type = ? WHERE id = ?'
        ).run(
          contentOffer,
          contentSaleEnabled ? 1 : 0,
          fanClubEnabled ? 1 : 0,
          tipsEnabled ? 1 : 0,
          rascaInterest ? 1 : 0,
          JSON.stringify({
            ageBand: ageBandLabel,
            services,
            soloConversar,
            places: signupPlaces,
            servesAudiences: signupAudiences,
            noviaPorUnDia,
            rascaInterest,
            contentOffer,
            fanClubEnabled,
            contentSaleEnabled,
            tipsEnabled,
          }),
          parseModelType(body.modelType, type),
          createdId
        );
        if (!onboarding) {
          const save = db().prepare(`INSERT INTO affinity_answers (user_id, block, q_index, question_id, option_index, option_label)
            VALUES (?, ?, ?, ?, ?, ?)`);
          questions.forEach((question, index) => {
            save.run(createdId, QUIZ_BLOCK, index, question.id, rawAnswers[index], question.options[rawAnswers[index]]);
          });
        }
        grantCompanionWelcomeTokens(createdId);
        return createdId;
      });
      const row = rowById(id)!;
      clearFailures('signup_fail', ipHash);
      logSecurityEvent(id, 'signup', req);
      const { code } = createEmailVerificationCode(id, email.email!, 0);
      let sent = false;
      try {
        const mail = await sendAccountCreatedVerificationEmail({ to: email.email!, nick, code });
        sent = Boolean(mail.ok);
      } catch (mailErr) {
        console.error('[sway-signup] email verification send failed:', mailErr);
      }
      return res.json({
        token: sign(id, row.token_version),
        profile: publicProfile(row, id),
        canSuper: false,
        emailVerification: verificationInfo(email.email!, code, sent, EMAIL_VERIFY_MAX_RESENDS),
      });
    } catch (err) {
      recordFailure('signup_fail', ipHash, 15 * 60_000);
      console.error('[sway-signup] acompanante failed:', err);
      if (isUniqueEmailError(err)) {
        return res.status(400).json({ error: 'Este correo ya está en uso', field: 'email' });
      }
      return res.status(500).json({ error: 'No se pudo completar el registro. Intenta nuevamente.' });
    }
  });

  app.post('/api/sway/email/verify', auth, (req, res) => {
    const me = viewer(req);
    const rl = checkRateLimit('email_verify', `${hashClientIp(req)}:${me.id}`, 10, 15 * 60_000);
    if (!rl.allowed) {
      return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos antes de probar otro código.' });
    }
    if (isGhost(me)) {
      return res.status(403).json({ error: 'Crea una cuenta para verificar tu correo.' });
    }
    if (Boolean(me.email_verified)) {
      return res.json({ ok: true, profile: publicProfile(rowById(me.id)!, me.id) });
    }
    const code = String(req.body?.code || '').trim();
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Ingresa un código válido de 6 dígitos.' });
    }
    const active = db().prepare(
      `SELECT id, code_hash, expires_at FROM email_verification_codes WHERE user_id = ? AND used_at = '' ORDER BY id DESC LIMIT 1`
    ).get(me.id) as { id: number; code_hash: string; expires_at: string } | undefined;
    if (!active) {
      return res.status(400).json({ error: 'No hay un código activo. Solicita uno nuevo.' });
    }
    const expiresMs = Date.parse(active.expires_at);
    if (!Number.isFinite(expiresMs) || expiresMs < Date.now()) {
      return res.status(400).json({ error: 'El código expiró. Solicita uno nuevo.' });
    }
    const expectedBuf = Buffer.from(active.code_hash, 'hex');
    const actualBuf = Buffer.from(hashEmailVerificationCode(code), 'hex');
    if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
      return res.status(400).json({ error: 'Código incorrecto. Revisa tu correo e intenta de nuevo.' });
    }
    withTx(db(), () => {
      db().prepare(`UPDATE email_verification_codes SET used_at = datetime('now') WHERE user_id = ? AND used_at = ''`).run(me.id);
      db().prepare(`UPDATE users SET email_verified = 1, email_verified_at = datetime('now') WHERE id = ?`).run(me.id);
    });
    logSecurityEvent(me.id, 'email_verified', req);
    return res.json({ ok: true, profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.post('/api/sway/email/resend', auth, async (req, res) => {
    const me = viewer(req);
    const rl = checkRateLimit('email_resend', `${hashClientIp(req)}:${me.id}`, 5, 15 * 60_000);
    if (!rl.allowed) {
      return res.status(429).json({ error: 'Espera unos minutos antes de pedir otro código.' });
    }
    if (isGhost(me)) {
      return res.status(403).json({ error: 'Crea una cuenta para verificar tu correo.' });
    }
    if (Boolean(me.email_verified)) {
      return res.status(400).json({ error: 'Tu correo ya está verificado.' });
    }
    const stats = db().prepare(
      `SELECT COALESCE(MAX(resend_count), 0) AS used FROM email_verification_codes WHERE user_id = ?`
    ).get(me.id) as { used: number } | undefined;
    const used = Number(stats?.used || 0);
    if (used >= EMAIL_VERIFY_MAX_RESENDS) {
      return res.status(429).json({
        error: 'Ya alcanzaste el máximo de 3 reenvíos. Revisa tu correo o carpeta de spam.',
      });
    }
    const nextResendCount = used + 1;
    const { code } = createEmailVerificationCode(me.id, me.email, nextResendCount);
    let sent = false;
    try {
      const mail = await sendAccountCreatedVerificationEmail({ to: me.email, nick: me.alias, code });
      sent = Boolean(mail.ok);
    } catch (mailErr) {
      console.error('[sway-email-resend] send failed:', mailErr);
    }
    const resendsLeft = Math.max(0, EMAIL_VERIFY_MAX_RESENDS - nextResendCount);
    const info = verificationInfo(me.email, code, sent, resendsLeft);
    return res.json({
      ok: true,
      sent: info.sent,
      resendsUsed: nextResendCount,
      resendsLeft,
      maxResends: EMAIL_VERIFY_MAX_RESENDS,
      ...(info.devCode ? { devCode: info.devCode } : {}),
    });
  });

  app.post('/api/sway/profile-type', auth, (req, res) => {
    const me = viewer(req);
    const isSuperReq = Boolean(me.is_super) && req.header('x-sway-mode') === 'super';
    if (req.body?.profileKind !== undefined && parseProfileKind(req.body.profileKind) !== parseProfileKind(me.profile_kind) && !isSuperReq) {
      return res.status(403).json({
        error: 'El rol de tu cuenta (usuario o acompañante) no se puede cambiar después del registro.',
        field: 'profileKind',
      });
    }
    const type = String(req.body?.profileType || '').trim().toLowerCase();
    if (!PROFILE_TYPES.includes(type as (typeof PROFILE_TYPES)[number])) {
      return res.status(400).json({ error: 'Elige Hombre, Mujer o Pareja.' });
    }
    if (!isSuperReq) {
      return res.status(403).json({
        error: 'El tipo de cuenta y rol no se pueden cambiar después del registro. Para cambiarlo contacta a soporte.',
        field: 'profileType',
      });
    }
    const role = roleFromType(type as (typeof PROFILE_TYPES)[number]);
    const bond = role === 'couple' ? 'pareja_que_juega' : me.bond === 'pareja_que_juega' ? 'solo_selectivo' : me.bond;
    db().prepare('UPDATE profiles SET profile_type = ?, role = ?, bond = ? WHERE id = ?').run(type, role, bond, me.id);
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.post('/api/sway/taste', auth, (req, res) => {
    const me = viewer(req);
    if (!me.profile_type) {
      return res.status(400).json({ error: 'Primero elige qué eres.' });
    }
    const body = req.body || {};
    const styles = pick(body.styles, PRACTICES);
    const seeks = pick(body.seeks, ['Pareja', 'Hombre', 'Mujer']);
    const limits = pick(body.limits, LIMITS);
    const interests = pick(body.interests, INTERESTS);
    if (styles.length === 0) return res.status(400).json({ error: 'Elige al menos una práctica. Así la afinidad tiene de dónde salir.', field: 'styles' });
    if (seeks.length === 0) return res.status(400).json({ error: 'Elige a quién buscas.', field: 'seeks' });
    const bond = BONDS.some((item) => item.id === body.bond)
      ? String(body.bond)
      : me.role === 'couple' ? 'pareja_que_juega' : 'solo_selectivo';
    let ageMin = me.age_min;
    let ageMax = me.age_max;
    if ((me.role === 'couple' || me.profile_type === 'pareja') && body.ageMax !== undefined && body.ageMax !== '') {
      const second = readAge(body.ageMax);
      if (second.error) {
        const error = second.error === 'Escribe la edad.' ? 'En una pareja escribe las dos edades.' : second.error;
        return res.status(400).json({ error, field: 'ageMax' });
      }
      ageMin = Math.min(me.age_min, second.years!);
      ageMax = Math.max(me.age_min, second.years!);
    }
    const genders = gendersFromSeeks(seeks);
    const seekGenders = me.prefs_done && genders.length > 0 ? JSON.stringify(genders) : me.seek_genders;
    const rawVisible = Array.isArray(body.visibleTo) ? body.visibleTo.map(String) : null;
    const parsedVisible = rawVisible
      ? SEEK_GENDERS.filter((item) => rawVisible.includes(item))
      : [];
    if (rawVisible && parsedVisible.length === 0) {
      return res.status(400).json({ error: 'Elige al menos una opción de visibilidad.', field: 'visibleTo' });
    }
    const visibleTo = parsedVisible.length > 0
      ? JSON.stringify(parsedVisible)
      : (me.prefs_done && genders.length > 0
        ? (parseSeekGenders(me.visible_to).length > 0 ? me.visible_to : JSON.stringify(genders))
        : me.visible_to);
    db().prepare(`UPDATE profiles SET seeks = ?, styles = ?, bond = ?, limits = ?, interests = ?, age_min = ?, age_max = ?,
      seek_genders = ?, visible_to = ?, taste_version = CASE WHEN taste_version < 1 THEN 1 ELSE taste_version END WHERE id = ?`).run(
      JSON.stringify(seeks), JSON.stringify(styles), bond, JSON.stringify(limits), JSON.stringify(interests), ageMin, ageMax,
      seekGenders, visibleTo, me.id
    );
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.get('/api/sway/quiz', auth, (req, res) => {
    const me = viewer(req);
    const type = (me.profile_type || '') as ProfilePick | '';
    if (!type) return res.status(400).json({ error: 'Primero elige qué eres.' });
    const questions = questionsFor(type);
    const saved = db().prepare('SELECT q_index, option_index, option_label FROM affinity_answers WHERE user_id = ? AND block = ? ORDER BY q_index').all(me.id, QUIZ_BLOCK) as { q_index: number; option_index: number; option_label: string }[];
    res.json({
      block: QUIZ_BLOCK,
      blockLabel: 'Afinidad de estilo',
      profileType: type,
      questions: questions.map((item, index) => ({ index, id: item.id, prompt: item.prompt, options: item.options })),
      answers: Object.fromEntries(saved.map((item) => [item.q_index, { optionIndex: item.option_index, optionLabel: item.option_label }])),
      done: saved.length >= questions.length,
    });
  });

  app.post('/api/sway/quiz/answer', auth, (req, res) => {
    const me = viewer(req);
    const type = (me.profile_type || '') as ProfilePick | '';
    if (!type) return res.status(400).json({ error: 'Primero elige qué eres.' });
    const questions = questionsFor(type);
    const qIndex = Number(req.body?.qIndex);
    const optionIndex = Number(req.body?.optionIndex);
    if (!Number.isInteger(qIndex) || qIndex < 0 || qIndex >= questions.length) {
      return res.status(400).json({ error: 'Esa pregunta no existe.' });
    }
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) {
      return res.status(400).json({ error: 'Elige una opción.' });
    }
    const question = questions[qIndex];
    const label = question.options[optionIndex];
    db().prepare(`INSERT INTO affinity_answers (user_id, block, q_index, question_id, option_index, option_label)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, block, q_index) DO UPDATE SET question_id = excluded.question_id, option_index = excluded.option_index, option_label = excluded.option_label, created_at = datetime('now')`).run(
      me.id, QUIZ_BLOCK, qIndex, question.id, optionIndex, label
    );
    const count = (db().prepare('SELECT COUNT(*) AS n FROM affinity_answers WHERE user_id = ? AND block = ?').get(me.id, QUIZ_BLOCK) as { n: number }).n;
    let profile = publicProfile(rowById(me.id)!, me.id);
    if (count >= questions.length) {
      const rows = db().prepare('SELECT q_index, option_index FROM affinity_answers WHERE user_id = ? AND block = ? ORDER BY q_index').all(me.id, QUIZ_BLOCK) as { q_index: number; option_index: number }[];
      const indexes = rows.map((row) => row.option_index);
      const taste = tasteFromAnswers(type, indexes);
      const fresh = rowById(me.id)!;
      const seeks = fresh.prefs_done ? fresh.seeks : JSON.stringify(taste.seeks);
      db().prepare(`UPDATE profiles SET seeks = ?, styles = ?, bond = ?, limits = ?, interests = ?, role = ?, taste_version = 2 WHERE id = ?`).run(
        seeks, JSON.stringify(taste.styles), taste.bond, JSON.stringify(taste.limits), JSON.stringify(taste.interests), taste.role, me.id
      );
      profile = publicProfile(rowById(me.id)!, me.id);
    }
    res.json({ ok: true, saved: count, done: count >= questions.length, profile });
  });

  app.post('/api/sway/prefs', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const body = req.body || {};
    const raw = Array.isArray(body.seekGenders) ? body.seekGenders.map(String) : [];
    const seekGenders = SEEK_GENDERS.filter((item) => raw.includes(item));
    if (seekGenders.length === 0) {
      return res.status(400).json({ error: 'Elige al menos un tipo de perfil.', field: 'seekGenders' });
    }
    const rawVisible = Array.isArray(body.visibleTo) ? body.visibleTo.map(String) : raw;
    const visibleTo = SEEK_GENDERS.filter((item) => rawVisible.includes(item));
    const visibleGenders = visibleTo.length > 0 ? visibleTo : seekGenders;
    let seekAgeMin = Number(body.seekAgeMin);
    let seekAgeMax = Number(body.seekAgeMax);
    if (!Number.isFinite(seekAgeMin)) seekAgeMin = 18;
    if (!Number.isFinite(seekAgeMax)) seekAgeMax = 70;
    seekAgeMin = Math.max(18, Math.min(70, Math.round(seekAgeMin)));
    seekAgeMax = Math.max(18, Math.min(70, Math.round(seekAgeMax)));
    if (seekAgeMax < seekAgeMin) {
      const swap = seekAgeMin;
      seekAgeMin = seekAgeMax;
      seekAgeMax = swap;
    }
    const seeks = seeksFromGenders(seekGenders);
    db().prepare(
      `UPDATE profiles SET seek_genders = ?, visible_to = ?, seek_age_min = ?, seek_age_max = ?, seeks = ?, prefs_done = 1 WHERE id = ?`
    ).run(
      JSON.stringify(seekGenders),
      JSON.stringify(visibleGenders),
      seekAgeMin,
      seekAgeMax,
      JSON.stringify(seeks),
      me.id
    );
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  /** «Qué quiero ver»: tipos de modelo que el visitante (registrado o fantasma) quiere en Explorar e Inicio. */
  const saveWantHandler = (req: Request, res: Response) => {
    const me = viewer(req);
    const wantTypes = parseWantTypes(req.body?.wantTypes);
    if (wantTypes.length === 0) {
      return res.status(400).json({ error: 'Elige al menos una opción.', field: 'wantTypes' });
    }
    db().prepare('UPDATE profiles SET want_types = ? WHERE id = ?').run(JSON.stringify(wantTypes), me.id);
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  };
  app.post('/api/sway/preferences', auth, saveWantHandler);
  app.post('/api/sway/me/want', auth, saveWantHandler);

  /** Modelos que sigo (feed follows). Solo para la propia cuenta. */
  app.get('/api/sway/following', auth, (req, res) => {
    const me = viewer(req);
    const blockedSet = blockedIdsBothWays(me.id);
    const rows = db().prepare(
      `SELECT u.email, u.is_super, u.suspended, p.*, f.created_at AS followed_at FROM feed_follows f
       JOIN profiles p ON p.id = f.followed_id JOIN users u ON u.id = p.id
       WHERE f.follower_id = ? AND u.suspended = 0 ORDER BY f.created_at DESC`
    ).all(me.id) as (ProfileRow & { followed_at: string })[];
    const people = rows
      .filter((row) => !blockedSet.has(row.id))
      .map((row) => {
        const listing = listingFieldsOf(row);
        return {
          id: row.id,
          alias: row.alias,
          photo: row.photo,
          city: cityName(row.city),
          profileKind: parseProfileKind(row.profile_kind),
          modelType: listing.modelType,
          featured: listing.featured,
          online: isRecentlyActive(row),
          verifiedApp: Boolean(row.verified_app),
          followedAt: row.followed_at,
        };
      });
    res.json({ people });
  });

  app.post('/api/sway/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const ipHash = hashClientIp(req);
    const loginRl = checkRateLimit('login', ipHash, 20, 15 * 60_000);
    if (!loginRl.allowed) {
      return res.status(429).json({ error: 'Demasiados intentos de inicio de sesión. Espera unos minutos.' });
    }
    const lockKey = `${ipHash}:${email}`;
    const lock = isLockedOut('login_fail', lockKey, 8, 15 * 60_000);
    if (lock.locked) {
      logSecurityEvent(null, 'login_locked', req, email);
      return res.status(429).json({ error: 'Demasiados intentos fallidos. Espera unos minutos antes de intentar de nuevo.' });
    }
    const user = db().prepare('SELECT id, password_hash, is_super, token_version, suspended FROM users WHERE email = ?').get(email) as {
      id: number;
      password_hash: string;
      is_super: number;
      token_version?: number;
      suspended?: number;
    } | undefined;
    if (!user || !checkPassword(password, user.password_hash)) {
      recordFailure('login_fail', lockKey, 15 * 60_000);
      logSecurityEvent(user?.id ?? null, 'login_fail', req, email);
      return res.status(401).json({ error: 'Correo o contraseña no coinciden.' });
    }
    if (user.suspended) {
      return res.status(403).json({ error: 'Esta cuenta se encuentra suspendida temporalmente por seguridad.' });
    }
    clearFailures('login_fail', lockKey);
    const row = rowById(user.id)!;
    logSecurityEvent(user.id, 'login_ok', req);
    res.json({ token: sign(user.id, user.token_version ?? 1), profile: publicProfile(row, user.id), canSuper: Boolean(user.is_super) });
  });

  /** Step 1: email + nick → send recovery instructions to that inbox. */
  app.post('/api/sway/recover', async (req, res) => {
    const rl = checkRateLimit('recover', hashClientIp(req), 5, 15 * 60_000);
    if (!rl.allowed) return res.status(429).json({ error: 'Espera unos minutos antes de solicitar otro código.' });
    const email = String(req.body?.email || '').trim().toLowerCase();
    const nick = String(req.body?.nick || '').trim();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Escribe el correo de tu cuenta.', field: 'email' });
    }
    if (!nick) {
      return res.status(400).json({ error: 'Escribe el nick de tu perfil.', field: 'nick' });
    }
    const user = db().prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
    const row = user ? rowById(user.id) : undefined;
    if (!row || row.alias.trim().toLowerCase() !== nick.toLowerCase()) {
      return res.status(400).json({ error: 'No encontramos una cuenta con esos datos.' });
    }
    const code = String(randomInt(100000, 1000000));
    const codeHash = hashPassword(code);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    db().prepare('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0').run(row.id);
    db().prepare(
      'INSERT INTO password_resets (user_id, email, code_hash, expires_at) VALUES (?, ?, ?, ?)'
    ).run(row.id, email, codeHash, expiresAt);
    logSecurityEvent(row.id, 'recover_request', req);
    const mailed = await sendRecoveryEmail(email, code);
    if (!mailed.ok) {
      return res.status(503).json({ error: mailed.reason || 'No pudimos enviar el correo. Intenta más tarde.' });
    }
    res.json({ ok: true, sent: true });
  });

  /** Step 2: email + code from inbox + new password. */
  app.post('/api/sway/recover/confirm', (req, res) => {
    const rl = checkRateLimit('recover_confirm', hashClientIp(req), 8, 15 * 60_000);
    if (!rl.allowed) return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    const password = String(req.body?.password || '');
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Escribe el correo de tu cuenta.', field: 'email' });
    }
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Escribe el código de 6 dígitos del correo.', field: 'code' });
    }
    const passwordShape = validatePassword(password);
    if (!passwordShape.ok) {
      return res.status(400).json({ error: passwordShape.message, field: 'password' });
    }
    const rows = db().prepare(
      `SELECT id, user_id, code_hash, expires_at FROM password_resets
       WHERE email = ? AND used = 0 ORDER BY id DESC LIMIT 5`
    ).all(email) as { id: number; user_id: number; code_hash: string; expires_at: string }[];
    const match = rows.find((row) => checkPassword(code, row.code_hash));
    if (!match) {
      return res.status(400).json({ error: 'Código inválido o vencido.' });
    }
    if (Date.parse(match.expires_at) < Date.now()) {
      db().prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(match.id);
      return res.status(400).json({ error: 'Código inválido o vencido.' });
    }
    db().prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(hashPassword(password), match.user_id);
    db().prepare('UPDATE password_resets SET used = 1 WHERE user_id = ?').run(match.user_id);
    logSecurityEvent(match.user_id, 'recover_ok', req);
    res.json({ ok: true });
  });

  app.get('/api/sway/me', auth, (req, res) => {
    const row = viewer(req);
    res.json({ profile: publicProfile(row, row.id), canSuper: Boolean(row.is_super) });
  });

  app.get('/api/sway/people', auth, (req, res) => {
    const me = viewer(req);
    const city = String(req.query.city || '').trim();
    const role = String(req.query.role || '');
    const style = String(req.query.style || '');
    const band = String(req.query.band || '');
    const verified = req.query.verified === '1';
    const explore = req.query.explore === '1';
    const kindQuery = String(req.query.kind || '').trim().toLowerCase();
    const forceAcompanante = explore || kindQuery === 'acompanante' || kindQuery === 'modelo' || kindQuery === '';
    const kindFilter: ProfileKind | 'all' = kindQuery === 'all' && !explore ? 'all' : kindQuery === 'cliente' && !explore ? 'cliente' : 'acompanante';
    const wantedServices = parseServices(String(req.query.services || '')).filter((item) => item !== SOLO_CONVERSAR);
    const wantedSolo = req.query.soloConversar === '1' || parseServices(String(req.query.services || '')).includes(SOLO_CONVERSAR);
    const unico = String(req.query.unico || '').trim().toLowerCase();
    // tipo: uno o varios separados por coma; vacío o «todas» = todos los tipos.
    const tipoQuery = String(req.query.tipo || '').trim().toLowerCase();
    const tipoList = tipoQuery.split(',').map((item) => item.trim()).filter((item) => (MODEL_TYPES as readonly string[]).includes(item));
    const wantedTypes = tipoQuery && tipoQuery !== 'todas' && tipoList.length > 0 && tipoList.length < MODEL_TYPES.length ? new Set(tipoList) : null;
    const wantedPlaces = parseServicePlaces(String(req.query.lugar || ''));
    const wantedAudiences = parseServiceAudiences(String(req.query.audiencia || req.query.audiences || ''));
    const wantedLanguages = parseModelLanguages(String(req.query.idiomas || req.query.languages || ''));
    // Apariencia: varias opciones por atributo (cualquiera vale); entre atributos deben cumplirse todos.
    const wantedAttributes = ATTRIBUTE_KEYS
      .map((key) => [key, parseAttributeFilter(String(req.query[key] || ''), key)] as const)
      .filter(([, ids]) => ids.length > 0);
    const ageMinQ = Number(req.query.ageMin);
    const ageMaxQ = Number(req.query.ageMax);
    const wantedSector = cityHasSectors(city) ? parseSector(city, req.query.sector) : '';
    const usePrefs = !explore && req.query.prefs !== '0';
    const seeAll = Boolean(me.is_super) && req.header('x-sway-mode') === 'super';
    const blockedSet = blockedIdsBothWays(me.id);
    const unicoSql =
      unico === 'rasca'
        ? " AND p.profile_kind = 'acompanante' AND p.rasca_status = 'approved'"
        : unico === 'novia'
          ? " AND p.profile_kind = 'acompanante' AND p.novia_por_un_dia = 1"
          : unico === 'abrazos'
            ? " AND p.profile_kind = 'acompanante' AND COALESCE(p.hugs_company, 0) = 1"
            : unico === 'solo'
              ? " AND p.profile_kind = 'acompanante' AND (p.solo_conversar = 1 OR p.services LIKE '%Solo conversar%')"
              : '';
    const rows = db().prepare(`SELECT u.email, u.is_super, u.suspended, u.created_at, p.* FROM profiles p JOIN users u ON u.id = p.id
      WHERE p.id != ? AND u.suspended = 0 AND (? = '' OR p.role = ?) AND (? = 0 OR p.verified_app = 1) AND (? = 1 OR p.active = 1)${unicoSql}`
    ).all(me.id, role, role, verified ? 1 : 0, seeAll ? 1 : 0) as ProfileRow[];
    const [from, to] = Number.isFinite(ageMinQ) && Number.isFinite(ageMaxQ) && ageMinQ > 0 && ageMaxQ > 0
      ? [Math.max(18, Math.min(ageMinQ, ageMaxQ)), Math.max(ageMinQ, ageMaxQ)]
      : band === '18-30' ? [18, 30] : band === '31-40' ? [31, 40] : band === '41' ? [41, 80] : [0, 200];
    const myGenders = parseSeekGenders(me.seek_genders);
    const allowedRoles = new Set(
      usePrefs && myGenders.length > 0
        ? myGenders.map(roleFromSeekGender)
        : (['solo_male', 'solo_female', 'couple'] as Role[])
    );
    const myAudience = seekGenderFromRole(me.role);
    const seekAgeMin = usePrefs && me.seek_age_min > 0 ? me.seek_age_min : 18;
    const seekAgeMax = usePrefs && me.seek_age_max > 0 ? me.seek_age_max : 70;
    const filteredRows = rows.filter((row) => {
      if (blockedSet.has(row.id)) return false;
      if (isOfficial(row)) return false;
      const rowKind = parseProfileKind(row.profile_kind);
      if (forceAcompanante && kindFilter !== 'all' && rowKind !== kindFilter) return false;
      if (wantedTypes && !wantedTypes.has(parseModelType(row.model_type, row.profile_type))) return false;
      if (city && !sameCity(row.city, city)) return false;
      if (!(row.age_max >= from && row.age_min <= to)) return false;
      if (!allowedRoles.has(row.role)) return false;
      if (!(row.age_max >= seekAgeMin && row.age_min <= seekAgeMax)) return false;
      if (wantedSector && parseSector(row.city, row.sector) !== wantedSector) return false;
      if (style) {
        const styles = parseList(row.styles);
        if (!styles.includes(style)) return false;
      }
      if (wantedSolo && !isSoloConversar(row.solo_conversar, row.services)) return false;
      if (unico === 'rasca' && String(row.rasca_status || '') !== 'approved') return false;
      if (unico === 'solo' && !isSoloConversar(row.solo_conversar, row.services)) return false;
      if (unico === 'novia' && !row.novia_por_un_dia) return false;
      if (unico === 'abrazos' && !Number((row as ProfileRow & { hugs_company?: number }).hugs_company || 0)) return false;
      if (wantedServices.length > 0) {
        if (isSoloConversar(row.solo_conversar, row.services)) return false;
        const offered = [...parseServices(row.services), ...parseServices(row.services_extra)];
        if (!wantedServices.some((item) => offered.includes(item))) return false;
      }
      if (wantedPlaces.length > 0) {
        const places = parseServicePlaces(row.service_places);
        if (!wantedPlaces.some((item) => places.includes(item))) return false;
      }
      if (wantedAudiences.length > 0) {
        const serves = parseServiceAudiences(row.serves_audiences);
        if (!wantedAudiences.some((item) => serves.includes(item))) return false;
      }
      if (wantedLanguages.length > 0) {
        const langs = parseModelLanguages(row.languages);
        if (!wantedLanguages.some((item) => langs.includes(item))) return false;
      }
      if (wantedAttributes.length > 0) {
        const attributes = attributesOf(row.attributes);
        if (!wantedAttributes.every(([key, ids]) => ids.includes(attributes[key] || ''))) return false;
      }
      if (usePrefs && myAudience) {
        const visible = parseSeekGenders(row.visible_to);
        const audience = visible.length > 0 ? visible : parseSeekGenders(row.seek_genders);
        // Empty audience = legacy open; otherwise target must opt into viewer's role.
        if (audience.length > 0 && !audience.includes(myAudience)) return false;
      }
      return true;
    });
    const prefScores = new Map<number, number>();
    warmProfileList(me.id, filteredRows.map((row) => row.id));
    if (explore) {
      for (const row of filteredRows) {
        prefScores.set(row.id, companyPrefScore(me, row) + agePrefScore(me, row));
      }
    }
    let people;
    try {
      people = filteredRows.map((row) => publicProfile(row, me.id, me));
    } finally {
      profileListWarm = null;
    }
    people = people
      .sort((a, b) => {
        if (explore) {
          // Impulsadas (24h) → Destacadas (visibilidad pagada) → En línea y Disponible → En línea o Disponible → resto.
          const boosted = Number(Boolean(b.boostActive)) - Number(Boolean(a.boostActive));
          if (boosted) return boosted;
          const featured = Number(b.featured) - Number(a.featured);
          if (featured) return featured;
          const statusDiff = exploreStatusRank(b) - exploreStatusRank(a);
          if (statusDiff) return statusDiff;
          const pref = (prefScores.get(b.id) || 0) - (prefScores.get(a.id) || 0);
          if (pref) return pref;
          const aCity = sameCity(a.city, me.city) ? 1 : 0;
          const bCity = sameCity(b.city, me.city) ? 1 : 0;
          if (aCity !== bCity) return bCity - aCity;
          return Number(b.verifiedApp) - Number(a.verifiedApp) || b.id - a.id;
        }
        const boosted = Number(Boolean(b.boostActive)) - Number(Boolean(a.boostActive));
        if (boosted) return boosted;
        const aff = b.affinity - a.affinity;
        // Within similar affinity (±3), prefer same city as the viewer.
        if (Math.abs(aff) <= 3) {
          const aCity = sameCity(a.city, me.city) ? 1 : 0;
          const bCity = sameCity(b.city, me.city) ? 1 : 0;
          if (aCity !== bCity) return bCity - aCity;
        }
        return aff || Number(b.verifiedApp) - Number(a.verifiedApp);
      });
    res.json({ people });
  });

  app.get('/api/sway/profiles/:id', auth, (req, res) => {
    const row = rowById(Number(req.params.id));
    if (!row || row.suspended) return res.status(404).json({ error: 'No está en la sala.' });
    const me = viewer(req);
    if (row.id !== me.id && isBlockedEitherWay(me.id, row.id)) {
      return res.status(404).json({ error: 'Este perfil no está disponible.' });
    }
    const asUser = String(req.query.asUser || '') === '1' && row.id === me.id;
    const mine = row.id === me.id && !asUser;
    // asUser=1: la creadora ve su ficha como un usuario registrado, sin privilegios de dueña.
    const viewAsId = asUser ? 0 : me.id;
    const profile = limitedProfileView(publicProfile(row, asUser ? 0 : me.id), mine);
    // Modelo: posts según la visibilidad de cada uno. Cliente: sin posts públicos.
    const posts = mine || parseProfileKind(row.profile_kind) === 'acompanante' || isOfficial(row) ? postsOf(row.id, viewAsId) : [];
    res.json({
      profile,
      posts,
      liked: asUser ? [] : likedBy(row.id, me.id),
      saved: asUser ? [] : savedBy(row.id, me.id),
      chatOpen: mine || asUser || (!isGhost(me) && canWrite(me, row)),
      viewer: publicProfile(me, me.id),
    });
  });

  app.post('/api/sway/adaptive', auth, (req, res) => {
    const me = viewer(req);
    const type = (me.profile_type || typeFromRole(me.role) || 'hombre') as string;
    const parsed = normalizeAdaptive(type, {
      picks: Array.isArray(req.body?.picks) ? req.body.picks.map(String) : [],
      follow: req.body?.follow ? String(req.body.follow) : undefined,
      women: req.body?.women ? String(req.body.women) : undefined,
    });
    if ('error' in parsed) return res.status(400).json({ error: parsed.error });
    const answers: AdaptiveAnswers = parsed;
    const phrases = phrasesFrom(type, answers);
    const taste = applyAdaptive(tasteOf(me), type, answers);
    db().prepare(`UPDATE profiles SET seeks = ?, styles = ?, bond = ?, adaptive_answers = ?, style_phrases = ?, adaptive_done = 1 WHERE id = ?`).run(
      JSON.stringify(taste.seeks),
      JSON.stringify(taste.styles),
      taste.bond,
      JSON.stringify(answers),
      JSON.stringify(phrases),
      me.id
    );
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.post('/api/sway/bio', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo los perfiles de acompañante pueden editar su bio pública.' });
    }
    const bio = String(req.body?.bio || '').trim().slice(0, 180);
    if (bio.length < 2) return res.status(400).json({ error: 'Escribe una bio corta.' });
    db().prepare('UPDATE profiles SET bio = ? WHERE id = ?').run(bio, me.id);
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.post('/api/sway/novia', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo los perfiles de acompañante pueden configurar Novia por un día.' });
    }
    const body = req.body || {};
    const enabled = parseNoviaEnabled(body.enabled ?? body.noviaPorUnDia);
    const price = parseNoviaPrice(body.price ?? body.noviaPrice);
    const description = parseNoviaDescription(body.description ?? body.noviaDescription);
    if (enabled && !noviaOfferReady(true, price, description)) {
      if (price <= 0) return res.status(400).json({ error: 'Para activar Novia por un día indica el precio.', field: 'noviaPrice' });
      return res.status(400).json({ error: `Para activar Novia por un día escribe qué incluye (mín. ${NOVIA_DESC_MIN} caracteres, máx. ${NOVIA_DESC_MAX}).`, field: 'noviaDescription' });
    }
    db().prepare('UPDATE profiles SET novia_por_un_dia = ?, novia_price = ?, novia_description = ? WHERE id = ?').run(
      enabled ? 1 : 0,
      price,
      description,
      me.id
    );
    res.json({ ok: true, profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.post('/api/sway/listing', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo los perfiles de acompañante tienen ficha en Explorar.' });
    }
    const body = req.body || {};
    const soloConversar = body.soloConversar === undefined
      ? isSoloConversar(me.solo_conversar, me.services)
      : isSoloConversar(body.soloConversar, body.services);
    const services = soloConversar ? [] : normalizeModelServices(body.services === undefined ? me.services : body.services);
    if (!soloConversar && services.length === 0) return res.status(400).json({ error: 'Elige al menos un servicio.' });
    if (!soloConversar && body.services !== undefined && parseServices(body.services).filter((item) => item !== SOLO_CONVERSAR).length !== MAX_SERVICE_TAGS) {
      return res.status(400).json({ error: `Elige exactamente ${MAX_SERVICE_TAGS} tags principales.`, field: 'services' });
    }
    const servicesExtra = soloConversar ? [] : normalizeExtraServices(body.servicesExtra === undefined ? me.services_extra : body.servicesExtra, services);
    let schedule = String(me.schedule || '');
    if (body.schedule !== undefined) {
      const parsed = parseSchedule(body.schedule);
      if (parsed.ok === false) return res.status(400).json({ error: parsed.error, field: 'schedule' });
      schedule = JSON.stringify(parsed.schedule);
    }
    const extras = parseProfileExtras(body, me);
    if (extras.ok === false) return res.status(400).json({ error: extras.error, field: extras.field });
    const currentModelType = parseModelType(me.model_type, me.profile_type);
    const requestedModelType = body.modelType === undefined ? currentModelType : parseModelType(body.modelType, me.profile_type);
    const isSuperReq = Boolean(me.is_super) && req.header('x-sway-mode') === 'super';
    if (body.modelType !== undefined && String(me.model_type || '').trim() !== '' && requestedModelType !== currentModelType && !isSuperReq) {
      return res.status(403).json({
        error: 'El tipo de acompañante no se puede cambiar después del registro. Para cambiarlo contacta a soporte.',
        field: 'modelType',
      });
    }
    const modelType = requestedModelType;
    const rate = body.rateMin === undefined && body.rateOnRequest === undefined
      ? parseRate(me.rate_min, me.rate_max, me.rate_on_request)
      : parseRate(body.rateMin, body.rateMax, body.rateOnRequest);
    let whatsapp = String(me.whatsapp || '');
    if (body.whatsapp !== undefined && String(body.whatsapp || '').trim()) {
      const wa = normalizeModelWhatsapp(body.whatsapp);
      if (wa.ok === false) return res.status(400).json({ error: `WhatsApp: ${wa.error}`, field: 'whatsapp' });
      whatsapp = wa.number;
    } else if (body.whatsapp !== undefined) {
      whatsapp = '';
    }
    const autoReply = body.autoReply === undefined
      ? String(me.auto_reply || '').trim() || DEFAULT_INFO_MESSAGE
      : String(body.autoReply || '').trim().slice(0, INFO_MESSAGE_MAX);
    if (autoReply.length < INFO_MESSAGE_MIN) {
      return res.status(400).json({ error: `El mensaje predefinido es obligatorio (mín. ${INFO_MESSAGE_MIN} caracteres).`, field: 'autoReply' });
    }
    const noviaPorUnDia = body.noviaPorUnDia === undefined ? parseNoviaEnabled(me.novia_por_un_dia) : parseNoviaEnabled(body.noviaPorUnDia);
    const noviaPrice = body.noviaPrice === undefined ? parseNoviaPrice(me.novia_price) : parseNoviaPrice(body.noviaPrice);
    const noviaDescription = body.noviaDescription === undefined ? parseNoviaDescription(me.novia_description) : parseNoviaDescription(body.noviaDescription);
    if (noviaPorUnDia && !noviaOfferReady(true, noviaPrice, noviaDescription)) {
      if (noviaPrice <= 0) return res.status(400).json({ error: 'Para activar Novia por un día indica el precio.', field: 'noviaPrice' });
      return res.status(400).json({ error: `Para activar Novia por un día escribe qué incluye (mín. ${NOVIA_DESC_MIN} caracteres, máx. ${NOVIA_DESC_MAX}).`, field: 'noviaDescription' });
    }
    const nextSector = body.sector === undefined
      ? parseSector(me.city, me.sector)
      : cityHasSectors(me.city)
        ? parseSector(me.city, body.sector)
        : '';
    if (body.sector !== undefined && String(body.sector || '').trim() && !nextSector) {
      return res.status(400).json({ error: 'Elige un sector de tu ciudad.', field: 'sector' });
    }
    const languages = body.languages === undefined ? parseModelLanguages(me.languages) : parseModelLanguages(body.languages);
    // Un número nuevo (o borrado) pierde la verificación hasta confirmar el código otra vez.
    if (whatsapp !== String(me.whatsapp || '')) {
      db().prepare(`UPDATE profiles SET whatsapp_verified = 0, whatsapp_code = '', whatsapp_code_expires = '' WHERE id = ?`).run(me.id);
    }
    db().prepare('UPDATE profiles SET services = ?, services_extra = ?, solo_conversar = ?, service_places = ?, serves_audiences = ?, languages = ?, attributes = ?, featured_attrs = ?, schedule = ?, model_type = ?, rate_min = ?, rate_max = ?, rate_on_request = ?, whatsapp = ?, auto_reply = ?, novia_por_un_dia = ?, novia_price = ?, novia_description = ?, sector = ? WHERE id = ?').run(
      JSON.stringify(services),
      JSON.stringify(servicesExtra),
      soloConversar ? 1 : 0,
      JSON.stringify(extras.extras.places),
      JSON.stringify(extras.extras.servesAudiences),
      JSON.stringify(languages),
      JSON.stringify(extras.extras.attributes),
      JSON.stringify(extras.extras.featuredAttrs),
      schedule,
      modelType,
      rate.rateMin,
      rate.rateMax,
      rate.rateOnRequest ? 1 : 0,
      whatsapp,
      autoReply,
      noviaPorUnDia ? 1 : 0,
      noviaPrice,
      noviaDescription,
      nextSector,
      me.id
    );
    stampApproxPoint(me.id, me.city, nextSector);
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  /** La modelo enciende/apaga «En línea» y «Disponible». Apagar Disponible también apaga un Busca plan vigente. */
  app.post('/api/sway/status', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo los perfiles de acompañante marcan En línea / Disponible.' });
    }
    const body = req.body || {};
    if (typeof body.online === 'boolean') {
      db().prepare('UPDATE profiles SET online_toggle = ? WHERE id = ?').run(body.online ? 1 : 0, me.id);
    }
    if (typeof body.available === 'boolean') {
      if (body.available) db().prepare('UPDATE profiles SET available = 1 WHERE id = ?').run(me.id);
      else db().prepare('UPDATE profiles SET available = 0 WHERE id = ?').run(me.id);
    }
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  /**
   * WhatsApp paso 1: valida el formato, guarda el número sin verificar y envía OTP vía Meta/Twilio.
   * Si en producción no hay proveedor WhatsApp configurado, queda listo para verificación manual desde Super Admin
   * (sin exponer códigos OTP falsos en producción).
   */
  app.post('/api/sway/whatsapp/start', auth, async (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') return res.status(403).json({ error: 'Solo para perfiles de acompañante.' });
    const rl = checkRateLimit('wa_start', String(me.id), 5, 15 * 60_000);
    if (!rl.allowed) return res.status(429).json({ error: 'Pediste muchos códigos. Espera unos minutos.' });
    const wa = normalizeModelWhatsapp(req.body?.number);
    if (wa.ok === false) return res.status(400).json({ error: wa.error, field: 'whatsapp' });
    const code = String(randomInt(100000, 1000000));
    const expires = new Date(Date.now() + 10 * 60_000).toISOString();

    const sent = await sendWhatsappVerificationCode(wa.number, code);
    if (!sent.ok) {
      return res.status(502).json({ error: sent.reason || 'No se pudo enviar el código por WhatsApp.' });
    }

    if (sent.mode === 'manual_review') {
      db().prepare(`UPDATE profiles SET whatsapp = ?, whatsapp_verified = 0, whatsapp_code = '', whatsapp_code_expires = '' WHERE id = ?`)
        .run(wa.number, me.id);
      return res.json({
        ok: true,
        mode: 'manual_review',
        number: wa.number,
        expiresAt: '',
        message: 'Número guardado. Quedó pendiente de verificación manual desde Super Admin.',
        profile: publicProfile(rowById(me.id)!, me.id),
      });
    }

    db().prepare('UPDATE profiles SET whatsapp = ?, whatsapp_verified = 0, whatsapp_code = ?, whatsapp_code_expires = ? WHERE id = ?')
      .run(wa.number, hashPassword(code), expires, me.id);
    const devCode = sent.mode === 'dev_code' ? code : undefined;
    res.json({
      ok: true,
      mode: sent.mode,
      number: wa.number,
      expiresAt: expires,
      devCode,
      profile: publicProfile(rowById(me.id)!, me.id),
    });
  });

  /** Super Admin: cola de números de WhatsApp pendientes de verificación manual. */
  app.get('/api/sway/whatsapp/queue', auth, superMode, (_req, res) => {
    const rows = db().prepare(
      `SELECT p.id, p.alias, p.city, p.photo, p.whatsapp, p.whatsapp_visibility AS visibility, u.email
       FROM profiles p JOIN users u ON u.id = p.id
       WHERE p.whatsapp != '' AND p.whatsapp_verified = 0
       ORDER BY p.id DESC LIMIT 100`
    ).all() as { id: number; alias: string; city: string; photo: string; whatsapp: string; visibility: string; email: string }[];
    res.json({ pending: rows, provider: activeWhatsappProvider() });
  });

  /** Super Admin: aprobar o rechazar manualmente la verificación de WhatsApp. */
  app.post('/api/sway/whatsapp/review/:id', auth, superMode, (req, res) => {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) return res.status(400).json({ error: 'Perfil inválido.' });
    const row = rowById(targetId);
    if (!row || !row.whatsapp) return res.status(404).json({ error: 'Este perfil no tiene número de WhatsApp registrado.' });
    const decision = String(req.body?.decision || '').trim().toLowerCase();
    if (decision !== 'approve' && decision !== 'reject') {
      return res.status(400).json({ error: 'Decisión inválida (usa approve o reject).' });
    }
    if (decision === 'approve') {
      db().prepare(`UPDATE profiles SET whatsapp_verified = 1, whatsapp_code = '', whatsapp_code_expires = '' WHERE id = ?`).run(targetId);
    } else {
      db().prepare(`UPDATE profiles SET whatsapp = '', whatsapp_verified = 0, whatsapp_code = '', whatsapp_code_expires = '' WHERE id = ?`).run(targetId);
    }
    res.json({ ok: true, decision, profile: publicProfile(rowById(targetId)!, viewer(req).id) });
  });

  /** WhatsApp paso 2: confirma el código y marca el número como verificado. */
  app.post('/api/sway/whatsapp/confirm', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') return res.status(403).json({ error: 'Solo para perfiles de acompañante.' });
    const rl = checkRateLimit('wa_confirm', String(me.id), 8, 15 * 60_000);
    if (!rl.allowed) return res.status(429).json({ error: 'Demasiados intentos. Pide un código nuevo en unos minutos.' });
    const code = String(req.body?.code || '').trim();
    const stored = String(me.whatsapp_code || '');
    const expired = !me.whatsapp_code_expires || Date.parse(me.whatsapp_code_expires) < Date.now();
    if (!stored || !me.whatsapp) return res.status(400).json({ error: 'Primero pide el código para tu número.' });
    if (expired) return res.status(400).json({ error: 'El código venció. Pide uno nuevo.', field: 'code' });
    if (!/^\d{6}$/.test(code) || !checkPassword(code, stored)) return res.status(400).json({ error: 'Código incorrecto.', field: 'code' });
    db().prepare(`UPDATE profiles SET whatsapp_verified = 1, whatsapp_code = '', whatsapp_code_expires = '' WHERE id = ?`).run(me.id);
    res.json({ ok: true, profile: publicProfile(rowById(me.id)!, me.id) });
  });

  /** WhatsApp: quién lo ve (publico | registrados | desactivado) o quitar el número (remove: true). */
  app.post('/api/sway/whatsapp/settings', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') return res.status(403).json({ error: 'Solo para perfiles de acompañante.' });
    if (req.body?.remove === true) {
      db().prepare(`UPDATE profiles SET whatsapp = '', whatsapp_verified = 0, whatsapp_code = '', whatsapp_code_expires = '' WHERE id = ?`).run(me.id);
    }
    if (req.body?.visibility !== undefined) {
      db().prepare('UPDATE profiles SET whatsapp_visibility = ? WHERE id = ?').run(parseWhatsappVisibility(req.body.visibility), me.id);
    }
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  /** Las transmisiones externas ya no forman parte de Scortsway. */
  app.post('/api/sway/live-links', auth, (_req, res) => {
    res.status(410).json({ error: 'Scortsway no redirige a otras plataformas.' });
  });

  /** Vídeo de presentación de la modelo: data URL (mp4 / webm / mov) o '' para quitarlo. */
  app.post('/api/sway/intro-video', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') return res.status(403).json({ error: 'Solo para perfiles de acompañante.' });
    const video = String(req.body?.video || '');
    if (!video) {
      db().prepare('DELETE FROM profile_intro_videos WHERE profile_id = ?').run(me.id);
      db().prepare("UPDATE profiles SET intro_video_at = '' WHERE id = ?").run(me.id);
      return res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
    }
    const match = /^data:(video\/(?:mp4|webm|quicktime));base64,/i.exec(video);
    if (!match) return res.status(400).json({ error: 'Sube un vídeo MP4, WebM o MOV.', field: 'introVideo' });
    if (video.length > INTRO_VIDEO_MAX_CHARS) {
      return res.status(413).json({ error: `El vídeo supera ${INTRO_VIDEO_MAX_MB} MB. Recórtalo o súbelo en menor calidad.`, field: 'introVideo' });
    }
    const data = Buffer.from(video.slice(match[0].length), 'base64');
    if (data.length < 1024) return res.status(400).json({ error: 'El vídeo está vacío o dañado.', field: 'introVideo' });
    const stamp = new Date().toISOString();
    withTx(db(), () => {
      db().prepare(
        `INSERT INTO profile_intro_videos (profile_id, mime, data, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(profile_id) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at`
      ).run(me.id, match[1].toLowerCase(), data, stamp);
      db().prepare('UPDATE profiles SET intro_video_at = ? WHERE id = ?').run(stamp, me.id);
    });
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  /** Reproducción pública del vídeo de presentación (con Range para que el navegador pueda adelantar). */
  app.get('/api/sway/intro-video/:id', (req, res) => {
    const row = db().prepare('SELECT mime, data FROM profile_intro_videos WHERE profile_id = ?').get(Number(req.params.id)) as
      | { mime: string; data: Uint8Array }
      | undefined;
    if (!row) return res.status(404).end();
    const data = Buffer.from(row.data);
    const total = data.length;
    res.setHeader('Content-Type', row.mime);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
      if (start >= total || start > end) {
        res.setHeader('Content-Range', `bytes */${total}`);
        return res.status(416).end();
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(end - start + 1));
      return res.end(data.subarray(start, end + 1));
    }
    res.setHeader('Content-Length', String(total));
    res.end(data);
  });

  /** Sector / zona: solo en Bogotá, Medellín, Cali y Barranquilla. Nunca se guarda GPS exacto. */
  app.post('/api/sway/sector', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') return res.status(403).json({ error: 'Solo para perfiles de acompañante.' });
    if (!cityHasSectors(me.city)) {
      db().prepare(`UPDATE profiles SET sector = '' WHERE id = ?`).run(me.id);
      stampApproxPoint(me.id, me.city, '');
      return res.status(400).json({ error: 'El sector solo se elige en Bogotá, Medellín, Cali o Barranquilla.' });
    }
    const raw = String(req.body?.sector || '').trim();
    const sector = raw ? parseSector(me.city, raw) : '';
    if (raw && !sector) return res.status(400).json({ error: 'Elige un sector de tu ciudad.', field: 'sector' });
    db().prepare('UPDATE profiles SET sector = ? WHERE id = ?').run(sector, me.id);
    stampApproxPoint(me.id, me.city, sector);
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  // Estadísticas privadas de la modelo (solo su propio perfil).
  app.get('/api/sway/stats', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') return res.status(403).json({ error: 'Solo para perfiles de acompañante.' });
    const followers = db().prepare(
      `SELECT p.id, p.alias, p.photo, f.created_at AS at FROM feed_follows f JOIN profiles p ON p.id = f.follower_id
       WHERE f.followed_id = ? ORDER BY f.created_at DESC LIMIT 200`
    ).all(me.id) as { id: number; alias: string; photo: string; at: string }[];
    const fans = db().prepare(
      `SELECT p.id, p.alias, p.photo, f.expires_at AS expiresAt FROM fan_memberships f JOIN profiles p ON p.id = f.fan_id
       WHERE f.creator_id = ? AND f.expires_at > ? ORDER BY f.expires_at DESC LIMIT 200`
    ).all(me.id, new Date().toISOString()) as { id: number; alias: string; photo: string; expiresAt: string }[];
    const postRows = db().prepare('SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT 60').all(me.id) as PostRow[];
    const likeCount = db().prepare("SELECT COUNT(*) AS n FROM reactions WHERE post_id = ? AND kind = 'like'");
    const likers = db().prepare(
      "SELECT p.alias FROM reactions r JOIN profiles p ON p.id = r.user_id WHERE r.post_id = ? AND r.kind = 'like' ORDER BY r.user_id DESC LIMIT 20"
    );
    const commentRows = db().prepare(
      `SELECT c.id, c.body, p.alias, c.author_id AS authorId, COALESCE(c.reply_to, 0) AS replyTo FROM comments c
       JOIN profiles p ON p.id = c.author_id WHERE c.post_id = ? ORDER BY c.id`
    );
    const unlocks = db().prepare('SELECT COUNT(*) AS n, COALESCE(SUM(tokens), 0) AS t FROM post_unlocks WHERE post_id = ?');
    const posts = postRows.map((post) => {
      const comments = commentRows.all(post.id) as { id: number; body: string; alias: string; authorId: number; replyTo: number }[];
      const unlock = unlocks.get(post.id) as { n: number; t: number };
      return {
        id: post.id,
        body: post.body,
        at: post.created_at,
        visibility: post.visibility || 'public',
        mediaUrl: post.media_url || '',
        likes: (likeCount.get(post.id) as { n: number }).n,
        likers: (likers.all(post.id) as { alias: string }[]).map((row) => row.alias),
        comments: comments.filter((comment) => comment.authorId !== me.id).length,
        replies: comments.filter((comment) => comment.authorId === me.id).length,
        commentList: comments.map((comment) => ({ id: comment.id, alias: comment.alias, body: comment.body, mine: comment.authorId === me.id })),
        unlocks: unlock.n,
        unlockTokens: unlock.t,
      };
    });
    const messages = db().prepare(
      'SELECT COUNT(*) AS n, COUNT(DISTINCT sender_id) AS people FROM messages WHERE recipient_id = ?'
    ).get(me.id) as { n: number; people: number };
    const unread = db().prepare(
      "SELECT COUNT(*) AS n FROM messages WHERE recipient_id = ? AND delivery_state IN ('sent', 'delivered')"
    ).get(me.id) as { n: number };
    const wallet = walletOf(me.id);
    const income = db().prepare(
      `SELECT kind, COALESCE(SUM(tokens), 0) AS tokens FROM token_transactions WHERE user_id = ? AND tokens > 0 AND kind LIKE '%_earn' GROUP BY kind`
    ).all(me.id) as { kind: string; tokens: number }[];
    res.json({
      followers,
      fans,
      posts,
      totals: {
        followers: followers.length,
        fans: fans.length,
        posts: posts.length,
        likes: posts.reduce((sum, post) => sum + post.likes, 0),
        comments: posts.reduce((sum, post) => sum + post.comments, 0),
        messages: messages.n,
        messagePeople: messages.people,
        unreadMessages: unread.n,
      },
      income: {
        earnedTokens: wallet.earnedTokens,
        earnedUsd: wallet.earnedUsd,
        byKind: income,
      },
    });
  });

  // Cuenta de prueba (super): elige con qué tipo de acceso entra.
  app.post('/api/sway/access', auth, (req, res) => {
    const me = viewer(req);
    if (!me.is_super) return res.status(403).json({ error: 'Esta cuenta no tiene accesos múltiples.' });
    const as = String(req.body?.as || '');
    if (as !== 'creador' && as !== 'usuario' && as !== 'super') return res.status(400).json({ error: 'Acceso no válido.' });
    // Nivel de prueba: caballero (membresía activa), registrado (sin membresía) o fantasma.
    const level = req.body?.level === 'registrado' || req.body?.level === 'fantasma' ? req.body.level : 'caballero';
    if (as === 'usuario') {
      db().prepare(`UPDATE profiles SET profile_kind = 'cliente', user_level = ? WHERE id = ?`).run(level === 'fantasma' ? 'fantasma' : 'registrado', me.id);
      if (level === 'caballero') {
        if (!membershipActive(rowById(me.id))) grantMembership(me.id, MEMBERSHIP_DAYS, 0, 'admin', 'semester', 0);
      } else {
        clearMembership(me.id);
      }
    } else {
      db().prepare(`UPDATE profiles SET profile_kind = 'acompanante' WHERE id = ?`).run(me.id);
      const row = rowById(me.id)!;
      if (!isSoloConversar(row.solo_conversar, row.services) && parseServices(row.services).length === 0) {
        db().prepare('UPDATE profiles SET services = ? WHERE id = ?').run(JSON.stringify(defaultServicesFor(me.id)), me.id);
      }
    }
    const fresh = rowById(me.id)!;
    logSecurityEvent(me.id, `access_${as}`, req);
    res.json({ profile: publicProfile(fresh, me.id), mode: as === 'super' ? 'super' : 'user', access: as });
  });

  app.get('/api/sway/account', auth, (req, res) => {
    const me = viewer(req);
    res.json({
      email: me.email,
      alias: me.alias,
      city: cityName(me.city),
      department: String(me.department || ''),
      profile: publicProfile(me, me.id),
    });
  });

  app.post('/api/sway/account/nick', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const nick = String(req.body?.nick || req.body?.alias || '').trim();
    const shape = validateNick(nick);
    if (!shape.ok) return res.status(400).json({ error: shape.message || 'Revisa el nick.', field: 'nick' });
    if (nickTaken(nick, me.id)) {
      return res.status(400).json({ error: 'Ese nick ya está en uso.', field: 'nick' });
    }
    const alias = me.profile_type === 'pareja' && me.partner_alias
      ? `${nick} & ${me.partner_alias}`
      : nick;
    db().prepare('UPDATE profiles SET alias = ? WHERE id = ?').run(alias, me.id);
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.post('/api/sway/account/email', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const password = String(req.body?.password || '');
    const user = db().prepare('SELECT password_hash FROM users WHERE id = ?').get(me.id) as { password_hash: string } | undefined;
    if (!user || !checkPassword(password, user.password_hash)) {
      return res.status(400).json({ error: 'La contraseña no coincide.', field: 'password' });
    }
    const email = readEmail(req.body?.email);
    if (email.error) return res.status(400).json({ error: email.error, field: 'email' });
    if (emailTaken(email.email!, me.id)) {
      return res.status(400).json({ error: 'Este correo ya está en uso.', field: 'email' });
    }
    db().prepare('UPDATE users SET email = ? WHERE id = ?').run(email.email!, me.id);
    res.json({
      email: email.email!,
      profile: publicProfile(rowById(me.id)!, me.id),
    });
  });

  app.post('/api/sway/account/city', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const city = String(req.body?.city || '').trim();
    const department = String(req.body?.department || '').trim();
    if (!city || !department) {
      return res.status(400).json({ error: 'Elige ciudad y departamento.', field: 'place' });
    }
    const placeLabel = `${city} – ${department}`;
    const nextSector = cityHasSectors(city) ? parseSector(city, me.sector) : '';
    db().prepare('UPDATE profiles SET city = ?, department = ?, sector = ? WHERE id = ?').run(placeLabel, department, nextSector, me.id);
    stampApproxPoint(me.id, city, nextSector);
    res.json({ profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.post('/api/sway/account/password', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const currentPassword = String(req.body?.currentPassword || req.body?.password || '');
    const nextPassword = String(req.body?.newPassword || '');
    const user = db().prepare('SELECT password_hash FROM users WHERE id = ?').get(me.id) as { password_hash: string } | undefined;
    if (!user || !checkPassword(currentPassword, user.password_hash)) {
      return res.status(400).json({ error: 'La contraseña actual no coincide.', field: 'password' });
    }
    const shape = validatePassword(nextPassword);
    if (!shape.ok) return res.status(400).json({ error: shape.message, field: 'newPassword' });
    db().prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(hashPassword(nextPassword), me.id);
    const freshTv = (db().prepare('SELECT token_version FROM users WHERE id = ?').get(me.id) as { token_version: number }).token_version;
    logSecurityEvent(me.id, 'password_change', req);
    res.json({ ok: true, token: sign(me.id, freshTv) });
  });

  const ALLOWED_MEDIA_FOLDERS = new Set<MediaFolder>(['avatars', 'gallery', 'posts', 'videos', 'verify', 'rasca']);

  /** Subida multimedia (usa inline en dev o S3/Cloudflare R2 cuando SWAY_MEDIA_DRIVER=s3). */
  app.post('/api/sway/media/upload', auth, async (req, res) => {
    const me = viewer(req);
    const rl = checkRateLimit('media_upload', String(me.id), 30, 15 * 60_000);
    if (!rl.allowed) return res.status(429).json({ error: 'Demasiadas subidas en poco tiempo. Espera unos minutos.' });
    const dataUrl = String(req.body?.dataUrl || '').trim();
    const rawFolder = String(req.body?.folder || 'gallery').trim().toLowerCase() as MediaFolder;
    const folder: MediaFolder = ALLOWED_MEDIA_FOLDERS.has(rawFolder) ? rawFolder : 'gallery';
    const parsed = parseDataUrlMedia(dataUrl, folder === 'videos' ? 'video' : 'any');
    if (parsed.ok === false) return res.status(400).json({ error: parsed.error });
    try {
      const uploaded = await getMediaStorage().upload({
        data: parsed.data,
        mime: parsed.mime,
        folder,
        ownerId: me.id,
      });
      res.json({ ok: true, ...uploaded });
    } catch (err) {
      console.error('[sway-media] /api/sway/media/upload failed', err);
      res.status(502).json({ error: 'No se pudo subir el archivo multimedia.' });
    }
  });

  const MAX_PROFILE_PHOTO_CHARS = 4_500_000;
  app.post('/api/sway/photo', auth, async (req, res) => {
    const me = viewer(req);
    const photo = String(req.body?.photo || '').trim();
    if (!photo) return res.status(400).json({ error: 'Elige una foto.' });
    let storedPhoto = photo;
    if (isTrustedMediaUrl(photo)) {
      storedPhoto = photo;
    } else {
      // Client always re-encodes to JPEG; accept common data-URL image prefixes.
      if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(photo)) {
        return res.status(400).json({ error: 'Usa una foto JPEG, PNG o WebP desde la galería.' });
      }
      if (photo.length > MAX_PROFILE_PHOTO_CHARS) {
        return res.status(400).json({ error: 'La foto es demasiado grande. Prueba una más liviana.' });
      }
      const saved = await storeDataUrlIfNeeded(photo, { folder: 'avatars', ownerId: me.id, allowed: 'image' });
      if (saved.ok === false) return res.status(400).json({ error: saved.error });
      storedPhoto = saved.url;
    }
    db().prepare('UPDATE profiles SET photo = ? WHERE id = ?').run(storedPhoto, me.id);
    const fresh = rowById(me.id);
    if (!fresh) return res.status(500).json({ error: 'No se pudo guardar la foto.' });
    res.json({ profile: publicProfile(fresh, me.id) });
  });

  const MAX_VERIFY_PHOTO_CHARS = 4_500_000;
  const COMMUNITY_CLAUSE =
    'Usted afirma conocer a esta persona en persona y haber tenido algún tipo de interacción.';

  function syncVerifiedFlags(subjectId: number) {
    const appLeft = db().prepare(`SELECT COUNT(*) AS n FROM verifications WHERE subject_id = ? AND kind = 'app'`).get(subjectId) as { n: number };
    const userLeft = db().prepare(`SELECT COUNT(*) AS n FROM verifications WHERE subject_id = ? AND kind = 'user'`).get(subjectId) as { n: number };
    db().prepare('UPDATE profiles SET verified_app = ?, verified_users = ? WHERE id = ?').run(appLeft.n > 0 ? 1 : 0, userLeft.n > 0 ? 1 : 0, subjectId);
  }

  function grantOfficialVerify(userId: number) {
    db().prepare(
      `INSERT INTO verifications (subject_id, author_id, kind) SELECT ?, NULL, 'app'
       WHERE NOT EXISTS (SELECT 1 FROM verifications WHERE subject_id = ? AND kind = 'app')`
    ).run(userId, userId);
    syncVerifiedFlags(userId);
  }

  function readVerifyImage(value: unknown) {
    const photo = String(value || '').trim();
    if (!photo) return { ok: false as const, error: 'Falta la imagen.' };
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(photo)) {
      return { ok: false as const, error: 'Usa una foto JPEG, PNG o WebP.' };
    }
    if (photo.length > MAX_VERIFY_PHOTO_CHARS) {
      return { ok: false as const, error: 'La foto es demasiado grande. Prueba una más liviana.' };
    }
    if (photo.length < 800) return { ok: false as const, error: 'La foto es demasiado pequeña o no es válida.' };
    return { ok: true as const, photo };
  }

  app.post('/api/sway/verify/request', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden solicitar verificación.' });
    }
    if (me.verified_app) {
      return res.json({ ok: true, status: 'approved', profile: publicProfile(rowById(me.id)!, me.id) });
    }
    const pending = db().prepare(
      `SELECT id FROM verification_requests WHERE user_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1`
    ).get(me.id) as { id: number } | undefined;
    if (pending) {
      return res.status(400).json({ error: 'Ya tienes un pedido en revisión.' });
    }
    const selfie = readVerifyImage(req.body?.selfie || req.body?.photo);
    if (!selfie.ok) return res.status(400).json({ error: `Selfie: ${selfie.error}`, field: 'selfie' });
    const document = readVerifyImage(req.body?.document || req.body?.cedula);
    if (!document.ok) return res.status(400).json({ error: `Cédula: ${document.error}`, field: 'document' });
    const pendingNote = 'Solicitud en revisión. El distintivo aparece cuando Scortsway la aprueba.';
    const inserted = db().prepare(
      `INSERT INTO verification_requests (user_id, photo, selfie, document_photo, status, note) VALUES (?, ?, ?, ?, 'pending', ?)`
    ).run(me.id, selfie.photo, selfie.photo, document.photo, pendingNote);
    const requestId = Number(inserted.lastInsertRowid);
    db().prepare(
      `UPDATE profiles SET verification_note = ?, verification_submitted_at = datetime('now'), verification_reviewed_at = '' WHERE id = ?`
    ).run(pendingNote, me.id);
    // Las solicitudes reales quedan pendientes: no se autoaprueban.
    res.json({
      ok: true,
      status: 'pending',
      requestId,
      profile: publicProfile(rowById(me.id)!, me.id),
    });
  });

  app.get('/api/sway/verify/status', auth, (req, res) => {
    const me = viewer(req);
    const latest = db().prepare(
      `SELECT id, status, note, created_at AS at, reviewed_at AS reviewedAt FROM verification_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1`
    ).get(me.id) as { id: number; status: string; note: string; at: string; reviewedAt: string } | undefined;
    res.json({
      verifiedApp: Boolean(me.verified_app),
      status: me.verified_app ? 'approved' : (latest?.status || 'none'),
      note: latest?.note || me.verification_note || '',
      submittedAt: latest?.at || me.verification_submitted_at || '',
      reviewedAt: latest?.reviewedAt || me.verification_reviewed_at || '',
      request: latest || null,
      profile: publicProfile(rowById(me.id)!, me.id),
    });
  });

  /** Documentos enviados: solo la acompañante dueña. Nunca salen en el perfil público. */
  app.get('/api/sway/verify/docs', auth, (req, res) => {
    const me = viewer(req);
    const latest = db().prepare(
      `SELECT selfie, document_photo AS documentPhoto, photo FROM verification_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1`
    ).get(me.id) as { selfie: string; documentPhoto: string; photo: string } | undefined;
    res.json({
      selfie: latest?.selfie || latest?.photo || '',
      document: latest?.documentPhoto || '',
    });
  });

  /** Documentos de una solicitud específica: solo la dueña o super en modo revisión. */
  app.get('/api/sway/verify/docs/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Solicitud inválida.' });
    const row = db().prepare(
      `SELECT id, user_id AS userId, selfie, document_photo AS documentPhoto, photo FROM verification_requests WHERE id = ?`
    ).get(id) as { id: number; userId: number; selfie: string; documentPhoto: string; photo: string } | undefined;
    if (!row) return res.status(404).json({ error: 'Solicitud no encontrada.' });
    const isSuperReq = Boolean(me.is_super) && req.header('x-sway-mode') === 'super';
    if (row.userId !== me.id && !isSuperReq) {
      return res.status(403).json({ error: 'No tienes permiso para ver estos documentos.' });
    }
    res.json({
      selfie: row.selfie || row.photo || '',
      document: row.documentPhoto || '',
    });
  });

  app.get('/api/sway/verify/queue', auth, superMode, (req, res) => {
    const rawStatus = String(req.query.status || 'pending').trim().toLowerCase();
    const filterStatus = rawStatus === 'approved' || rawStatus === 'rejected' || rawStatus === 'all' ? rawStatus : 'pending';
    const baseSelect = `SELECT r.id, r.user_id AS userId, r.status, r.note, r.created_at AS at, r.reviewed_at AS reviewedAt,
              COALESCE(NULLIF(r.selfie, ''), r.photo) AS selfie,
              r.document_photo AS documentPhoto, r.photo,
              p.alias, p.photo AS profilePhoto, p.city, p.model_type AS modelType, p.profile_type AS profileType
       FROM verification_requests r JOIN profiles p ON p.id = r.user_id`;
    const rows = ((filterStatus === 'all'
      ? db().prepare(`${baseSelect} ORDER BY r.reviewed_at DESC, r.id DESC LIMIT 60`).all()
      : filterStatus === 'pending'
        ? db().prepare(`${baseSelect} WHERE r.status = ? ORDER BY r.id ASC LIMIT 60`).all(filterStatus)
        : db().prepare(`${baseSelect} WHERE r.status = ? ORDER BY r.reviewed_at DESC, r.id DESC LIMIT 60`).all(filterStatus)) as {
      id: number;
      userId: number;
      status: string;
      note: string;
      at: string;
      reviewedAt: string;
      selfie: string;
      documentPhoto: string;
      photo: string;
      alias: string;
      profilePhoto: string;
      city: string;
      modelType: string;
      profileType: string;
    }[]).map((row) => ({
      ...row,
      city: cityName(row.city),
      modelType: parseModelType(row.modelType, row.profileType),
    }));
    const countRows = db().prepare(
      `SELECT status, COUNT(*) AS n FROM verification_requests GROUP BY status`
    ).all() as { status: string; n: number }[];
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const c of countRows) {
      if (c.status === 'pending') counts.pending = c.n;
      else if (c.status === 'approved') counts.approved = c.n;
      else if (c.status === 'rejected') counts.rejected = c.n;
    }
    res.json({ requests: rows, counts });
  });

  app.post('/api/sway/verify/review/:id', auth, superMode, (req, res) => {
    const id = Number(req.params.id);
    const row = db().prepare('SELECT id, user_id, status FROM verification_requests WHERE id = ?').get(id) as
      | { id: number; user_id: number; status: string } | undefined;
    if (!row) return res.status(404).json({ error: 'Pedido no encontrado.' });
    const decision = String(req.body?.decision || '').trim();
    if (decision !== 'approved' && decision !== 'rejected') {
      return res.status(400).json({ error: 'Decide approved o rejected.' });
    }
    const rawNote = String(req.body?.note || '').trim().slice(0, 260);
    const note = rawNote
      || (decision === 'approved' ? 'Aprobado por revisión de Scortsway.' : 'No se pudo confirmar la identidad con la selfie y la cédula.');
    db().prepare(
      `UPDATE verification_requests SET status = ?, note = ?, reviewed_at = datetime('now'), reviewed_by = ? WHERE id = ?`
    ).run(decision, note, viewer(req).id, id);
    db().prepare(
      `UPDATE profiles SET verification_note = ?, verification_reviewed_at = datetime('now') WHERE id = ?`
    ).run(note, row.user_id);
    if (decision === 'approved') grantOfficialVerify(row.user_id);
    else {
      db().prepare(`DELETE FROM verifications WHERE subject_id = ? AND kind = 'app'`).run(row.user_id);
      syncVerifiedFlags(row.user_id);
    }
    res.json({ ok: true, status: decision, note, profile: publicProfile(rowById(row.user_id)!, viewer(req).id) });
  });

  app.post('/api/sway/verify/know/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    const other = rowById(id);
    if (!other || id === me.id) return res.status(400).json({ error: 'Elige otro perfil.' });
    if (!membershipActive(me)) {
      return res.status(403).json({ error: 'Solo los Caballeros (membresía activa) pueden dar la verificación de comunidad.', field: 'membership' });
    }
    if (!req.body?.affirm) {
      return res.status(400).json({ error: COMMUNITY_CLAUSE, clause: COMMUNITY_CLAUSE });
    }
    const exists = db().prepare(
      `SELECT 1 AS ok FROM verifications WHERE subject_id = ? AND author_id = ? AND kind = 'user'`
    ).get(id, me.id);
    if (!exists) {
      db().prepare(`INSERT INTO verifications (subject_id, author_id, kind) VALUES (?, ?, 'user')`).run(id, me.id);
    }
    syncVerifiedFlags(id);
    res.json({
      ok: true,
      clause: COMMUNITY_CLAUSE,
      profile: limitedProfileView(publicProfile(rowById(id)!, me.id), false),
    });
  });

  app.delete('/api/sway/verify/know/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    const other = rowById(id);
    if (!other || id === me.id) return res.status(400).json({ error: 'Elige otro perfil.' });
    db().prepare(`DELETE FROM verifications WHERE subject_id = ? AND author_id = ? AND kind = 'user'`).run(id, me.id);
    syncVerifiedFlags(id);
    res.json({
      ok: true,
      profile: limitedProfileView(publicProfile(rowById(id)!, me.id), false),
    });
  });

  const RASCA_PHOTO_MAX_CHARS = 2_800_000;
  const RASCA_VIDEO_MAX_CHARS = Math.ceil((RASCA_VIDEO_MAX_MB * 1024 * 1024 * 4) / 3) + 64;

  function parseRascaPhotos(value: unknown): string[] | null {
    if (!Array.isArray(value)) return null;
    const photos: string[] = [];
    for (const item of value) {
      const photo = String(item || '').trim();
      if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(photo)) return null;
      if (photo.length < 8_000 || photo.length > RASCA_PHOTO_MAX_CHARS) return null;
      photos.push(photo);
    }
    if (photos.length < RASCA_PHOTOS_MIN || photos.length > RASCA_PHOTOS_MAX) return null;
    return photos;
  }

  function parseRascaVideo(value: unknown): { mime: string; data: Buffer } | null {
    const video = String(value || '');
    const match = /^data:(video\/(?:mp4|webm|quicktime));base64,/i.exec(video);
    if (!match) return null;
    if (video.length > RASCA_VIDEO_MAX_CHARS) return null;
    const data = Buffer.from(video.slice(match[0].length), 'base64');
    if (data.length < 1024) return null;
    return { mime: match[1].toLowerCase(), data };
  }

  /** Solicitud de la creadora: fotos, vídeo, guía, prueba y descripción. Queda pendiente; no se autoaprueba. */
  app.post('/api/sway/rasca/apply', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo los perfiles de acompañante pueden solicitar este servicio.' });
    }
    const status = parseRascaStatus(me.rasca_status);
    if (status === 'pending') return res.status(400).json({ error: 'Ya tienes una solicitud en revisión.' });
    if (status === 'approved') return res.status(400).json({ error: 'Ya estás aceptada. Puedes editar la descripción y el precio.' });
    const photos = parseRascaPhotos(req.body?.photos);
    if (!photos) {
      return res.status(400).json({ error: `Sube entre ${RASCA_PHOTOS_MIN} y ${RASCA_PHOTOS_MAX} fotos claras de manos y uñas.`, field: 'photos' });
    }
    const video = parseRascaVideo(req.body?.video);
    if (!video) {
      return res.status(400).json({ error: `Sube un vídeo corto de manos y uñas (MP4, WebM o MOV, máx. ${RASCA_VIDEO_MAX_MB} MB).`, field: 'video' });
    }
    if (req.body?.safetyAccepted !== true) {
      return res.status(400).json({ error: 'Debes leer y aceptar la guía de seguridad.', field: 'safety' });
    }
    const graded = gradeRascaKnowledge(req.body?.answers);
    if (!graded.ok) {
      return res.status(400).json({ error: 'Responde correctamente todas las preguntas de la prueba.', field: 'answers' });
    }
    const description = parseRascaDescription(req.body?.description);
    if (!rascaDescriptionReady(description)) {
      return res.status(400).json({ error: `Escribe una descripción del servicio (mín. ${RASCA_DESC_MIN} caracteres).`, field: 'description' });
    }
    const price = parseRascaPrice(req.body?.price);
    const stamp = new Date().toISOString();
    withTx(db(), () => {
      db().prepare(`UPDATE profiles SET rasca_status = 'pending', rasca_description = ?, rasca_price = ?,
        rasca_safety_accepted = 1, rasca_knowledge_ok = 1, rasca_knowledge_score = ?,
        rasca_applied_at = ?, rasca_reviewed_at = '', rasca_review_note = ? WHERE id = ?`).run(
        description, price, graded.score, stamp, 'Solicitud en revisión. El servicio permanece oculto hasta ser aceptado.', me.id
      );
      db().prepare(`INSERT INTO rasca_media (profile_id, photos, video_mime, video, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(profile_id) DO UPDATE SET photos = excluded.photos, video_mime = excluded.video_mime, video = excluded.video, updated_at = excluded.updated_at`
      ).run(me.id, JSON.stringify(photos), video.mime, video.data, stamp);
    });
    res.json({ ok: true, status: 'pending', profile: publicProfile(rowById(me.id)!, me.id) });
  });

  /** Tras la aceptación: la creadora edita descripción y precio. */
  app.post('/api/sway/rasca/offer', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo para perfiles de acompañante.' });
    }
    if (!rascaApproved(me.rasca_status)) {
      return res.status(400).json({ error: 'Solo puedes editar la oferta cuando el servicio está aceptado.' });
    }
    const description = parseRascaDescription(req.body?.description);
    if (!rascaDescriptionReady(description)) {
      return res.status(400).json({ error: `Escribe una descripción del servicio (mín. ${RASCA_DESC_MIN} caracteres).`, field: 'description' });
    }
    const price = parseRascaPrice(req.body?.price);
    db().prepare('UPDATE profiles SET rasca_description = ?, rasca_price = ? WHERE id = ?').run(description, price, me.id);
    res.json({ ok: true, profile: publicProfile(rowById(me.id)!, me.id) });
  });

  app.get('/api/sway/rasca/queue', auth, superMode, (_req, res) => {
    const rows = db().prepare(
      `SELECT p.id, p.alias, p.photo AS profilePhoto, p.rasca_description AS description, p.rasca_price AS price,
              p.rasca_applied_at AS appliedAt, m.photos, m.video_mime AS videoMime, m.video
       FROM profiles p LEFT JOIN rasca_media m ON m.profile_id = p.id
       WHERE p.rasca_status = 'pending' ORDER BY p.rasca_applied_at ASC LIMIT 40`
    ).all() as {
      id: number; alias: string; profilePhoto: string; description: string; price: number; appliedAt: string;
      photos: string | null; videoMime: string | null; video: Uint8Array | null;
    }[];
    res.json({
      requests: rows.map((row) => {
        let photos: string[] = [];
        try {
          const parsed = JSON.parse(row.photos || '[]');
          photos = Array.isArray(parsed) ? parsed.map((item) => String(item)) : [];
        } catch {
          photos = [];
        }
        const video = row.video && row.videoMime
          ? `data:${row.videoMime};base64,${Buffer.from(row.video).toString('base64')}`
          : '';
        return {
          id: row.id,
          alias: row.alias,
          profilePhoto: row.profilePhoto,
          description: parseRascaDescription(row.description),
          price: parseRascaPrice(row.price),
          photos,
          video,
          appliedAt: row.appliedAt,
        };
      }),
    });
  });

  app.post('/api/sway/rasca/review/:id', auth, superMode, (req, res) => {
    const id = Number(req.params.id);
    const row = rowById(id);
    if (!row || parseProfileKind(row.profile_kind) !== 'acompanante') return res.status(404).json({ error: 'Solicitud no encontrada.' });
    if (parseRascaStatus(row.rasca_status) !== 'pending') {
      return res.status(400).json({ error: 'Esta solicitud ya no está pendiente.' });
    }
    const decision = String(req.body?.decision || '').trim();
    if (decision !== 'approved' && decision !== 'rejected') {
      return res.status(400).json({ error: 'Decide approved o rejected.' });
    }
    const note = String(req.body?.note || '').trim()
      || (decision === 'approved'
        ? 'Aceptada: fotos, vídeo, guía y prueba revisados.'
        : 'No aceptada. Revisa higiene, claridad de fotos y vídeo, y vuelve a enviar.');
    db().prepare(
      `UPDATE profiles SET rasca_status = ?, rasca_review_note = ?, rasca_reviewed_at = datetime('now') WHERE id = ?`
    ).run(decision, note, id);
    res.json({ ok: true, status: decision, profile: publicProfile(rowById(id)!, viewer(req).id) });
  });

  app.patch('/api/sway/profiles/:id', auth, superMode, (req, res) => {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) return res.status(400).json({ error: 'Perfil inválido.' });
    const row = rowById(targetId);
    if (!row) return res.status(404).json({ error: 'No está en la sala.' });
    const body = req.body || {};
    const styles = Array.isArray(body.styles) ? pick(body.styles, PRACTICES) : parseList(row.styles);
    const seeks = Array.isArray(body.seeks) ? pick(body.seeks, ['Pareja', 'Hombre', 'Mujer']) : parseList(row.seeks);
    const limits = Array.isArray(body.limits) ? pick(body.limits, LIMITS) : parseList(row.limits || '[]');
    const interests = Array.isArray(body.interests) ? pick(body.interests, INTERESTS) : parseList(row.interests || '[]');
    const bond = BONDS.some((item) => item.id === body.bond) ? String(body.bond) : row.bond || 'social';
    const verifiedApp = body.verifiedApp === undefined ? Boolean(row.verified_app) : Boolean(body.verifiedApp);
    const verifiedUsers = body.verifiedUsers === undefined ? Boolean(row.verified_users) : Boolean(body.verifiedUsers);
    db().prepare(`UPDATE profiles SET alias = ?, bio = ?, city = ?, bond = ?, limits = ?, interests = ?, styles = ?, seeks = ?, active = ?, taste_version = 1 WHERE id = ?`).run(
      body.alias ?? row.alias,
      body.bio ?? row.bio,
      body.city ?? row.city,
      bond,
      JSON.stringify(limits),
      JSON.stringify(interests),
      JSON.stringify(styles),
      JSON.stringify(seeks),
      body.active === undefined ? row.active : body.active ? 1 : 0,
      row.id
    );
    if (body.featured !== undefined) {
      db().prepare('UPDATE profiles SET featured = ? WHERE id = ?').run(body.featured ? 1 : 0, row.id);
    }
    if (body.whatsappVerified !== undefined) {
      db().prepare(`UPDATE profiles SET whatsapp_verified = ?, whatsapp_code = '', whatsapp_code_expires = '' WHERE id = ?`)
        .run(body.whatsappVerified ? 1 : 0, row.id);
    }
    if (body.userLevel === 'registrado' || body.userLevel === 'fantasma') {
      db().prepare('UPDATE profiles SET user_level = ? WHERE id = ?').run(body.userLevel, row.id);
    }
    // Admin: dar o quitar la membresía Caballero (queda en el historial como «admin»).
    if (body.membership === 'grant') grantMembership(row.id, MEMBERSHIP_DAYS, 0, 'admin', 'semester', 0);
    else if (body.membership === 'revoke') clearMembership(row.id);
    if (verifiedApp) db().prepare(`INSERT INTO verifications (subject_id, author_id, kind) SELECT ?, NULL, 'app' WHERE NOT EXISTS (SELECT 1 FROM verifications WHERE subject_id = ? AND kind = 'app')`).run(row.id, row.id);
    else db().prepare(`DELETE FROM verifications WHERE subject_id = ? AND kind = 'app'`).run(row.id);
    if (!verifiedUsers) db().prepare(`DELETE FROM verifications WHERE subject_id = ? AND kind = 'user'`).run(row.id);
    else if (!(db().prepare(`SELECT 1 AS ok FROM verifications WHERE subject_id = ? AND kind = 'user'`).get(row.id))) {
      db().prepare(`INSERT INTO verifications (subject_id, author_id, kind) VALUES (?, ?, 'user')`).run(row.id, viewer(req).id);
    }
    const appLeft = db().prepare(`SELECT COUNT(*) AS n FROM verifications WHERE subject_id = ? AND kind = 'app'`).get(row.id) as { n: number };
    const userLeft = db().prepare(`SELECT COUNT(*) AS n FROM verifications WHERE subject_id = ? AND kind = 'user'`).get(row.id) as { n: number };
    db().prepare('UPDATE profiles SET verified_app = ?, verified_users = ? WHERE id = ?').run(appLeft.n > 0 ? 1 : 0, userLeft.n > 0 ? 1 : 0, row.id);
    res.json({ profile: publicProfile(rowById(row.id)!, viewer(req).id) });
  });

  const packPeerProfile = (peerId: number, viewerId: number) => {
    const peer = rowById(peerId);
    if (!peer) return null;
    return limitedProfileView(publicProfile(peer, viewerId), peerId === viewerId);
  };

  app.post('/api/sway/connect/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    const other = rowById(id);
    if (!other || other.suspended || id === me.id) return res.status(400).json({ error: 'No puedes conectar con este perfil.' });
    if (isBlockedEitherWay(me.id, id)) return res.status(403).json({ error: 'No es posible conectar con este perfil.' });
    const rl = checkRateLimit('connect', String(me.id), 30, 15 * 60 * 1000);
    if (!rl.allowed) return res.status(429).json({ error: 'Demasiadas solicitudes de conexión. Espera unos minutos.' });
    const state = connectionState(me.id, id);
    if (state === 'connected' || state === 'pending_out') {
      return res.json({ profile: packPeerProfile(id, me.id) });
    }
    if (state === 'pending_in') {
      clearConnectionPair(me.id, id);
      upsertConnection(id, me.id, 'accepted');
      return res.json({ profile: packPeerProfile(id, me.id) });
    }
    clearConnectionPair(me.id, id);
    upsertConnection(me.id, id, 'pending');
    res.json({ profile: packPeerProfile(id, me.id) });
  });

  app.post('/api/sway/connect/:id/accept', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    const other = rowById(id);
    if (!other || other.suspended || id === me.id) return res.status(400).json({ error: 'Solicitud no válida.' });
    if (isBlockedEitherWay(me.id, id)) return res.status(403).json({ error: 'No es posible aceptar esta solicitud.' });
    if (connectionState(me.id, id) !== 'pending_in') {
      return res.status(400).json({ error: 'No hay solicitud pendiente.' });
    }
    clearConnectionPair(me.id, id);
    upsertConnection(id, me.id, 'accepted');
    res.json({ profile: packPeerProfile(id, me.id), ok: true });
  });

  app.post('/api/sway/connect/:id/reject', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (!rowById(id) || id === me.id) return res.status(400).json({ error: 'Solicitud no válida.' });
    clearConnectionPair(me.id, id);
    res.json({ profile: packPeerProfile(id, me.id), ok: true });
  });

  app.delete('/api/sway/connect/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    clearConnectionPair(me.id, id);
    res.json({ profile: packPeerProfile(id, me.id), ok: true });
  });

  app.get('/api/sway/feed', auth, (req, res) => {
    const me = viewer(req);
    const tab = String(req.query.tab || 'para-ti');
    // Cualquier rol puede crear eventos públicos desde Eventos.
    const canHost = true;
    if (tab === 'eventos') {
      const events = db().prepare(`SELECT e.id, e.title, e.day, e.city, e.audience, e.spots, e.host_id AS hostId,
        COALESCE(e.visibility, 'public') AS visibility,
        COALESCE(e.media, '[]') AS media, COALESCE(e.media_url, '') AS media_url, COALESCE(e.media_kind, '') AS media_kind,
        COALESCE(e.whatsapp, '') AS whatsapp,
        COALESCE(e.description, '') AS description,
        COALESCE(e.closed, 0) AS closed,
        p.alias AS host, p.role AS hostRole, p.photo AS hostPhoto
        FROM events e JOIN profiles p ON p.id = e.host_id
        ORDER BY COALESCE(NULLIF(e.created_at, ''), datetime('now')) DESC, e.id DESC`).all() as {
        id: number; title: string; day: string; city: string; audience: string; spots: number;
        hostId: number; visibility: string; media: string; media_url: string; media_kind: string;
        whatsapp: string; description: string; closed: number; host: string; hostRole: string; hostPhoto: string;
      }[];
      const listed = events
        .filter((event) => {
          // Privado: solo en Mis eventos del perfil (dueño + conexiones), nunca en Eventos general.
          if ((event.visibility || 'public') === 'private') return false;
          const host = rowById(event.hostId);
          if (!host) return false;
          if (event.hostId === me.id) return true;
          return canSeePublicInFeed(host, me);
        })
        .map((event) => packEventCard(event, me.id));
      return res.json({ events: listed, canHost });
    }
    rowCache = new Map();
    warmAllRows();
    const rows = db().prepare(`SELECT id, author_id, body, created_at, media_url, media_kind, '' AS media, visibility, pinned, album, price_tokens
      FROM posts ORDER BY created_at DESC`).all() as PostRow[];
    const followingTab = tab === 'siguiendo' || tab === 'seguidos' || tab === 'conexiones';
    const followedIds = new Set(
      (db().prepare('SELECT followed_id AS id FROM feed_follows WHERE follower_id = ?').all(me.id) as { id: number }[]).map((row) => row.id)
    );
    const hiddenIds = new Set(
      (db().prepare('SELECT post_id AS id FROM hidden_posts WHERE user_id = ?').all(me.id) as { id: number }[]).map((row) => row.id)
    );
    const blockedIds = blockedIdsBothWays(me.id);
    const wanted = wantedTypesOf(me);
    const featuredAuthor = new Map<number, boolean>();
    const boostedAuthor = new Map<number, boolean>();
    const officialTab = tab === 'importante';
    // Feed is public model posts only: no Solo Fans / exclusive / private here.
    const visible = rows.filter((post) => {
      if (hiddenIds.has(post.id)) return false;
      if (blockedIds.has(post.author_id)) return false;
      if ((post.visibility || 'public') !== 'public') return false;
      const author = rowById(post.author_id);
      if (!author || author.suspended) return false;
      if (officialTab) return isOfficial(author);
      const official = isOfficial(author);
      const authorIsModel = parseProfileKind(author.profile_kind) === 'acompanante';
      // Clientes solo aparecen con posts pagados en "Para ti". La cuenta oficial siempre entra al Inicio.
      if (!official && !authorIsModel && (followingTab || tab === 'top')) return false;
      featuredAuthor.set(author.id, Boolean(author.featured) || official);
      boostedAuthor.set(author.id, isBoostActive(author));
      if (official) return true;
      if (post.author_id === me.id) return !followingTab;
      // «Qué quiero ver»: solo modelos de los tipos elegidos. Los posts de usuarios no tienen tipo y siguen en Para ti.
      if (authorIsModel && !matchesWantedType(author, wanted)) return false;
      if (followingTab) return followedIds.has(post.author_id);
      return true;
    });
    if (tab === 'top') {
      const likeCount = db().prepare("SELECT COUNT(*) AS n FROM reactions WHERE post_id = ? AND kind = 'like'");
      const score = new Map(visible.map((post) => [post.id, (likeCount.get(post.id) as { n: number }).n]));
      visible.sort((a, b) =>
        Number(boostedAuthor.get(b.author_id)) - Number(boostedAuthor.get(a.author_id))
        || Number(featuredAuthor.get(b.author_id)) - Number(featuredAuthor.get(a.author_id))
        || (score.get(b.id) || 0) - (score.get(a.id) || 0)
        || String(b.created_at).localeCompare(String(a.created_at))
      );
    } else if (!officialTab) {
      visible.sort((a, b) => {
        const aAuthor = rowById(a.author_id);
        const bAuthor = rowById(b.author_id);
        const officialDiff = Number(isOfficial(bAuthor)) - Number(isOfficial(aAuthor));
        if (officialDiff) return officialDiff;
        const boostDiff = Number(isBoostActive(bAuthor)) - Number(isBoostActive(aAuthor));
        if (boostDiff) return boostDiff;
        if (aAuthor && bAuthor) {
          const pref = (companyPrefScore(me, bAuthor) + agePrefScore(me, bAuthor) + Number(matchesWantedType(bAuthor, wanted)))
            - (companyPrefScore(me, aAuthor) + agePrefScore(me, aAuthor) + Number(matchesWantedType(aAuthor, wanted)));
          if (pref) return pref;
        }
        return String(b.created_at).localeCompare(String(a.created_at));
      });
    }
    const page = visible.slice(0, 200);
    const pageIds = idList(page.map((post) => post.id));
    if (pageIds) {
      const mediaById = new Map(
        (db().prepare(`SELECT id, media FROM posts WHERE id IN (${pageIds})`).all() as { id: number; media: string }[])
          .map((row) => [row.id, row.media] as const)
      );
      for (const post of page) post.media = mediaById.get(post.id) || '[]';
    }
    warmPostCards(me.id, page);
    try {
      res.json({ posts: page.map((post) => postCard(post, me.id)), canHost });
    } finally {
      postCardWarm = null;
      rowCache = null;
    }
  });

  app.post('/api/sway/events', auth, (req, res) => {
    const me = viewer(req);
    const title = String(req.body?.title || '').trim();
    const day = String(req.body?.day || '').trim();
    const description = String(req.body?.description || '').trim().slice(0, 280);
    const audience = ['Parejas', 'Mujeres', 'Todos'].includes(req.body?.audience) ? req.body.audience : 'Todos';
    const spots = Math.max(2, Math.min(30, Number(req.body?.spots) || 12));
    const visibility = req.body?.visibility === 'private' ? 'private' : 'public';
    if (title.length < 3 || day.length < 3) return res.status(400).json({ error: 'Escribe el nombre y el día.' });
    const sanitized = sanitizePostMedia(req.body?.media, req.body?.mediaUrl, req.body?.mediaKind);
    if (sanitized.ok === false) return res.status(400).json({ error: sanitized.error });
    const media = sanitized.media;
    const primary = media[0];
    const mediaUrl = primary?.url || '';
    const mediaKind = primary?.kind || '';
    const whatsappRaw = String(req.body?.whatsapp || '').trim();
    const whatsapp = normalizeWhatsapp(whatsappRaw);
    if (whatsappRaw && !whatsapp) {
      return res.status(400).json({ error: 'El WhatsApp no es válido. Déjalo vacío o escribe solo el número.' });
    }
    const result = db().prepare(
      `INSERT INTO events (host_id, title, day, city, audience, spots, visibility, media, media_url, media_kind, whatsapp, description, closed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))`
    ).run(
      me.id,
      title,
      day,
      me.city || 'Bogotá',
      audience,
      spots,
      visibility,
      JSON.stringify(media),
      mediaUrl,
      mediaKind,
      whatsapp,
      description
    );
    const created = loadEventRow(Number(result.lastInsertRowid));
    res.json({ ok: true, event: created ? packEventCard(created, me.id) : null });
  });

  app.get('/api/sway/profiles/:id/events', auth, (req, res) => {
    const me = viewer(req);
    const hostId = Number(req.params.id);
    const host = rowById(hostId);
    if (!host) return res.status(404).json({ error: 'No está en la sala.' });
    const isOwner = hostId === me.id;
    const connected = isOwner || isConnected(me.id, hostId);
    const rows = db().prepare(`SELECT e.id, e.title, e.day, e.city, e.audience, e.spots, e.host_id AS hostId,
      COALESCE(e.visibility, 'public') AS visibility,
      COALESCE(e.media, '[]') AS media, COALESCE(e.media_url, '') AS media_url, COALESCE(e.media_kind, '') AS media_kind,
      COALESCE(e.whatsapp, '') AS whatsapp,
      COALESCE(e.description, '') AS description,
      COALESCE(e.closed, 0) AS closed,
      p.alias AS host, p.role AS hostRole, p.photo AS hostPhoto
      FROM events e JOIN profiles p ON p.id = e.host_id
      WHERE e.host_id = ?
      ORDER BY COALESCE(NULLIF(e.created_at, ''), datetime('now')) DESC, e.id DESC`).all(hostId) as EventListRow[];
    const listed = rows
      .filter((event) => {
        if (isOwner) return true;
        if ((event.visibility || 'public') === 'private') return connected;
        return true;
      })
      .map((event) => packEventCard(event, me.id));
    res.json({ events: listed, mine: isOwner });
  });

  app.patch('/api/sway/events/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Evento inválido.' });
    const event = loadEventRow(id);
    if (!event) return res.status(404).json({ error: 'Ese evento ya no está.' });
    if (event.hostId !== me.id) return res.status(403).json({ error: 'Solo el anfitrión puede editarlo.' });
    const body = req.body || {};
    const title = body.title !== undefined ? String(body.title || '').trim() : event.title;
    const day = body.day !== undefined ? String(body.day || '').trim() : event.day;
    const description = body.description !== undefined
      ? String(body.description || '').trim().slice(0, 280)
      : (event.description || '');
    const audience = body.audience !== undefined
      ? (['Parejas', 'Mujeres', 'Todos'].includes(body.audience) ? body.audience : event.audience)
      : event.audience;
    const spots = body.spots !== undefined
      ? Math.max(2, Math.min(30, Number(body.spots) || event.spots))
      : event.spots;
    const visibility = body.visibility !== undefined
      ? (body.visibility === 'private' ? 'private' : 'public')
      : (event.visibility === 'private' ? 'private' : 'public');
    if (title.length < 3 || day.length < 3) {
      return res.status(400).json({ error: 'Escribe el nombre y el día.' });
    }
    db().prepare(
      `UPDATE events SET title = ?, day = ?, description = ?, audience = ?, spots = ?, visibility = ? WHERE id = ?`
    ).run(title, day, description, audience, spots, visibility, id);
    const next = loadEventRow(id);
    res.json({ ok: true, event: next ? packEventCard(next, me.id) : null });
  });

  app.post('/api/sway/events/:id/close', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Evento inválido.' });
    const event = loadEventRow(id);
    if (!event) return res.status(404).json({ error: 'Ese evento ya no está.' });
    if (event.hostId !== me.id) return res.status(403).json({ error: 'Solo el anfitrión puede cerrarlo.' });
    const closed = req.body?.closed === false || req.body?.closed === 0 ? 0 : 1;
    db().prepare('UPDATE events SET closed = ? WHERE id = ?').run(closed, id);
    const next = loadEventRow(id);
    res.json({ ok: true, event: next ? packEventCard(next, me.id) : null });
  });

  app.post('/api/sway/events/:id/ask', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    const event = db().prepare(
      `SELECT id, host_id, title, spots,
        COALESCE(visibility, 'public') AS visibility,
        COALESCE(closed, 0) AS closed
       FROM events WHERE id = ?`
    ).get(id) as { id: number; host_id: number; title: string; spots: number; visibility: string; closed: number } | undefined;
    if (!event) return res.status(404).json({ error: 'Ese evento ya no está.' });
    if (event.host_id === me.id) return res.status(400).json({ error: 'Es tu casa.' });
    if (event.visibility === 'private' && !isConnected(me.id, event.host_id)) {
      return res.status(403).json({ error: 'Este evento es privado. Solo conexiones.' });
    }
    if (event.closed) {
      return res.status(400).json({ error: 'Este evento ya está cerrado.' });
    }
    const asksNow = (db().prepare('SELECT COUNT(*) AS n FROM event_requests WHERE event_id = ?').get(id) as { n: number }).n;
    if (asksNow >= event.spots) {
      return res.status(400).json({
        error: 'Este evento está lleno.',
        status: 'full',
        remaining: 0,
        spots: event.spots,
        asks: asksNow,
      });
    }
    const already = Boolean(db().prepare('SELECT 1 AS ok FROM event_requests WHERE event_id = ? AND user_id = ?').get(id, me.id));
    if (already) {
      return res.json({
        ok: true,
        status: 'asked',
        remaining: Math.max(0, event.spots - asksNow),
        spots: event.spots,
        asks: asksNow,
        message: 'Ya pediste información.',
      });
    }
    db().prepare('INSERT OR IGNORE INTO event_requests (event_id, user_id) VALUES (?, ?)').run(id, me.id);
    const asks = (db().prepare('SELECT COUNT(*) AS n FROM event_requests WHERE event_id = ?').get(id) as { n: number }).n;
    const host = rowById(event.host_id);
    if (host && canWrite(me, host)) {
      const short = event.title.length > 48 ? `${event.title.slice(0, 46)}…` : event.title;
      const body = `Me interesa tu evento «${short}». La dirección no se publica; ¿me cuentas más?`;
      db().prepare(
        `INSERT INTO messages (sender_id, recipient_id, body, media, delivery_state, media_acceptance)
         VALUES (?, ?, ?, '[]', 'sent', '')`
      ).run(me.id, event.host_id, body);
    }
    res.json({
      ok: true,
      status: 'ok',
      remaining: Math.max(0, event.spots - asks),
      spots: event.spots,
      asks,
      message: 'Pediste información. El anfitrión te responderá en Notificaciones o Mensajes.',
    });
  });

  app.post('/api/sway/posts', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante' && !isOfficial(me)) {
      return res.status(403).json({ error: 'Solo las acompañantes y creadoras pueden publicar.', field: 'kind' });
    }
    const rl = checkRateLimit('post', String(me.id), 12, 10 * 60 * 1000);
    if (!rl.allowed) {
      return res.status(429).json({ error: 'Estás publicando muy rápido. Espera unos minutos.' });
    }
    const rawBody = String(req.body?.caption ?? req.body?.body ?? '').trim();
    if (rawBody.length > POST_BODY_MAX) {
      return res.status(400).json({ error: `El texto puede tener hasta ${POST_BODY_MAX} caracteres.` });
    }
    const body = rawBody;
    const visibility =
      req.body?.visibility === 'private'
        ? 'private'
        : req.body?.visibility === 'fans'
          ? 'fans'
          : req.body?.visibility === 'exclusive'
            ? 'exclusive'
            : 'public';
    if (visibility === 'fans' && !fanClubEnabledOf(me)) {
      return res.status(400).json({ error: 'Activa tu Club de fans en tu perfil para publicar contenido Solo Fans.' });
    }
    let priceTokens = 0;
    if (visibility === 'exclusive') {
      priceTokens = Math.round(Number(req.body?.priceTokens) || 0);
      if (!Number.isFinite(priceTokens) || priceTokens < EXCLUSIVE_MIN_TOKENS || priceTokens > EXCLUSIVE_MAX_TOKENS) {
        return res.status(400).json({ error: `El precio del contenido exclusivo debe estar entre ${EXCLUSIVE_MIN_TOKENS} y ${EXCLUSIVE_MAX_TOKENS} tokens.` });
      }
    }
    const maxPhotos = visibility === 'fans' || visibility === 'exclusive' ? 3 : 2;
    const sanitized = sanitizePostMedia(req.body?.media, req.body?.mediaUrl, req.body?.mediaKind, maxPhotos);
    if (sanitized.ok === false) return res.status(400).json({ error: sanitized.error });
    const media = sanitized.media;
    if (media.length === 0 && body.length < 2) {
      return res.status(400).json({ error: 'Escribe el post o añade foto o video.' });
    }
    const wantAlbum = Boolean(req.body?.album);
    const photoCount = media.filter((item) => item.kind === 'image').length;
    const hasVideo = media.some((item) => item.kind === 'video');
    if (wantAlbum && (hasVideo || photoCount !== 2)) {
      return res.status(400).json({ error: 'Un álbum necesita exactamente 2 fotos.' });
    }
    const album = wantAlbum ? 1 : 0;
    const primary = media[0];
    const mediaUrl = primary?.url || '';
    const mediaKind = primary?.kind || '';
    const result = db().prepare(
      'INSERT INTO posts (author_id, body, media_url, media_kind, media, visibility, pinned, album, price_tokens) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)'
    ).run(me.id, body, mediaUrl, mediaKind, JSON.stringify(media), visibility, album, priceTokens);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(Number(result.lastInsertRowid)) as PostRow;
    res.json({ post: postCard(post, me.id), wallet: walletOf(me.id), charged: 0 });
  });

  app.post('/api/sway/posts/:id/unlock', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res, true);
    const id = Number(req.params.id);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow | undefined;
    if (!post) return res.status(404).json({ error: 'Ese post no está.' });
    if (post.author_id !== me.id && isBlockedEitherWay(me.id, post.author_id)) {
      return res.status(403).json({ error: 'Este contenido no está disponible.' });
    }
    if (post.visibility !== 'exclusive') return res.status(400).json({ error: 'Este contenido no requiere desbloqueo individual.' });
    if (post.author_id === me.id || hasPostUnlock(me.id, post.id)) {
      if (post.author_id !== me.id) {
        const author = rowById(post.author_id);
        const unlockRow = db().prepare('SELECT tokens, created_at FROM post_unlocks WHERE user_id = ? AND post_id = ?').get(me.id, post.id) as { tokens: number; created_at: string } | undefined;
        db().prepare(
          `INSERT OR IGNORE INTO content_purchases (buyer_id, creator_id, post_id, creator_alias, body, media, tokens, purchased_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))`
        ).run(
          me.id,
          post.author_id,
          post.id,
          author?.alias || '',
          post.body || '',
          JSON.stringify(parsePostMedia(post)),
          unlockRow?.tokens ?? (Number(post.price_tokens) || 50),
          unlockRow?.created_at || null,
        );
      }
      return res.json({ ok: true, post: postCard(post, me.id), wallet: walletOf(me.id) });
    }
    const listPrice = Math.max(EXCLUSIVE_MIN_TOKENS, Number(post.price_tokens) || 50);
    const price = memberPrice(listPrice, membershipActive(me));
    const author = rowById(post.author_id);
    const outcome = withTx(db(), () => {
      if (hasPostUnlock(me.id, post.id)) return { ok: true as const, wallet: walletOf(me.id) };
      const spent = spendUserTokens(me.id, price);
      if (!spent.ok) return { ok: false as const, balance: spent.balance };
      ensureWallet(post.author_id);
      // La modelo recibe el precio de lista; el 15% de membresía lo absorbe la app.
      db().prepare("UPDATE token_wallets SET earned_tokens = earned_tokens + ?, updated_at = datetime('now') WHERE user_id = ?").run(listPrice, post.author_id);
      db().prepare('INSERT OR IGNORE INTO post_unlocks (user_id, post_id, tokens) VALUES (?, ?, ?)').run(me.id, post.id, price);
      db().prepare(
        `INSERT OR IGNORE INTO content_purchases (buyer_id, creator_id, post_id, creator_alias, body, media, tokens)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(me.id, post.author_id, post.id, author?.alias || '', post.body || '', JSON.stringify(parsePostMedia(post)), price);
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, peer_id, note) VALUES (?, 'post_spend', ?, ?, ?, ?)"
      ).run(me.id, -price, tokenPriceUsd(price), post.author_id, `Contenido exclusivo de ${author?.alias || 'creador'}`);
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, peer_id, note) VALUES (?, 'post_earn', ?, ?, ?, ?)"
      ).run(post.author_id, listPrice, Number((listPrice * CREATOR_USD_PER_TOKEN).toFixed(2)), me.id, `Desbloqueo exclusivo por ${me.alias}`);
      const usdUser = tokenPriceUsd(price);
      const usdCreator = Number((listPrice * CREATOR_USD_PER_TOKEN).toFixed(2));
      const usdPlatform = Math.max(0, Number((usdUser - usdCreator).toFixed(2)));
      logLedger({
        fromUserId: me.id,
        toUserId: post.author_id,
        kind: 'unlock',
        tokens: listPrice,
        userTokens: price,
        usdUser,
        usdCreator,
        usdPlatform,
        note: `Contenido exclusivo de ${author?.alias || 'acompañante'}`,
        availableAt: holdAvailableIso(),
      });
      return { ok: true as const, wallet: walletOf(me.id) };
    });
    if (!outcome.ok) {
      return res.status(402).json({
        error: `No tienes suficientes tokens para comprar este contenido. Necesitas ${price} tokens.`,
        needTokens: price,
        balance: outcome.balance,
      });
    }
    res.json({ ok: true, post: postCard(post, me.id), wallet: outcome.wallet });
  });

  const fanClubsOf = (userId: number) =>
    db().prepare(
      `SELECT f.creator_id AS id, p.alias, p.photo, f.expires_at AS expiresAt
       FROM fan_memberships f
       JOIN profiles p ON p.id = f.creator_id
       WHERE f.fan_id = ? AND f.expires_at > ?
       ORDER BY f.expires_at DESC`
    ).all(userId, new Date().toISOString()) as { id: number; alias: string; photo: string; expiresAt: string }[];

  /** «Mis compras»: todo lo desbloqueado por el usuario, permanente y con enlace al perfil de la creadora. */
  app.get('/api/sway/purchases', auth, (req, res) => {
    const me = viewer(req);
    // Sincroniza cualquier desbloqueo previo en post_unlocks que falte en content_purchases.
    const missingUnlocks = db().prepare(
      `SELECT u.post_id AS postId, u.tokens, u.created_at AS createdAt
       FROM post_unlocks u
       LEFT JOIN content_purchases c ON c.buyer_id = u.user_id AND c.post_id = u.post_id
       WHERE u.user_id = ? AND c.id IS NULL`
    ).all(me.id) as { postId: number; tokens: number; createdAt: string }[];
    if (missingUnlocks.length > 0) {
      const insertMissing = db().prepare(
        `INSERT OR IGNORE INTO content_purchases (buyer_id, creator_id, post_id, creator_alias, body, media, tokens, purchased_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const item of missingUnlocks) {
        const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(item.postId) as PostRow | undefined;
        if (!post) continue;
        const author = rowById(post.author_id);
        insertMissing.run(
          me.id,
          post.author_id,
          post.id,
          author?.alias || '',
          post.body || '',
          JSON.stringify(parsePostMedia(post)),
          item.tokens,
          item.createdAt,
        );
      }
    }
    const rows = db().prepare(
      `SELECT c.id, c.post_id AS postId, c.creator_id AS creatorId, c.creator_alias AS creatorAlias,
              c.body, c.media, c.tokens, c.purchased_at AS purchasedAt,
              p.alias AS liveAlias, p.photo AS creatorPhoto
       FROM content_purchases c
       LEFT JOIN profiles p ON p.id = c.creator_id
       WHERE c.buyer_id = ?
       ORDER BY c.purchased_at DESC, c.id DESC`
    ).all(me.id) as {
      id: number; postId: number; creatorId: number; creatorAlias: string; body: string; media: string;
      tokens: number; purchasedAt: string; liveAlias: string | null; creatorPhoto: string | null;
    }[];
    const updateMedia = db().prepare('UPDATE content_purchases SET media = ? WHERE id = ?');
    const purchases = rows.map((row) => {
      let media: PostMediaItem[] = [];
      try {
        const list = JSON.parse(row.media || '[]');
        if (Array.isArray(list)) {
          media = list.filter((item) => item && typeof item.url === 'string' && (item.kind === 'image' || item.kind === 'video'));
        }
      } catch {
        media = [];
      }
      if (media.length === 0) {
        const livePost = db().prepare('SELECT * FROM posts WHERE id = ?').get(row.postId) as PostRow | undefined;
        if (livePost) {
          const parsed = parsePostMedia(livePost);
          if (parsed.length > 0) {
            media = parsed;
            updateMedia.run(JSON.stringify(parsed), row.id);
          }
        }
      }
      return {
        id: row.id,
        postId: row.postId,
        body: row.body,
        media,
        tokens: row.tokens,
        purchasedAt: row.purchasedAt,
        creator: {
          id: row.creatorId,
          alias: row.liveAlias || row.creatorAlias || 'Creadora',
          photo: row.creatorPhoto || '',
          active: row.liveAlias !== null,
        },
      };
    });
    res.json({ purchases, fanClubs: fanClubsOf(me.id) });
  });

  app.get('/api/sway/my-fan-clubs', auth, (req, res) => {
    const me = viewer(req);
    res.json({ fanClubs: fanClubsOf(me.id) });
  });

  app.get('/api/sway/my-fans', auth, (req, res) => {
    const me = viewer(req);
    const rows = db().prepare(
      `SELECT f.fan_id AS id, f.expires_at AS expiresAt, p.alias, p.photo
       FROM fan_memberships f
       JOIN profiles p ON p.id = f.fan_id
       WHERE f.creator_id = ? AND f.expires_at > ?
       ORDER BY f.expires_at DESC`
    ).all(me.id, new Date().toISOString()) as { id: number; alias: string; photo: string; expiresAt: string }[];
    res.json({ count: rows.length, fans: rows });
  });

  app.get('/api/sway/wallet', auth, (req, res) => {
    const me = viewer(req);
    const w = walletOf(me.id);
    const transactions = db().prepare(
      'SELECT id, kind, tokens, usd_amount AS usdAmount, peer_id AS peerId, note, created_at AS createdAt FROM token_transactions WHERE user_id = ? ORDER BY id DESC LIMIT 15'
    ).all(me.id);
    const payouts = db().prepare(
      'SELECT id, tokens, usd_amount AS usdAmount, status, created_at AS createdAt FROM payout_requests WHERE creator_id = ? ORDER BY id DESC LIMIT 10'
    ).all(me.id);
    const withdrawals = db().prepare(
      `SELECT id, creator_id AS creatorId, tokens, usd_amount AS usdAmount, status, method, account, note, reviewed_at AS reviewedAt, created_at AS createdAt
       FROM token_withdrawals WHERE creator_id = ? ORDER BY id DESC LIMIT 20`
    ).all(me.id);
    const ghost = isGhost(me);
    res.json({
      ...w,
      balance: ghost ? 0 : w.balance,
      giftTokens: ghost ? 0 : w.giftTokens,
      earnedTokens: ghost ? 0 : w.earnedTokens,
      earnedUsd: ghost ? 0 : w.earnedUsd,
      availableTokens: ghost ? 0 : w.availableTokens,
      availableUsd: ghost ? 0 : w.availableUsd,
      heldTokens: ghost ? 0 : w.heldTokens,
      heldUsd: ghost ? 0 : w.heldUsd,
      fanClubPrice: fanClubPriceOf(me),
      fanClubEnabled: fanClubEnabledOf(me),
      fanClubDays: FAN_CLUB_DAYS,
      creatorUsdPerToken: CREATOR_USD_PER_TOKEN,
      userUsdPerToken: USER_USD_PER_TOKEN,
      usdCopRate: usdCopRate(),
      verifiedApp: Boolean(me.verified_app),
      welcomeNotice:
        !ghost &&
        parseProfileKind(me.profile_kind) === 'acompanante' &&
        Number(me.welcome_tokens_granted || 0) === 1 &&
        Number(me.welcome_notice_seen || 0) !== 1,
      payoutMethod: String(me.payout_method || ''),
      payoutAccount: String(me.payout_account || ''),
      packs: TOKEN_PACKS,
      rechargeLimits: ghost ? undefined : rechargeUsageOf(me.id),
      transactions: ghost ? [] : transactions,
      payouts: ghost ? [] : payouts,
      withdrawals: ghost ? [] : withdrawals,
      membershipActive: membershipActive(me),
      membershipUntil: membershipActive(me) ? String(me.membership_until || '') : '',
      membershipPlan: membershipPlanOf(me),
      paymentGateway: {
        ...paymentGatewaySummary(),
        ...getPublicPaymentConfig(),
      },
    });
  });

  app.post('/api/sway/tokens/welcome-seen', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) === 'acompanante' && Number(me.welcome_tokens_granted || 0) === 1) {
      db().prepare('UPDATE profiles SET welcome_notice_seen = 1 WHERE id = ?').run(me.id);
    }
    res.json({ ok: true });
  });

  app.post('/api/sway/payout/settings', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden configurar métodos de retiro.' });
    }
    const allowedMethods = ['Nequi', 'Daviplata', 'Bancolombia', 'PayPal', 'Cuenta bancaria', 'USDT TRC20', ''];
    const rawMethod = String(req.body?.method || '').trim();
    const method = allowedMethods.includes(rawMethod) ? rawMethod : '';
    const account = String(req.body?.account || '').trim().slice(0, 120);
    if (method && account.length < 4) {
      return res.status(400).json({ error: 'Escribe el número o correo de tu método de retiro.' });
    }
    db().prepare('UPDATE profiles SET payout_method = ?, payout_account = ? WHERE id = ?').run(method, account, me.id);
    res.json({ ok: true, payoutMethod: method, payoutAccount: account });
  });

  type PaymentDbRow = {
    id: number;
    user_id: number;
    kind: string;
    plan: string;
    tokens_amount: number;
    amount_usd: number;
    amount_cop: number;
    provider: string;
    provider_ref: string;
    status: string;
    fulfilled_at: string;
    pay_address?: string;
    pay_amount?: number;
    pay_currency?: string;
    expires_at?: string;
    billing_descriptor?: string;
    country_code?: string;
    confirmed_at?: string;
    created_at?: string;
  };

  const logPaymentEvent = (entry: {
    paymentId?: number | null;
    provider: string;
    eventType: string;
    status: string;
    signatureValid?: boolean;
    payload?: unknown;
    errorMessage?: string;
  }) => {
    try {
      let payloadJson = '{}';
      if (entry.payload !== undefined) {
        payloadJson = typeof entry.payload === 'string' ? entry.payload : JSON.stringify(entry.payload);
      }
      db().prepare(
        `INSERT INTO payment_events (payment_id, provider, event_type, status, signature_valid, payload_json, error_message)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        entry.paymentId ?? null,
        String(entry.provider || '').slice(0, 40),
        String(entry.eventType || '').slice(0, 60),
        String(entry.status || '').slice(0, 40),
        entry.signatureValid ? 1 : 0,
        payloadJson.slice(0, 16000),
        String(entry.errorMessage || '').slice(0, 500)
      );
    } catch (err) {
      console.warn('[sway-payments] No se pudo registrar payment_event:', err);
    }
  };

  const createUserNotification = (userId: number, kind: string, title: string, body: string, meta?: Record<string, unknown>) => {
    try {
      db().prepare(
        `INSERT INTO notifications (user_id, kind, title, body, meta_json, read)
         VALUES (?, ?, ?, ?, ?, 0)`
      ).run(
        userId,
        String(kind || 'system').slice(0, 40),
        String(title || '').slice(0, 140),
        String(body || '').slice(0, 400),
        JSON.stringify(meta || {}).slice(0, 2000)
      );
    } catch (err) {
      console.warn('[sway-notices] No se pudo insertar notificación:', err);
    }
  };

  /**
   * Idempotent fulfillment: credits tokens or activates membership ONLY when payment reaches 'confirmed'/'paid'.
   * Safe against duplicate webhook deliveries or race conditions (atomic BEGIN IMMEDIATE tx).
   */
  const fulfillConfirmedPayment = (paymentId: number, provider: string, providerRef: string) => {
    return withTx(db(), () => {
      const payment = db().prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as PaymentDbRow | undefined;
      if (!payment) return { ok: false as const, error: 'Pago no encontrado.' };
      if (payment.status === 'confirmed' || String(payment.fulfilled_at || '').trim() !== '') {
        return { ok: true as const, idempotent: true, payment, until: '' };
      }

      if (payment.kind === 'tokens') {
        const rechargeNote = `Recarga de ${payment.tokens_amount} tokens ($${Number(payment.amount_usd || 0).toFixed(2)} USD)`;
        ensureWallet(payment.user_id);
        db().prepare("UPDATE token_wallets SET balance = balance + ?, updated_at = datetime('now') WHERE user_id = ?")
          .run(payment.tokens_amount, payment.user_id);
        db().prepare("INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, note) VALUES (?, 'buy', ?, ?, ?)")
          .run(payment.user_id, payment.tokens_amount, payment.amount_usd, rechargeNote);
        const ledgerId = logLedger({
          fromUserId: null,
          toUserId: payment.user_id,
          kind: 'recharge',
          tokens: payment.tokens_amount,
          usdUser: payment.amount_usd,
          usdCreator: 0,
          note: rechargeNote,
        });
        db().prepare(
          `UPDATE payments
           SET status = 'confirmed', provider = ?, provider_ref = ?, confirmed_at = datetime('now'), fulfilled_at = datetime('now'), ledger_id = ?
           WHERE id = ?`
        ).run(provider, providerRef, ledgerId, paymentId);
        createUserNotification(
          payment.user_id,
          'payment_confirmed',
          `Recarga confirmada: +${payment.tokens_amount} tokens acreditados`,
          `Tu pago de $${Number(payment.amount_usd || 0).toFixed(2)} USD fue confirmado y tus ${payment.tokens_amount} tokens ya están disponibles.`,
          { paymentId, tokens: payment.tokens_amount, provider }
        );
        return { ok: true as const, idempotent: false, payment, until: '' };
      }

      if (payment.kind === 'membership') {
        const plan = parseMembershipPlan(payment.plan) || 'semester';
        const meta = getMembershipConfig(plan);
        const buyer = db().prepare('SELECT profile_kind, first_membership_gift_granted FROM profiles WHERE id = ?').get(payment.user_id) as
          | { profile_kind?: string; first_membership_gift_granted?: number }
          | undefined;
        const priorBuys = db().prepare(
          "SELECT COUNT(*) AS n FROM membership_purchases WHERE user_id = ? AND source = 'compra'"
        ).get(payment.user_id) as { n: number };
        const firstGift =
          plan === 'monthly' &&
          parseProfileKind(buyer?.profile_kind) === 'cliente' &&
          Number(buyer?.first_membership_gift_granted || 0) !== 1 &&
          Number(priorBuys?.n || 0) === 0
            ? FIRST_MEMBERSHIP_GIFT_TOKENS
            : 0;
        const result = grantMembership(payment.user_id, meta.days, payment.amount_cop || meta.priceCop, 'compra', plan, firstGift);
        if (firstGift > 0) {
          db().prepare('UPDATE profiles SET first_membership_gift_granted = 1, first_membership_gift_notice_seen = 0 WHERE id = ?').run(payment.user_id);
        } else if (Number(priorBuys?.n || 0) === 0) {
          db().prepare('UPDATE profiles SET first_membership_gift_granted = 1 WHERE id = ?').run(payment.user_id);
        }
        db().prepare(
          `UPDATE payments
           SET status = 'confirmed', provider = ?, provider_ref = ?, confirmed_at = datetime('now'), fulfilled_at = datetime('now'), ledger_id = ?
           WHERE id = ?`
        ).run(provider, providerRef, result.ledgerId, paymentId);
        createUserNotification(
          payment.user_id,
          firstGift > 0 ? 'first_membership_gift' : 'membership_confirmed',
          firstGift > 0 ? '¡Ganaste 5 tokens!' : `Membresía Caballero (${meta.label}) activada`,
          firstGift > 0
            ? 'Por tu primera compra recibes 5 tokens de regalo. Úsalos para enviar una propina, comprar contenido o unirte a un club de fans.'
            : 'Tu membresía Caballero fue confirmada y ya está activa.',
          { paymentId, plan, giftTokens: firstGift, provider }
        );
        return { ok: true as const, idempotent: false, payment, until: result.until, firstMembershipGift: firstGift > 0 };
      }

      return { ok: false as const, error: 'Tipo de pago desconocido.' };
    });
  };

  /** Procesador compartido de IPN NOWPayments (HMAC-SHA512 con llaves ordenadas recursivamente). */
  const handleNowPaymentsWebhook = (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const signature = String(req.header('x-nowpayments-sig') || '').trim();
    const event = parseNowPaymentsWebhook(body);

    const payment = (
      event.paymentId
        ? db().prepare('SELECT * FROM payments WHERE id = ?').get(event.paymentId)
        : event.providerRef
          ? db().prepare('SELECT * FROM payments WHERE provider_ref = ? ORDER BY id DESC LIMIT 1').get(event.providerRef)
          : undefined
    ) as PaymentDbRow | undefined;

    const sigOk = verifyNowPaymentsSignature(body, signature);
    if (!sigOk) {
      logPaymentEvent({
        paymentId: payment?.id ?? event.paymentId ?? null,
        provider: 'nowpayments',
        eventType: 'webhook_ipn',
        status: event.rawStatus || 'invalid_signature',
        signatureValid: false,
        payload: body,
        errorMessage: 'Firma HMAC-SHA512 de NOWPayments inválida o NOWPAYMENTS_IPN_SECRET no configurado.',
      });
      return res.status(401).json({ ok: false, error: 'Firma IPN de NOWPayments inválida.' });
    }

    if (!payment) {
      logPaymentEvent({
        paymentId: event.paymentId ?? null,
        provider: 'nowpayments',
        eventType: 'webhook_ipn',
        status: event.rawStatus || 'not_found',
        signatureValid: true,
        payload: body,
        errorMessage: 'Intención de pago no encontrada para el IPN recibido.',
      });
      return res.status(404).json({ ok: false, error: 'Intención de pago no encontrada.' });
    }

    logPaymentEvent({
      paymentId: payment.id,
      provider: 'nowpayments',
      eventType: 'webhook_ipn',
      status: event.rawStatus || event.status,
      signatureValid: true,
      payload: body,
    });

    if (event.status === 'confirmed') {
      const done = fulfillConfirmedPayment(payment.id, 'nowpayments', event.providerRef || payment.provider_ref);
      if (!done.ok) {
        logPaymentEvent({
          paymentId: payment.id,
          provider: 'nowpayments',
          eventType: 'fulfillment_error',
          status: 'error',
          signatureValid: true,
          payload: body,
          errorMessage: done.error,
        });
        return res.status(400).json({ ok: false, error: done.error });
      }
      return res.json({ ok: true, status: 'confirmed', idempotent: done.idempotent, paymentId: payment.id });
    }

    if (event.status === 'failed') {
      const targetStatus = event.rawStatus === 'expired' ? 'expired' : 'failed';
      db().prepare(
        `UPDATE payments SET status = ?, provider = 'nowpayments', provider_ref = COALESCE(NULLIF(?, ''), provider_ref)
         WHERE id = ? AND status = 'pending'`
      ).run(targetStatus, event.providerRef || '', payment.id);
      return res.json({ ok: true, status: targetStatus, rawStatus: event.rawStatus, paymentId: payment.id });
    }

    // Estados intermedios ('waiting', 'confirming', 'sending', 'partially_paid'): permanecen pending y registrados.
    return res.json({ ok: true, status: 'pending', rawStatus: event.rawStatus, paymentId: payment.id });
  };

  app.post('/api/sway/payments/webhook/nowpayments', handleNowPaymentsWebhook);

  /** Consulta de estado de pago en vivo para el dueño del pago (o Super Admin). */
  app.get('/api/sway/payments/:id/status', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de pago inválido.' });
    }
    const payment = db().prepare('SELECT * FROM payments WHERE id = ?').get(id) as PaymentDbRow | undefined;
    if (!payment) return res.status(404).json({ error: 'Pago no encontrado.' });
    if (payment.user_id !== me.id && !me.is_super) {
      return res.status(403).json({ error: 'No autorizado para consultar este pago.' });
    }
    let effectiveStatus = payment.status;
    if (effectiveStatus === 'pending' && payment.expires_at) {
      const expMs = Date.parse(payment.expires_at);
      if (Number.isFinite(expMs) && expMs < Date.now()) {
        db().prepare("UPDATE payments SET status = 'expired' WHERE id = ? AND status = 'pending'").run(payment.id);
        effectiveStatus = 'expired';
      }
    }
    res.json({
      ok: true,
      paymentId: payment.id,
      status: effectiveStatus,
      provider: payment.provider,
      providerRef: payment.provider_ref,
      kind: payment.kind,
      plan: payment.plan,
      tokensAmount: payment.tokens_amount,
      amountUsd: Number(payment.amount_usd || 0),
      payAddress: payment.pay_address || '',
      payAmount: Number(payment.pay_amount || 0),
      payCurrency: payment.pay_currency || '',
      networkLabel: payment.pay_currency ? usdtNetworkLabel(payment.pay_currency) : '',
      expiresAt: payment.expires_at || '',
      billingDescriptor: payment.billing_descriptor || getBillingDescriptor(),
      confirmedAt: payment.confirmed_at || '',
      wallet: walletOf(payment.user_id),
    });
  });

  /** Fase 2 stub: webhook de tarjeta internacional (CCBill / Segpay). */
  app.post('/api/sway/payments/webhook/card', (req, res) => {
    const cfg = getCardPaymentsConfig();
    const rawBody = (req as Request & { rawBody?: string }).rawBody || JSON.stringify(req.body || {});
    const signature = String(req.header('x-card-signature') || req.header('x-webhook-signature') || '').trim();
    if (!cfg.enabled) {
      logPaymentEvent({
        provider: cfg.provider,
        eventType: 'webhook_card_disabled',
        status: 'ignored',
        signatureValid: false,
        payload: req.body || {},
        errorMessage: 'CARD_PAYMENTS_ENABLED=0 (Fase 2 desactivada).',
      });
      return res.status(503).json({
        ok: false,
        error: 'Los pagos con tarjeta (Fase 2) aún no están activados.',
        provider: cfg.provider,
      });
    }
    const sigOk = verifyCardWebhook(cfg.provider, rawBody, signature);
    logPaymentEvent({
      provider: cfg.provider,
      eventType: 'webhook_card',
      status: sigOk ? 'verified' : 'invalid_signature',
      signatureValid: sigOk,
      payload: req.body || {},
      errorMessage: sigOk ? '' : 'Firma de webhook de tarjeta inválida.',
    });
    if (!sigOk) return res.status(401).json({ ok: false, error: 'Firma inválida.' });
    return res.json({ ok: true, status: 'received', provider: cfg.provider });
  });

  /** Fase 2 stub: webhook de dispersiones automáticas Pandablue. */
  app.post('/api/sway/payouts/webhook/pandablue', (req, res) => {
    const cfg = getPayoutConfig();
    const rawBody = (req as Request & { rawBody?: string }).rawBody || JSON.stringify(req.body || {});
    const signature = String(req.header('x-pandablue-signature') || req.header('x-webhook-signature') || '').trim();
    if (!cfg.autoEnabled) {
      logPaymentEvent({
        provider: 'pandablue',
        eventType: 'webhook_payout_disabled',
        status: 'ignored',
        signatureValid: false,
        payload: req.body || {},
        errorMessage: 'PAYOUT_AUTO_ENABLED=0 (Fase 2 Pandablue desactivada).',
      });
      return res.status(503).json({
        ok: false,
        error: 'Los retiros automáticos Pandablue (Fase 2) aún no están activados.',
      });
    }
    const provider = getActivePayoutProvider();
    const sigOk = provider.verifyWebhook(rawBody, signature);
    const parsed = provider.parseWebhook((req.body || {}) as Record<string, unknown>);
    logPaymentEvent({
      paymentId: parsed.withdrawalId ?? null,
      provider: 'pandablue',
      eventType: 'webhook_payout',
      status: parsed.rawStatus || parsed.status,
      signatureValid: sigOk,
      payload: req.body || {},
      errorMessage: sigOk ? '' : 'Firma Pandablue inválida.',
    });
    if (!sigOk) return res.status(401).json({ ok: false, error: 'Firma Pandablue inválida.' });
    return res.json({ ok: true, status: parsed.status, withdrawalId: parsed.withdrawalId || null });
  });

  /**
   * Webhook genérico de pasarela de pagos real (NOWPayments / Wompi / PayU / Stripe):
   * delega a NOWPayments si trae x-nowpayments-sig o payment_status; si no, verifica HMAC-SHA256.
   */
  app.post('/api/sway/payments/:id/report-breb', auth, (req, res) => {
    const me = viewer(req);
    const paymentId = Number(req.params.id);
    const payment = db().prepare('SELECT * FROM payments WHERE id = ? AND user_id = ?').get(paymentId, me.id) as
      | { id: number; provider: string; status: string }
      | undefined;
    if (!payment || payment.provider !== 'breb') return res.status(404).json({ error: 'Pago Bre-B no encontrado.' });
    if (payment.status !== 'pending') return res.status(400).json({ error: 'Este pago ya no está pendiente.' });
    const note = String(req.body?.note || '').trim().slice(0, 240);
    db().prepare(`UPDATE payments SET breb_note = ?, breb_reported_at = datetime('now') WHERE id = ?`).run(note, paymentId);
    return res.json({ ok: true, paymentId, reported: true });
  });

  app.get('/api/sway/admin/breb', auth, superMode, (_req, res) => {
    const rows = db().prepare(
      `SELECT p.id, p.user_id AS userId, COALESCE(pr.alias, '') AS alias, p.tokens_amount AS tokens,
              p.amount_usd AS amountUsd, p.amount_cop AS amountCop, p.provider_ref AS reference,
              COALESCE(p.breb_note, '') AS note, COALESCE(p.breb_reported_at, '') AS reportedAt, p.status
       FROM payments p
       LEFT JOIN profiles pr ON pr.id = p.user_id
       WHERE p.provider = 'breb' AND p.status = 'pending'
       ORDER BY p.id DESC
       LIMIT 80`
    ).all();
    res.json({ payments: rows });
  });

  app.post('/api/sway/admin/breb/:id/approve', auth, superMode, (req, res) => {
    const paymentId = Number(req.params.id);
    const payment = db().prepare(`SELECT id, provider, status FROM payments WHERE id = ?`).get(paymentId) as
      | { id: number; provider: string; status: string }
      | undefined;
    if (!payment || payment.provider !== 'breb') return res.status(404).json({ error: 'Pago Bre-B no encontrado.' });
    const done = fulfillConfirmedPayment(paymentId, 'breb', `breb_${paymentId}`);
    if (!done.ok) return res.status(400).json({ error: done.error || 'No se pudo acreditar el pago.' });
    res.json({ ok: true, paymentId, idempotent: done.idempotent });
  });

  app.post('/api/sway/payments/webhook', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    if (req.header('x-nowpayments-sig') || body.payment_status !== undefined) {
      return handleNowPaymentsWebhook(req, res);
    }

    const rawBody = (req as Request & { rawBody?: string }).rawBody || JSON.stringify(body);
    const signature = String(
      req.header('x-sway-signature') ||
        req.header('x-event-checksum') ||
        req.header('x-webhook-signature') ||
        req.header('stripe-signature') ||
        ''
    ).trim();
    const wompiEvent = Boolean(body.event && body.signature && body.data);
    const payuEvent = body.state_pol !== undefined || body.reference_sale !== undefined;
    const signatureOk = wompiEvent
      ? verifyWompiEvent(body, signature)
      : payuEvent
        ? verifyPayuConfirmation(body)
        : verifyWebhookSignature({ rawBody, signature });

    if (!signatureOk) {
      logPaymentEvent({
        provider: wompiEvent ? 'wompi' : payuEvent ? 'payu' : String(activePaymentProvider()),
        eventType: 'webhook_generic',
        status: 'invalid_signature',
        signatureValid: false,
        payload: body,
        errorMessage: 'Firma de webhook inválida o secreto no configurado.',
      });
      return res.status(401).json({ ok: false, error: 'Firma de webhook inválida o secreto no configurado.' });
    }

    const event = parsePaymentWebhookEvent(body);
    const refMatch = String(event.providerRef || '').match(/^SWAY-(\d+)$/i);
    const payment = (
      event.paymentId
        ? db().prepare('SELECT * FROM payments WHERE id = ?').get(event.paymentId)
        : event.providerRef
          ? db().prepare('SELECT * FROM payments WHERE provider_ref = ? ORDER BY id DESC LIMIT 1').get(event.providerRef)
          : undefined
    ) as PaymentDbRow | undefined
      || (refMatch ? db().prepare('SELECT * FROM payments WHERE id = ?').get(Number(refMatch[1])) as PaymentDbRow | undefined : undefined);

    if (payment && event.status === 'confirmed') {
      const paidCop = gatewayPaidAmountCop(body);
      if (paidCop !== null && Number(payment.amount_cop || 0) > 0 && paidCop !== Math.round(Number(payment.amount_cop))) {
        logPaymentEvent({
          paymentId: payment.id,
          provider: event.provider,
          eventType: 'webhook_generic',
          status: 'amount_mismatch',
          signatureValid: true,
          payload: body,
          errorMessage: 'El monto confirmado no coincide con la recarga.',
        });
        return res.status(400).json({ ok: false, error: 'El monto confirmado no coincide con la recarga.' });
      }
    }

    if (!payment) {
      logPaymentEvent({
        paymentId: event.paymentId ?? null,
        provider: event.provider,
        eventType: 'webhook_generic',
        status: 'not_found',
        signatureValid: true,
        payload: body,
        errorMessage: 'Intención de pago no encontrada.',
      });
      return res.status(404).json({ ok: false, error: 'Intención de pago no encontrada.' });
    }

    logPaymentEvent({
      paymentId: payment.id,
      provider: event.provider,
      eventType: 'webhook_generic',
      status: event.rawStatus || event.status,
      signatureValid: true,
      payload: body,
    });

    if (event.status === 'confirmed') {
      const done = fulfillConfirmedPayment(payment.id, event.provider, event.providerRef || payment.provider_ref);
      if (!done.ok) return res.status(400).json({ ok: false, error: done.error });
      return res.json({ ok: true, status: 'confirmed', idempotent: done.idempotent, paymentId: payment.id });
    }

    if (event.status === 'failed') {
      db().prepare(
        `UPDATE payments SET status = 'failed', provider = ?, provider_ref = COALESCE(NULLIF(?, ''), provider_ref)
         WHERE id = ? AND status = 'pending'`
      ).run(event.provider, event.providerRef || '', payment.id);
      return res.json({ ok: true, status: 'failed', paymentId: payment.id });
    }

    return res.json({ ok: true, status: 'ignored', rawStatus: event.rawStatus, paymentId: payment.id });
  });

  app.post('/api/sway/tokens/buy', auth, async (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res, true);
    let pack: { id: string; label: string; tokens: number; priceUsd: number; unitPrice: string } | undefined;
    const rawTokens = req.body?.tokens;
    if (rawTokens !== undefined && rawTokens !== null && rawTokens !== '') {
      const qty = Number(rawTokens);
      if (!Number.isInteger(qty) || qty < TOKEN_CUSTOM_MIN || qty > TOKEN_CUSTOM_MAX) {
        return res.status(400).json({ error: `Ingresa una cantidad válida de tokens (${TOKEN_CUSTOM_MIN} a ${TOKEN_CUSTOM_MAX}).` });
      }
      const priceUsd = tokenPriceUsd(qty);
      pack = {
        id: `custom_${qty}`,
        label: `${qty} tokens`,
        tokens: qty,
        priceUsd,
        unitPrice: `$${TOKEN_PRICE_USD.toFixed(2)}`,
      };
    } else {
      const rawId = String(req.body?.packId || '');
      const normalizedId = LEGACY_PACK_ALIASES[rawId] || rawId;
      const found = TOKEN_PACKS.find((item) => item.id === normalizedId);
      if (found) pack = { ...found };
    }
    if (!pack) return res.status(400).json({ error: 'Paquete o cantidad de tokens inválida.' });
    const limits = rechargeUsageOf(me.id);
    if (limits.dailyTokens + pack.tokens > DAILY_RECHARGE_LIMIT_TOKENS) {
      return res.status(400).json({
        error: `Superas el límite diario de recarga (${DAILY_RECHARGE_LIMIT_TOKENS.toLocaleString('es-CO')} tokens / $${DAILY_RECHARGE_LIMIT_USD} USD en 24h). Te quedan ${limits.dailyRemaining.toLocaleString('es-CO')} tokens disponibles hoy.`,
      });
    }
    if (limits.weeklyTokens + pack.tokens > WEEKLY_RECHARGE_LIMIT_TOKENS) {
      return res.status(400).json({
        error: `Superas el límite semanal de recarga (${WEEKLY_RECHARGE_LIMIT_TOKENS.toLocaleString('es-CO')} tokens / $${WEEKLY_RECHARGE_LIMIT_USD.toLocaleString('es-CO')} USD en 7 días). Te quedan ${limits.weeklyRemaining.toLocaleString('es-CO')} tokens disponibles esta semana.`,
      });
    }

    const payCurrency = req.body?.payCurrency ? normalizeUsdtCurrency(req.body.payCurrency) : undefined;
    const countryCode = String(req.body?.countryCode || req.header('cf-ipcountry') || '').trim().toUpperCase().slice(0, 4);
    const billingDescriptor = getBillingDescriptor();
    const method = String(req.body?.method || '').trim().toLowerCase();
    const amountCop = usdToCop(pack.priceUsd);

    if (method === 'breb') {
      const brebKey = String(process.env.SWAY_BREB_KEY || '').trim();
      const pendingInfo = db().prepare(
        `INSERT INTO payments (user_id, kind, plan, tokens_amount, amount_usd, amount_cop, provider, status, pay_currency, billing_descriptor, country_code)
         VALUES (?, 'tokens', ?, ?, ?, ?, 'breb', 'pending', 'COP', ?, ?)`
      ).run(me.id, pack.id, pack.tokens, pack.priceUsd, amountCop, billingDescriptor, countryCode);
      const paymentId = Number(pendingInfo.lastInsertRowid);
      const reference = `SWAY-${paymentId}`;
      db().prepare(`UPDATE payments SET provider_ref = ?, pay_amount = ?, pay_currency = 'COP' WHERE id = ?`).run(reference, amountCop, paymentId);
      return res.status(202).json({
        ok: true,
        pending: true,
        status: 'pending',
        paymentId,
        provider: 'breb',
        paymentRef: reference,
        amountCop,
        brebKey,
        pack,
        message: brebKey
          ? 'Paga a la llave Bre-B y reporta el pago. Los tokens se cargan cuando confirmemos que llegó.'
          : 'El pago Bre-B quedó registrado. La llave se mostrará cuando esté configurada. Los tokens se cargan al aprobarlo.',
      });
    }

    // 1. Registrar intención de pago pendiente antes de iniciar con la pasarela.
    const provider = method === 'gateway'
      ? (process.env.SWAY_PAYMENT_PROVIDER === 'payu' ? 'payu' : 'wompi')
      : activePaymentProvider();
    const pendingInfo = db().prepare(
      `INSERT INTO payments (user_id, kind, plan, tokens_amount, amount_usd, amount_cop, provider, status, pay_currency, billing_descriptor, country_code)
       VALUES (?, 'tokens', ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`
    ).run(me.id, pack.id, pack.tokens, pack.priceUsd, amountCop, provider, payCurrency || '', billingDescriptor, countryCode);
    const paymentId = Number(pendingInfo.lastInsertRowid);

    // 2. Iniciar/validar pago antes de acreditar tokens.
    const validation = await initiatePaymentIntent({
      paymentId,
      userId: me.id,
      kind: 'tokens',
      plan: pack.id,
      tokensAmount: pack.tokens,
      amountUsd: pack.priceUsd,
      amountCop,
      payCurrency,
      forceProvider: method === 'gateway' ? (provider === 'payu' ? 'payu' : 'wompi') : undefined,
      paymentToken: typeof req.body?.paymentToken === 'string' ? req.body.paymentToken : undefined,
      simulateFail: req.body?.simulateFail === true,
    });

    logPaymentEvent({
      paymentId,
      provider: validation.provider,
      eventType: 'payment_init',
      status: validation.status,
      signatureValid: true,
      payload: { kind: 'tokens', packId: pack.id, tokens: pack.tokens, amountUsd: pack.priceUsd, payCurrency: validation.payCurrency || payCurrency || '' },
      errorMessage: validation.ok ? '' : validation.reason || '',
    });

    if (!validation.ok) {
      db().prepare("UPDATE payments SET status = 'failed', provider = ?, provider_ref = ? WHERE id = ?").run(
        validation.provider,
        validation.providerRef,
        paymentId
      );
      return res.status(validation.httpStatus || 402).json({
        error: validation.reason || 'El pago no pudo ser validado. No se acreditaron tokens.',
        paymentId,
        status: 'failed',
      });
    }

    // 2b. Pasarela real (NOWPayments / Wompi / PayU / Stripe): queda 'pending' hasta recibir webhook firmado.
    if (validation.status !== 'confirmed') {
      db().prepare(
        `UPDATE payments
         SET status = 'pending', provider = ?, provider_ref = ?, pay_address = ?, pay_amount = ?, pay_currency = ?, expires_at = ?, billing_descriptor = ?
         WHERE id = ?`
      ).run(
        validation.provider,
        validation.providerRef,
        validation.payAddress || '',
        Number(validation.payAmount || 0),
        validation.payCurrency || '',
        validation.expiresAt || '',
        validation.billingDescriptor || billingDescriptor,
        paymentId
      );
      return res.status(validation.httpStatus || 202).json({
        ok: true,
        pending: true,
        status: 'pending',
        paymentId,
        provider: validation.provider,
        paymentRef: validation.providerRef,
        payAddress: validation.payAddress || '',
        payAmount: validation.payAmount ?? pack.priceUsd,
        payCurrency: validation.payCurrency || '',
        networkLabel: validation.networkLabel || '',
        expiresAt: validation.expiresAt || '',
        qrUri: validation.qrUri || '',
        checkoutUrl: validation.checkoutUrl || '',
        amountCop,
        billingDescriptor: validation.billingDescriptor || billingDescriptor,
        pack,
        message: validation.checkoutUrl
          ? 'Abre la pasarela para pagar con tarjeta, PSE, Nequi o Daviplata. Los tokens se cargan cuando el pago quede confirmado.'
          : 'Pago iniciado. Envía el monto exacto y tus tokens se acreditarán automáticamente al confirmarse en red.',
      });
    }

    // 3. Solo desarrollo/staging simulado. En producción con NOWPayments esta rama no se alcanza:
    // la pasarela deja el pago en pending y los tokens se acreditan únicamente con el webhook firmado.
    const done = fulfillConfirmedPayment(paymentId, validation.provider, validation.providerRef);
    if (!done.ok) {
      return res.status(500).json({ error: done.error || 'No se pudo completar la acreditación.' });
    }

    const fresh = rowById(me.id);
    const member = membershipActive(fresh);
    const until = member ? String(fresh?.membership_until || '') : '';
    res.json({
      ok: true,
      paymentId,
      paymentRef: validation.providerRef,
      billingDescriptor: validation.billingDescriptor || billingDescriptor,
      pack,
      wallet: walletOf(me.id),
      memberBadge: memberBadgeOf(fresh),
      membershipActive: member,
      membershipUntil: until,
      membershipPlan: membershipPlanOf(fresh),
      membershipNote: member
        ? `Tu membresía sigue activa hasta el ${new Date(until).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}. Esta compra es solo de tokens.`
        : '',
    });
  });

  /** Impulsar perfil de acompañante por 24 horas (50 tokens por defecto; preparado para precio por ciudad). */
  app.post('/api/sway/boost', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res, true);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden impulsar su perfil.' });
    }
    const cost = boostCostForCity(me.city);
    const outcome = withTx(db(), () => {
      const spent = spendUserTokens(me.id, cost);
      if (!spent.ok) {
        return { ok: false as const, balance: spent.balance };
      }
      const fresh = rowById(me.id);
      const now = Date.now();
      const currentUntil = Date.parse(String(fresh?.boost_until || ''));
      const baseMs = Number.isFinite(currentUntil) && currentUntil > now ? currentUntil : now;
      const nextUntil = new Date(baseMs + BOOST_DURATION_HOURS * 3_600_000).toISOString();
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, note) VALUES (?, 'boost', ?, ?, ?)"
      ).run(me.id, -cost, tokenPriceUsd(cost), `Impulso de perfil (${BOOST_DURATION_HOURS} horas)`);
      logLedger({
        fromUserId: me.id,
        toUserId: null,
        kind: 'boost',
        tokens: cost,
        usdUser: tokenPriceUsd(cost),
        usdCreator: 0,
        note: `Impulso de perfil (${BOOST_DURATION_HOURS} horas)`,
      });
      db().prepare('UPDATE profiles SET boost_until = ? WHERE id = ?').run(nextUntil, me.id);
      return { ok: true as const, boostUntil: nextUntil, wallet: walletOf(me.id) };
    });
    if (!outcome.ok) {
      return res.status(400).json({
        error: `Necesitas ${cost} tokens para impulsar tu perfil (tienes ${outcome.balance}).`,
        needTokens: cost,
        balance: outcome.balance,
      });
    }
    res.json({
      ok: true,
      boostUntil: outcome.boostUntil,
      cost,
      wallet: outcome.wallet,
      profile: publicProfile(rowById(me.id)!, me.id),
    });
  });

  const membershipPlans = () => [membershipPlanMeta('monthly'), membershipPlanMeta('semester')];

  const membershipState = (userId: number) => {
    const row = rowById(userId);
    const history = db().prepare(
      `SELECT id, price_cop AS priceCop, days, starts_at AS startsAt, expires_at AS expiresAt, source, created_at AS at, plan
       FROM membership_purchases WHERE user_id = ? ORDER BY id DESC LIMIT 24`
    ).all(userId) as { id: number; priceCop: number; days: number; startsAt: string; expiresAt: string; source: string; at: string; plan: string }[];
    const active = membershipActive(row);
    return {
      active,
      until: active ? String(row?.membership_until || '') : '',
      plan: membershipPlanOf(row),
      priceCop: MEMBERSHIP_PRICE_COP,
      days: MEMBERSHIP_DAYS,
      giftTokens: 0,
      firstMembershipGiftNotice:
        Number(row?.first_membership_gift_granted || 0) === 1 &&
        Number(row?.first_membership_gift_notice_seen || 0) !== 1 &&
        Boolean(
          db().prepare("SELECT 1 AS ok FROM token_ledger WHERE to_user_id = ? AND kind = 'gift_membership' AND tokens = ? LIMIT 1").get(userId, FIRST_MEMBERSHIP_GIFT_TOKENS)
        ),
      plans: membershipPlans(),
      badge: memberBadgeOf(row),
      tokenBalance: tokenBalanceOf(userId),
      history,
    };
  };

  app.get('/api/sway/membership', auth, (req, res) => {
    res.json(membershipState(viewer(req).id));
  });

  app.post('/api/sway/membership/gift-seen', auth, (req, res) => {
    const me = viewer(req);
    if (Number(me.first_membership_gift_granted || 0) === 1) {
      db().prepare('UPDATE profiles SET first_membership_gift_notice_seen = 1 WHERE id = ?').run(me.id);
    }
    res.json({ ok: true });
  });

  /** Compra de membresía. La primera compra del plan mensual regala 5 tokens, una sola vez. */
  app.post('/api/sway/membership/buy', auth, async (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res, true);
    if (parseProfileKind(me.profile_kind) !== 'cliente') {
      return res.status(403).json({ error: 'La membresía Caballero es exclusiva para cuentas de usuario.' });
    }
    const requested = parseMembershipPlan(req.body?.plan);
    const plan: MembershipPlan = requested || 'semester';
    const meta = getMembershipConfig(plan);
    const payCurrency = req.body?.payCurrency ? normalizeUsdtCurrency(req.body.payCurrency) : undefined;
    const countryCode = String(req.body?.countryCode || req.header('cf-ipcountry') || '').trim().toUpperCase().slice(0, 4);
    const billingDescriptor = getBillingDescriptor();

    // 1. Registrar intención de pago pendiente antes de validar.
    const provider = activePaymentProvider();
    const pendingInfo = db().prepare(
      `INSERT INTO payments (user_id, kind, plan, tokens_amount, amount_usd, amount_cop, provider, status, pay_currency, billing_descriptor, country_code)
       VALUES (?, 'membership', ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`
    ).run(me.id, plan, meta.giftTokens, meta.priceUsd, meta.priceCop, provider, payCurrency || '', billingDescriptor, countryCode);
    const paymentId = Number(pendingInfo.lastInsertRowid);

    // 2. Validar/iniciar pago antes de activar membresía o acreditar regalo.
    const validation = await initiatePaymentIntent({
      paymentId,
      userId: me.id,
      kind: 'membership',
      plan,
      tokensAmount: meta.giftTokens,
      amountUsd: meta.priceUsd,
      amountCop: meta.priceCop,
      payCurrency,
      paymentToken: typeof req.body?.paymentToken === 'string' ? req.body.paymentToken : undefined,
      simulateFail: req.body?.simulateFail === true,
    });

    logPaymentEvent({
      paymentId,
      provider: validation.provider,
      eventType: 'membership_init',
      status: validation.status,
      signatureValid: true,
      payload: { kind: 'membership', plan, amountUsd: meta.priceUsd, amountCop: meta.priceCop, giftTokens: meta.giftTokens },
      errorMessage: validation.ok ? '' : validation.reason || '',
    });

    if (!validation.ok) {
      db().prepare("UPDATE payments SET status = 'failed', provider = ?, provider_ref = ? WHERE id = ?").run(
        validation.provider,
        validation.providerRef,
        paymentId
      );
      return res.status(validation.httpStatus || 402).json({
        error: validation.reason || 'El pago no pudo ser validado. No se activó la membresía.',
        paymentId,
        status: 'failed',
      });
    }

    // 2b. Pasarela real: queda 'pending' hasta recibir confirmación firmada en webhook.
    if (validation.status !== 'confirmed') {
      db().prepare(
        `UPDATE payments
         SET status = 'pending', provider = ?, provider_ref = ?, pay_address = ?, pay_amount = ?, pay_currency = ?, expires_at = ?, billing_descriptor = ?
         WHERE id = ?`
      ).run(
        validation.provider,
        validation.providerRef,
        validation.payAddress || '',
        Number(validation.payAmount || 0),
        validation.payCurrency || '',
        validation.expiresAt || '',
        validation.billingDescriptor || billingDescriptor,
        paymentId
      );
      return res.status(validation.httpStatus || 202).json({
        ok: true,
        pending: true,
        status: 'pending',
        paymentId,
        provider: validation.provider,
        paymentRef: validation.providerRef,
        payAddress: validation.payAddress || '',
        payAmount: validation.payAmount ?? meta.priceUsd,
        payCurrency: validation.payCurrency || '',
        networkLabel: validation.networkLabel || '',
        expiresAt: validation.expiresAt || '',
        qrUri: validation.qrUri || '',
        billingDescriptor: validation.billingDescriptor || billingDescriptor,
        ...membershipState(me.id),
        message: 'Pago iniciado. Tu membresía se activará automáticamente cuando la pasarela confirme el pago.',
      });
    }

    // 3. Pago confirmado (dev / staging): activar membresía y acreditar tokens de regalo atómicamente.
    const done = fulfillConfirmedPayment(paymentId, validation.provider, validation.providerRef);
    if (!done.ok) {
      return res.status(500).json({ error: done.error || 'No se pudo activar la membresía.' });
    }

    const untilLabel = done.until
      ? new Date(done.until).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
      : '';
    res.json({
      ok: true,
      paymentId,
      paymentRef: validation.providerRef,
      billingDescriptor: validation.billingDescriptor || billingDescriptor,
      ...membershipState(me.id),
      firstMembershipGift: Boolean(done.firstMembershipGift),
      message: done.firstMembershipGift
        ? '¡Ganaste 5 tokens!'
        : `Membresía de ${meta.label} activa hasta el ${untilLabel}.`,
    });
  });

  type EducationRow = { id: number; area: string; title: string; summary: string; url: string; body: string; sort: number; created_at: string };
  const educationCard = (row: EducationRow) => ({
    id: row.id,
    area: parseEducationArea(row.area) || 'seguridad',
    title: row.title,
    summary: row.summary,
    url: row.url,
    body: row.body,
    at: row.created_at,
  });

  /** Educación: solo creadoras (y el super usuario). */
  app.get('/api/sway/education', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante' && !me.is_super) {
      return res.status(403).json({ error: 'Educación es una sección para creadoras.' });
    }
    const rows = db().prepare(
      'SELECT id, area, title, summary, url, body, sort, created_at FROM education_posts WHERE active = 1 ORDER BY sort, id'
    ).all() as EducationRow[];
    res.json({ posts: rows.map(educationCard) });
  });

  /** Super: publicar un post educativo nuevo (link externo y/o contenido interno). */
  app.post('/api/sway/education', auth, superMode, (req, res) => {
    const area = parseEducationArea(req.body?.area);
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const summary = String(req.body?.summary || '').trim().slice(0, 280);
    const url = String(req.body?.url || '').trim().slice(0, 500);
    const body = String(req.body?.body || '').trim().slice(0, 8000);
    if (!area) return res.status(400).json({ error: 'Elige un área.' });
    if (title.length < 3) return res.status(400).json({ error: 'Escribe un título.' });
    if (url && !/^https:\/\//i.test(url)) return res.status(400).json({ error: 'El enlace debe empezar con https://' });
    if (!url && !body) return res.status(400).json({ error: 'Agrega un enlace o el contenido de la guía.' });
    const sort = (db().prepare('SELECT COALESCE(MAX(sort), 0) + 1 AS n FROM education_posts').get() as { n: number }).n;
    const info = db().prepare(
      'INSERT INTO education_posts (area, title, summary, url, body, sort) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(area, title, summary, url, body, sort);
    const row = db().prepare('SELECT id, area, title, summary, url, body, sort, created_at FROM education_posts WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as EducationRow;
    res.json({ post: educationCard(row) });
  });

  /** Super: ocultar un post educativo (queda en la base, inactivo). */
  app.delete('/api/sway/education/:id', auth, superMode, (req, res) => {
    db().prepare('UPDATE education_posts SET active = 0 WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/sway/account/fan-price', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden configurar el precio de Club de fans.' });
    }
    const price = Math.round(Number(req.body?.price));
    if (!Number.isFinite(price) || price < FAN_CLUB_MIN_TOKENS || price > FAN_CLUB_MAX_TOKENS) {
      return res.status(400).json({ error: `El precio debe estar entre ${FAN_CLUB_MIN_TOKENS} y ${FAN_CLUB_MAX_TOKENS} tokens.` });
    }
    const bioProvided = typeof req.body?.bio === 'string';
    const bio = bioProvided ? String(req.body.bio).trim().slice(0, 140) : String(me.fan_club_bio || '').trim();
    db().prepare('UPDATE profiles SET fan_club_price = ?, fan_club_bio = ? WHERE id = ?').run(price, bio, me.id);
    const updated = rowById(me.id)!;
    res.json({ ok: true, fanClubPrice: fanClubPriceOf(updated), fanClubBio: bio, profile: publicProfile(updated, me.id) });
  });

  app.post('/api/sway/tokens/tip/:id', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res, true);
    const creator = rowById(Number(req.params.id));
    if (!creator || creator.suspended) return res.status(404).json({ error: 'Perfil no encontrado.' });
    if (creator.id === me.id) return res.status(400).json({ error: 'No puedes enviarte tokens a ti mismo.' });
    if (creator.tips_enabled === 0) return res.status(400).json({ error: 'Este perfil no tiene propinas activas.' });
    if (isBlockedEitherWay(me.id, creator.id)) return res.status(403).json({ error: 'No puedes enviar tokens a este perfil.' });
    const tokens = Math.round(Number(req.body?.tokens));
    if (!Number.isFinite(tokens) || tokens < 5 || tokens > 5000) {
      return res.status(400).json({ error: 'Envía entre 5 y 5000 tokens.' });
    }
    const message = String(req.body?.message || '').trim().slice(0, 140);
    const outcome = withTx(db(), () => {
      const spent = spendUserTokens(me.id, tokens);
      if (!spent.ok) return { ok: false as const, balance: spent.balance };
      ensureWallet(creator.id);
      db().prepare("UPDATE token_wallets SET earned_tokens = earned_tokens + ?, updated_at = datetime('now') WHERE user_id = ?").run(tokens, creator.id);
      const spendNote = message ? `Propina a ${creator.alias}: ${message}` : `Propina a ${creator.alias}`;
      const earnNote = message ? `Propina de ${me.alias}: ${message}` : `Propina de ${me.alias}`;
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, peer_id, note) VALUES (?, 'tip_spend', ?, ?, ?, ?)"
      ).run(me.id, -tokens, tokenPriceUsd(tokens), creator.id, spendNote);
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, peer_id, note) VALUES (?, 'tip_earn', ?, ?, ?, ?)"
      ).run(creator.id, tokens, Number((tokens * CREATOR_USD_PER_TOKEN).toFixed(2)), me.id, earnNote);
      logLedger({
        fromUserId: me.id,
        toUserId: creator.id,
        kind: 'tip',
        tokens,
        usdUser: tokenPriceUsd(tokens),
        usdCreator: Number((tokens * CREATOR_USD_PER_TOKEN).toFixed(2)),
        note: message ? `Propina: ${message}` : `Propina a ${creator.alias}`,
        availableAt: holdAvailableIso(),
      });
      return { ok: true as const, wallet: walletOf(me.id) };
    });
    if (!outcome.ok) {
      return res.status(402).json({
        error: `No tienes saldo suficiente. Necesitas ${tokens} tokens.`,
        needTokens: tokens,
        balance: outcome.balance,
      });
    }
    res.json({ ok: true, tokens, wallet: outcome.wallet });
  });

  app.post('/api/sway/account/fan-club', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden activar Club de fans.' });
    }
    const enabled = Boolean(req.body?.enabled);
    db().prepare('UPDATE profiles SET fan_club_enabled = ? WHERE id = ?').run(enabled ? 1 : 0, me.id);
    const updated = rowById(me.id)!;
    res.json({ ok: true, fanClubEnabled: fanClubEnabledOf(updated), profile: publicProfile(updated, me.id) });
  });

  app.post('/api/sway/account/content-sale', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden vender contenido exclusivo.' });
    }
    const enabled = Boolean(req.body?.enabled);
    db().prepare('UPDATE profiles SET content_sale_enabled = ?, content_offer = ? WHERE id = ?').run(
      enabled ? 1 : 0,
      enabled ? 'si' : 'no',
      me.id
    );
    const updated = rowById(me.id)!;
    res.json({ ok: true, contentSaleEnabled: enabled, profile: publicProfile(updated, me.id) });
  });

  app.post('/api/sway/account/tips', auth, (req, res) => {
    const me = viewer(req);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden configurar propinas.' });
    }
    const enabled = Boolean(req.body?.enabled);
    db().prepare('UPDATE profiles SET tips_enabled = ? WHERE id = ?').run(enabled ? 1 : 0, me.id);
    const updated = rowById(me.id)!;
    res.json({ ok: true, tipsEnabled: enabled, profile: publicProfile(updated, me.id) });
  });

  app.post('/api/sway/fan/:id/subscribe', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res, true);
    const creator = rowById(Number(req.params.id));
    if (!creator || creator.suspended) return res.status(404).json({ error: 'Perfil no encontrado.' });
    if (creator.id === me.id) return res.status(400).json({ error: 'No puedes suscribirte a tu propio perfil.' });
    if (isBlockedEitherWay(me.id, creator.id)) return res.status(403).json({ error: 'Este perfil no está disponible.' });
    if (!fanClubEnabledOf(creator)) return res.status(400).json({ error: 'Este perfil no tiene Club de fans activo.' });
    const listPrice = fanClubPriceOf(creator);
    const price = memberPrice(listPrice, membershipActive(me));
    const outcome = withTx(db(), () => {
      const spent = spendUserTokens(me.id, price);
      if (!spent.ok) return { ok: false as const, balance: spent.balance };
      ensureWallet(creator.id);
      const current = activeFanMembership(me.id, creator.id);
      const baseMs = current.active && current.expiresAt ? Math.max(Date.now(), Date.parse(current.expiresAt)) : Date.now();
      const expiresAt = new Date(baseMs + FAN_CLUB_DAYS * 24 * 60 * 60 * 1000).toISOString();
      db().prepare("UPDATE token_wallets SET earned_tokens = earned_tokens + ?, updated_at = datetime('now') WHERE user_id = ?").run(listPrice, creator.id);
      db().prepare(
        `INSERT INTO fan_memberships (fan_id, creator_id, expires_at, updated_at)
         VALUES (?, ?, ?, datetime('now'))
         ON CONFLICT(fan_id, creator_id) DO UPDATE SET expires_at = excluded.expires_at, updated_at = datetime('now')`
      ).run(me.id, creator.id, expiresAt);
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, peer_id, note) VALUES (?, 'fan_spend', ?, ?, ?, ?)"
      ).run(me.id, -price, tokenPriceUsd(price), creator.id, `Club de fans de ${creator.alias} (30 días)`);
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, peer_id, note) VALUES (?, 'fan_earn', ?, ?, ?, ?)"
      ).run(creator.id, listPrice, Number((listPrice * CREATOR_USD_PER_TOKEN).toFixed(2)), me.id, `Nuevo fan: ${me.alias} (30 días)`);
      logLedger({
        fromUserId: me.id,
        toUserId: creator.id,
        kind: 'fan_club',
        tokens: listPrice,
        usdUser: tokenPriceUsd(price),
        usdCreator: Number((listPrice * CREATOR_USD_PER_TOKEN).toFixed(2)),
        note: `Club de fans de ${creator.alias} (30 días)`,
        availableAt: holdAvailableIso(),
      });
      return { ok: true as const, expiresAt, wallet: walletOf(me.id) };
    });
    if (!outcome.ok) {
      return res.status(402).json({
        error: `Necesitas ${price} tokens para unirte al Club de fans.`,
        needTokens: price,
        balance: outcome.balance,
      });
    }
    res.json({
      ok: true,
      expiresAt: outcome.expiresAt,
      wallet: outcome.wallet,
      profile: publicProfile(creator, me.id),
    });
  });

  const createWithdrawalHandler = (req: Request, res: Response) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res, true);
    if (parseProfileKind(me.profile_kind) !== 'acompanante') {
      return res.status(403).json({ error: 'Solo las acompañantes pueden solicitar retiros.' });
    }
    if (!me.verified_app) {
      return res.status(403).json({ error: 'Debes verificar tu cuenta para poder retirar dinero' });
    }
    const method = String(req.body?.method || me.payout_method || '').trim();
    const account = String(req.body?.account || me.payout_account || '').trim().slice(0, 120);
    if (method && account.length >= 4) {
      db().prepare('UPDATE profiles SET payout_method = ?, payout_account = ? WHERE id = ?').run(method, account, me.id);
    }
    const rawTokens = req.body?.tokens;
    const now = new Date();
    const outcome = withTx(db(), () => {
      const w = walletOf(me.id, now);
      const cutoff = getCurrentCutoffWindow(now, w.availableTokens);
      if (!cutoff.isCutoffToday) {
        if (w.availableTokens < MIN_WITHDRAWAL_TOKENS) {
          return {
            ok: false as const,
            error: `Hoy no es fecha de corte (próximo corte: ${cutoff.nextCutoff.label}) y necesitas al menos $${MIN_WITHDRAWAL_USD} USD (${MIN_WITHDRAWAL_TOKENS} tokens) para solicitar tu pago.`,
          };
        }
        return {
          ok: false as const,
          error: `Hoy no es fecha de corte. Los cortes son el día 14 y el último día de cada mes. Podrás solicitar tu pago el ${cutoff.nextCutoff.label}.`,
        };
      }
      // Regla sin retiros diarios duplicados en el mismo ciclo de corte.
      const existingInCycle = db().prepare(
        `SELECT id, status FROM token_withdrawals
         WHERE creator_id = ? AND status IN ('pending', 'approved')
           AND date(created_at) >= ?
         LIMIT 1`
      ).get(me.id, cutoff.periodStart.iso) as { id: number; status: string } | undefined;
      if (existingInCycle) {
        return {
          ok: false as const,
          error: `Ya tienes una solicitud de retiro #${existingInCycle.id} (${existingInCycle.status === 'approved' ? 'aprobada' : 'pendiente'}) en este corte. Los retiros se procesan por corte (14 y último día del mes), sin retiros diarios.`,
        };
      }
      const payoutMethod = method || String(me.payout_method || '');
      const payoutAccount = account || String(me.payout_account || '');
      const destCheck = getActivePayoutProvider().validateDestination({ method: payoutMethod, account: payoutAccount });
      if (!destCheck.ok) {
        return { ok: false as const, error: destCheck.error || 'Configura primero tu método y cuenta de pago.' };
      }
      const requestedTokens =
        rawTokens !== undefined && rawTokens !== null && rawTokens !== ''
          ? Math.round(Number(rawTokens))
          : w.availableTokens;
      if (!Number.isFinite(requestedTokens) || requestedTokens < MIN_WITHDRAWAL_TOKENS) {
        return {
          ok: false as const,
          error: `Necesitas al menos $${MIN_WITHDRAWAL_USD} USD (${MIN_WITHDRAWAL_TOKENS} tokens) para solicitar tu pago.`,
        };
      }
      if (requestedTokens > w.availableTokens) {
        return {
          ok: false as const,
          error: `Saldo disponible insuficiente para solicitar pago (${w.availableTokens} tokens · $${w.availableUsd.toFixed(2)} USD disponibles). Los tokens de regalo no son retirables.`,
        };
      }
      const usdAmount = Number((requestedTokens * CREATOR_USD_PER_TOKEN).toFixed(2));
      const inserted = db().prepare(
        `INSERT INTO token_withdrawals (creator_id, tokens, usd_amount, status, method, account, note)
         VALUES (?, ?, ?, 'pending', ?, ?, '')`
      ).run(me.id, requestedTokens, usdAmount, method || String(me.payout_method || ''), account || String(me.payout_account || ''));
      db().prepare('INSERT INTO payout_requests (creator_id, tokens, usd_amount, status) VALUES (?, ?, ?, ?)').run(
        me.id,
        requestedTokens,
        usdAmount,
        'pending'
      );
      db().prepare("UPDATE token_wallets SET earned_tokens = MAX(0, earned_tokens - ?), updated_at = datetime('now') WHERE user_id = ?").run(
        requestedTokens,
        me.id
      );
      db().prepare(
        "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, note) VALUES (?, 'payout', ?, ?, ?)"
      ).run(me.id, -requestedTokens, usdAmount, `Solicitud de pago (${requestedTokens} tokens · $${usdAmount.toFixed(2)} USD)`);
      logLedger({
        fromUserId: me.id,
        toUserId: null,
        kind: 'withdrawal_request',
        tokens: requestedTokens,
        usdUser: 0,
        usdCreator: usdAmount,
        note: `Solicitud de pago (${requestedTokens} tokens · $${usdAmount.toFixed(2)} USD · ${PAYOUT_ETA_LABEL})`,
      });
      const withdrawal = db().prepare(
        `SELECT id, creator_id AS creatorId, tokens, usd_amount AS usdAmount, status, method, account, note, reviewed_at AS reviewedAt, created_at AS createdAt
         FROM token_withdrawals WHERE id = ?`
      ).get(Number(inserted.lastInsertRowid));
      return { ok: true as const, withdrawal, wallet: walletOf(me.id, now) };
    });
    if (!outcome.ok) {
      return res.status(400).json({ error: outcome.error });
    }
    logSecurityEvent(me.id, 'payout_request', req);
    res.json({
      ok: true,
      withdrawal: outcome.withdrawal,
      wallet: outcome.wallet,
      message: `Solicitud de pago en proceso. El dinero llega a tu cuenta en ${PAYOUT_ETA_LABEL}.`,
    });
  };

  app.post('/api/sway/withdrawals', auth, createWithdrawalHandler);
  app.post('/api/sway/payout/request', auth, createWithdrawalHandler);

  /** Trazabilidad completa: historial de movimientos de tokens para usuario o acompañante. */
  app.get('/api/sway/tokens/history', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return res.json({ history: [] });
    const rows = db().prepare(
      `SELECT id, from_user_id AS "fromUserId", to_user_id AS "toUserId", kind, tokens,
              user_tokens AS "userTokens", usd_user AS "usdUser", usd_creator AS "usdCreator",
              usd_platform AS "usdPlatform", note, available_at AS "availableAt", created_at AS "createdAt"
       FROM token_ledger
       WHERE from_user_id = ? OR to_user_id = ?
       ORDER BY id DESC LIMIT 80`
    ).all(me.id, me.id) as {
      id: number;
      fromUserId: number | null;
      toUserId: number | null;
      kind: string;
      tokens: number;
      userTokens: number;
      usdUser: number;
      usdCreator: number;
      usdPlatform: number;
      note: string;
      availableAt: string;
      createdAt: string;
    }[];
    const nowMs = Date.now();
    const aliasCache = new Map<number, string>();
    const aliasOf = (uid: number | null) => {
      if (!uid) return '';
      if (aliasCache.has(uid)) return aliasCache.get(uid)!;
      const r = rowById(uid);
      const name = r?.alias || '';
      aliasCache.set(uid, name);
      return name;
    };
    const history = rows.map((row) => {
      const viewerId = Number(me.id);
      const fromId = row.fromUserId == null ? null : Number(row.fromUserId);
      const toId = row.toUserId == null ? null : Number(row.toUserId);
      const isIncoming = toId === viewerId && fromId !== viewerId;
      const peerId = isIncoming ? fromId : toId;
      const availMs = Date.parse(String(row.availableAt || ''));
      const inHold = isIncoming && Number.isFinite(availMs) && availMs > nowMs;
      const label = TOKEN_LEDGER_LABELS[row.kind as TokenLedgerKind] || row.kind;
      const effectiveTokens = isIncoming ? row.tokens : (row.userTokens > 0 ? row.userTokens : row.tokens);
      return {
        id: row.id,
        kind: row.kind,
        label,
        tokens: effectiveTokens,
        direction: isIncoming ? ('in' as const) : ('out' as const),
        usdUser: row.usdUser,
        usdCreator: row.usdCreator,
        usdPlatform: row.usdPlatform,
        peerId,
        peerAlias: aliasOf(peerId),
        note: row.note,
        availableAt: row.availableAt,
        inHold,
        createdAt: row.createdAt,
      };
    });
    res.json({ history });
  });

  /** Panel Super / Admin App: lista de pagos registrados cruzados con tokens/membresías y totales. */
  app.get('/api/sway/admin/payments', auth, (req, res) => {
    const me = viewer(req);
    if (!me.is_super) return res.status(403).json({ error: 'Solo el super usuario puede ver los pagos.' });
    const rawStatus = String(req.query.status || '').trim().toLowerCase();
    const statusFilter = rawStatus === 'pending' || rawStatus === 'confirmed' || rawStatus === 'failed' ? rawStatus : '';
    const limit = Math.max(1, Math.min(200, Math.round(Number(req.query.limit) || 100)));
    const baseQuery = `SELECT pay.id, pay.user_id AS userId, p.alias AS userAlias, p.profile_kind AS profileKind,
              pay.kind, pay.plan, pay.tokens_amount AS tokensAmount, pay.amount_usd AS amountUsd,
              pay.amount_cop AS amountCop, pay.provider, pay.provider_ref AS providerRef,
              pay.status, pay.fulfilled_at AS fulfilledAt, pay.ledger_id AS ledgerId,
              pay.created_at AS createdAt, pay.confirmed_at AS confirmedAt,
              tl.kind AS ledgerKind, tl.tokens AS ledgerTokens
       FROM payments pay
       JOIN profiles p ON p.id = pay.user_id
       LEFT JOIN token_ledger tl ON tl.id = pay.ledger_id`;
    const payments = statusFilter
      ? db().prepare(`${baseQuery} WHERE pay.status = ? ORDER BY pay.id DESC LIMIT ?`).all(statusFilter, limit)
      : db().prepare(`${baseQuery} ORDER BY pay.id DESC LIMIT ?`).all(limit);
    const stats = db().prepare(
      `SELECT COUNT(*) AS totalCount,
              SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmedCount,
              SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failedCount,
              SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingCount,
              COALESCE(SUM(CASE WHEN status = 'confirmed' THEN amount_usd ELSE 0 END), 0) AS totalUsd,
              COALESCE(SUM(CASE WHEN status = 'confirmed' THEN amount_cop ELSE 0 END), 0) AS totalCop,
              COALESCE(SUM(CASE WHEN status = 'confirmed' THEN tokens_amount ELSE 0 END), 0) AS totalTokensDelivered
       FROM payments`
    ).get() as {
      totalCount: number;
      confirmedCount: number | null;
      failedCount: number | null;
      pendingCount: number | null;
      totalUsd: number;
      totalCop: number;
      totalTokensDelivered: number;
    };
    res.json({
      summary: {
        totalCount: Number(stats?.totalCount) || 0,
        confirmedCount: Number(stats?.confirmedCount) || 0,
        failedCount: Number(stats?.failedCount) || 0,
        pendingCount: Number(stats?.pendingCount) || 0,
        totalUsd: Number((Number(stats?.totalUsd) || 0).toFixed(2)),
        totalCop: Math.round(Number(stats?.totalCop) || 0),
        totalTokensDelivered: Math.round(Number(stats?.totalTokensDelivered) || 0),
      },
      payments,
    });
  });

  /** Panel Super / Admin App: trazabilidad completa de movimientos de tokens (token_ledger). */
  app.get('/api/sway/admin/ledger', auth, (req, res) => {
    const me = viewer(req);
    if (!me.is_super) return res.status(403).json({ error: 'Solo el super usuario puede ver el ledger.' });
    const allowedKinds = new Set<string>(Object.keys(TOKEN_LEDGER_LABELS));
    const rawKind = String(req.query.kind || '').trim().toLowerCase();
    const kindFilter = allowedKinds.has(rawKind) ? rawKind : '';
    const limit = Math.max(1, Math.min(500, Math.round(Number(req.query.limit) || 120)));
    const baseQuery = `SELECT l.id, l.from_user_id AS fromUserId, pf.alias AS fromAlias,
              l.to_user_id AS toUserId, pt.alias AS toAlias,
              l.kind, l.tokens, l.user_tokens AS userTokens, l.usd_user AS usdUser,
              l.usd_creator AS usdCreator, l.usd_platform AS usdPlatform,
              l.note, l.available_at AS availableAt, l.created_at AS createdAt
       FROM token_ledger l
       LEFT JOIN profiles pf ON pf.id = l.from_user_id
       LEFT JOIN profiles pt ON pt.id = l.to_user_id`;
    const rows = (kindFilter
      ? db().prepare(`${baseQuery} WHERE l.kind = ? ORDER BY l.id DESC LIMIT ?`).all(kindFilter, limit)
      : db().prepare(`${baseQuery} ORDER BY l.id DESC LIMIT ?`).all(limit)) as Array<{
      id: number;
      fromUserId: number | null;
      fromAlias: string | null;
      toUserId: number | null;
      toAlias: string | null;
      kind: string;
      tokens: number;
      usdUser: number;
      usdCreator: number;
      note: string;
      availableAt: string;
      createdAt: string;
    }>;
    res.json({
      entries: rows.map((r) => ({
        ...r,
        label: TOKEN_LEDGER_LABELS[r.kind as TokenLedgerKind] || r.kind,
      })),
    });
  });

  /** Panel Super: reporte de economía de tokens, resumen de pagos recibidos y lista de retiros. */
  app.get('/api/sway/admin/tokens-report', auth, (req, res) => {
    const me = viewer(req);
    if (!me.is_super) return res.status(403).json({ error: 'Solo el super usuario puede ver este reporte.' });
    const nowIso = new Date().toISOString();
    const spendableRow = db().prepare('SELECT COALESCE(SUM(balance), 0) AS n FROM token_wallets').get() as { n: number };
    const giftRow = db().prepare('SELECT COALESCE(SUM(gift_tokens), 0) AS n FROM profiles').get() as { n: number };
    const earnedRow = db().prepare('SELECT COALESCE(SUM(earned_tokens), 0) AS n FROM token_wallets').get() as { n: number };
    const holdRow = db().prepare(
      `SELECT COALESCE(SUM(tokens), 0) AS n FROM token_ledger
       WHERE kind IN ('tip', 'fan_club', 'unlock') AND available_at != '' AND available_at > ?`
    ).get(nowIso) as { n: number };
    const rechargedRow = db().prepare(
      "SELECT COALESCE(SUM(usd_user), 0) AS usd FROM token_ledger WHERE kind = 'recharge'"
    ).get() as { usd: number };
    const creatorAccruedRow = db().prepare(
      "SELECT COALESCE(SUM(usd_creator), 0) AS usd FROM token_ledger WHERE kind IN ('tip', 'fan_club', 'unlock')"
    ).get() as { usd: number };
    const paymentsRow = db().prepare(
      `SELECT SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmedCount,
              SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failedCount,
              COALESCE(SUM(CASE WHEN status = 'confirmed' THEN amount_usd ELSE 0 END), 0) AS totalUsd,
              COALESCE(SUM(CASE WHEN status = 'confirmed' THEN amount_cop ELSE 0 END), 0) AS totalCop
       FROM payments`
    ).get() as { confirmedCount: number | null; failedCount: number | null; totalUsd: number; totalCop: number };
    const totalSpendableTokens = Math.max(0, Number(spendableRow?.n) || 0);
    const totalGiftTokens = Math.max(0, Number(giftRow?.n) || 0);
    const totalCompanionEarnedTokens = Math.max(0, Number(earnedRow?.n) || 0);
    const totalInHoldTokens = Math.min(totalCompanionEarnedTokens, Math.max(0, Number(holdRow?.n) || 0));
    const totalRechargedUsd = Number((Number(rechargedRow?.usd) || 0).toFixed(2));
    const totalCreatorOwedUsd = Number((totalCompanionEarnedTokens * CREATOR_USD_PER_TOKEN).toFixed(2));
    const platformMarginUsd = Number(Math.max(0, totalRechargedUsd - (Number(creatorAccruedRow?.usd) || 0)).toFixed(2));
    const withdrawals = db().prepare(
      `SELECT w.id, w.creator_id AS creatorId, p.alias AS creatorAlias, p.city AS creatorCity,
              w.tokens, w.usd_amount AS usdAmount, w.status, w.method, w.account, w.note,
              w.reviewed_at AS reviewedAt, w.created_at AS createdAt
       FROM token_withdrawals w
       JOIN profiles p ON p.id = w.creator_id
       ORDER BY CASE w.status WHEN 'pending' THEN 0 ELSE 1 END, w.id DESC
       LIMIT 60`
    ).all();
    res.json({
      summary: {
        totalSpendableTokens,
        totalGiftTokens,
        totalCompanionEarnedTokens,
        totalInHoldTokens,
        totalRechargedUsd,
        totalCreatorOwedUsd,
        platformMarginUsd,
      },
      payments: {
        confirmedCount: Number(paymentsRow?.confirmedCount) || 0,
        failedCount: Number(paymentsRow?.failedCount) || 0,
        totalUsd: Number((Number(paymentsRow?.totalUsd) || 0).toFixed(2)),
        totalCop: Math.round(Number(paymentsRow?.totalCop) || 0),
      },
      withdrawals,
    });
  });

  /** Panel Super: aprobar, marcar pagado o rechazar un retiro (devuelve tokens al saldo si se rechaza). */
  app.post('/api/sway/admin/withdrawals/:id', auth, (req, res) => {
    const me = viewer(req);
    if (!me.is_super) return res.status(403).json({ error: 'Solo el super usuario puede revisar retiros.' });
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de retiro inválido.' });
    }
    const status = String(req.body?.status || '').trim().toLowerCase();
    const note = String(req.body?.note || '').trim().slice(0, 200);
    if (status !== 'approved' && status !== 'paid' && status !== 'rejected') {
      return res.status(400).json({ error: 'Estado inválido (usa approved, paid o rejected).' });
    }
    const outcome = withTx(db(), () => {
      const row = db().prepare('SELECT * FROM token_withdrawals WHERE id = ?').get(id) as {
        id: number;
        creator_id: number;
        tokens: number;
        usd_amount: number;
        status: string;
      } | undefined;
      if (!row) return { ok: false as const, code: 404, error: 'Solicitud de retiro no encontrada.' };
      if (row.status === 'paid' || row.status === 'rejected') {
        return { ok: false as const, code: 400, error: 'Esta solicitud ya fue finalizada.' };
      }
      if (row.status === 'approved' && status === 'approved') {
        return { ok: false as const, code: 400, error: 'Esta solicitud ya está aprobada.' };
      }
      db().prepare("UPDATE token_withdrawals SET status = ?, note = ?, reviewed_at = datetime('now') WHERE id = ?").run(
        status,
        note,
        id
      );
      if (status === 'approved') {
        createUserNotification(
          row.creator_id,
          'withdrawal_approved',
          `Retiro #${row.id} aprobado ($${Number(row.usd_amount).toFixed(2)} USD)`,
          `Tu retiro fue aprobado y está en cola de dispersión. Llega en ${PAYOUT_ETA_LABEL}.`,
          { withdrawalId: row.id, usdAmount: row.usd_amount }
        );
      } else if (status === 'paid') {
        logLedger({
          fromUserId: null,
          toUserId: row.creator_id,
          kind: 'withdrawal_paid',
          tokens: row.tokens,
          usdUser: 0,
          usdCreator: row.usd_amount,
          note: note || `Retiro #${row.id} pagado ($${Number(row.usd_amount).toFixed(2)} USD)`,
        });
        createUserNotification(
          row.creator_id,
          'withdrawal_paid',
          `Retiro #${row.id} pagado ($${Number(row.usd_amount).toFixed(2)} USD)`,
          note || 'Tu pago fue dispersado correctamente a tu cuenta configurada.',
          { withdrawalId: row.id, usdAmount: row.usd_amount }
        );
      } else {
        ensureWallet(row.creator_id);
        db().prepare("UPDATE token_wallets SET earned_tokens = earned_tokens + ?, updated_at = datetime('now') WHERE user_id = ?").run(
          row.tokens,
          row.creator_id
        );
        db().prepare(
          "INSERT INTO token_transactions (user_id, kind, tokens, usd_amount, note) VALUES (?, 'payout_refund', ?, ?, ?)"
        ).run(row.creator_id, row.tokens, row.usd_amount, note || `Retiro #${row.id} rechazado · saldo devuelto`);
        logLedger({
          fromUserId: null,
          toUserId: row.creator_id,
          kind: 'withdrawal_rejected',
          tokens: row.tokens,
          usdUser: 0,
          usdCreator: row.usd_amount,
          note: note || `Retiro #${row.id} rechazado · tokens devueltos al saldo`,
        });
        createUserNotification(
          row.creator_id,
          'withdrawal_rejected',
          `Retiro #${row.id} rechazado · saldo devuelto`,
          note || `Se devolvieron ${row.tokens} tokens ($${Number(row.usd_amount).toFixed(2)} USD) a tu saldo disponible.`,
          { withdrawalId: row.id, tokens: row.tokens }
        );
      }
      const updated = db().prepare(
        `SELECT w.id, w.creator_id AS creatorId, p.alias AS creatorAlias, p.city AS creatorCity,
                w.tokens, w.usd_amount AS usdAmount, w.status, w.method, w.account, w.note,
                w.reviewed_at AS reviewedAt, w.created_at AS createdAt
         FROM token_withdrawals w JOIN profiles p ON p.id = w.creator_id WHERE w.id = ?`
      ).get(id);
      return { ok: true as const, withdrawal: updated };
    });
    if (!outcome.ok) {
      return res.status(outcome.code).json({ error: outcome.error });
    }
    res.json({ ok: true, withdrawal: outcome.withdrawal });
  });

  /** Contabilidad y futura app de administración (solo Super Admin): resumen completo. */
  app.get('/api/sway/admin/accounting/summary', auth, superMode, (_req, res) => {
    const recharges = db().prepare(
      `SELECT COUNT(*) AS count, COALESCE(SUM(tokens_amount), 0) AS tokens, COALESCE(SUM(amount_usd), 0) AS usd
       FROM payments WHERE kind = 'tokens' AND status = 'confirmed'`
    ).get() as { count: number; tokens: number; usd: number };

    const memberships = db().prepare(
      `SELECT COUNT(*) AS count, COALESCE(SUM(tokens_amount), 0) AS giftTokens, COALESCE(SUM(amount_usd), 0) AS usd, COALESCE(SUM(amount_cop), 0) AS cop
       FROM payments WHERE kind = 'membership' AND status = 'confirmed'`
    ).get() as { count: number; giftTokens: number; usd: number; cop: number };

    const spends = db().prepare(
      `SELECT kind, COUNT(*) AS count, COALESCE(SUM(tokens), 0) AS tokens,
              COALESCE(SUM(usd_user), 0) AS usdUser, COALESCE(SUM(usd_creator), 0) AS usdCreator,
              COALESCE(SUM(usd_platform), 0) AS usdPlatform
       FROM token_ledger
       WHERE kind IN ('tip', 'fan_club', 'unlock', 'boost')
       GROUP BY kind`
    ).all() as Array<{ kind: string; count: number; tokens: number; usdUser: number; usdCreator: number; usdPlatform: number }>;

    const withdrawalsByStatus = db().prepare(
      `SELECT status, COUNT(*) AS count, COALESCE(SUM(tokens), 0) AS tokens, COALESCE(SUM(usd_amount), 0) AS usd
       FROM token_withdrawals
       GROUP BY status`
    ).all() as Array<{ status: string; count: number; tokens: number; usd: number }>;

    const balances = db().prepare(
      `SELECT
         COALESCE(SUM(balance), 0) AS userTokens,
         COALESCE(SUM(gift_tokens), 0) AS giftTokens,
         COALESCE(SUM(earned_tokens), 0) AS creatorTokens
       FROM token_wallets`
    ).get() as { userTokens: number; giftTokens: number; creatorTokens: number };

    const totalPlatformUsd = Number(spends.reduce((acc, s) => acc + Number(s.usdPlatform || 0), 0).toFixed(2));
    const totalCreatorAccruedUsd = Number(spends.reduce((acc, s) => acc + Number(s.usdCreator || 0), 0).toFixed(2));
    const totalSpentTokens = spends.reduce((acc, s) => acc + Number(s.tokens || 0), 0);

    const wMap: Record<string, { count: number; tokens: number; usd: number }> = {
      pending: { count: 0, tokens: 0, usd: 0 },
      approved: { count: 0, tokens: 0, usd: 0 },
      paid: { count: 0, tokens: 0, usd: 0 },
      rejected: { count: 0, tokens: 0, usd: 0 },
    };
    for (const row of withdrawalsByStatus) {
      wMap[row.status] = {
        count: Number(row.count) || 0,
        tokens: Number(row.tokens) || 0,
        usd: Number((Number(row.usd) || 0).toFixed(2)),
      };
    }

    const userTokens = Math.max(0, Number(balances?.userTokens) || 0);
    const giftTokens = Math.max(0, Number(balances?.giftTokens) || 0);
    const creatorTokens = Math.max(0, Number(balances?.creatorTokens) || 0);

    res.json({
      ok: true,
      economy: PAYMENT_ECONOMY,
      gateway: paymentGatewaySummary(),
      recharges: {
        count: Number(recharges?.count) || 0,
        tokens: Number(recharges?.tokens) || 0,
        usd: Number((Number(recharges?.usd) || 0).toFixed(2)),
      },
      memberships: {
        count: Number(memberships?.count) || 0,
        giftTokens: Number(memberships?.giftTokens) || 0,
        usd: Number((Number(memberships?.usd) || 0).toFixed(2)),
        cop: Math.round(Number(memberships?.cop) || 0),
      },
      spends: {
        totalTokens: totalSpentTokens,
        totalCreatorUsd: totalCreatorAccruedUsd,
        totalPlatformUsd,
        byKind: spends.map((s) => ({
          kind: s.kind,
          count: Number(s.count) || 0,
          tokens: Number(s.tokens) || 0,
          usdUser: Number((Number(s.usdUser) || 0).toFixed(2)),
          usdCreator: Number((Number(s.usdCreator) || 0).toFixed(2)),
          usdPlatform: Number((Number(s.usdPlatform) || 0).toFixed(2)),
        })),
      },
      withdrawals: wMap,
      balances: {
        userTokens,
        userLiabilityUsd: Number((userTokens * USER_USD_PER_TOKEN).toFixed(2)),
        giftTokens,
        creatorTokens,
        creatorOwedUsd: Number((creatorTokens * CREATOR_USD_PER_TOKEN).toFixed(2)),
      },
    });
  });

  /** Exportación contable limpia (CSV RFC-4180 o JSON) para Super Admin / futura app de administración. */
  app.get('/api/sway/admin/accounting/export', auth, superMode, (req, res) => {
    const type = String(req.query.type || 'recharges').trim().toLowerCase();
    const format = String(req.query.format || 'csv').trim().toLowerCase() === 'json' ? 'json' : 'csv';
    const limit = Math.min(5000, Math.max(1, Number(req.query.limit) || 1000));

    let rows: Record<string, unknown>[] = [];
    if (type === 'recharges') {
      rows = db().prepare(
        `SELECT pay.id, pay.user_id AS userId, p.alias AS userAlias, pay.kind, pay.plan,
                pay.tokens_amount AS tokens, pay.amount_usd AS amountUsd, pay.amount_cop AS amountCop,
                pay.provider, pay.provider_ref AS providerRef, pay.status, pay.pay_currency AS payCurrency,
                pay.pay_amount AS payAmount, pay.billing_descriptor AS billingDescriptor,
                pay.country_code AS countryCode, pay.created_at AS createdAt, pay.confirmed_at AS confirmedAt
         FROM payments pay JOIN profiles p ON p.id = pay.user_id
         ORDER BY pay.id DESC LIMIT ?`
      ).all(limit) as Record<string, unknown>[];
    } else if (type === 'spends') {
      rows = db().prepare(
        `SELECT l.id, l.kind, l.from_user_id AS fromUserId, pf.alias AS fromAlias,
                l.to_user_id AS toUserId, pt.alias AS toAlias, l.tokens,
                l.usd_user AS usdUser, l.usd_creator AS usdCreator, l.usd_platform AS usdPlatform,
                l.note, l.created_at AS createdAt
         FROM token_ledger l
         LEFT JOIN profiles pf ON pf.id = l.from_user_id
         LEFT JOIN profiles pt ON pt.id = l.to_user_id
         WHERE l.kind IN ('tip', 'fan_club', 'unlock', 'boost')
         ORDER BY l.id DESC LIMIT ?`
      ).all(limit) as Record<string, unknown>[];
    } else if (type === 'withdrawals') {
      rows = db().prepare(
        `SELECT w.id, w.creator_id AS creatorId, p.alias AS creatorAlias, p.city AS creatorCity,
                w.tokens, w.usd_amount AS usdAmount, w.status, w.method, w.account, w.note,
                w.reviewed_at AS reviewedAt, w.created_at AS createdAt
         FROM token_withdrawals w JOIN profiles p ON p.id = w.creator_id
         ORDER BY w.id DESC LIMIT ?`
      ).all(limit) as Record<string, unknown>[];
    } else if (type === 'commissions') {
      rows = db().prepare(
        `SELECT l.id, l.kind, l.tokens, l.usd_user AS usdUser, l.usd_creator AS usdCreator,
                l.usd_platform AS usdPlatform, l.note, l.created_at AS createdAt
         FROM token_ledger l
         WHERE l.usd_platform > 0
         ORDER BY l.id DESC LIMIT ?`
      ).all(limit) as Record<string, unknown>[];
    } else if (type === 'events') {
      rows = db().prepare(
        `SELECT id, payment_id AS paymentId, provider, event_type AS eventType, status,
                signature_valid AS signatureValid, error_message AS errorMessage, created_at AS createdAt
         FROM payment_events
         ORDER BY id DESC LIMIT ?`
      ).all(limit) as Record<string, unknown>[];
    } else {
      return res.status(400).json({ error: 'Tipo de exportación inválido. Usa: recharges, spends, withdrawals, commissions o events.' });
    }

    if (format === 'json') {
      return res.json({ ok: true, type, count: rows.length, rows });
    }

    const csvEscape = (val: unknown): string => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = rows.length > 0 ? Object.keys(rows[0]) : ['empty'];
    const lines = [headers.join(',')];
    for (const row of rows) {
      lines.push(headers.map((h) => csvEscape(row[h])).join(','));
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="scortsway-${type}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(`\uFEFF${lines.join('\r\n')}`);
  });

  app.delete('/api/sway/posts/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Post inválido.' });
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow | undefined;
    if (!post) return res.status(404).json({ error: 'Ese post no está.' });
    if (post.author_id !== me.id) return res.status(403).json({ error: 'Solo puedes borrar tus posts.' });
    db().prepare('DELETE FROM posts WHERE id = ?').run(id);
    res.json({ ok: true, id });
  });

  app.post('/api/sway/posts/:id/pin', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Post inválido.' });
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow | undefined;
    if (!post) return res.status(404).json({ error: 'Ese post no está.' });
    if (post.author_id !== me.id) return res.status(403).json({ error: 'Solo puedes fijar tus posts.' });
    let wantPin: boolean;
    if (req.body?.pinned === false || req.body?.pinned === 0) wantPin = false;
    else if (req.body?.pinned === true || req.body?.pinned === 1) wantPin = true;
    else wantPin = !post.pinned;
    if (wantPin) {
      db().prepare('UPDATE posts SET pinned = 0 WHERE author_id = ?').run(me.id);
      db().prepare('UPDATE posts SET pinned = 1 WHERE id = ? AND author_id = ?').run(id, me.id);
    } else {
      db().prepare('UPDATE posts SET pinned = 0 WHERE id = ? AND author_id = ?').run(id, me.id);
    }
    const next = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow;
    res.json({ post: postCard(next, me.id) });
  });

  app.post('/api/sway/posts/:id/react', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    const kind = req.body?.kind === 'dislike' ? 'dislike' : 'like';
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow | undefined;
    if (!post || !canSeePost(post, me.id)) return res.status(404).json({ error: 'Ese post no está.' });
    const current = db().prepare('SELECT kind FROM reactions WHERE post_id = ? AND user_id = ?').get(id, me.id) as { kind: string } | undefined;
    if (current?.kind === kind) db().prepare('DELETE FROM reactions WHERE post_id = ? AND user_id = ?').run(id, me.id);
    else db().prepare("INSERT INTO reactions (post_id, user_id, kind, created_at) VALUES (?, ?, ?, datetime('now')) ON CONFLICT(post_id, user_id) DO UPDATE SET kind = excluded.kind, created_at = excluded.created_at").run(id, me.id, kind);
    const next = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow;
    res.json({ post: postCard(next, me.id) });
  });

  app.get('/api/sway/saved', auth, (req, res) => {
    const me = viewer(req);
    res.json({ posts: savedBy(me.id, me.id) });
  });

  app.post('/api/sway/posts/:id/save', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return res.status(403).json({ error: GHOST_BLOCKED, field: 'ghost' });
    const id = Number(req.params.id);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow | undefined;
    if (!post || !canSeePost(post, me.id)) return res.status(404).json({ error: 'Ese post no está.' });
    db().prepare(
      'INSERT INTO saved_posts (user_id, post_id) VALUES (?, ?) ON CONFLICT(user_id, post_id) DO NOTHING'
    ).run(me.id, id);
    const next = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow;
    res.json({ post: postCard(next, me.id) });
  });

  app.delete('/api/sway/posts/:id/save', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow | undefined;
    if (!post || !canSeePost(post, me.id)) return res.status(404).json({ error: 'Ese post no está.' });
    db().prepare('DELETE FROM saved_posts WHERE user_id = ? AND post_id = ?').run(me.id, id);
    const next = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow;
    res.json({ post: postCard(next, me.id) });
  });

  app.post('/api/sway/posts/:id/hide', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    const post = db().prepare('SELECT id, author_id FROM posts WHERE id = ?').get(id) as { id: number; author_id: number } | undefined;
    if (!post) return res.status(404).json({ error: 'Ese post no está.' });
    if (post.author_id === me.id) return res.status(400).json({ error: 'No puedes ocultar tu propio post.' });
    db().prepare(
      'INSERT INTO hidden_posts (user_id, post_id) VALUES (?, ?) ON CONFLICT(user_id, post_id) DO NOTHING'
    ).run(me.id, id);
    res.json({ ok: true, id });
  });

  app.post('/api/sway/posts/:id/report', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    const post = db().prepare('SELECT id, author_id FROM posts WHERE id = ?').get(id) as { id: number; author_id: number } | undefined;
    if (!post) return res.status(404).json({ error: 'Ese post no está.' });
    if (post.author_id === me.id) return res.status(400).json({ error: 'No puedes denunciar tu propio post.' });
    const reason = String(req.body?.reason || 'report').trim().slice(0, 120);
    db().prepare(
      'INSERT INTO post_reports (reporter_id, post_id, reason) VALUES (?, ?, ?)'
    ).run(me.id, id, reason || 'report');
    db().prepare(
      'INSERT INTO hidden_posts (user_id, post_id) VALUES (?, ?) ON CONFLICT(user_id, post_id) DO NOTHING'
    ).run(me.id, id);
    res.json({ ok: true, id });
  });

  app.post('/api/sway/follow/:id', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    if (!rowById(id)) return res.status(404).json({ error: 'No está en la sala.' });
    db().prepare(
      'INSERT INTO feed_follows (follower_id, followed_id) VALUES (?, ?) ON CONFLICT(follower_id, followed_id) DO NOTHING'
    ).run(me.id, id);
    res.json({ ok: true, following: true, id });
  });

  app.delete('/api/sway/follow/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    db().prepare('DELETE FROM feed_follows WHERE follower_id = ? AND followed_id = ?').run(me.id, id);
    res.json({ ok: true, following: false, id });
  });

  app.post('/api/sway/block/:id', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    if (!rowById(id)) return res.status(404).json({ error: 'No está en la sala.' });
    db().prepare(
      'INSERT INTO blocks (blocker_id, blocked_id) VALUES (?, ?) ON CONFLICT(blocker_id, blocked_id) DO NOTHING'
    ).run(me.id, id);
    db().prepare('DELETE FROM feed_follows WHERE follower_id = ? AND followed_id = ?').run(me.id, id);
    db().prepare('DELETE FROM feed_follows WHERE follower_id = ? AND followed_id = ?').run(id, me.id);
    db().prepare('DELETE FROM connections WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)').run(me.id, id, id, me.id);
    db().prepare(
      'INSERT INTO conversation_hides (user_id, peer_id) VALUES (?, ?) ON CONFLICT(user_id, peer_id) DO NOTHING'
    ).run(me.id, id);
    logSecurityEvent(me.id, 'block_user', req, `id:${id}`);
    res.json({ ok: true, blocked: true, id });
  });

  app.get('/api/sway/security/blocked', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const rows = db().prepare(`
      SELECT p.id, p.alias, p.photo, b.created_at AS createdAt
      FROM blocks b JOIN profiles p ON p.id = b.blocked_id
      WHERE b.blocker_id = ?
      ORDER BY b.created_at DESC
    `).all(me.id);
    res.json({ blocked: rows });
  });

  app.post('/api/sway/security/unblock/:id', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    db().prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?').run(me.id, id);
    logSecurityEvent(me.id, 'unblock_user', req, `id:${id}`);
    res.json({ ok: true, id });
  });

  app.post('/api/sway/security/logout-all', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    db().prepare('UPDATE users SET token_version = token_version + 1 WHERE id = ?').run(me.id);
    const nextTv = (db().prepare('SELECT token_version FROM users WHERE id = ?').get(me.id) as { token_version: number }).token_version;
    logSecurityEvent(me.id, 'session_revoke', req);
    res.json({ ok: true, token: sign(me.id, nextTv) });
  });

  app.get('/api/sway/security/activity', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const rows = db().prepare(
      'SELECT id, event, detail, created_at AS createdAt FROM security_audit_logs WHERE user_id = ? ORDER BY id DESC LIMIT 15'
    ).all(me.id) as { id: number; event: string; detail: string; createdAt: string }[];
    const items = rows.map((r) => ({
      id: r.id,
      event: r.event,
      label: SECURITY_EVENT_LABELS[r.event] || r.event,
      createdAt: r.createdAt,
    }));
    res.json({ activity: items });
  });

  app.post('/api/sway/users/:id/report', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const rl = checkRateLimit('report', String(me.id), 10, 60 * 60_000);
    if (!rl.allowed) return res.status(429).json({ error: 'Has enviado varios reportes recientemente. Espera un momento.' });
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    if (!rowById(id)) return res.status(404).json({ error: 'No está en la sala.' });
    const reason = String(req.body?.reason || 'user').trim().slice(0, 120);
    const kind = String(req.body?.kind || 'user').trim().slice(0, 40) || 'user';
    db().prepare(
      'INSERT INTO user_reports (reporter_id, subject_id, reason, kind) VALUES (?, ?, ?, ?)'
    ).run(me.id, id, reason || 'user', kind);
    logSecurityEvent(me.id, 'report_user', req, `subject:${id}`);
    checkReportRiskThreshold(id, req);
    res.json({ ok: true, id });
  });

  app.post('/api/sway/chat/:id/mute', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    if (!rowById(id)) return res.status(404).json({ error: 'No está en la sala.' });
    const wantMute = req.body?.muted === undefined ? true : Boolean(req.body.muted);
    if (wantMute) {
      db().prepare(
        'INSERT INTO conversation_mutes (user_id, peer_id) VALUES (?, ?) ON CONFLICT(user_id, peer_id) DO NOTHING'
      ).run(me.id, id);
    } else {
      db().prepare('DELETE FROM conversation_mutes WHERE user_id = ? AND peer_id = ?').run(me.id, id);
    }
    res.json({ ok: true, muted: wantMute, id });
  });

  app.post('/api/sway/chat/:id/report', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    if (!rowById(id)) return res.status(404).json({ error: 'No está en la sala.' });
    const reason = String(req.body?.reason || 'conversation').trim().slice(0, 120);
    db().prepare(
      'INSERT INTO user_reports (reporter_id, subject_id, reason, kind) VALUES (?, ?, ?, ?)'
    ).run(me.id, id, reason || 'conversation', 'conversation');
    res.json({ ok: true, id });
  });

  app.delete('/api/sway/chat/:id', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    db().prepare(
      'INSERT INTO conversation_hides (user_id, peer_id) VALUES (?, ?) ON CONFLICT(user_id, peer_id) DO NOTHING'
    ).run(me.id, id);
    db().prepare('DELETE FROM conversation_pins WHERE user_id = ? AND peer_id = ?').run(me.id, id);
    res.json({ ok: true, deleted: true, id });
  });

  app.post('/api/sway/chat/:id/pin', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    if (!rowById(id)) return res.status(404).json({ error: 'No está en la sala.' });
    const wantPin = req.body?.pinned === undefined ? true : Boolean(req.body.pinned);
    if (wantPin) {
      const count = (db().prepare('SELECT COUNT(*) AS n FROM conversation_pins WHERE user_id = ? AND peer_id != ?').get(me.id, id) as { n: number }).n;
      if (count >= 5) return res.status(400).json({ error: 'Puedes fijar hasta 5 conversaciones.' });
      db().prepare(
        'INSERT INTO conversation_pins (user_id, peer_id) VALUES (?, ?) ON CONFLICT(user_id, peer_id) DO NOTHING'
      ).run(me.id, id);
    } else {
      db().prepare('DELETE FROM conversation_pins WHERE user_id = ? AND peer_id = ?').run(me.id, id);
    }
    res.json({ ok: true, pinned: wantPin, id });
  });

  app.post('/api/sway/posts/:id/comments', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return res.status(403).json({ error: GHOST_BLOCKED, field: 'ghost' });
    const body = String(req.body?.body || '').trim().slice(0, 180);
    if (body.length < 1) return res.status(400).json({ error: 'Escribe el comentario.' });
    const existing = db().prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id)) as PostRow | undefined;
    if (!existing || !canSeePost(existing, me.id)) return res.status(404).json({ error: 'Ese post no está.' });
    if (isBlockedEitherWay(me.id, existing.author_id)) return res.status(403).json({ error: 'No puedes comentar este post.' });
    const lock = commentLockOf(existing, me.id);
    if (lock === 'fans') return res.status(403).json({ error: 'Desbloquea este contenido para comentar.', field: 'fans' });
    // Semi-private threads: each commenter only talks with the author.
    // reply_to = the commenter whose thread this belongs to (0 for the commenter's own lines).
    let replyTo = 0;
    if (existing.author_id === me.id) {
      replyTo = Number(req.body?.replyTo) || 0;
      const inThread = replyTo > 0 && db().prepare(
        'SELECT 1 AS ok FROM comments WHERE post_id = ? AND author_id = ? LIMIT 1'
      ).get(existing.id, replyTo);
      if (!inThread) return res.status(400).json({ error: 'Elige a qué comentario responder.' });
    }
    db().prepare('INSERT INTO comments (post_id, author_id, body, reply_to) VALUES (?, ?, ?, ?)').run(existing.id, me.id, body, replyTo);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(existing.id) as PostRow;
    res.json({ post: postCard(post, me.id) });
  });

  app.get('/api/sway/messages/:id', auth, (req, res) => {
    const me = viewer(req);
    const other = rowById(Number(req.params.id));
    if (!other || other.suspended) return res.status(404).json({ error: 'No está en la sala.' });
    if (other.id !== me.id && isBlockedEitherWay(me.id, other.id)) {
      return res.status(403).json({ error: 'Esta conversación no está disponible.' });
    }
    if (other.id !== me.id && !canWrite(me, other)) {
      return res.status(403).json({ error: 'El chat se abre con ✅ Verificado (tuyo o suyo) o cuando están conectados.' });
    }
    db().prepare('DELETE FROM conversation_hides WHERE user_id = ? AND peer_id = ?').run(me.id, other.id);
    db().prepare(`UPDATE messages SET delivery_state = 'delivered'
      WHERE recipient_id = ? AND sender_id = ? AND delivery_state = 'sent'`).run(me.id, other.id);
    const allRows = db().prepare(`SELECT id, sender_id, recipient_id, body, created_at, media, delivery_state, media_acceptance FROM messages
      WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?) ORDER BY id`)
      .all(me.id, other.id, other.id, me.id) as MessageRow[];
    const ghostViewer = isGhost(me);
    const peerGhost = isGhost(other);
    // Fantasma: sin chat interno; solo ve su «Pedir información» y la respuesta predefinida que le sigue.
    const rows = ghostViewer
      ? allRows.filter((row, index) => {
        if (row.sender_id === me.id) return row.body === INFO_REQUEST_BODY;
        const prev = allRows[index - 1];
        return Boolean(prev && prev.sender_id === me.id && prev.body === INFO_REQUEST_BODY);
      })
      : allRows;
    const streak = consecutiveOutgoing(me.id, other.id);
    const limit = chatMuteUntil(me.id, other.id);
    const threadMuted = Boolean(
      db().prepare('SELECT 1 AS ok FROM conversation_mutes WHERE user_id = ? AND peer_id = ?').get(me.id, other.id)
    );
    if (streak >= SPAM_STREAK) markChatWarned(me.id, other.id);
    res.json({
      messages: rows.map((row) => packMessage(row, me.id)),
      chatOpen: true,
      alias: other.alias,
      photo: other.photo,
      online: isOnlineNow(other),
      spamNotice: streak >= SPAM_STREAK,
      muted: limit.muted,
      mutedUntil: limit.mutedUntil,
      threadMuted,
      pinned: Boolean(db().prepare('SELECT 1 AS ok FROM conversation_pins WHERE user_id = ? AND peer_id = ?').get(me.id, other.id)),
      peerId: other.id,
      peerKind: parseProfileKind(other.profile_kind),
      peerGhost,
      canReply: !ghostViewer && !peerGhost && other.id !== me.id,
      replyBlockedReason: ghostViewer
        ? 'ghost'
        : peerGhost
          ? 'peer_ghost'
          : '',
    });
  });

  /** «Pedir información» (usuario fantasma): mensaje fijo a la modelo y respuesta automática de ella. Una vez por modelo. */
  app.post('/api/sway/info-request/:id', auth, (req, res) => {
    const me = viewer(req);
    const other = rowById(Number(req.params.id));
    if (!other || other.suspended || other.id === me.id || parseProfileKind(other.profile_kind) !== 'acompanante') {
      return res.status(404).json({ error: 'No está en la sala.' });
    }
    if (isBlockedEitherWay(me.id, other.id)) return res.status(403).json({ error: 'Este perfil no está disponible.' });
    const reply = String(other.auto_reply || '').trim().slice(0, INFO_MESSAGE_MAX) || DEFAULT_INFO_MESSAGE || INFO_REQUEST_FALLBACK;
    const asked = db().prepare('SELECT 1 AS ok FROM messages WHERE sender_id = ? AND recipient_id = ? AND body = ? LIMIT 1').get(me.id, other.id, INFO_REQUEST_BODY);
    if (!asked) {
      const rl = checkRateLimit('info_request', String(me.id), 10, 60_000);
      if (!rl.allowed) return res.status(429).json({ error: 'Espera unos segundos antes de pedir más información.' });
      const insert = db().prepare(
        `INSERT INTO messages (sender_id, recipient_id, body, media, delivery_state, media_acceptance) VALUES (?, ?, ?, '[]', 'sent', '')`
      );
      insert.run(me.id, other.id, INFO_REQUEST_BODY);
      insert.run(other.id, me.id, reply);
    }
    res.json({ ok: true, already: Boolean(asked), reply });
  });

  app.post('/api/sway/messages/:id', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const rl = checkRateLimit('message', String(me.id), 30, 60_000);
    if (!rl.allowed) return res.status(429).json({ error: 'Estás enviando mensajes muy rápido. Espera unos segundos.' });
    const other = rowById(Number(req.params.id));
    if (!other || other.suspended) return res.status(404).json({ error: 'No está en la sala.' });
    if (isBlockedEitherWay(me.id, other.id)) {
      return res.status(403).json({ error: 'No puedes enviar mensajes a este perfil.' });
    }
    if (!canWrite(me, other)) {
      return res.status(403).json({ error: 'El chat se abre con ✅ Verificado (tuyo o suyo) o cuando están conectados.' });
    }
    if (isGhost(other)) {
      return res.status(403).json({ error: 'Esta persona explora sin cuenta y no usa el chat interno. Ya recibió tu mensaje de «Pedir información».', field: 'peer_ghost' });
    }
    const body = String(req.body?.body || '').trim().slice(0, 280);
    const parsed = sanitizeIncomingMedia(req.body?.media);
    if (parsed.ok === false) return res.status(400).json({ error: parsed.error });
    if (!body && parsed.media.length === 0) return res.status(400).json({ error: 'Escribe el mensaje o adjunta algo.' });
    const limit = chatMuteUntil(me.id, other.id);
    if (limit.muted) {
      return res.status(429).json({ error: 'Espera un momento antes de seguir escribiendo.', muted: true, mutedUntil: limit.mutedUntil });
    }
    const streak = consecutiveOutgoing(me.id, other.id);
    if (streak >= SPAM_STREAK) {
      const until = muteChat(me.id, other.id);
      return res.status(429).json({
        error: 'Espera a que respondan. Continuar puede ser marcado como spam.',
        muted: true,
        mutedUntil: until,
        spamNotice: true
      });
    }
    clearChatWarned(other.id, me.id);
    db().prepare('DELETE FROM conversation_hides WHERE user_id = ? AND peer_id = ?').run(me.id, other.id);
    db().prepare('DELETE FROM conversation_hides WHERE user_id = ? AND peer_id = ?').run(other.id, me.id);
    const mediaJson = JSON.stringify(parsed.media);
    const mediaAcceptance = parsed.media.length > 0 ? 'pending' : '';
    const result = db().prepare(
      `INSERT INTO messages (sender_id, recipient_id, body, media, delivery_state, media_acceptance)
       VALUES (?, ?, ?, ?, 'sent', ?)`
    ).run(me.id, other.id, body, mediaJson, mediaAcceptance);
    const row = db().prepare(`SELECT id, sender_id, recipient_id, body, created_at, media, delivery_state, media_acceptance FROM messages WHERE id = ?`)
      .get(Number(result.lastInsertRowid)) as MessageRow;
    const autoReply = String(other.auto_reply || '').trim();
    if (autoReply && parseProfileKind(other.profile_kind) === 'acompanante') {
      const answered = db().prepare('SELECT 1 AS ok FROM messages WHERE sender_id = ? AND recipient_id = ? LIMIT 1').get(other.id, me.id);
      if (!answered) {
        db().prepare(
          `INSERT INTO messages (sender_id, recipient_id, body, media, delivery_state, media_acceptance) VALUES (?, ?, ?, '[]', 'sent', '')`
        ).run(other.id, me.id, autoReply.slice(0, 280));
      }
    }
    const nextStreak = streak + 1;
    if (nextStreak >= SPAM_STREAK) markChatWarned(me.id, other.id);
    res.json({
      ok: true,
      message: packMessage(row, me.id),
      spamNotice: nextStreak >= SPAM_STREAK,
      muted: false
    });
  });

  app.post('/api/sway/messages/:id/seen', auth, (req, res) => {
    const me = viewer(req);
    const other = rowById(Number(req.params.id));
    if (!other) return res.status(404).json({ error: 'No está en la sala.' });
    if (!canWrite(me, other) && other.id !== me.id) return res.status(403).json({ error: 'El chat no está abierto.' });
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter((n: number) => Number.isFinite(n) && n > 0) : [];
    if (ids.length > 0) {
      const mark = db().prepare(`UPDATE messages SET delivery_state = 'seen'
        WHERE id = ? AND recipient_id = ? AND sender_id = ? AND delivery_state IN ('sent', 'delivered')`);
      for (const id of ids) mark.run(id, me.id, other.id);
    } else {
      db().prepare(`UPDATE messages SET delivery_state = 'seen'
        WHERE recipient_id = ? AND sender_id = ? AND delivery_state IN ('sent', 'delivered')
        AND (media = '[]' OR media_acceptance = 'accepted' OR media_acceptance = '')`).run(me.id, other.id);
    }
    clearChatWarned(other.id, me.id);
    res.json({ ok: true });
  });

  app.post('/api/sway/messages/:id/media/:messageId/accept', auth, (req, res) => {
    const me = viewer(req);
    const other = rowById(Number(req.params.id));
    const messageId = Number(req.params.messageId);
    if (!other) return res.status(404).json({ error: 'No está en la sala.' });
    const row = db().prepare(`SELECT id, sender_id, recipient_id, body, created_at, media, delivery_state, media_acceptance FROM messages WHERE id = ?`)
      .get(messageId) as MessageRow | undefined;
    if (!row || row.recipient_id !== me.id || row.sender_id !== other.id) return res.status(404).json({ error: 'Ese mensaje no está.' });
    const media = parseMessageMedia(row.media).map((item) => ({ ...item, status: 'accepted' as const }));
    if (media.length === 0) return res.status(400).json({ error: 'Ese mensaje no tiene media.' });
    db().prepare(`UPDATE messages SET media = ?, media_acceptance = 'accepted', delivery_state = 'seen' WHERE id = ?`)
      .run(JSON.stringify(media), row.id);
    clearChatWarned(other.id, me.id);
    const updated = db().prepare(`SELECT id, sender_id, recipient_id, body, created_at, media, delivery_state, media_acceptance FROM messages WHERE id = ?`)
      .get(row.id) as MessageRow;
    res.json({ ok: true, message: packMessage(updated, me.id) });
  });

  app.post('/api/sway/messages/:id/media/:messageId/reject', auth, (req, res) => {
    const me = viewer(req);
    const other = rowById(Number(req.params.id));
    const messageId = Number(req.params.messageId);
    if (!other) return res.status(404).json({ error: 'No está en la sala.' });
    const row = db().prepare(`SELECT id, sender_id, recipient_id, body, created_at, media, delivery_state, media_acceptance FROM messages WHERE id = ?`)
      .get(messageId) as MessageRow | undefined;
    if (!row || row.recipient_id !== me.id || row.sender_id !== other.id) return res.status(404).json({ error: 'Ese mensaje no está.' });
    const media = parseMessageMedia(row.media).map((item) => ({ ...item, status: 'rejected' as const }));
    if (media.length === 0) return res.status(400).json({ error: 'Ese mensaje no tiene media.' });
    db().prepare(`UPDATE messages SET media = ?, media_acceptance = 'rejected', delivery_state = 'delivered' WHERE id = ?`)
      .run(JSON.stringify(media), row.id);
    clearChatWarned(other.id, me.id);
    const updated = db().prepare(`SELECT id, sender_id, recipient_id, body, created_at, media, delivery_state, media_acceptance FROM messages WHERE id = ?`)
      .get(row.id) as MessageRow;
    res.json({ ok: true, message: packMessage(updated, me.id) });
  });

  /**
   * Notificaciones: interacciones agrupadas por tipo (me gusta, comentarios, seguidores, fans, compras/propinas,
   * verificaciones, pedidos de información, sistema) + un aviso por persona con mensajes sin leer.
   */
  app.get('/api/sway/notices', auth, (req, res) => {
    rowCache = new Map();
    warmAllRows();
    const me = viewer(req);
    const meKind = parseProfileKind(me.profile_kind);
    const myTaste = tasteOf(me);
    const blockedSet = blockedIdsBothWays(me.id);
    const idsOf = (sql: string) =>
      new Set((db().prepare(sql).all(me.id) as { id: number }[]).map((row) => row.id));
    const noticeMuted = idsOf('SELECT peer_id AS id FROM notice_mutes WHERE user_id = ?');
    const chatMuted = idsOf('SELECT peer_id AS id FROM conversation_mutes WHERE user_id = ?');
    const chatHidden = idsOf('SELECT peer_id AS id FROM conversation_hides WHERE user_id = ?');
    const hiddenNotices = new Set(
      (db().prepare('SELECT notice_id AS id FROM notice_hides WHERE user_id = ?').all(me.id) as { id: string }[]).map((row) => row.id)
    );
    const allowed = (id: number | null | undefined) => id != null && id !== me.id && !blockedSet.has(id) && !noticeMuted.has(id);
    const affinityCache = new Map<number, number | null>();
    const affinityOf = (profileId: number) => {
      if (!affinityCache.has(profileId)) {
        const row = rowById(profileId);
        affinityCache.set(profileId, row ? readAffinity(myTaste, tasteOf(row)).score : null);
      }
      return affinityCache.get(profileId) ?? null;
    };
    const short = (value: string | null | undefined, max: number) => {
      const text = String(value || '').replace(/\s+/g, ' ').trim();
      return text.length > max ? `${text.slice(0, max - 1)}…` : text;
    };
    type Actor = { id: number; alias: string; photo: string };
    type NoticeTarget = { type: 'post' | 'profile' | 'chat' | 'verify'; id?: number } | null;
    type Notice = {
      id: string;
      kind: string;
      category: 'likes' | 'comments' | 'followers' | 'fans' | 'money' | 'verification' | 'info' | 'system' | 'message';
      fromId?: number;
      alias: string;
      photo: string;
      lead: string;
      text: string;
      detail: string;
      at: string;
      affinity: number | null;
      actors: Actor[];
      count: number;
      target: NoticeTarget;
      action: '' | 'connect' | 'write';
    };
    const out: Notice[] = [];
    const push = (item: Partial<Notice> & Pick<Notice, 'id' | 'kind' | 'category' | 'text'>) => {
      out.push({
        alias: '',
        photo: '',
        lead: item.alias || '',
        detail: '',
        affinity: null,
        actors: item.fromId != null ? [{ id: item.fromId, alias: item.alias || '', photo: item.photo || '' }] : [],
        count: 1,
        target: null,
        action: '',
        ...item,
        at: noticeIso(item.at),
      });
    };
    const groupLead = (actors: Actor[], count: number) =>
      count > 1 ? `${actors[0]?.alias || 'Alguien'} y ${count - 1} más` : actors[0]?.alias || 'Alguien';

    // Seguidores y conexiones.
    const pending = db().prepare(`SELECT c.from_id AS id, p.alias, p.photo, c.created_at AS at
      FROM connections c JOIN profiles p ON p.id = c.from_id
      WHERE c.to_id = ? AND c.status = 'pending' ORDER BY c.created_at DESC LIMIT 20`).all(me.id) as (Actor & { at: string })[];
    for (const row of pending) {
      if (!allowed(row.id)) continue;
      const affinity = affinityOf(row.id);
      push({
        id: `c${row.id}`, kind: 'connect', category: 'followers', fromId: row.id, alias: row.alias, photo: row.photo,
        text: 'quiere conectar contigo', detail: affinity !== null && affinity >= 70 ? `${affinity}% de afinidad` : '',
        at: row.at, affinity, target: { type: 'profile', id: row.id }, action: 'connect',
      });
    }
    const accepted = db().prepare(`SELECT c.to_id AS id, p.alias, p.photo, c.updated_at AS at
      FROM connections c JOIN profiles p ON p.id = c.to_id
      WHERE c.from_id = ? AND c.status = 'accepted' ORDER BY c.updated_at DESC LIMIT 10`).all(me.id) as (Actor & { at: string })[];
    for (const row of accepted) {
      if (!allowed(row.id)) continue;
      push({
        id: `ca${row.id}`, kind: 'connect_accepted', category: 'followers', fromId: row.id, alias: row.alias, photo: row.photo,
        text: 'aceptó tu conexión', at: row.at, affinity: affinityOf(row.id), target: { type: 'profile', id: row.id },
      });
    }
    const follows = db().prepare(`SELECT f.follower_id AS id, p.alias, p.photo, f.created_at AS at
      FROM feed_follows f JOIN profiles p ON p.id = f.follower_id
      WHERE f.followed_id = ? ORDER BY f.created_at DESC LIMIT 80`).all(me.id) as (Actor & { at: string })[];
    const followDays = new Map<string, (Actor & { at: string })[]>();
    for (const row of follows) {
      if (!allowed(row.id)) continue;
      const day = String(row.at || '').slice(0, 10) || 'sin-fecha';
      followDays.set(day, [...(followDays.get(day) || []), row]);
    }
    for (const [day, group] of followDays) {
      const first = group[0];
      const actors = group.slice(0, 3).map(({ id, alias, photo }) => ({ id, alias, photo }));
      push({
        id: `f${day}-${group.length}`, kind: 'follow', category: 'followers', fromId: first.id, alias: first.alias, photo: first.photo,
        lead: groupLead(actors, group.length), text: group.length > 1 ? 'empezaron a seguirte' : 'empezó a seguirte',
        at: first.at, actors, count: group.length, target: { type: 'profile', id: first.id },
      });
    }

    // Club de fans.
    const fans = db().prepare(`SELECT f.fan_id AS id, p.alias, p.photo, f.created_at AS createdAt, f.updated_at AS at
      FROM fan_memberships f JOIN profiles p ON p.id = f.fan_id
      WHERE f.creator_id = ? ORDER BY f.updated_at DESC LIMIT 15`).all(me.id) as (Actor & { at: string; createdAt: string })[];
    for (const row of fans) {
      if (!allowed(row.id)) continue;
      const renewed = row.createdAt !== row.at;
      push({
        id: `fan${row.id}-${String(row.at).replace(/\D/g, '')}`, kind: 'fan', category: 'fans', fromId: row.id, alias: row.alias, photo: row.photo,
        text: renewed ? 'renovó su lugar en tu Club de fans' : 'se unió a tu Club de fans', at: row.at,
        target: { type: 'chat', id: row.id }, action: 'write',
      });
    }

    // Compras, desbloqueos y propinas.
    const purchases = db().prepare(`SELECT cp.id, cp.buyer_id AS buyerId, cp.tokens, cp.body, cp.purchased_at AS at, p.alias, p.photo
      FROM content_purchases cp JOIN profiles p ON p.id = cp.buyer_id
      WHERE cp.creator_id = ? AND cp.buyer_id != ? ORDER BY cp.id DESC LIMIT 15`).all(me.id, me.id) as {
      id: number; buyerId: number; tokens: number; body: string; at: string; alias: string; photo: string;
    }[];
    for (const row of purchases) {
      if (!allowed(row.buyerId)) continue;
      push({
        id: `p${row.id}`, kind: 'purchase', category: 'money', fromId: row.buyerId, alias: row.alias, photo: row.photo,
        text: `desbloqueó tu contenido · ${row.tokens} tokens`, detail: short(row.body, 60), at: row.at,
        affinity: affinityOf(row.buyerId), target: { type: 'chat', id: row.buyerId }, action: 'write',
      });
    }
    const tips = db().prepare(`SELECT t.id, t.peer_id AS peerId, t.tokens, t.note, t.created_at AS at, p.alias, p.photo
      FROM token_transactions t JOIN profiles p ON p.id = t.peer_id
      WHERE t.user_id = ? AND t.kind = 'tip_earn' ORDER BY t.id DESC LIMIT 15`).all(me.id) as {
      id: number; peerId: number; tokens: number; note: string; at: string; alias: string; photo: string;
    }[];
    for (const row of tips) {
      if (!allowed(row.peerId)) continue;
      const note = String(row.note || '');
      const split = note.indexOf(': ');
      push({
        id: `t${row.id}`, kind: 'tip', category: 'money', fromId: row.peerId, alias: row.alias, photo: row.photo,
        text: `te envió una propina de ${row.tokens} tokens`, detail: split >= 0 ? short(note.slice(split + 2), 80) : '',
        at: row.at, target: { type: 'chat', id: row.peerId }, action: 'write',
      });
    }

    // Me gusta agrupados por publicación (notificación simple solo para la acompañante).
    if (meKind === 'acompanante') {
      const likes = db().prepare(`SELECT r.post_id AS postId, r.user_id AS id, p.alias, p.photo, r.created_at AS at
        FROM reactions r JOIN posts po ON po.id = r.post_id JOIN profiles p ON p.id = r.user_id
        WHERE po.author_id = ? AND r.user_id != ? AND r.kind = 'like'
        ORDER BY r.created_at DESC, r.user_id DESC LIMIT 200`).all(me.id, me.id) as (Actor & { postId: number; at: string })[];
      const likePosts = new Map<number, (Actor & { postId: number; at: string })[]>();
      for (const row of likes) {
        if (!allowed(row.id)) continue;
        likePosts.set(row.postId, [...(likePosts.get(row.postId) || []), row]);
      }
      for (const [postId, group] of [...likePosts].slice(0, 12)) {
        const first = group[0];
        const actors = group.slice(0, 3).map(({ id, alias, photo }) => ({ id, alias, photo }));
        push({
          id: `l${postId}-${group.length}`,
          kind: 'like',
          category: 'likes',
          fromId: first.id,
          alias: first.alias,
          photo: first.photo,
          lead: group.length > 1 ? '' : first.alias,
          text: group.length > 1
            ? `${group.length} personas han dado me gusta a tu publicación`
            : 'dio me gusta a tu publicación',
          detail: '',
          at: group.map((row) => row.at).filter(Boolean).sort().pop() || '',
          actors,
          count: group.length,
          target: { type: 'post', id: postId },
        });
      }
    }

    // Comentarios y respuestas.
    const comments = db().prepare(`SELECT c.id, c.post_id AS postId, c.author_id AS authorId, p.alias, p.photo, c.body, c.created_at AS at
      FROM comments c JOIN posts po ON po.id = c.post_id JOIN profiles p ON p.id = c.author_id
      WHERE po.author_id = ? AND c.author_id != ? ORDER BY c.id DESC LIMIT 20`).all(me.id, me.id) as {
      id: number; postId: number; authorId: number; alias: string; photo: string; body: string; at: string;
    }[];
    for (const row of comments) {
      if (!allowed(row.authorId)) continue;
      push({
        id: `cm${row.id}`, kind: 'comment', category: 'comments', fromId: row.authorId, alias: row.alias, photo: row.photo,
        text: 'comentó tu publicación', detail: short(row.body, 90), at: row.at, target: { type: 'post', id: row.postId },
      });
    }
    const replies = db().prepare(`SELECT c.id, c.post_id AS postId, c.author_id AS authorId, p.alias, p.photo, c.body, c.created_at AS at
      FROM comments c JOIN posts po ON po.id = c.post_id JOIN profiles p ON p.id = c.author_id
      WHERE c.reply_to = ? AND c.author_id = po.author_id AND c.author_id != ? ORDER BY c.id DESC LIMIT 15`).all(me.id, me.id) as {
      id: number; postId: number; authorId: number; alias: string; photo: string; body: string; at: string;
    }[];
    for (const row of replies) {
      if (!allowed(row.authorId)) continue;
      push({
        id: `rp${row.id}`, kind: 'reply', category: 'comments', fromId: row.authorId, alias: row.alias, photo: row.photo,
        text: 'respondió a tu comentario', detail: short(row.body, 90), at: row.at, target: { type: 'post', id: row.postId },
      });
    }

    // Pedidos de información.
    const infoAsks = db().prepare(`SELECT MAX(m.id) AS mid, m.sender_id AS id, MAX(m.created_at) AS at, p.alias, p.photo
      FROM messages m JOIN profiles p ON p.id = m.sender_id
      WHERE m.recipient_id = ? AND m.body = ? GROUP BY m.sender_id, p.alias, p.photo ORDER BY mid DESC LIMIT 20`).all(me.id, INFO_REQUEST_BODY) as (Actor & { mid: number; at: string })[];
    for (const row of infoAsks) {
      if (!allowed(row.id)) continue;
      const asker = rowById(row.id);
      const ghost = isGhost(asker);
      push({
        id: `ir${row.mid}`, kind: 'info', category: 'info', fromId: row.id, alias: row.alias, photo: row.photo,
        text: 'pidió información',
        detail: meKind === 'acompanante'
          ? ghost ? 'Perfil fantasma · recibió tu mensaje predefinido' : 'Recibió tu mensaje predefinido'
          : '',
        at: row.at, target: { type: 'chat', id: row.id }, action: ghost ? '' : 'write',
      });
    }
    const eventAsks = db().prepare(`SELECT er.event_id AS eventId, er.user_id AS id, p.alias, p.photo, e.title
      FROM event_requests er JOIN events e ON e.id = er.event_id JOIN profiles p ON p.id = er.user_id
      WHERE e.host_id = ? AND er.user_id != ? ORDER BY er.event_id DESC LIMIT 10`).all(me.id, me.id) as (Actor & { eventId: number; title: string })[];
    for (const row of eventAsks) {
      if (!allowed(row.id)) continue;
      push({
        id: `e${row.eventId}-${row.id}`, kind: 'event_ask', category: 'info', fromId: row.id, alias: row.alias, photo: row.photo,
        text: 'pidió información de tu evento', detail: short(row.title, 48), target: { type: 'profile', id: row.id },
      });
    }

    // Verificaciones.
    const review = db().prepare(`SELECT id, status, note, reviewed_at AS at FROM verification_requests
      WHERE user_id = ? AND status IN ('approved', 'rejected') AND reviewed_at != '' ORDER BY id DESC LIMIT 1`).get(me.id) as
      | { id: number; status: string; note: string; at: string } | undefined;
    if (review) {
      const approved = review.status === 'approved';
      push({
        id: `v${review.id}-${review.status}`, kind: 'verify', category: 'verification', alias: 'Scortsway', lead: 'Scortsway',
        text: approved ? 'aprobó tu verificación ✅' : 'rechazó tu solicitud de verificación',
        detail: short(review.note, 160), at: review.at, target: { type: 'verify' },
      });
    }
    const vouches = db().prepare(`SELECT v.id AS vid, v.author_id AS id, p.alias, p.photo, v.created_at AS at
      FROM verifications v JOIN profiles p ON p.id = v.author_id
      WHERE v.subject_id = ? AND v.kind = 'user' ORDER BY v.id DESC LIMIT 10`).all(me.id) as (Actor & { vid: number; at: string })[];
    for (const row of vouches) {
      if (!allowed(row.id)) continue;
      push({
        id: `vu${row.vid}`, kind: 'verify_user', category: 'verification', fromId: row.id, alias: row.alias, photo: row.photo,
        text: 'te dio la verificación de comunidad', at: row.at, target: { type: 'profile', id: row.id },
      });
    }

    // Mensajes sin leer: un aviso por persona (sin silenciados, ocultos ni pedidos de información).
    const unreadMessages = db().prepare(`SELECT m.id, m.sender_id AS senderId, m.body, m.created_at AS at, m.media, p.alias, p.photo
      FROM messages m JOIN profiles p ON p.id = m.sender_id
      WHERE m.recipient_id = ? AND m.delivery_state != 'seen' AND m.body != ?
      ORDER BY m.id DESC LIMIT 300`).all(me.id, INFO_REQUEST_BODY) as {
      id: number; senderId: number; body: string; at: string; media: string; alias: string; photo: string;
    }[];
    const bySender = new Map<number, typeof unreadMessages>();
    for (const row of unreadMessages) {
      if (!allowed(row.senderId) || chatMuted.has(row.senderId) || chatHidden.has(row.senderId)) continue;
      bySender.set(row.senderId, [...(bySender.get(row.senderId) || []), row]);
    }
    for (const [senderId, group] of [...bySender].slice(0, 20)) {
      const latest = group[0];
      let preview = short(latest.body, 80);
      if (!preview) {
        try {
          const media = JSON.parse(latest.media || '[]');
          preview = Array.isArray(media) && media.length > 0 ? 'Foto o video' : 'Nuevo mensaje';
        } catch {
          preview = 'Nuevo mensaje';
        }
      }
      push({
        id: `m${latest.id}`, kind: 'message', category: 'message', fromId: senderId, alias: latest.alias, photo: latest.photo,
        text: group.length > 1 ? `te envió ${group.length} mensajes` : 'te escribió', detail: preview, at: latest.at,
        count: group.length, affinity: affinityOf(senderId), target: { type: 'chat', id: senderId },
      });
    }

    // Avisos oficiales: un aviso estable por post, solo para creadoras y usuarios registrados.
    if (!isGhost(me) && !isOfficial(me)) {
      const officialPosts = db().prepare(`SELECT posts.id, posts.body, posts.created_at AS at, profiles.id AS fromId, profiles.alias, profiles.photo
        FROM posts JOIN profiles ON profiles.id = posts.author_id
        WHERE COALESCE(profiles.official_account, 0) = 1 AND COALESCE(posts.visibility, 'public') = 'public'
        ORDER BY posts.id DESC LIMIT 12`).all() as { id: number; body: string; at: string; fromId: number; alias: string; photo: string }[];
      for (const post of officialPosts) {
        push({
          id: `official-${post.id}`,
          kind: 'official',
          category: 'system',
          fromId: post.fromId,
          alias: post.alias || 'Scortsway',
          photo: post.photo,
          lead: 'Scortsway',
          text: 'publicó un aviso importante',
          detail: short(post.body, 90),
          at: post.at,
          affinity: null,
          actors: [],
          count: 1,
          target: { type: 'post', id: post.id },
          action: '',
        });
      }
    }

    // Notificaciones persistidas de pagos, membresías y retiros.
    const dbNotifs = db().prepare(
      `SELECT id, kind, title, body, created_at AS at
       FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20`
    ).all(me.id) as Array<{ id: number; kind: string; title: string; body: string; at: string }>;
    for (const n of dbNotifs) {
      push({
        id: `notif-${n.id}`,
        kind: n.kind || 'system',
        category: n.kind.includes('payment') || n.kind.includes('withdrawal') || n.kind.includes('membership') ? 'money' : 'system',
        alias: 'Scortsway',
        lead: 'Scortsway',
        text: n.title,
        detail: n.body,
        at: n.at,
      });
    }

    // Sistema: bienvenida y sugerencias por afinidad.
    const account = db().prepare('SELECT created_at AS at FROM users WHERE id = ?').get(me.id) as { at: string } | undefined;
    const joinedMs = Date.parse(noticeIso(account?.at));
    if (Number.isFinite(joinedMs) && Date.now() - joinedMs < 14 * 24 * 60 * 60 * 1000) {
      push({
        id: 'sys-welcome', kind: 'system', category: 'system', alias: 'Scortsway', lead: 'Scortsway', text: 'te da la bienvenida',
        detail: meKind === 'acompanante'
          ? 'Completa tu perfil y tu mensaje de «Pedir información» para recibir más contactos.'
          : 'Explora perfiles, guarda tus favoritos y escribe siempre con respeto.',
        at: account?.at || '',
      });
    }
    if (meKind !== 'acompanante') {
      const candidates = db().prepare(`SELECT u.email, u.is_super, p.* FROM profiles p JOIN users u ON u.id = p.id WHERE p.id != ? AND p.active = 1`).all(me.id) as ProfileRow[];
      candidates
        .filter((row) => allowed(row.id))
        .map((row) => ({ row, score: readAffinity(myTaste, tasteOf(row)).score }))
        .filter((item) => item.score >= 80)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .forEach((item) => push({
          id: `a${item.row.id}`, kind: 'affinity', category: 'system', fromId: item.row.id, alias: item.row.alias, photo: item.row.photo,
          text: 'tiene alta afinidad contigo', detail: `${item.score}% de afinidad`, affinity: item.score,
          target: { type: 'profile', id: item.row.id },
        }));
    }

    const seen = new Set<string>();
    const unique = out.filter((item) => {
      if (seen.has(item.id) || hiddenNotices.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
    unique.sort((a, b) => {
      const aPending = a.action === 'connect' ? 1 : 0;
      const bPending = b.action === 'connect' ? 1 : 0;
      if (aPending !== bPending) return bPending - aPending;
      if (!a.at !== !b.at) return a.at ? -1 : 1;
      return b.at.localeCompare(a.at);
    });
    const readIds = new Set(
      (db().prepare('SELECT notice_id AS id FROM notice_reads WHERE user_id = ?').all(me.id) as { id: string }[]).map((row) => row.id)
    );
    const notices = unique.slice(0, 60).map((item) => ({ ...item, read: readIds.has(item.id) }));
    const unreadOf = (list: typeof notices) => list.filter((item) => !item.read).length;
    try {
      res.json({
        notices,
        unread: unreadOf(notices),
        counts: {
          all: unreadOf(notices),
          interactions: unreadOf(notices.filter((item) => item.category !== 'message')),
          messages: unreadOf(notices.filter((item) => item.category === 'message')),
        },
        mutedCount: noticeMuted.size,
      });
    } finally {
      rowCache = null;
    }
  });

  app.post('/api/sway/notices/read', auth, (req, res) => {
    const me = viewer(req);
    const raw = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
    const ids = [...new Set(raw.map((id: string) => id.trim().slice(0, 80)).filter(Boolean))].slice(0, 200) as string[];
    const mark = db().prepare(
      `INSERT INTO notice_reads (user_id, notice_id) VALUES (?, ?)
       ON CONFLICT(user_id, notice_id) DO NOTHING`
    );
    withTx(db(), () => {
      for (const id of ids) mark.run(me.id, id);
    });
    res.json({ ok: true, count: ids.length });
  });

  app.post('/api/sway/notices/hide', auth, (req, res) => {
    const me = viewer(req);
    const id = String(req.body?.id || '').trim().slice(0, 80);
    if (!id) return res.status(400).json({ error: 'No válido.' });
    db().prepare(
      'INSERT INTO notice_hides (user_id, notice_id) VALUES (?, ?) ON CONFLICT(user_id, notice_id) DO NOTHING'
    ).run(me.id, id);
    db().prepare(
      'INSERT INTO notice_reads (user_id, notice_id) VALUES (?, ?) ON CONFLICT(user_id, notice_id) DO NOTHING'
    ).run(me.id, id);
    res.json({ ok: true, id });
  });

  app.post('/api/sway/notices/mute/:id', auth, (req, res) => {
    const me = viewer(req);
    if (isGhost(me)) return ghostBlock(res);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id === me.id) return res.status(400).json({ error: 'No válido.' });
    if (!rowById(id)) return res.status(404).json({ error: 'No está en la sala.' });
    const wantMute = req.body?.muted === undefined ? true : Boolean(req.body.muted);
    if (wantMute) {
      db().prepare(
        'INSERT INTO notice_mutes (user_id, peer_id) VALUES (?, ?) ON CONFLICT(user_id, peer_id) DO NOTHING'
      ).run(me.id, id);
    } else {
      db().prepare('DELETE FROM notice_mutes WHERE user_id = ? AND peer_id = ?').run(me.id, id);
    }
    res.json({ ok: true, muted: wantMute, id });
  });

  app.get('/api/sway/notices/mutes', auth, (req, res) => {
    const me = viewer(req);
    const rows = db().prepare(`SELECT p.id, p.alias, p.photo FROM notice_mutes m JOIN profiles p ON p.id = m.peer_id
      WHERE m.user_id = ? ORDER BY m.created_at DESC LIMIT 100`).all(me.id) as { id: number; alias: string; photo: string }[];
    res.json({ muted: rows });
  });

  app.get('/api/sway/inbox', auth, (req, res) => {
    const me = viewer(req);
    const blocked = blockedIdsBothWays(me.id);
    const idsOf = (sql: string) =>
      new Set((db().prepare(sql).all(me.id) as { id: number }[]).map((row) => row.id));
    const hidden = idsOf('SELECT peer_id AS id FROM conversation_hides WHERE user_id = ?');
    const muted = idsOf('SELECT peer_id AS id FROM conversation_mutes WHERE user_id = ?');
    const pinned = idsOf('SELECT peer_id AS id FROM conversation_pins WHERE user_id = ?');
    const unreadBy = new Map(
      (db().prepare(`SELECT sender_id AS id, COUNT(*) AS n FROM messages
        WHERE recipient_id = ? AND delivery_state != 'seen' GROUP BY sender_id`).all(me.id) as { id: number; n: number }[])
        .map((row) => [row.id, row.n] as const)
    );
    const infoPeers = new Set(
      (db().prepare(`SELECT DISTINCT CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS id FROM messages
        WHERE (sender_id = ? OR recipient_id = ?) AND body = ?`).all(me.id, me.id, me.id, INFO_REQUEST_BODY) as { id: number }[])
        .map((row) => row.id)
    );
    const latest = db().prepare(`SELECT MAX(id) AS id, CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS peer
      FROM messages WHERE sender_id = ? OR recipient_id = ? GROUP BY peer ORDER BY id DESC LIMIT 120`).all(me.id, me.id, me.id) as { id: number; peer: number }[];
    const pick = db().prepare('SELECT id, sender_id AS senderId, body, created_at AS at, media, delivery_state AS delivery FROM messages WHERE id = ?');
    const ghostViewer = isGhost(me);
    const myTaste = tasteOf(me);
    const threads: {
      id: number; alias: string; photo: string; preview: string; at: string; unread: boolean; unreadCount: number; muted: boolean;
      pinned: boolean; online: boolean; affinity: number | null; lastFromMe: boolean; lastDelivery: string; infoRequest: boolean;
      peerGhost: boolean; peerKind: string; peerBoosted: boolean; lastId: number;
    }[] = [];
    for (const item of latest) {
      const peerId = item.peer;
      if (peerId === me.id || blocked.has(peerId) || hidden.has(peerId)) continue;
      const peer = rowById(peerId);
      if (!peer || peer.suspended) continue;
      const row = pick.get(item.id) as { id: number; senderId: number; body: string; at: string; media: string; delivery: string } | undefined;
      if (!row) continue;
      let preview = String(row.body || '').replace(/\s+/g, ' ').trim();
      if (!preview) {
        try {
          const media = JSON.parse(row.media || '[]');
          preview = Array.isArray(media) && media.length > 0 ? 'Foto o video' : 'Conversación';
        } catch {
          preview = 'Conversación';
        }
      } else if (preview.length > 90) {
        preview = `${preview.slice(0, 88)}…`;
      }
      const unreadCount = unreadBy.get(peerId) || 0;
      threads.push({
        id: peer.id,
        alias: peer.alias,
        photo: peer.photo,
        preview,
        at: noticeIso(row.at),
        unread: unreadCount > 0 && !muted.has(peerId),
        unreadCount,
        muted: muted.has(peerId),
        pinned: pinned.has(peerId),
        online: isOnlineNow(peer),
        affinity: readAffinity(myTaste, tasteOf(peer)).score,
        lastFromMe: row.senderId === me.id,
        lastDelivery: row.delivery || 'sent',
        infoRequest: infoPeers.has(peerId),
        peerGhost: isGhost(peer),
        peerKind: parseProfileKind(peer.profile_kind),
        peerBoosted: isBoostActive(peer),
        lastId: row.id,
      });
      if (threads.length >= 60) break;
    }
    threads.sort((a, b) => Number(b.pinned) - Number(a.pinned) || Number(b.peerBoosted) - Number(a.peerBoosted) || b.lastId - a.lastId);
    const wanted = wantedTypesOf(me);
    const boostedRows = db().prepare(
      `SELECT u.email, u.is_super, u.suspended, p.* FROM profiles p JOIN users u ON u.id = p.id
       WHERE p.id != ? AND u.suspended = 0 AND p.active = 1 AND p.boost_until != ''`
    ).all(me.id) as ProfileRow[];
    const boosted = boostedRows
      .filter((row) => !blocked.has(row.id) && !isOfficial(row) && isBoostActive(row) && matchesWantedType(row, wanted))
      .sort((a, b) => String(b.boost_until || '').localeCompare(String(a.boost_until || '')) || b.id - a.id)
      .slice(0, 12)
      .map((row) => ({
        id: row.id,
        alias: row.alias,
        photo: row.photo,
        city: cityName(row.city),
        online: isOnlineNow(row),
        boostHoursLeft: boostHoursLeft(row.boost_until),
      }));
    res.json({ threads: threads.map(({ lastId: _lastId, ...rest }) => rest), boosted, ghost: ghostViewer });
  });

  app.get('/api/sway/strip', auth, (req, res) => {
    const me = viewer(req);
    const rows = db().prepare(`SELECT u.email, u.is_super, u.created_at, p.* FROM profiles p JOIN users u ON u.id = p.id WHERE p.id != ? AND p.active = 1`).all(me.id) as ProfileRow[];
    const blockedSet = blockedIdsBothWays(me.id);
    const wanted = wantedTypesOf(me);
    // Carrusel: Impulsadas, Destacadas (visibilidad pagada) y modelos activas, solo de los tipos de «Qué quiero ver». Sin afinidad.
    const listedRows = rows
      .filter((row) => !blockedSet.has(row.id) && !isOfficial(row) && parseProfileKind(row.profile_kind) === 'acompanante' && matchesWantedType(row, wanted));
    warmProfileList(me.id, listedRows.map((row) => row.id));
    let listed: ReturnType<typeof publicProfile>[];
    try {
      listed = listedRows.map((row) => publicProfile(row, me.id, me));
    } finally {
      profileListWarm = null;
    }
    const boosted = listed.filter((person) => person.boostActive).sort((a, b) => b.id - a.id);
    const featured = listed.filter((person) => !person.boostActive && person.featured).sort((a, b) => b.id - a.id).slice(0, 8);
    const active = listed
      .filter((person) => !person.boostActive && !person.featured && isListedActive(person))
      .sort((a, b) =>
        Number(Boolean(b.online)) - Number(Boolean(a.online))
        || Number(Boolean(b.available)) - Number(Boolean(a.available))
        || b.id - a.id
      );
    const people = [...boosted, ...featured, ...active].slice(0, 16);
    res.json({ people });
  });
}

function canSeePost(post: PostRow, viewerId: number) {
  const visibility = post.visibility || 'public';
  if (visibility === 'public') return true;
  if (post.author_id === viewerId) return true;
  // Privado, Club de fans y Exclusivo: el contenido real solo para usuarios registrados.
  if (isGhost(rowById(viewerId))) return false;
  if (visibility !== 'private') return true;
  // Privado = solo en el perfil de la modelo (nunca en el feed general).
  const author = rowById(post.author_id);
  if (author && parseProfileKind(author.profile_kind) === 'acompanante') return true;
  return isConnected(viewerId, post.author_id);
}

/**
 * Listado del perfil: el fantasma puede saber que existen piezas de fans, exclusivas o privadas
 * (tarjeta bloqueada), sin recibir el medio real. Abrir, comentar o desbloquear sigue pidiendo cuenta.
 */
function canListPostOnProfile(post: PostRow, viewerId: number) {
  if (canSeePost(post, viewerId)) return true;
  if (!isGhost(rowById(viewerId))) return false;
  const visibility = post.visibility || 'public';
  if (visibility !== 'fans' && visibility !== 'exclusive' && visibility !== 'private') return false;
  const author = rowById(post.author_id);
  return Boolean(author && parseProfileKind(author.profile_kind) === 'acompanante');
}

/**
 * Por qué alguien no puede comentar ('' = sí puede). La autora siempre; el fantasma no;
 * el registrado comenta lo público y lo privado, y el contenido de club o tokens solo si lo desbloqueó.
 */
function commentLockOf(post: PostRow, viewerId: number): '' | 'ghost' | 'membership' | 'fans' {
  if (post.author_id === viewerId) return '';
  const viewer = rowById(viewerId);
  if (isGhost(viewer)) return 'ghost';
  const visibility = post.visibility || 'public';
  if (visibility === 'fans' && !activeFanMembership(viewerId, post.author_id).active) return 'fans';
  if (visibility === 'exclusive' && !hasPostUnlock(viewerId, post.id) && !activeFanMembership(viewerId, post.author_id).active) return 'fans';
  return '';
}

function canCommentPost(post: PostRow, viewerId: number) {
  return commentLockOf(post, viewerId) === '';
}

/** Public feed: author prefs decide who sees the post (same idea as people search). */
function authorAudienceAllowsViewer(author: ProfileRow, viewer: ProfileRow) {
  const viewerAudience = seekGenderFromRole(viewer.role);
  if (!viewerAudience) return true;
  const visible = parseSeekGenders(author.visible_to);
  const audience = visible.length > 0 ? visible : parseSeekGenders(author.seek_genders);
  // Empty audience = legacy open.
  if (audience.length === 0) return true;
  return audience.includes(viewerAudience);
}

function viewerPrefsAllowAuthor(viewer: ProfileRow, author: ProfileRow) {
  if (viewer.prefs_done) {
    const myGenders = parseSeekGenders(viewer.seek_genders);
    if (myGenders.length > 0) {
      const allowedRoles = new Set(myGenders.map(roleFromSeekGender));
      if (!allowedRoles.has(author.role)) return false;
    }
    const seekAgeMin = viewer.seek_age_min > 0 ? viewer.seek_age_min : 18;
    const seekAgeMax = viewer.seek_age_max > 0 ? viewer.seek_age_max : 70;
    if (!(author.age_max >= seekAgeMin && author.age_min <= seekAgeMax)) return false;
  }
  return true;
}

function canSeePublicInFeed(author: ProfileRow, viewer: ProfileRow) {
  if (!authorAudienceAllowsViewer(author, viewer)) return false;
  if (!viewerPrefsAllowAuthor(viewer, author)) return false;
  return true;
}

function parsePostMedia(post: PostRow): PostMediaItem[] {
  try {
    const list = JSON.parse(post.media || '[]');
    if (Array.isArray(list) && list.length > 0) {
      return list
        .map((item) => {
          if (!item || typeof item !== 'object') return null;
          const kind = (item as { kind?: string }).kind === 'video' ? 'video' : (item as { kind?: string }).kind === 'image' ? 'image' : '';
          const url = String((item as { url?: string }).url || '').trim();
          if (!kind || !url) return null;
          return { url, kind } as PostMediaItem;
        })
        .filter((item): item is PostMediaItem => Boolean(item))
        .slice(0, MAX_POST_PHOTOS);
    }
  } catch {
    /* fall through to legacy */
  }
  if (post.media_url) {
    const kind = post.media_kind === 'video' ? 'video' : 'image';
    return [{ url: post.media_url, kind }];
  }
  return [];
}

function normalizeWhatsapp(raw: string) {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length < 10 || digits.length > 15) return '';
  return digits;
}

type EventListRow = {
  id: number;
  title: string;
  day: string;
  city: string;
  audience: string;
  spots: number;
  hostId: number;
  visibility: string;
  media: string;
  media_url: string;
  media_kind: string;
  whatsapp: string;
  description: string;
  closed: number;
  host: string;
  hostRole: string;
  hostPhoto: string;
};

function loadEventRow(id: number): EventListRow | undefined {
  return db().prepare(`SELECT e.id, e.title, e.day, e.city, e.audience, e.spots, e.host_id AS hostId,
    COALESCE(e.visibility, 'public') AS visibility,
    COALESCE(e.media, '[]') AS media, COALESCE(e.media_url, '') AS media_url, COALESCE(e.media_kind, '') AS media_kind,
    COALESCE(e.whatsapp, '') AS whatsapp,
    COALESCE(e.description, '') AS description,
    COALESCE(e.closed, 0) AS closed,
    p.alias AS host, p.role AS hostRole, p.photo AS hostPhoto
    FROM events e JOIN profiles p ON p.id = e.host_id WHERE e.id = ?`).get(id) as EventListRow | undefined;
}

function packEventCard(event: EventListRow, viewerId: number) {
  const asks = (db().prepare('SELECT COUNT(*) AS n FROM event_requests WHERE event_id = ?').get(event.id) as { n: number }).n;
  const asked = Boolean(db().prepare('SELECT 1 AS ok FROM event_requests WHERE event_id = ? AND user_id = ?').get(event.id, viewerId));
  const media = parseEventMedia(event);
  const primary = media[0];
  const closed = Boolean(event.closed);
  const full = asks >= event.spots;
  const remaining = Math.max(0, event.spots - asks);
  let askStatus: 'open' | 'asked' | 'full' | 'closed' = 'open';
  if (closed) askStatus = 'closed';
  else if (asked) askStatus = 'asked';
  else if (full) askStatus = 'full';
  const mine = event.hostId === viewerId;
  const interested = mine
    ? (db().prepare(
        `SELECT p.id, p.alias, p.photo FROM event_requests er
         JOIN profiles p ON p.id = er.user_id WHERE er.event_id = ?
         ORDER BY er.event_id DESC LIMIT 40`
      ).all(event.id) as { id: number; alias: string; photo: string }[])
    : [];
  return {
    id: event.id,
    title: event.title,
    day: event.day,
    city: event.city,
    audience: event.audience,
    spots: event.spots,
    host: event.host,
    hostRole: event.hostRole,
    hostId: event.hostId,
    hostPhoto: event.hostPhoto || '',
    visibility: event.visibility === 'private' ? 'private' : 'public',
    media,
    mediaUrl: primary?.url || '',
    mediaKind: primary?.kind || '',
    description: event.description || '',
    whatsapp: event.whatsapp || '',
    asks,
    asked,
    remaining,
    full,
    closed,
    askStatus,
    mine,
    interested,
  };
}

function parseEventMedia(event: {
  media?: string;
  media_url?: string;
  media_kind?: string;
}): PostMediaItem[] {
  try {
    const list = JSON.parse(event.media || '[]');
    if (Array.isArray(list) && list.length > 0) {
      return list
        .map((item) => {
          if (!item || typeof item !== 'object') return null;
          const kind = (item as { kind?: string }).kind === 'video' ? 'video' : (item as { kind?: string }).kind === 'image' ? 'image' : '';
          const url = String((item as { url?: string }).url || '').trim();
          if (!kind || !url) return null;
          return { url, kind } as PostMediaItem;
        })
        .filter((item): item is PostMediaItem => Boolean(item))
        .slice(0, MAX_POST_PHOTOS);
    }
  } catch {
    /* fall through */
  }
  if (event.media_url) {
    const kind = event.media_kind === 'video' ? 'video' : 'image';
    return [{ url: event.media_url, kind }];
  }
  return [];
}

function sanitizePostMedia(
  rawMedia: unknown,
  legacyUrl?: unknown,
  legacyKind?: unknown,
  maxPhotos = MAX_POST_PHOTOS
): { ok: true; media: PostMediaItem[] } | { ok: false; error: string } {
  let raw: unknown = rawMedia;
  if (raw == null && legacyUrl) {
    const kind = legacyKind === 'video' ? 'video' : legacyKind === 'image' ? 'image' : '';
    const url = String(legacyUrl || '').trim();
    raw = kind && url ? [{ url, kind }] : [];
  }
  if (raw == null) return { ok: true, media: [] };
  if (!Array.isArray(raw)) return { ok: false, error: 'El medio del post no es válido.' };
  if (raw.length > maxPhotos) return { ok: false, error: `Máximo ${maxPhotos} fotos o 1 vídeo.` };
  const media: PostMediaItem[] = [];
  let hasVideo = false;
  let hasImage = false;
  for (const item of raw) {
    if (!item || typeof item !== 'object') return { ok: false, error: 'El medio del post no es válido.' };
    const kind = (item as { kind?: string }).kind === 'video' ? 'video' : (item as { kind?: string }).kind === 'image' ? 'image' : '';
    let url = String((item as { url?: string }).url || '').trim();
    if (!kind || !url) return { ok: false, error: 'El medio del post no es válido.' };
    if (kind === 'video') {
      if (hasVideo || hasImage) return { ok: false, error: 'Un vídeo por post, sin mezclar con fotos.' };
      hasVideo = true;
    } else {
      if (hasVideo) return { ok: false, error: 'Un vídeo por post, sin mezclar con fotos.' };
      hasImage = true;
    }
    if (url.startsWith('data:')) {
      const imageOk = kind === 'image' && /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(url);
      const videoOk = kind === 'video' && /^data:video\/[a-z0-9.+-]+;base64,/i.test(url);
      if (!imageOk && !videoOk) return { ok: false, error: 'Ese archivo no entra en el post.' };
      if (url.length > MAX_POST_MEDIA_CHARS) return { ok: false, error: 'El archivo es demasiado grande.' };
    } else if (!/^https:\/\//i.test(url)) {
      return { ok: false, error: 'Ese archivo no entra en el post.' };
    }
    media.push({ url, kind });
  }
  if (hasVideo && media.length !== 1) return { ok: false, error: 'Exactamente 1 vídeo por post.' };
  if (hasImage && media.length > maxPhotos) return { ok: false, error: `Máximo ${maxPhotos} fotos por post.` };
  return { ok: true, media };
}

function postsOf(authorId: number, viewerId: number) {
  const rows = db().prepare(
    'SELECT * FROM posts WHERE author_id = ? ORDER BY pinned DESC, created_at DESC'
  ).all(authorId) as PostRow[];
  return rows.filter((post) => canListPostOnProfile(post, viewerId)).map((post) => postCard(post, viewerId));
}

function likedBy(authorId: number, viewerId: number) {
  // Privacy: what someone liked is only visible on their own profile.
  if (authorId !== viewerId) return [];
  const rows = db().prepare(`SELECT p.* FROM posts p JOIN reactions r ON r.post_id = p.id AND r.user_id = ? AND r.kind = 'like' ORDER BY p.pinned DESC, p.created_at DESC`).all(authorId) as PostRow[];
  return rows.filter((post) => canSeePost(post, viewerId)).map((post) => postCard(post, viewerId));
}

function savedBy(userId: number, viewerId: number) {
  if (userId !== viewerId) return [];
  const rows = db().prepare(
    `SELECT p.* FROM posts p
     JOIN saved_posts s ON s.post_id = p.id AND s.user_id = ?
     ORDER BY s.created_at DESC`
  ).all(userId) as PostRow[];
  return rows.filter((post) => canSeePost(post, viewerId)).map((post) => postCard(post, viewerId));
}

type PostCommentRow = { id: number; body: string; authorId: number; replyTo: number; alias: string; replyAlias: string };

type PostCardWarm = {
  likes: Map<number, number>;
  dislikes: Map<number, number>;
  mine: Map<number, string>;
  saved: Set<number>;
  comments: Map<number, PostCommentRow[]>;
  voices: Map<number, number>;
  following: Set<number>;
};

let postCardWarm: PostCardWarm | null = null;

function warmPostCards(viewerId: number, posts: PostRow[]) {
  const warm: PostCardWarm = {
    likes: new Map(),
    dislikes: new Map(),
    mine: new Map(),
    saved: new Set(),
    comments: new Map(),
    voices: new Map(),
    following: new Set(),
  };
  const postIds = idList(posts.map((post) => post.id));
  const authorIds = idList([...new Set(posts.map((post) => post.author_id))]);
  for (const post of posts) {
    warm.likes.set(post.id, 0);
    warm.dislikes.set(post.id, 0);
    warm.comments.set(post.id, []);
    warm.voices.set(post.author_id, 0);
  }
  if (postIds) {
    for (const row of db().prepare(`SELECT post_id AS id, kind, COUNT(*) AS n FROM reactions WHERE post_id IN (${postIds}) GROUP BY post_id, kind`).all() as { id: number; kind: string; n: number }[]) {
      if (row.kind === 'like') warm.likes.set(row.id, Number(row.n) || 0);
      if (row.kind === 'dislike') warm.dislikes.set(row.id, Number(row.n) || 0);
    }
    for (const row of db().prepare(`SELECT post_id AS id, kind FROM reactions WHERE user_id = ? AND post_id IN (${postIds})`).all(viewerId) as { id: number; kind: string }[]) {
      warm.mine.set(row.id, row.kind);
    }
    for (const row of db().prepare(`SELECT post_id AS id FROM saved_posts WHERE user_id = ? AND post_id IN (${postIds})`).all(viewerId) as { id: number }[]) {
      warm.saved.add(row.id);
    }
    for (const row of db().prepare(
      `SELECT c.post_id AS postId, c.id, c.body, c.author_id AS authorId, COALESCE(c.reply_to, 0) AS replyTo, p.alias, COALESCE(r.alias, '') AS replyAlias
       FROM comments c JOIN profiles p ON p.id = c.author_id LEFT JOIN profiles r ON r.id = c.reply_to
       WHERE c.post_id IN (${postIds}) ORDER BY c.id`
    ).all() as (PostCommentRow & { postId: number })[]) {
      const bucket = warm.comments.get(row.postId) || [];
      bucket.push({ id: row.id, body: row.body, authorId: row.authorId, replyTo: row.replyTo, alias: row.alias, replyAlias: row.replyAlias });
      warm.comments.set(row.postId, bucket);
    }
  }
  if (authorIds) {
    for (const row of db().prepare(`SELECT subject_id AS id, COUNT(*) AS n FROM verifications WHERE kind = 'user' AND subject_id IN (${authorIds}) GROUP BY subject_id`).all() as { id: number; n: number }[]) {
      warm.voices.set(row.id, Number(row.n) || 0);
    }
    for (const row of db().prepare(`SELECT followed_id AS id FROM feed_follows WHERE follower_id = ? AND followed_id IN (${authorIds})`).all(viewerId) as { id: number }[]) {
      warm.following.add(row.id);
    }
  }
  postCardWarm = warm;
}

function postCard(post: PostRow, viewerId: number) {
  const author = rowById(post.author_id)!;
  const isAuthor = post.author_id === viewerId;
  const warm = postCardWarm;
  const likes = warm ? { n: warm.likes.get(post.id) || 0 } : db().prepare("SELECT COUNT(*) AS n FROM reactions WHERE post_id = ? AND kind = 'like'").get(post.id) as { n: number };
  const dislikes = warm ? { n: warm.dislikes.get(post.id) || 0 } : db().prepare("SELECT COUNT(*) AS n FROM reactions WHERE post_id = ? AND kind = 'dislike'").get(post.id) as { n: number };
  const mine = warm ? (warm.mine.has(post.id) ? { kind: warm.mine.get(post.id)! } : undefined) : db().prepare('SELECT kind FROM reactions WHERE post_id = ? AND user_id = ?').get(post.id, viewerId) as { kind: string } | undefined;
  const savedRow = warm ? (warm.saved.has(post.id) ? { ok: 1 } : undefined) : db().prepare('SELECT 1 AS ok FROM saved_posts WHERE post_id = ? AND user_id = ?').get(post.id, viewerId) as { ok: number } | undefined;
  const allComments = warm
    ? (warm.comments.get(post.id) || [])
    : db().prepare(
      `SELECT c.id, c.body, c.author_id AS authorId, COALESCE(c.reply_to, 0) AS replyTo, p.alias, COALESCE(r.alias, '') AS replyAlias
       FROM comments c JOIN profiles p ON p.id = c.author_id LEFT JOIN profiles r ON r.id = c.reply_to
       WHERE c.post_id = ? ORDER BY c.id`
    ).all(post.id) as PostCommentRow[];
  // Semi-private: the author sees every thread; everyone else only their own lines and the author's replies to them.
  const threadOf = (comment: { authorId: number; replyTo: number }) =>
    comment.authorId === post.author_id ? comment.replyTo : comment.authorId;
  const threadStart = new Map<number, number>();
  for (const comment of allComments) {
    const key = threadOf(comment);
    if (!threadStart.has(key)) threadStart.set(key, comment.id);
  }
  const comments = allComments
    .filter((comment) =>
      isAuthor
      || (comment.authorId === viewerId && comment.authorId !== post.author_id)
      || (comment.authorId === post.author_id && comment.replyTo === viewerId)
    )
    .sort((a, b) => {
      const featured = (id: number) => (isMemberTier(memberBadgeOf(rowById(id))) ? 0 : 1);
      return featured(a.authorId) - featured(b.authorId)
        || (threadStart.get(threadOf(a))! - threadStart.get(threadOf(b))!)
        || a.id - b.id;
    });
  const badgeCache = new Map<number, MemberBadge | null>();
  const badgeOf = (authorId: number) => {
    if (!badgeCache.has(authorId)) badgeCache.set(authorId, memberBadgeOf(rowById(authorId)));
    return badgeCache.get(authorId)!;
  };
  const commentCards = comments
    .map((comment) => ({
      id: comment.id,
      body: comment.body,
      alias: comment.alias,
      authorId: comment.authorId,
      replyTo: comment.replyTo || null,
      replyAlias: comment.replyTo ? comment.replyAlias : '',
      mine: comment.authorId === viewerId,
      fromAuthor: comment.authorId === post.author_id,
      badge: badgeOf(comment.authorId),
      featured: isMemberTier(badgeOf(comment.authorId)),
    }));
  const voices = warm ? { n: warm.voices.get(author.id) || 0 } : db().prepare(
    `SELECT COUNT(*) AS n FROM verifications WHERE subject_id = ? AND kind = 'user'`
  ).get(author.id) as { n: number };
  const following = !isAuthor
    ? (warm ? warm.following.has(author.id) : Boolean(
        (db().prepare('SELECT 1 AS ok FROM feed_follows WHERE follower_id = ? AND followed_id = ?').get(viewerId, author.id) as { ok: number } | undefined)?.ok
      ))
    : false;
  const visibility: 'public' | 'private' | 'fans' | 'exclusive' =
    post.visibility === 'private'
      ? 'private'
      : post.visibility === 'fans'
        ? 'fans'
        : post.visibility === 'exclusive'
          ? 'exclusive'
          : 'public';
  const viewerRow = rowById(viewerId);
  const ghostViewer = isGhost(viewerRow);
  const fanAccess = visibility !== 'fans' || isAuthor || activeFanMembership(viewerId, author.id).active;
  const exclusiveAccess = visibility !== 'exclusive' || isAuthor || hasPostUnlock(viewerId, post.id);
  const privateLocked = visibility === 'private' && ghostViewer && !isAuthor;
  const locked = (visibility === 'fans' && !fanAccess) || (visibility === 'exclusive' && !exclusiveAccess) || privateLocked;
  const rawMedia = parsePostMedia(post);
  const rawPrimary = rawMedia[0];
  const media = locked ? [] : rawMedia;
  const primary = media[0];
  const listPriceTokens = visibility === 'exclusive' ? Math.max(EXCLUSIVE_MIN_TOKENS, Number(post.price_tokens) || 50) : 0;
  const priceTokens = memberPrice(listPriceTokens, membershipActive(viewerRow));
  return {
    id: post.id,
    body: locked ? '' : post.body,
    caption: locked ? '' : String(post.body || '').trim(),
    at: post.created_at,
    author: {
      id: author.id,
      alias: author.alias,
      photo: author.photo,
      city: author.city || '',
      affinity: author.id === viewerId || !viewerRow ? null : readAffinity(tasteOf(viewerRow), tasteOf(author)).score,
      verifiedApp: Boolean(author.verified_app),
      verifiedUsers: Boolean(author.verified_users) || voices.n > 0,
      communityCount: voices.n,
      following,
      fanClubPrice: memberPrice(fanClubPriceOf(author), membershipActive(viewerRow)),
      nickTone: nickToneOf(author),
    },
    own: isAuthor,
    pinned: Boolean(post.pinned),
    // Likes are public; the dislike count stays author-only.
    likes: likes.n,
    dislikes: isAuthor ? dislikes.n : null,
    mine: (mine?.kind === 'like' || mine?.kind === 'dislike') ? mine.kind : null,
    saved: Boolean(savedRow?.ok),
    comments: locked ? [] : commentCards,
    canComment: !locked && canCommentPost(post, viewerId),
    commentLock: commentLockOf(post, viewerId),
    commentRule: visibility === 'public' ? 'todos' : 'fans',
    media,
    mediaUrl: primary?.url || '',
    mediaKind: primary?.kind || '',
    // Fantasma: nunca el medio privado. La foto pública del perfil sirve de fondo borroso.
    previewUrl: locked ? (ghostViewer ? (author.photo || '') : (rawPrimary?.url || '')) : '',
    visibility,
    locked,
    priceTokens,
    listPriceTokens,
    album: !locked && Boolean(post.album) && media.filter((item) => item.kind === 'image').length >= 2,
  };
}
