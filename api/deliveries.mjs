// Expert Fence Supply delivery tracking (Vercel Function) — private page at /expert-fence-supply.html/tracking
//
// How it works:
//  1. Sign in with the shared username + password. They live ONLY in Vercel environment variables
//     DELIVERY_USER and DELIVERY_PASS (never in this public repo). Sign-in returns a signed token valid 12 hours.
//  2. The office saves a delivery under its invoice number and ticks "Authorize". Until then the invoice
//     shows nothing to anyone tracking it.
//  3. Tracking by invoice number returns the authorized delivery (no prices are ever stored here).
//  4. Geotab: when the truck leaves, the office pastes the MyGeotab "share asset location" link; it shows
//     as "See truck live" while the delivery is Out for delivery.
//
// Storage: Upstash Redis (same KV_REST_API_URL / KV_REST_API_TOKEN as the lead tracker).
//   delivery:<INV>  JSON delivery
//   deliveries      sorted set of invoice numbers by last update (ms)

import { createHmac, timingSafeEqual } from 'node:crypto';

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const USER = (process.env.DELIVERY_USER || '').trim().toLowerCase();
const PASS = process.env.DELIVERY_PASS || '';
const HOURS = 12;

export const STEPS = ['Order placed', 'Authorized', 'Preparing in yard', 'Loaded on truck', 'Out for delivery', 'Delivered'];

const ok = (extra = {}) => Response.json({ success: 'true', ...extra }, { headers: { 'Cache-Control': 'no-store' } });
const fail = (message, status = 400) => Response.json({ success: 'false', message }, { status, headers: { 'Cache-Control': 'no-store' } });

// Signing key derived from the password itself plus RESEND_API_KEY: changing the password signs everyone out.
const key = () => createHmac('sha256', 'expert-fence-deliveries').update(PASS + '|' + (process.env.RESEND_API_KEY || '')).digest();
const mac = (s) => createHmac('sha256', key()).update(s).digest('base64url');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

function makeToken() {
  const body = Buffer.from(JSON.stringify({ u: USER, x: Date.now() + HOURS * 3_600_000 })).toString('base64url');
  return `${body}.${mac(body)}`;
}
function signedIn(request) {
  if (!USER || !PASS) return false;
  const t = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [body, sig] = t.split('.');
  if (!body || !sig || !same(sig, mac(body))) return false;
  try { const { u, x } = JSON.parse(Buffer.from(body, 'base64url').toString()); return u === USER && x > Date.now(); } catch { return false; }
}

async function redis(cmds) {
  if (!URL_ || !TOKEN) throw new Error('Delivery storage is not connected');
  const res = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  const out = await res.json();
  const err = out.find((r) => r.error);
  if (err) throw new Error(`Redis ${err.error}`);
  return out.map((r) => r.result);
}

const norm = (s) => String(s || '').trim().replace(/^#/, '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
const txt = (s, n = 300) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);

async function getDelivery(inv) {
  const [v] = await redis([['GET', `delivery:${inv}`]]);
  return v ? JSON.parse(v) : null;
}

// What a customer sees: no phone, no yardero, no internal fields.
const publicView = (d) => ({
  inv: d.inv, step: d.step, times: d.times || {}, date: d.date, win: d.win, addr: d.addr,
  truck: d.truck, driver: d.driver, items: d.items, notes: d.notes,
  geo: d.step === 4 && /^https:\/\//i.test(d.geo || '') ? d.geo : '',
});

// GET /api/deliveries?inv=10482  → tracking (authorized only)
// GET /api/deliveries?all=1      → office list
export async function GET(request) {
  if (!signedIn(request)) return fail('Please sign in again.', 401);
  const u = new URL(request.url);
  try {
    if (u.searchParams.get('all')) {
      const [invs] = await redis([['ZRANGE', 'deliveries', '0', '299', 'REV']]);
      if (!invs || !invs.length) return ok({ deliveries: [] });
      const vals = await redis(invs.map((i) => ['GET', `delivery:${i}`]));
      return ok({ deliveries: vals.filter(Boolean).map((v) => JSON.parse(v)) });
    }
    const inv = norm(u.searchParams.get('inv'));
    if (!inv) return fail('Enter an invoice number.');
    const d = await getDelivery(inv);
    if (!d || !d.auth) return ok({ found: false, inv });
    return ok({ found: true, delivery: publicView(d) });
  } catch (err) {
    console.error('deliveries GET', err);
    return fail('Tracking is temporarily unavailable. Please call (703) 751-3008.', 503);
  }
}

// POST {action:"login", user, pass}
// POST {action:"save", delivery}            (signed in)
// POST {action:"step", inv, dir: 1 | -1}   (signed in)
// POST {action:"delete", inv}              (signed in)
export async function POST(request) {
  let b = {};
  try { b = await request.json(); } catch {}
  const action = String(b.action || '');

  if (action === 'login') {
    if (!USER || !PASS) return fail('Sign-in is not set up yet (DELIVERY_USER / DELIVERY_PASS missing in Vercel).', 503);
    await new Promise((r) => setTimeout(r, 400)); // slows down password guessing
    if (same(String(b.user || '').trim().toLowerCase(), USER) && same(String(b.pass || ''), PASS)) return ok({ token: makeToken(), hours: HOURS });
    return fail('Wrong username or password.', 401);
  }

  if (!signedIn(request)) return fail('Please sign in again.', 401);
  const stamp = new Date().toISOString();

  try {
    if (action === 'save') {
      const n = b.delivery || {};
      const inv = norm(n.inv);
      if (!inv) return fail('Invoice number is required.');
      const geo = txt(n.geo, 600);
      if (geo && !/^https:\/\//i.test(geo)) return fail('The Geotab link must start with https://');
      const old = (await getDelivery(inv)) || { inv, created: stamp, step: 0, times: { 0: stamp } };
      const d = {
        ...old, inv,
        cust: txt(n.cust, 120), phone: txt(n.phone, 40), addr: txt(n.addr, 200), date: txt(n.date, 10),
        win: txt(n.win, 40), truck: txt(n.truck, 60), driver: txt(n.driver, 60), yard: txt(n.yard, 60),
        items: txt(n.items, 4000), notes: txt(n.notes, 600), geo, auth: !!n.auth, updated: stamp,
        times: { ...(old.times || {}) },
      };
      if (d.auth && d.step < 1) { d.step = 1; d.times[1] = stamp; }
      if (!d.auth) d.step = 0;
      await redis([['SET', `delivery:${inv}`, JSON.stringify(d)], ['ZADD', 'deliveries', String(Date.now()), inv]]);
      return ok({ delivery: d });
    }

    if (action === 'step') {
      const inv = norm(b.inv);
      const d = await getDelivery(inv);
      if (!d) return fail('Invoice not found.', 404);
      if (!d.auth) return fail('Authorize the delivery first.');
      const dir = Number(b.dir) === -1 ? -1 : 1;
      const next = Math.max(1, Math.min(5, d.step + dir));
      if (next === d.step) return ok({ delivery: d });
      d.times = { ...(d.times || {}) };
      if (dir === 1) d.times[next] = stamp; else delete d.times[d.step];
      d.step = next; d.updated = stamp;
      await redis([['SET', `delivery:${inv}`, JSON.stringify(d)], ['ZADD', 'deliveries', String(Date.now()), inv]]);
      return ok({ delivery: d });
    }

    if (action === 'delete') {
      const inv = norm(b.inv);
      await redis([['DEL', `delivery:${inv}`], ['ZREM', 'deliveries', inv]]);
      return ok();
    }
  } catch (err) {
    console.error('deliveries POST', err);
    return fail('Could not save. Please try again.', 503);
  }
  return fail('Unknown action.');
}
