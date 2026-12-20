import {
  COOKIE_NAME,
  getAuthConfig,
  loadClientsKv,
  saveClientsKv,
  sha256Hex,
  signToken,
  timingSafeEqualStr,
} from '../../_shared/auth.js';

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'Format request tidak valid.' }, { status: 400 });
  }

  const { username, pin } = body || {};
  if (typeof username !== 'string' || !username.trim()) {
    return Response.json({ ok: false, error: 'Username wajib diisi' }, { status: 400 });
  }
  if (typeof pin !== 'string' || !pin.trim()) {
    return Response.json({ ok: false, error: 'PIN wajib diisi' }, { status: 400 });
  }

  const cleanUser = username.trim();
  const cleanPin = pin.trim();
  const cfg = getAuthConfig(env);

  let matchedRole = null;

  // 1. Check Admin credentials from Cloudflare env
  if (cfg.configured) {
    const [userInHash, userTargetHash, pinInHash, pinTargetHash] = await Promise.all([
      sha256Hex(cleanUser),
      sha256Hex(cfg.username),
      sha256Hex(cleanPin),
      sha256Hex(cfg.pin),
    ]);
    if (
      timingSafeEqualStr(userInHash, userTargetHash) &&
      timingSafeEqualStr(pinInHash, pinTargetHash)
    ) {
      matchedRole = 'admin';
    }
  }

  // 2. Check registered & approved Client accounts
  if (!matchedRole) {
    const clients = await loadClientsKv(env);
    const pinHash = await sha256Hex(cleanPin);
    const found = clients.find(
      (c) => c.username.toLowerCase() === cleanUser.toLowerCase(),
    );
    if (found) {
      if (found.status === 'pending') {
        return Response.json(
          { ok: false, error: 'Akun Anda sedang menunggu persetujuan Admin.' },
          { status: 403 },
        );
      }
      if (found.status === 'rejected') {
        return Response.json(
          { ok: false, error: 'Pendaftaran akun Anda ditolak oleh Admin.' },
          { status: 403 },
        );
      }
      if (found.status === 'approved' && timingSafeEqualStr(pinHash, found.pinHash)) {
        matchedRole = 'client';
        const nowIso = new Date().toISOString();
        const updatedClients = clients.map((c) =>
          c.id === found.id ? { ...c, lastSeenAt: nowIso } : c,
        );
        await saveClientsKv(env, updatedClients);
      }
    }
  }

  if (!matchedRole) {
    if (!cfg.configured) {
      return Response.json(
        { ok: false, error: 'ACCESS_USERNAME dan ACCESS_PIN belum diatur di Cloudflare.' },
        { status: 503 },
      );
    }
    return Response.json(
      { ok: false, error: 'Username atau PIN akses salah. Silakan coba lagi.' },
      { status: 401 },
    );
  }

  const token = await signToken(
    { user: cleanUser, role: matchedRole, exp: Date.now() + 24 * 60 * 60 * 1000 },
    cfg.secret,
  );

  const isHttps = new URL(request.url).protocol === 'https:';
  const cookieAttrs = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${24 * 60 * 60}`,
  ];
  if (isHttps) cookieAttrs.push('Secure');

  return new Response(JSON.stringify({ ok: true, role: matchedRole }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': cookieAttrs.join('; '),
    },
  });
}
