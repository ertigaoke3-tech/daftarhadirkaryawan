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
const ACCESS_USERNAME = (process.env.ACCESS_USERNAME || '').trim();
const ACCESS_PIN = (process.env.ACCESS_PIN || '').trim();
const SESSION_SECRET = process.env.SESSION_SECRET || 'daftar-hadir-default-secret-change-on-deploy';
const COOKIE_NAME = 'dh_session';
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'state.json');
const FILES_DIR = path.join(DATA_DIR, 'files');
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');

async function loadClientsLocal() {
  try {
    const raw = await fs.readFile(CLIENTS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function saveClientsLocal(clients) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CLIENTS_FILE, JSON.stringify(clients, null, 2), 'utf8');
}

function sha256(val) {
  return crypto.createHash('sha256').update(String(val)).digest();
}

function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyTokenPayload(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof parsed.exp === 'number' && parsed.exp > Date.now() ? parsed : null;
  } catch {
    return null;
  }
}

function verifyToken(token) {
  return Boolean(verifyTokenPayload(token));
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
app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());

app.get('/api/auth/status', (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  const payload = verifyTokenPayload(token);
  res.json({
    authenticated: Boolean(payload),
    role: payload?.role || null,
    username: payload?.user || null,
  });
});

app.post('/api/auth/register', async (req, res) => {
  const { fullName, username, pin } = req.body || {};
  if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
    return res.status(400).json({ ok: false, error: 'Nama lengkap wajib diisi.' });
  }
  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    return res.status(400).json({ ok: false, error: 'Username minimal 3 karakter.' });
  }
  if (!pin || typeof pin !== 'string' || pin.trim().length < 4) {
    return res.status(400).json({ ok: false, error: 'PIN minimal 4 karakter.' });
  }
  const cleanUser = username.trim();
  if (ACCESS_USERNAME && cleanUser.toLowerCase() === ACCESS_USERNAME.toLowerCase()) {
    return res.status(409).json({ ok: false, error: 'Username tersebut sudah digunakan oleh Admin.' });
  }
  const clients = await loadClientsLocal();
  if (clients.some((c) => c.username.toLowerCase() === cleanUser.toLowerCase())) {
    return res.status(409).json({ ok: false, error: 'Username sudah terdaftar.' });
  }
  clients.unshift({
    id: `cl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fullName: fullName.trim(),
    username: cleanUser,
    pinHash: sha256(pin.trim()).toString('hex'),
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  await saveClientsLocal(clients);
  return res.json({
    ok: true,
    message: 'Pendaftaran berhasil dikirim! Menunggu persetujuan Admin.',
  });
});

app.get('/api/auth/clients', async (req, res) => {
  const payload = verifyTokenPayload(req.cookies?.[COOKIE_NAME]);
  if (!payload || payload.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const clients = await loadClientsLocal();
  res.json({ clients: clients.map(({ pinHash: _omit, ...rest }) => rest) });
});

app.patch('/api/auth/clients', async (req, res) => {
  const payload = verifyTokenPayload(req.cookies?.[COOKIE_NAME]);
  if (!payload || payload.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const { id, action } = req.body || {};
  if (!id || !['approve', 'reject', 'delete'].includes(action)) {
    return res.status(400).json({ error: 'Parameter tidak valid.' });
  }
  let clients = await loadClientsLocal();
  if (action === 'delete') {
    clients = clients.filter((c) => c.id !== id);
  } else {
    clients = clients.map((c) =>
      c.id === id ? { ...c, status: action === 'approve' ? 'approved' : 'rejected' } : c,
    );
  }
  await saveClientsLocal(clients);
  res.json({ ok: true, clients: clients.map(({ pinHash: _omit, ...rest }) => rest) });
});

app.post('/api/auth/verify', async (req, res) => {
  const { username, pin } = req.body || {};
  if (typeof username !== 'string' || !username.trim()) {
    return res.status(400).json({ ok: false, error: 'Username wajib diisi' });
  }
  if (typeof pin !== 'string' || !pin.trim()) {
    return res.status(400).json({ ok: false, error: 'PIN wajib diisi' });
  }
  const cleanUser = username.trim();
  const cleanPin = pin.trim();
  let matchedRole = null;

  if (ACCESS_USERNAME && ACCESS_PIN) {
    const userMatch = crypto.timingSafeEqual(sha256(cleanUser), sha256(ACCESS_USERNAME));
    const pinMatch = crypto.timingSafeEqual(sha256(cleanPin), sha256(ACCESS_PIN));
    if (userMatch && pinMatch) matchedRole = 'admin';
  }

  if (!matchedRole) {
    const clients = await loadClientsLocal();
    const found = clients.find((c) => c.username.toLowerCase() === cleanUser.toLowerCase());
    if (found) {
      if (found.status === 'pending') {
        return res.status(403).json({ ok: false, error: 'Akun Anda sedang menunggu persetujuan Admin.' });
      }
      if (found.status === 'rejected') {
        return res.status(403).json({ ok: false, error: 'Pendaftaran akun Anda ditolak oleh Admin.' });
      }
      const pinHex = sha256(cleanPin).toString('hex');
      if (found.status === 'approved' && pinHex === found.pinHash) {
        matchedRole = 'client';
      }
    }
  }

  if (!matchedRole) {
    if (!ACCESS_USERNAME || !ACCESS_PIN) {
      return res.status(503).json({
        ok: false,
        error: 'ACCESS_USERNAME dan ACCESS_PIN belum diatur di server.',
      });
    }
    return res.status(401).json({ ok: false, error: 'Username atau PIN akses salah. Silakan coba lagi.' });
  }
  const token = signToken({ user: cleanUser, role: matchedRole, exp: Date.now() + 24 * 60 * 60 * 1000 });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && req.secure,
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
  return res.json({ ok: true, role: matchedRole });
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

app.get('/api/files/:id', requireAuth, async (req, res) => {
  try {
    const safeId = path.basename(req.params.id);
    const raw = await fs.readFile(path.join(FILES_DIR, `${safeId}.json`), 'utf8');
    res.type('application/json').send(raw);
  } catch {
    res.status(404).json({ error: 'File tidak ditemukan' });
  }
});

app.put('/api/files/:id', requireAuth, async (req, res) => {
  try {
    const safeId = path.basename(req.params.id);
    await fs.mkdir(FILES_DIR, { recursive: true });
    await fs.writeFile(
      path.join(FILES_DIR, `${safeId}.json`),
      JSON.stringify(req.body),
      'utf8',
    );
    res.json({ ok: true, persisted: 'server' });
  } catch {
    res.json({ ok: true, persisted: 'client-only' });
  }
});

app.delete('/api/files/:id', requireAuth, async (req, res) => {
  try {
    const safeId = path.basename(req.params.id);
    await fs.unlink(path.join(FILES_DIR, `${safeId}.json`)).catch(() => {});
    res.json({ ok: true });
  } catch {
    res.json({ ok: true });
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
