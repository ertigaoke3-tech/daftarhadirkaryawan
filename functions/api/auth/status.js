import {
  COOKIE_NAME,
  getAuthConfig,
  getCookie,
  loadClientsKv,
  saveClientsKv,
  verifyTokenWithPayload,
} from '../../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  const cfg = getAuthConfig(env);
  const token = getCookie(request, COOKIE_NAME);
  const payload = await verifyTokenWithPayload(token, cfg.secret);

  if (!payload) {
    return Response.json({
      authenticated: false,
      role: null,
      username: null,
    });
  }

  if (payload.role === 'client') {
    const clients = await loadClientsKv(env);
    const idx = clients.findIndex(
      (c) => c.username.toLowerCase() === String(payload.user || '').toLowerCase(),
    );
    if (idx === -1 || clients[idx].status !== 'approved') {
      return new Response(
        JSON.stringify({ authenticated: false, role: null, username: null }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
          },
        },
      );
    }
    clients[idx] = { ...clients[idx], lastSeenAt: new Date().toISOString() };
    await saveClientsKv(env, clients);
  }

  return Response.json({
    authenticated: true,
    role: payload.role || null,
    username: payload.user || null,
  });
}
