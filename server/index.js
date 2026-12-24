import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createPool } from './db.js';
const pool = createPool();
const app = createApp(pool);
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
app.use(express.static(dist));
app.get('/', (req, res) => res.sendFile(dist + 'index.html'));
const server = app.listen(Number(process.env.PORT || 3001), '127.0.0.1', () => console.log('Sweety API: http://localhost:' + (process.env.PORT || 3001)));
async function stop() { server.close(); await pool.end(); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
