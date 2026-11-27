import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Express, Request, Response, NextFunction } from 'express';

type Role = 'solo_male' | 'solo_female' | 'couple';

interface ProfileRow {
  id: number;
  email: string;
  is_super: number;
  alias: string;
  role: Role;
  city: string;
  age_min: number;
  age_max: number;
  seeks: string;
  styles: string;
  bio: string;
  photo: string;
  affinity: number;
  axes: string;
  verified_app: number;
  verified_users: number;
  active: number;
}

const dataDir = path.join(process.cwd(), 'data');
const dbPath = path.join(dataDir, 'sway.sqlite');
const secretPath = path.join(dataDir, 'session.secret');

const TEST_EMAIL = 'japyvivi@gmail.com';
const TEST_HASH = '20c2b28a8aae1303f7eda1fa5f4083fe:13b128c71711b86233b32640b1e53a77401be46823571a714002e8598a369c92';

let database: DatabaseSync | null = null;

function secret() {
  if (!fs.existsSync(secretPath)) fs.writeFileSync(secretPath, randomBytes(32).toString('hex'));
  return fs.readFileSync(secretPath, 'utf8');
}

function db() {
  if (database) return database;
  fs.mkdirSync(dataDir, { recursive: true });
  database = new DatabaseSync(dbPath);
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_super INTEGER NOT NULL DEFAULT 0,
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
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS posts_created_idx ON posts (created_at DESC);
    CREATE TABLE IF NOT EXISTS reactions (
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('like','dislike')),
      PRIMARY KEY (post_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS comments_post_idx ON comments (post_id, created_at);
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      followed_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (follower_id, followed_id)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY,
      sender_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      recipient_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS messages_pair_idx ON messages (sender_id, recipient_id, created_at);
    CREATE TABLE IF NOT EXISTS gallery (
      id INTEGER PRIMARY KEY,
      owner_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      url TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY,
      host_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      day TEXT NOT NULL,
      city TEXT NOT NULL,
      audience TEXT NOT NULL,
      spots INTEGER NOT NULL
    );
  `);
  seed();
  return database;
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

function sign(id: number) {
  const body = Buffer.from(JSON.stringify({ id, exp: Date.now() + 1000 * 60 * 60 * 12 })).toString('base64url');
  const mac = createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${mac}`;
}

function readToken(header?: string) {
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7);
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const expected = createHmac('sha256', secret()).update(body).digest('base64url');
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as { id: number; exp: number };
  if (!payload.exp || payload.exp < Date.now()) return null;
  return payload.id;
}

function insertUser(email: string, passwordHash: string, isSuper: number, profile: Omit<ProfileRow, 'id' | 'email' | 'is_super'>) {
  const handle = db();
  const user = handle.prepare('INSERT INTO users (email, password_hash, is_super) VALUES (?, ?, ?)').run(email, passwordHash, isSuper);
  const id = Number(user.lastInsertRowid);
  handle.prepare(`INSERT INTO profiles
    (id, alias, role, city, age_min, age_max, seeks, styles, bio, photo, affinity, axes, verified_app, verified_users, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    id, profile.alias, profile.role, profile.city, profile.age_min, profile.age_max,
    profile.seeks, profile.styles, profile.bio, profile.photo, profile.affinity, profile.axes,
    profile.verified_app, profile.verified_users, profile.active
  );
  return id;
}

function seed() {
  const count = db().prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
  if (count.n > 0) return;
  const people: Array<{ email: string; hash: string; super: number; profile: Omit<ProfileRow, 'id' | 'email' | 'is_super'> }> = [
    {
      email: TEST_EMAIL,
      hash: TEST_HASH,
      super: 1,
      profile: person('Javier', 'solo_male', 'Bogotá', 43, 43, ['Pareja', 'Mujer'], ['Soft Swap', 'Cena'], 'En Bogotá. Busco una pareja con calma y acuerdo claro.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80', 96, [70, 40, 65, 55, 80], 1, 1, 1)
    },
    {
      email: 'felipe@sway.local',
      hash: hashPassword(randomBytes(12).toString('hex')),
      super: 0,
      profile: person('Felipe & Juliana', 'couple', 'Bogotá', 32, 35, ['Pareja', 'Mujer'], ['Soft Swap', 'Cena'], 'Felipe (35) y Juliana (32). Cenas, vino y encuentros privados. La conversación va primero.', 'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=800&q=80', 94, [70, 20, 65, 40, 80], 1, 1, 1)
    },
    {
      email: 'valentina@sway.local',
      hash: hashPassword(randomBytes(12).toString('hex')),
      super: 0,
      profile: person('Valentina', 'solo_female', 'Bogotá', 29, 29, ['Pareja', 'Hombre'], ['Tríos', 'Soft Swap'], 'Diseñadora. Me gusta la conversación larga y el acuerdo escrito antes de vernos.', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80', 93, [60, 55, 70, 45, 75], 1, 1, 1)
    },
    {
      email: 'camila@sway.local',
      hash: hashPassword(randomBytes(12).toString('hex')),
      super: 0,
      profile: person('Camila', 'solo_female', 'Bogotá', 31, 31, ['Pareja'], ['Voyeur', 'Soft Swap'], 'Organizo tardes pequeñas en La Candelaria. Poca gente, luz baja, sin apuro.', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80', 88, [40, 30, 50, 60, 70], 1, 0, 1)
    },
    {
      email: 'laura@sway.local',
      hash: hashPassword(randomBytes(12).toString('hex')),
      super: 0,
      profile: person('Laura & Andrés', 'couple', 'Bogotá', 34, 38, ['Pareja', 'Mujer'], ['Full Swap', 'Cena'], 'Casa en Chapinero. Cena de ocho, copa de vino, y cada quien decide hasta dónde.', 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80', 91, [80, 35, 60, 50, 85], 1, 1, 1)
    },
    {
      email: 'andres@sway.local',
      hash: hashPassword(randomBytes(12).toString('hex')),
      super: 0,
      profile: person('Andrés', 'solo_male', 'Bogotá', 36, 36, ['Pareja', 'Mujer'], ['BDSM', 'Soft Swap'], 'Perfil todavía sin la verificación de la app. Puede mirar. Escribir espera esa marca.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80', 84, [55, 25, 40, 35, 60], 0, 1, 1)
    }
  ];
  const ids = people.map((item) => insertUser(item.email, item.hash, item.super, item.profile));
  const [javier, felipe, valentina, camila, laura] = ids;
  const handle = db();
  const post = handle.prepare('INSERT INTO posts (author_id, body) VALUES (?, ?)');
  post.run(felipe, 'La ciudad también puede ser un lienzo. Esta noche la casa está en calma.');
  post.run(valentina, 'Busco una cena corta en Chapinero. Sin prisa y con el acuerdo encima de la mesa.');
  post.run(camila, 'El domingo hay tarde en La Candelaria. Quedan pocos lugares.');
  post.run(javier, 'Llegué a la sala. Prefiero escribir poco y claro.');
  handle.prepare('INSERT INTO follows (follower_id, followed_id) VALUES (?, ?)').run(javier, valentina);
  handle.prepare('INSERT INTO follows (follower_id, followed_id) VALUES (?, ?)').run(valentina, javier);
  handle.prepare('INSERT INTO follows (follower_id, followed_id) VALUES (?, ?)').run(javier, felipe);
  handle.prepare('INSERT INTO gallery (owner_id, url) VALUES (?, ?)').run(valentina, 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80');
  handle.prepare('INSERT INTO gallery (owner_id, url) VALUES (?, ?)').run(felipe, 'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=800&q=80');
  handle.prepare('INSERT INTO events (host_id, title, day, city, audience, spots) VALUES (?, ?, ?, ?, ?, ?)').run(laura, 'Cena en casa', 'Sábado, 8 pm', 'Bogotá', 'Parejas y mujeres', 8);
  handle.prepare('INSERT INTO events (host_id, title, day, city, audience, spots) VALUES (?, ?, ?, ?, ?, ?)').run(camila, 'Tarde en La Candelaria', 'Domingo, 4 pm', 'Bogotá', 'Todos', 12);
  handle.prepare('INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)').run(valentina, javier, 'Vi tu perfil. Si quieres, empezamos por una cena.');
}

function person(
  alias: string, role: Role, city: string, ageMin: number, ageMax: number,
  seeks: string[], styles: string[], bio: string, photo: string, affinity: number,
  axes: number[], app: number, users: number, active: number
): Omit<ProfileRow, 'id' | 'email' | 'is_super'> {
  return {
    alias, role, city, age_min: ageMin, age_max: ageMax,
    seeks: JSON.stringify(seeks), styles: JSON.stringify(styles), bio, photo, affinity,
    axes: JSON.stringify(axes), verified_app: app, verified_users: users, active
  };
}

function rowById(id: number) {
  return db().prepare(`SELECT u.email, u.is_super, p.* FROM profiles p JOIN users u ON u.id = p.id WHERE p.id = ?`).get(id) as ProfileRow | undefined;
}

function publicProfile(row: ProfileRow, viewerId?: number) {
  const mutual = viewerId ? isMutual(viewerId, row.id) : false;
  const gallery = mutual || viewerId === row.id
    ? (db().prepare('SELECT id, url FROM gallery WHERE owner_id = ?').all(row.id) as { id: number; url: string }[])
    : [];
  return {
    id: row.id,
    alias: row.alias,
    role: row.role,
    city: row.city,
    ageMin: row.age_min,
    ageMax: row.age_max,
    seeks: JSON.parse(row.seeks) as string[],
    styles: JSON.parse(row.styles) as string[],
    bio: row.bio,
    photo: row.photo,
    affinity: row.affinity,
    axes: JSON.parse(row.axes) as number[],
    verifiedApp: Boolean(row.verified_app),
    verifiedUsers: Boolean(row.verified_users),
    active: Boolean(row.active),
    following: viewerId ? Boolean(db().prepare('SELECT 1 AS ok FROM follows WHERE follower_id = ? AND followed_id = ?').get(viewerId, row.id)) : false,
    followsYou: viewerId ? Boolean(db().prepare('SELECT 1 AS ok FROM follows WHERE follower_id = ? AND followed_id = ?').get(row.id, viewerId)) : false,
    galleryOpen: mutual || viewerId === row.id,
    gallery
  };
}

function isMutual(a: number, b: number) {
  const one = db().prepare('SELECT 1 AS ok FROM follows WHERE follower_id = ? AND followed_id = ?').get(a, b);
  const two = db().prepare('SELECT 1 AS ok FROM follows WHERE follower_id = ? AND followed_id = ?').get(b, a);
  return Boolean(one && two);
}

function canWrite(a: ProfileRow, b: ProfileRow) {
  return Boolean(a.active && b.active && (a.verified_app || b.verified_app));
}

function auth(req: Request, res: Response, next: NextFunction) {
  const id = readToken(req.header('authorization'));
  if (!id) return res.status(401).json({ error: 'Entra de nuevo.' });
  const row = rowById(id);
  if (!row) return res.status(401).json({ error: 'Entra de nuevo.' });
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
  app.get('/api/sway/health', (_req, res) => res.json({ ok: true }));

  app.post('/api/sway/signup', (req, res) => {
    const { email, password, alias, role, city, age, seeks, styles } = req.body || {};
    const years = Number(age);
    if (!email || !String(email).includes('@')) return res.status(400).json({ error: 'Escribe un correo.' });
    if (!password || String(password).length < 8) return res.status(400).json({ error: 'La contraseña necesita 8 caracteres.' });
    if (!alias || String(alias).trim().length < 2) return res.status(400).json({ error: 'Escribe el nombre.' });
    if (!['solo_male', 'solo_female', 'couple'].includes(role)) return res.status(400).json({ error: 'Elige quién entra.' });
    if (!Number.isFinite(years) || years < 18) return res.status(400).json({ error: 'La edad empieza en 18.' });
    try {
      const id = insertUser(String(email).trim().toLowerCase(), hashPassword(String(password)), 0, person(
        String(alias).trim(), role, city || 'Bogotá', years, years,
        Array.isArray(seeks) ? seeks : [], Array.isArray(styles) ? styles : [],
        'Cuenta nueva en Bogotá.', '', 70, [50, 50, 50, 50, 50], 0, 0, 1
      ));
      const row = rowById(id)!;
      res.json({ token: sign(id), profile: publicProfile(row, id), canSuper: false });
    } catch {
      res.status(400).json({ error: 'Ese correo ya está en la sala.' });
    }
  });

  app.post('/api/sway/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const user = db().prepare('SELECT id, password_hash, is_super FROM users WHERE email = ?').get(email) as { id: number; password_hash: string; is_super: number } | undefined;
    if (!user || !checkPassword(password, user.password_hash)) return res.status(401).json({ error: 'Correo o contraseña no coinciden.' });
    const row = rowById(user.id)!;
    res.json({ token: sign(user.id), profile: publicProfile(row, user.id), canSuper: Boolean(user.is_super) });
  });

  app.get('/api/sway/me', auth, (req, res) => {
    const row = viewer(req);
    res.json({ profile: publicProfile(row, row.id), canSuper: Boolean(row.is_super) });
  });

  app.get('/api/sway/people', auth, (req, res) => {
    const me = viewer(req);
    const city = String(req.query.city || '');
    const role = String(req.query.role || '');
    const verified = req.query.verified === '1';
    const rows = db().prepare(`SELECT u.email, u.is_super, p.* FROM profiles p JOIN users u ON u.id = p.id
      WHERE p.id != ? AND (? = '' OR p.city = ?) AND (? = '' OR p.role = ?) AND (? = 0 OR p.verified_app = 1)
      ORDER BY p.affinity DESC`).all(me.id, city, city, role, role, verified ? 1 : 0) as ProfileRow[];
    res.json({ people: rows.map((row) => publicProfile(row, me.id)) });
  });

  app.get('/api/sway/profiles/:id', auth, (req, res) => {
    const row = rowById(Number(req.params.id));
    if (!row) return res.status(404).json({ error: 'No está en la sala.' });
    const me = viewer(req);
    const posts = postsOf(row.id, me.id);
    res.json({ profile: publicProfile(row, me.id), posts, chatOpen: canWrite(me, row) || canWrite(row, me) });
  });

  app.patch('/api/sway/profiles/:id', auth, superMode, (req, res) => {
    const row = rowById(Number(req.params.id));
    if (!row) return res.status(404).json({ error: 'No está en la sala.' });
    const body = req.body || {};
    db().prepare(`UPDATE profiles SET alias = ?, bio = ?, city = ?, affinity = ?, axes = ?, verified_app = ?, verified_users = ?, active = ?, styles = ?, seeks = ? WHERE id = ?`).run(
      body.alias ?? row.alias,
      body.bio ?? row.bio,
      body.city ?? row.city,
      Number.isFinite(Number(body.affinity)) ? Number(body.affinity) : row.affinity,
      Array.isArray(body.axes) ? JSON.stringify(body.axes) : row.axes,
      body.verifiedApp === undefined ? row.verified_app : body.verifiedApp ? 1 : 0,
      body.verifiedUsers === undefined ? row.verified_users : body.verifiedUsers ? 1 : 0,
      body.active === undefined ? row.active : body.active ? 1 : 0,
      Array.isArray(body.styles) ? JSON.stringify(body.styles) : row.styles,
      Array.isArray(body.seeks) ? JSON.stringify(body.seeks) : row.seeks,
      row.id
    );
    res.json({ profile: publicProfile(rowById(row.id)!, viewer(req).id) });
  });

  app.post('/api/sway/follow/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    if (id === me.id) return res.status(400).json({ error: 'No te sigues a ti.' });
    db().prepare('INSERT OR IGNORE INTO follows (follower_id, followed_id) VALUES (?, ?)').run(me.id, id);
    res.json({ profile: publicProfile(rowById(id)!, me.id) });
  });

  app.delete('/api/sway/follow/:id', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    db().prepare('DELETE FROM follows WHERE follower_id = ? AND followed_id = ?').run(me.id, id);
    res.json({ profile: publicProfile(rowById(id)!, me.id) });
  });

  app.get('/api/sway/feed', auth, (req, res) => {
    const me = viewer(req);
    const tab = String(req.query.tab || 'general');
    if (tab === 'eventos') {
      const events = db().prepare(`SELECT e.id, e.title, e.day, e.city, e.audience, e.spots, p.alias AS host
        FROM events e JOIN profiles p ON p.id = e.host_id ORDER BY e.id DESC`).all();
      return res.json({ events });
    }
    const rows = tab === 'seguidos'
      ? db().prepare(`SELECT * FROM posts WHERE author_id IN (SELECT followed_id FROM follows WHERE follower_id = ?) ORDER BY created_at DESC`).all(me.id)
      : db().prepare('SELECT * FROM posts ORDER BY created_at DESC').all();
    res.json({ posts: (rows as { id: number; author_id: number; body: string; created_at: string }[]).map((post) => postCard(post, me.id)) });
  });

  app.post('/api/sway/posts', auth, (req, res) => {
    const me = viewer(req);
    const body = String(req.body?.body || '').trim();
    if (body.length < 2) return res.status(400).json({ error: 'Escribe el post.' });
    const result = db().prepare('INSERT INTO posts (author_id, body) VALUES (?, ?)').run(me.id, body);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(Number(result.lastInsertRowid)) as { id: number; author_id: number; body: string; created_at: string };
    res.json({ post: postCard(post, me.id) });
  });

  app.post('/api/sway/posts/:id/react', auth, (req, res) => {
    const me = viewer(req);
    const id = Number(req.params.id);
    const kind = req.body?.kind === 'dislike' ? 'dislike' : 'like';
    const current = db().prepare('SELECT kind FROM reactions WHERE post_id = ? AND user_id = ?').get(id, me.id) as { kind: string } | undefined;
    if (current?.kind === kind) db().prepare('DELETE FROM reactions WHERE post_id = ? AND user_id = ?').run(id, me.id);
    else db().prepare('INSERT INTO reactions (post_id, user_id, kind) VALUES (?, ?, ?) ON CONFLICT(post_id, user_id) DO UPDATE SET kind = excluded.kind').run(id, me.id, kind);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as { id: number; author_id: number; body: string; created_at: string };
    res.json({ post: postCard(post, me.id) });
  });

  app.post('/api/sway/posts/:id/comments', auth, (req, res) => {
    const me = viewer(req);
    const body = String(req.body?.body || '').trim();
    if (body.length < 1) return res.status(400).json({ error: 'Escribe el comentario.' });
    db().prepare('INSERT INTO comments (post_id, author_id, body) VALUES (?, ?, ?)').run(Number(req.params.id), me.id, body);
    const post = db().prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id)) as { id: number; author_id: number; body: string; created_at: string };
    res.json({ post: postCard(post, me.id) });
  });

  app.get('/api/sway/messages/:id', auth, (req, res) => {
    const me = viewer(req);
    const other = rowById(Number(req.params.id));
    if (!other) return res.status(404).json({ error: 'No está en la sala.' });
    if (other.id !== me.id && !canWrite(me, other)) return res.status(403).json({ error: 'El chat se abre si los dos están activos y alguno tiene la verificación de la app.' });
    const messages = db().prepare(`SELECT id, sender_id AS senderId, body, created_at AS at FROM messages
      WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?) ORDER BY id`).all(me.id, other.id, other.id, me.id);
    res.json({ messages, chatOpen: true });
  });

  app.post('/api/sway/messages/:id', auth, (req, res) => {
    const me = viewer(req);
    const other = rowById(Number(req.params.id));
    if (!other) return res.status(404).json({ error: 'No está en la sala.' });
    if (!canWrite(me, other)) return res.status(403).json({ error: 'El chat se abre si los dos están activos y alguno tiene la verificación de la app.' });
    const body = String(req.body?.body || '').trim();
    if (!body) return res.status(400).json({ error: 'Escribe el mensaje.' });
    db().prepare('INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)').run(me.id, other.id, body);
    res.json({ ok: true });
  });

  app.get('/api/sway/notices', auth, (req, res) => {
    const me = viewer(req);
    const messages = db().prepare(`SELECT m.id, p.alias, p.photo, m.body, m.created_at AS at
      FROM messages m JOIN profiles p ON p.id = m.sender_id WHERE m.recipient_id = ? ORDER BY m.id DESC LIMIT 8`).all(me.id) as { id: number; alias: string; photo: string; body: string; at: string }[];
    const follows = db().prepare(`SELECT f.follower_id AS id, p.alias, p.photo, f.created_at AS at
      FROM follows f JOIN profiles p ON p.id = f.follower_id WHERE f.followed_id = ? ORDER BY f.created_at DESC LIMIT 8`).all(me.id) as { id: number; alias: string; photo: string; at: string }[];
    res.json({
      notices: [
        ...messages.map((item) => ({ id: `m${item.id}`, alias: item.alias, photo: item.photo, text: item.body, at: item.at })),
        ...follows.map((item) => ({ id: `f${item.id}`, alias: item.alias, photo: item.photo, text: 'Empezó a seguirte.', at: item.at }))
      ]
    });
  });

  app.get('/api/sway/strip', auth, (req, res) => {
    const me = viewer(req);
    const rows = db().prepare(`SELECT u.email, u.is_super, p.* FROM profiles p JOIN users u ON u.id = p.id WHERE p.id != ? ORDER BY p.affinity DESC LIMIT 4`).all(me.id) as ProfileRow[];
    res.json({ people: rows.map((row) => publicProfile(row, me.id)) });
  });
}

function postsOf(authorId: number, viewerId: number) {
  const rows = db().prepare('SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC').all(authorId) as { id: number; author_id: number; body: string; created_at: string }[];
  return rows.map((post) => postCard(post, viewerId));
}

function postCard(post: { id: number; author_id: number; body: string; created_at: string }, viewerId: number) {
  const author = rowById(post.author_id)!;
  const likes = db().prepare("SELECT COUNT(*) AS n FROM reactions WHERE post_id = ? AND kind = 'like'").get(post.id) as { n: number };
  const dislikes = db().prepare("SELECT COUNT(*) AS n FROM reactions WHERE post_id = ? AND kind = 'dislike'").get(post.id) as { n: number };
  const mine = db().prepare('SELECT kind FROM reactions WHERE post_id = ? AND user_id = ?').get(post.id, viewerId) as { kind: string } | undefined;
  const comments = db().prepare(`SELECT c.id, c.body, p.alias FROM comments c JOIN profiles p ON p.id = c.author_id WHERE c.post_id = ? ORDER BY c.id`).all(post.id) as { id: number; body: string; alias: string }[];
  return {
    id: post.id,
    body: post.body,
    at: post.created_at,
    author: { id: author.id, alias: author.alias, photo: author.photo, affinity: author.affinity },
    likes: likes.n,
    dislikes: dislikes.n,
    mine: mine?.kind || null,
    comments
  };
}
