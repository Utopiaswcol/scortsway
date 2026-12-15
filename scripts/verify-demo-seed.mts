import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { furnishDemoProfiles, buildDemoSpecs, DEMO_PASSWORD_HASH, DEMO_LOGIN_PASSWORD } from '../src/server/demoSeed.ts';
import { scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import type { Taste } from '../src/sway/affinity.ts';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const tmpDir = path.join(__dir, '.tmp-verify-seed');
fs.mkdirSync(tmpDir, { recursive: true });
const dbPath = path.join(tmpDir, 'sway.sqlite');
if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);

const database = new DatabaseSync(dbPath);
database.exec('PRAGMA foreign_keys = ON');
database.exec(`
  CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, is_super INTEGER NOT NULL DEFAULT 0, demo_seed INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE profiles (id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, alias TEXT NOT NULL, role TEXT NOT NULL, profile_type TEXT NOT NULL DEFAULT '', city TEXT NOT NULL, age_min INTEGER NOT NULL, age_max INTEGER NOT NULL, seeks TEXT NOT NULL, seek_genders TEXT NOT NULL DEFAULT '[]', visible_to TEXT NOT NULL DEFAULT '[]', seek_age_min INTEGER NOT NULL DEFAULT 0, seek_age_max INTEGER NOT NULL DEFAULT 0, prefs_done INTEGER NOT NULL DEFAULT 0, styles TEXT NOT NULL, bio TEXT NOT NULL, photo TEXT NOT NULL, affinity INTEGER NOT NULL, axes TEXT NOT NULL, bond TEXT NOT NULL DEFAULT 'social', limits TEXT NOT NULL DEFAULT '[]', interests TEXT NOT NULL DEFAULT '[]', taste_version INTEGER NOT NULL DEFAULT 0, verified_app INTEGER NOT NULL DEFAULT 0, verified_users INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, adaptive_answers TEXT NOT NULL DEFAULT '', style_phrases TEXT NOT NULL DEFAULT '[]', preview_profile_seen INTEGER NOT NULL DEFAULT 0, preview_used INTEGER NOT NULL DEFAULT 0, preview_profile_id INTEGER NOT NULL DEFAULT 0, preview_ids TEXT NOT NULL DEFAULT '[]', adaptive_done INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE posts (id INTEGER PRIMARY KEY, author_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, body TEXT NOT NULL, media_url TEXT NOT NULL DEFAULT '', media_kind TEXT NOT NULL DEFAULT '', media TEXT NOT NULL DEFAULT '[]', visibility TEXT NOT NULL DEFAULT 'public', pinned INTEGER NOT NULL DEFAULT 0, album INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE reactions (post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK (kind IN ('like','dislike')), PRIMARY KEY (post_id, user_id));
  CREATE TABLE connections (from_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, to_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, status TEXT NOT NULL CHECK (status IN ('pending','accepted','rejected')), created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (from_id, to_id));
  CREATE TABLE messages (id INTEGER PRIMARY KEY, sender_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, recipient_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, body TEXT NOT NULL, media TEXT NOT NULL DEFAULT '[]', delivery_state TEXT NOT NULL DEFAULT 'sent', media_acceptance TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE gallery (id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, url TEXT NOT NULL);
  CREATE TABLE events (id INTEGER PRIMARY KEY, host_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, title TEXT NOT NULL, day TEXT NOT NULL, city TEXT NOT NULL, audience TEXT NOT NULL, spots INTEGER NOT NULL, visibility TEXT NOT NULL DEFAULT 'public', media TEXT NOT NULL DEFAULT '[]', media_url TEXT NOT NULL DEFAULT '', media_kind TEXT NOT NULL DEFAULT '', whatsapp TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', closed INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE verifications (id INTEGER PRIMARY KEY, subject_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, author_id INTEGER REFERENCES profiles(id) ON DELETE SET NULL, kind TEXT NOT NULL CHECK (kind IN ('app','user')), created_at TEXT NOT NULL DEFAULT (datetime('now')));
`);

type ProfileType = 'hombre' | 'mujer' | 'pareja' | '';

function typeFromRole(role: string): ProfileType {
  if (role === 'solo_female') return 'mujer';
  if (role === 'couple') return 'pareja';
  if (role === 'solo_male') return 'hombre';
  return '';
}

function gendersFromSeeks(seeks: string[]) {
  const out: string[] = [];
  if (seeks.includes('Hombre')) out.push('hombres');
  if (seeks.includes('Mujer')) out.push('mujeres');
  if (seeks.includes('Pareja')) out.push('parejas');
  return out;
}

function defaultSeekGenders(type: ProfileType) {
  if (type === 'hombre') return ['mujeres', 'parejas'];
  if (type === 'mujer') return ['hombres', 'parejas'];
  return ['hombres', 'mujeres', 'parejas'];
}

function person(alias: string, city: string, ageMin: number, ageMax: number, bio: string, photo: string, taste: Taste, app: number, users: number, active: number, profileType?: ProfileType) {
  const type = profileType ?? typeFromRole(taste.role);
  const genders = gendersFromSeeks(taste.seeks);
  const seekGenders = genders.length > 0 ? genders : defaultSeekGenders(type);
  const gendersJson = JSON.stringify(seekGenders);
  return {
    alias, role: taste.role, profile_type: type, city, age_min: ageMin, age_max: ageMax,
    seeks: JSON.stringify(taste.seeks), seek_genders: gendersJson, visible_to: gendersJson,
    seek_age_min: 25, seek_age_max: 45, prefs_done: 1,
    styles: JSON.stringify(taste.styles), bio, photo,
    affinity: 0, axes: '[]', bond: taste.bond, limits: JSON.stringify(taste.limits),
    interests: JSON.stringify(taste.interests), taste_version: 1,
    verified_app: app, verified_users: users, active,
    adaptive_answers: '', style_phrases: '[]', preview_profile_seen: 0, preview_used: 0, preview_profile_id: 0, preview_ids: '[]', adaptive_done: 0,
  };
}

function insertUser(email: string, passwordHash: string, isSuper: number, profile: ReturnType<typeof person>, demoSeed = 0) {
  const user = database.prepare('INSERT INTO users (email, password_hash, is_super, demo_seed) VALUES (?, ?, ?, ?)').run(email, passwordHash, isSuper, demoSeed);
  const id = Number(user.lastInsertRowid);
  database.prepare(`INSERT INTO profiles (id, alias, role, profile_type, city, age_min, age_max, seeks, seek_genders, visible_to, seek_age_min, seek_age_max, prefs_done, styles, bio, photo, affinity, axes, bond, limits, interests, taste_version, verified_app, verified_users, active, adaptive_answers, style_phrases, preview_profile_seen, preview_used, preview_profile_id, preview_ids, adaptive_done) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, profile.alias, profile.role, profile.profile_type, profile.city, profile.age_min, profile.age_max,
    profile.seeks, profile.seek_genders, profile.visible_to, profile.seek_age_min, profile.seek_age_max, profile.prefs_done,
    profile.styles, profile.bio, profile.photo, profile.affinity, profile.axes, profile.bond, profile.limits, profile.interests,
    profile.taste_version, profile.verified_app, profile.verified_users, profile.active, profile.adaptive_answers,
    profile.style_phrases, profile.preview_profile_seen, profile.preview_used, profile.preview_profile_id, profile.preview_ids, profile.adaptive_done
  );
  return id;
}

function upsertConnection(fromId: number, toId: number, status: 'pending' | 'accepted' | 'rejected') {
  database.prepare(`INSERT INTO connections (from_id, to_id, status) VALUES (?, ?, ?) ON CONFLICT(from_id, to_id) DO UPDATE SET status = excluded.status`).run(fromId, toId, status);
}

furnishDemoProfiles(database, { insertUser, person, upsertConnection });

const demoUsers = database.prepare(`SELECT COUNT(*) AS n FROM users WHERE demo_seed = 1`).get() as { n: number };
const byCity = database.prepare(
  `SELECT city, profile_type, COUNT(*) AS n FROM profiles p JOIN users u ON u.id = p.id WHERE u.demo_seed = 1 GROUP BY city, profile_type ORDER BY city, profile_type`
).all();
const posts = database.prepare(`SELECT COUNT(*) AS n FROM posts WHERE author_id IN (SELECT id FROM users WHERE demo_seed = 1)`).get() as { n: number };
const gallery = database.prepare(`SELECT COUNT(*) AS n FROM gallery WHERE owner_id IN (SELECT id FROM users WHERE demo_seed = 1)`).get() as { n: number };
const messages = database.prepare(`SELECT COUNT(*) AS n FROM messages WHERE sender_id IN (SELECT id FROM users WHERE demo_seed = 1)`).get() as { n: number };
const connections = database.prepare(`SELECT COUNT(*) AS n FROM connections WHERE from_id IN (SELECT id FROM users WHERE demo_seed = 1)`).get() as { n: number };
const events = database.prepare(`SELECT COUNT(*) AS n FROM events`).get() as { n: number };

const [salt, hash] = DEMO_PASSWORD_HASH.split(':');
const check = timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(DEMO_LOGIN_PASSWORD, salt, 32));

console.log(JSON.stringify({
  specCount: buildDemoSpecs().length,
  demoUsers: demoUsers.n,
  byCity,
  posts: posts.n,
  gallery: gallery.n,
  messages: messages.n,
  connections: connections.n,
  events: events.n,
  passwordCheck: check,
  sampleLogin: buildDemoSpecs()[0]?.email,
}, null, 2));
