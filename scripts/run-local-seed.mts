import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { mountSway } from '../src/server/swayDb.ts';

const app = express();
mountSway(app);

const dbPath = path.join(process.cwd(), 'data', 'sway.sqlite');
const d = new DatabaseSync(dbPath);
const cols = d.prepare('PRAGMA table_info(users)').all() as { name: string }[];
const demo = d.prepare('SELECT COUNT(*) AS n FROM users WHERE demo_seed = 1').get() as { n: number };
const byEmail = d.prepare(`SELECT COUNT(*) AS n FROM users WHERE email LIKE '%@sway.demo'`).get() as { n: number };
console.log('user cols:', cols.map((c) => c.name).join(', '));
console.log('demo_seed users:', demo.n, 'demo emails:', byEmail.n);