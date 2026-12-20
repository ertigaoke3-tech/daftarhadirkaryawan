import {
  getAuthConfig,
  loadClientsKv,
  saveClientsKv,
  sha256Hex,
} from '../../_shared/auth.js';

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'Format request tidak valid.' }, { status: 400 });
  }

  const { fullName, username, pin } = body || {};
  if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
    return Response.json({ ok: false, error: 'Nama lengkap wajib diisi.' }, { status: 400 });
  }
  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    return Response.json({ ok: false, error: 'Username minimal 3 karakter.' }, { status: 400 });
  }
  if (!pin || typeof pin !== 'string' || pin.trim().length < 4) {
    return Response.json({ ok: false, error: 'PIN minimal 4 karakter.' }, { status: 400 });
  }

  const cleanUser = username.trim();
  const cfg = getAuthConfig(env);
  if (cfg.username && cleanUser.toLowerCase() === cfg.username.toLowerCase()) {
    return Response.json(
      { ok: false, error: 'Username tersebut sudah digunakan oleh Admin.' },
      { status: 409 },
    );
  }

  if (!env.APP_STATE) {
    return Response.json(
      {
        ok: false,
        error: 'KV Binding APP_STATE belum dipasang di Cloudflare untuk menyimpan pendaftaran.',
      },
      { status: 503 },
    );
  }

  const clients = await loadClientsKv(env);
  if (clients.some((c) => c.username.toLowerCase() === cleanUser.toLowerCase())) {
    return Response.json({ ok: false, error: 'Username sudah terdaftar.' }, { status: 409 });
  }

  const pinHash = await sha256Hex(pin.trim());
  clients.unshift({
    id: `cl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fullName: fullName.trim(),
    username: cleanUser,
    pinHash,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  await saveClientsKv(env, clients);

  return Response.json({
    ok: true,
    message: 'Pendaftaran berhasil dikirim! Menunggu persetujuan Admin.',
  });
}
