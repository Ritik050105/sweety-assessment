import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { createPool } from './db.js';
import { SLOTS, todayUTC, reportRange } from './domain.js';
const pool = createPool();
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const email = 'demo@sweety.example';
  const existing = await client.query('SELECT id FROM users WHERE email=$1', [email]);
  if (existing.rowCount) {
    console.log('Demo account already exists; existing data left unchanged.');
  } else {
    const userId = randomUUID();
    const password = 'SweetyDemo2026!';
    await client.query('INSERT INTO users(id,name,email,password_hash) VALUES($1,$2,$3,$4)',
      [userId, 'Demo User', email, await bcrypt.hash(password, 12)]);
    const today = todayUTC();
    const previous = reportRange('monthly', today);
    const dates = [...new Set([today, today.slice(0,7)+'-01', previous.start, previous.end])];
    for (let d=0; d<dates.length; d++) for (let s=0; s<SLOTS.length; s++)
      await client.query('INSERT INTO readings(id,user_id,date,slot,value) VALUES($1,$2,$3,$4,$5)',
        [randomUUID(), userId, dates[d], SLOTS[s], 85 + d*8 + s*13]);
    console.log('Synthetic demo ready: demo@sweety.example / SweetyDemo2026!');
  }
  await client.query('COMMIT');
} catch (error) { await client.query('ROLLBACK'); throw error; }
finally { client.release(); await pool.end(); }
