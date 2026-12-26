import express from 'express';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { InputError, validateReading, validateDate, reportRange, todayUTC, SLOTS } from './domain.js';

const cookieName = 'sweety_session';
const digest = token => createHash('sha256').update(token).digest('hex');
const readingColumns = 'id, date::text, slot, value';

function credentials(body, registering) {
  const { name, email, password } = body ?? {};
  if (registering && (typeof name !== 'string' || !name.trim() || name.trim().length > 100))
    throw new InputError('Please enter a name of 1–100 characters.');
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    throw new InputError('Please enter a valid email address.');
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72)
    throw new InputError('Use a password of at least 8 characters and at most 72 UTF-8 bytes.');
  return { name: typeof name === 'string' ? name.trim() : undefined, email: email.trim().toLowerCase(), password };
}

export function createApp(pool, { origin = process.env.APP_ORIGIN || 'http://localhost:5173',
  production = process.env.NODE_ENV === 'production', trustProxyHops = 0, now = () => new Date() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxyHops);
  app.use(helmet());
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());
  const cookieOptions = { httpOnly: true, secure: production, sameSite: 'strict', path: '/' };
  // Browser mutations must originate in this app. JSON + a custom header also block simple cross-site forms.
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      (req.get('origin') !== origin || req.get('x-sweety-request') !== '1'))
      return res.status(403).json({ error: 'Request origin is not allowed.' });
    next();
  });
  const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8',
    legacyHeaders: false, message: { error: 'Too many login attempts. Try again in 15 minutes.' } });
  // A fixed dummy hash keeps missing-account login checks on the bcrypt path as well.
  const dummyHash = bcrypt.hashSync('dummy-password-not-a-user', 12);
  async function issueSession(res, user) {
    await pool.query('DELETE FROM sessions WHERE expires_at <= $1', [now()]);
    const token = randomBytes(32).toString('hex');
    const expires = new Date(now().getTime() + 7 * 86400000);
    await pool.query('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,$3)',
      [digest(token), user.id, expires]);
    res.cookie(cookieName, token, { ...cookieOptions, expires });
  }
  app.get('/api/health', async (req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', today: todayUTC(now()), timezone: 'UTC' });
  });
  app.post('/api/auth/register', authLimit, async (req, res) => {
    const { name, email, password } = credentials(req.body, true);
    const hash = await bcrypt.hash(password, 12);
    let user;
    try {
      ({ rows: [user] } = await pool.query(
        'INSERT INTO users(id,name,email,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email',
        [randomUUID(), name, email, hash]));
    } catch (error) {
      if (error.code === '23505') throw new InputError('An account with this email already exists.', 409);
      throw error;
    }
    await issueSession(res, user);
    res.status(201).json({ user });
  });
  app.post('/api/auth/login', authLimit, async (req, res) => {
    const { email, password } = credentials(req.body, false);
    const { rows: [user] } = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
    const valid = await bcrypt.compare(password, user?.password_hash ?? dummyHash);
    if (!user || !valid) throw new InputError('Email or password is incorrect.', 401);
    // Rotate a pre-existing session on login.
    if (req.cookies[cookieName]) await pool.query('DELETE FROM sessions WHERE token_hash=$1', [digest(req.cookies[cookieName])]);
    await issueSession(res, user);
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  });
  app.post('/api/auth/logout', async (req, res) => {
    if (req.cookies[cookieName]) await pool.query('DELETE FROM sessions WHERE token_hash=$1', [digest(req.cookies[cookieName])]);
    res.clearCookie(cookieName, cookieOptions).status(204).end();
  });
  app.use('/api', async (req, res, next) => {
    const token = req.cookies[cookieName];
    if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new InputError('Please log in to continue.', 401);
    const { rows: [user] } = await pool.query(
      'SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>$2',
      [digest(token), now()]);
    if (!user) throw new InputError('Your session has expired. Please log in again.', 401);
    req.user = user;
    next();
  });
  app.get('/api/auth/me', (req, res) => res.json({ user: req.user, today: todayUTC(now()) }));
  app.get('/api/readings', async (req, res) => {
    const date = validateDate(req.query.date, todayUTC(now()));
    const { rows } = await pool.query(
      'SELECT ' + readingColumns + ' FROM readings WHERE user_id=$1 AND date=$2 ORDER BY array_position($3::text[],slot)',
      [req.user.id, date, SLOTS]);
    res.json({ readings: rows });
  });
  app.post('/api/readings', async (req, res) => {
    const { date, slot, value } = validateReading(req.body, todayUTC(now()));
    const { rows: [reading] } = await pool.query(
      'INSERT INTO readings(id,user_id,date,slot,value) VALUES($1,$2,$3,$4,$5) RETURNING ' + readingColumns,
      [randomUUID(), req.user.id, date, slot, value]);
    res.status(201).json({ reading });
  });
  // Every mutation uses BOTH id and authenticated user id; caller-supplied user_id is ignored.
  app.param('id', (req, res, next, id) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      return next(new InputError('Reading not found.', 404));
    next();
  });
  app.put('/api/readings/:id', async (req, res) => {
    const { date, slot, value } = validateReading(req.body, todayUTC(now()));
    const { rows: [reading] } = await pool.query(
      'UPDATE readings SET date=$1,slot=$2,value=$3 WHERE id=$4 AND user_id=$5 RETURNING ' + readingColumns,
      [date, slot, value, req.params.id, req.user.id]);
    if (!reading) throw new InputError('Reading not found.', 404);
    res.json({ reading });
  });
  app.delete('/api/readings/:id', async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM readings WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (!rowCount) throw new InputError('Reading not found.', 404);
    res.status(204).end();
  });
  app.get('/api/reports', async (req, res) => {
    const range = reportRange(req.query.type, req.query.date, todayUTC(now()));
    const { rows: [summary] } = await pool.query(
      'SELECT max(value) AS highest,min(value) AS lowest,round(avg(value),1)::float AS average,count(*)::int AS count FROM readings WHERE user_id=$1 AND date BETWEEN $2 AND $3',
      [req.user.id, range.start, range.end]);
    let readings = [];
    if (req.query.type === 'daily') {
      ({ rows: readings } = await pool.query(
        'SELECT ' + readingColumns + ' FROM readings WHERE user_id=$1 AND date=$2 ORDER BY array_position($3::text[],slot)',
        [req.user.id, range.start, SLOTS]));
    }
    res.json({ ...range, ...summary, readings });
  });
  app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use((error, req, res, next) => {
    if (error.code === '23505') return res.status(409).json({
      error: 'You already have a reading in this slot for this date. You can add only 4 readings per day.' });
    if (error.code === '23514') return res.status(400).json({ error: 'The reading does not meet the date, slot or glucose rules.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Please send valid JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
    if (error instanceof InputError) return res.status(error.status).json({ error: error.message });
    // Do not log passwords, cookies, request bodies or database connection strings.
    console.error('Request failed:', error.code || error.name);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
