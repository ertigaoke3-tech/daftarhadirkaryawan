import {
  COOKIE_NAME,
  getAuthConfig,
  getCookie,
  loadClientsKv,
  saveClientsKv,
  verifyTokenWithPayload,
} from '../../_shared/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    const cfg = getAuthConfig(env);
    const token = getCookie(request, COOKIE_NAME);
    const payload = await verifyTokenWithPayload(token, cfg.secret);
    if (payload?.role === 'client' && payload.user) {
      const clients = await loadClientsKv(env);
      const updated = clients.map((c) =>
        c.username.toLowerCase() === String(payload.user).toLowerCase()
          ? { ...c, lastSeenAt: null }
          : c,
      );
      await saveClientsKv(env, updated);
    }
  } catch {
    // Ignore cleanup errors on logout
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    },
  });
}
