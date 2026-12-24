// Optional development convenience: a real PostgreSQL server confined to this project.
import EmbeddedPostgres from 'embedded-postgres';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
const root = path.resolve('.local-db');
await mkdir(root, { recursive: true });
let settings;
try { settings = JSON.parse(await readFile(path.join(root, 'settings.json'), 'utf8')); }
catch (e) {
  if (e.code !== 'ENOENT') throw e;
  settings = { password: randomBytes(24).toString('hex') };
  await writeFile(path.join(root, 'settings.json'), JSON.stringify(settings), { flag: 'wx', mode: 0o600 });
}
const database = new EmbeddedPostgres({ databaseDir: path.join(root, 'data'), user: 'sweety',
  password: settings.password, port: 55432, persistent: true, authMethod: 'scram-sha-256',
  postgresFlags: ['-c', 'listen_addresses=127.0.0.1'], onLog: () => {}, onError: () => {} });
try { await access(path.join(root, 'data', 'PG_VERSION')); }
catch { await database.initialise(); }
await database.start();
const client = database.getPgClient();
await client.connect();
for (const name of ['sweety', 'sweety_test']) {
  const result = await client.query('SELECT 1 FROM pg_database WHERE datname=$1', [name]);
  if (!result.rowCount) await database.createDatabase(name);
}
await client.end();
const env = [
  'DATABASE_URL=postgres://sweety:' + settings.password + '@127.0.0.1:55432/sweety',
  'TEST_DATABASE_URL=postgres://sweety:' + settings.password + '@127.0.0.1:55432/sweety_test',
  'PORT=3001', 'APP_ORIGIN=http://localhost:5173', 'NODE_ENV=development', ''
].join('\n');
try { await writeFile('.env', env, { flag: 'wx', mode: 0o600 }); }
catch (e) { if (e.code !== 'EEXIST') throw e; console.log('Existing .env preserved.'); }
console.log('Local PostgreSQL listening on 127.0.0.1:55432. Data stays in .local-db/. Ctrl+C to stop.');
process.on('SIGINT', async () => { await database.stop(); process.exit(0); });
process.on('SIGTERM', async () => { await database.stop(); process.exit(0); });
