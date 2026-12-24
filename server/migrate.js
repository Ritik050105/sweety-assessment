import { readFile } from 'node:fs/promises';
import { createPool } from './db.js';
export const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
const pool = createPool();
try { await pool.query(schema); console.log('Database schema is ready.'); }
finally { await pool.end(); }
