import {
  COOKIE_NAME,
  getAuthConfig,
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

  const cfg = getAuthConfig(env);
  if (!cfg.configured) {
    return Response.json(
      { ok: false, error: 'ACCESS_USERNAME dan ACCESS_PIN belum diatur di Cloudflare.' },
      { status: 503 },
    );
  }
  const [userInHash, userTargetHash, pinInHash, pinTargetHash] = await Promise.all([
    sha256Hex(username.trim()),
    sha256Hex(cfg.username),
    sha256Hex(pin.trim()),
    sha256Hex(cfg.pin),
  ]);

  if (
    !timingSafeEqualStr(userInHash, userTargetHash) ||
    !timingSafeEqualStr(pinInHash, pinTargetHash)
  ) {
    return Response.json(
      { ok: false, error: 'Username atau PIN akses salah. Silakan coba lagi.' },
      { status: 401 },
    );
  }

  const token = await signToken(
    { user: username.trim(), exp: Date.now() + 24 * 60 * 60 * 1000 },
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

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': cookieAttrs.join('; '),
    },
  });
}
