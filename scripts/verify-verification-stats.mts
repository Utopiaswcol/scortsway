import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { mountSway } from '../src/server/swayDb.ts';

const app = express();
mountSway(app);

const d = new DatabaseSync(path.join(process.cwd(), 'data', 'sway.sqlite'));
const demo = d.prepare(`SELECT COUNT(*) AS n FROM users WHERE demo_seed = 1`).get() as { n: number };
const official = d.prepare(
  `SELECT COUNT(*) AS n FROM profiles p JOIN users u ON u.id = p.id WHERE u.demo_seed = 1 AND p.verified_app = 1`
).get() as { n: number };
const community = d.prepare(
  `SELECT COUNT(*) AS n FROM profiles p JOIN users u ON u.id = p.id WHERE u.demo_seed = 1 AND p.verified_users = 1`
).get() as { n: number };
const reqs = d.prepare(
  `SELECT status, COUNT(*) AS n FROM verification_requests
   WHERE user_id IN (SELECT id FROM users WHERE demo_seed = 1)
   GROUP BY status`
).all();
const vouches = d.prepare(
  `SELECT COUNT(*) AS n FROM verifications WHERE kind = 'user'
   AND subject_id IN (SELECT id FROM users WHERE demo_seed = 1)`
).get() as { n: number };

console.log(JSON.stringify({ demo: demo.n, official: official.n, community: community.n, requests: reqs, communityVouches: vouches.n }, null, 2));
void app;