import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const ACCESS_USERNAME = (process.env.ACCESS_USERNAME || 'admin').trim();
const ACCESS_PIN = (process.env.ACCESS_PIN || '123456').trim();
const SESSION_SECRET = process.env.SESSION_SECRET || 'daftar-hadir-default-secret-change-on-deploy';
const COOKIE_NAME = 'dh_session';
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'state.json');

if (!process.env.ACCESS_USERNAME || !process.env.ACCESS_PIN) {
  console.warn('[WARN] ACCESS_USERNAME / ACCESS_PIN belum diset di environment variable. Menggunakan default: admin / 123456');
}

function sha256(val) {
  return crypto.createHash('sha256').update(String(val)).digest();
}

function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!verifyToken(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

app.get('/api/auth/status', (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  res.json({
    authenticated: verifyToken(token),
    usingDefaultCredentials: !process.env.ACCESS_USERNAME || !process.env.ACCESS_PIN,
  });
});

app.post('/api/auth/verify', (req, res) => {
  const { username, pin } = req.body || {};
  if (typeof username !== 'string' || !username.trim()) {
    return res.status(400).json({ ok: false, error: 'Username wajib diisi' });
  }
  if (typeof pin !== 'string' || !pin.trim()) {
    return res.status(400).json({ ok: false, error: 'PIN wajib diisi' });
  }
  const userMatch = crypto.timingSafeEqual(sha256(username.trim()), sha256(ACCESS_USERNAME));
  const pinMatch = crypto.timingSafeEqual(sha256(pin.trim()), sha256(ACCESS_PIN));
  if (!userMatch || !pinMatch) {
    return res.status(401).json({ ok: false, error: 'Username atau PIN akses salah. Silakan coba lagi.' });
  }
  const token = signToken({ user: username.trim(), exp: Date.now() + 24 * 60 * 60 * 1000 });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && req.secure,
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
  return res.json({ ok: true });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/state', requireAuth, async (_req, res) => {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    res.json({ exists: true, data: JSON.parse(raw) });
  } catch {
    res.json({ exists: false, data: null });
  }
});

app.put('/api/state', requireAuth, async (req, res) => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(req.body, null, 2), 'utf8');
    res.json({ ok: true, persisted: 'server' });
  } catch {
    res.json({ ok: true, persisted: 'client-only' });
  }
});

const distDir = path.join(__dirname, 'dist');
const isProd =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && fsSync.existsSync(path.join(distDir, 'index.html')));

if (isProd) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(PORT, () => {
  console.log(`Server Daftar Hadir berjalan di http://localhost:${PORT}`);
});
