import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { createApp } from '../server/app.js';
import { SLOTS } from '../server/domain.js';

if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL to a dedicated test database.');
const schemaName = 'sweety_test_' + randomUUID().replaceAll('-', '');
const admin = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
let pool, server, base, alice, bob, aliceId, bobId;
const origin = 'http://localhost:5173';
const date = '2026-10-15';
async function request(path, { cookie, method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(base + path, { method,
    headers: { origin, 'x-sweety-request': '1', 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  return { status: response.status, data: response.status === 204 ? null : await response.json(),
    cookie: response.headers.get('set-cookie')?.split(';')[0], headers: response.headers };
}
const reading = (value = 100, slot = SLOTS[0], day = date) => ({ value, slot, date: day });
before(async () => {
  await admin.query('CREATE SCHEMA "' + schemaName + '"');
  pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, options: '-c search_path=' + schemaName });
  await pool.query(await readFile(new URL('../server/schema.sql', import.meta.url), 'utf8'));
  server = createApp(pool, { origin, now: () => new Date('2026-12-24T12:00:00Z') }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/api';
  for (const name of ['alice','bob']) {
    const result = await request('/auth/register', { method: 'POST', body: { name, email: name + '@example.test', password: 'testing-password' } });
    assert.equal(result.status, 201);
    if (name === 'alice') { alice = result.cookie; aliceId = result.data.user.id; }
    else { bob = result.cookie; bobId = result.data.user.id; }
  }
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (pool) await pool.end();
  await admin.query('DROP SCHEMA IF EXISTS "' + schemaName + '" CASCADE');
  await admin.end();
});

test('real HTTP entry point: authentication, bcrypt, normalized email and cookie flags', async () => {
  assert.equal((await request('/readings?date=' + date)).status, 401);
  const stored = (await pool.query('SELECT password_hash FROM users WHERE id=$1', [aliceId])).rows[0].password_hash;
  assert.notEqual(stored, 'testing-password');
  assert.ok(await bcrypt.compare('testing-password', stored));
  assert.equal((await request('/auth/login', { method:'POST', body:{ email:'alice@example.test', password:'wrong-password' } })).status, 401);
  const login = await request('/auth/login', { method:'POST', body:{ email:'ALICE@example.test', password:'testing-password' } });
  assert.equal(login.status, 200);
  assert.match(login.headers.get('set-cookie'), /HttpOnly/);
  assert.match(login.headers.get('set-cookie'), /SameSite=Strict/);
  assert.equal((await request('/auth/register', { method:'POST', body:{ name:'Other', email:'ALICE@example.test', password:'testing-password' } })).status, 409);
  assert.equal((await request('/auth/logout', { cookie:login.cookie, method:'POST' })).status, 204);
  assert.equal((await request('/auth/me', { cookie:login.cookie })).status, 401);
});
test('rejects cross-origin mutations and clear invalid input', async () => {
  assert.equal((await request('/readings', { cookie:alice, method:'POST', body:reading(), headers:{ origin:'http://evil.example' } })).status, 403);
  for (const value of ['', null, 39, 601, 100.5, '100']) {
    const result = await request('/readings', { cookie:alice, method:'POST', body:reading(value) });
    assert.equal(result.status, 400); assert.ok(result.data.error);
  }
  for (const day of ['2026-02-30', '2026-12-25']) assert.equal((await request('/readings', { cookie:alice, method:'POST', body:reading(100,SLOTS[0],day) })).status, 400);
});
test('CRUD is scoped to authenticated owner, including reports and spoofed owner fields', async () => {
  const created = await request('/readings', { cookie:alice, method:'POST', body:{ ...reading(40), user_id:bobId } });
  assert.equal(created.status, 201);
  const id = created.data.reading.id;
  assert.equal((await request('/readings?date=' + date, { cookie:bob })).data.readings.length, 0);
  assert.equal((await request('/reports?type=daily&date=' + date, { cookie:bob })).data.count, 0);
  assert.equal((await request('/readings/' + id, { cookie:bob, method:'PUT', body:reading(600) })).status, 404);
  assert.equal((await request('/readings/' + id, { cookie:bob, method:'DELETE' })).status, 404);
  assert.equal((await request('/readings/' + id, { cookie:alice, method:'PUT', body:reading(600) })).data.reading.value, 600);
  assert.equal((await request('/readings/' + id, { cookie:alice, method:'DELETE' })).status, 204);
  assert.equal((await request('/readings/' + id, { cookie:alice, method:'DELETE' })).status, 404);
});
test('concurrent duplicate slots allow one insert; four slots cap daily entries', async () => {
  const results = await Promise.all([1,2].map(() => request('/readings', { cookie:alice, method:'POST', body:reading() })));
  assert.deepEqual(results.map(r => r.status).sort(), [201,409]);
  for (const slot of SLOTS.slice(1)) assert.equal((await request('/readings', { cookie:alice, method:'POST', body:reading(110,slot) })).status, 201);
  assert.equal((await request('/readings', { cookie:alice, method:'POST', body:reading(120,SLOTS[3]) })).status, 409);
  const rows = (await request('/readings?date=' + date, { cookie:alice })).data.readings;
  assert.equal(rows.length, 4);
  assert.equal((await request('/readings/' + rows[0].id, { cookie:alice, method:'PUT', body:reading(90,SLOTS[1]) })).status, 409);
  assert.equal((await request('/readings', { cookie:bob, method:'POST', body:reading(600) })).status, 201);
});
test('report boundaries, rounded average, slot list and empty-state nulls', async () => {
  for (const [day,value] of [['2026-10-01',101],['2026-10-16',500],['2026-09-01',70],['2026-09-30',90],['2026-08-31',600]])
    assert.equal((await request('/readings', { cookie:alice, method:'POST', body:reading(value,SLOTS[0],day) })).status, 201);
  const daily = (await request('/reports?type=daily&date=' + date, { cookie:alice })).data;
  assert.equal(daily.count, 4); assert.equal(daily.average,107.5); assert.equal(daily.highest,110); assert.equal(daily.lowest,100);
  assert.deepEqual(daily.readings.map(r => r.slot), SLOTS);
  const mtd = (await request('/reports?type=month-to-date&date=' + date, { cookie:alice })).data;
  assert.equal(mtd.count,5); assert.equal(mtd.average,106.2);
  const monthly = (await request('/reports?type=monthly&date=' + date, { cookie:alice })).data;
  assert.equal(monthly.count,2); assert.equal(monthly.average,80);
  const empty = (await request('/reports?type=daily&date=2020-01-01', { cookie:alice })).data;
  assert.equal(empty.count,0); assert.equal(empty.average,null); assert.equal(empty.highest,null); assert.equal(empty.lowest,null);
});
test('database independently rejects invalid values, dates, slots and duplicate slots', async () => {
  for (const [day,slot,value] of [['2026-01-01',SLOTS[0],39],['2099-01-01',SLOTS[0],100],['2026-01-01','Invalid',100]]) {
    await assert.rejects(pool.query('INSERT INTO readings(id,user_id,date,slot,value) VALUES($1,$2,$3,$4,$5)',
      [randomUUID(),aliceId,day,slot,value]), error => error.code === '23514');
  }
  await assert.rejects(pool.query('INSERT INTO readings(id,user_id,date,slot,value) VALUES($1,$2,$3,$4,$5)',
    [randomUUID(),aliceId,date,SLOTS[0],100]), error => error.code === '23505');
});
test('expired sessions cannot read any records', async () => {
  const login = await request('/auth/login', { method:'POST', body:{ email:'bob@example.test', password:'testing-password' } });
  await pool.query("UPDATE sessions SET expires_at='2000-01-01' WHERE user_id=$1", [bobId]);
  assert.equal((await request('/auth/me', { cookie:login.cookie })).status,401);
});
