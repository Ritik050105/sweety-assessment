import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createPool } from './db.js';
import { runtimeConfig } from './runtime.js';
const config = runtimeConfig();
const pool = createPool();
const app = createApp(pool, config);
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
app.use(express.static(dist, { index:false }));
app.get(['/', '/privacy', '/terms'], (req, res) => res.sendFile(dist + 'index.html'));
app.use((req,res) => {
  if (req.method === 'GET' && req.accepts('html')) return res.status(404).sendFile(dist + 'index.html');
  res.status(404).json({ error:'Page not found.' });
});
const server = app.listen(config.port, config.host, () => console.log('Sweety listening on port ' + config.port));
function stop() { server.close(async () => { await pool.end(); }); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
