import {
  COOKIE_NAME,
  getAuthConfig,
  getCookie,
  loadClientsKv,
  saveClientsKv,
  verifyTokenWithPayload,
} from '../../_shared/auth.js';

async function requireAdmin(request, env) {
  const cfg = getAuthConfig(env);
  const token = getCookie(request, COOKIE_NAME);
  const payload = await verifyTokenWithPayload(token, cfg.secret);
  if (!payload || payload.role !== 'admin') return null;
  return payload;
}

const ONLINE_TTL_MS = 90 * 1000;

function serializeClient({ pinHash: _omit, ...rest }) {
  const lastSeenMs = rest.lastSeenAt ? Date.parse(rest.lastSeenAt) : 0;
  const online = Boolean(lastSeenMs && Date.now() - lastSeenMs < ONLINE_TTL_MS);
  return { ...rest, online };
}

export async function onRequestGet({ request, env }) {
  const admin = await requireAdmin(request, env);
  if (!admin) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }
  const clients = await loadClientsKv(env);
  return Response.json({
    clients: clients.map(serializeClient),
  });
}

export async function onRequestPatch({ request, env }) {
  const admin = await requireAdmin(request, env);
  if (!admin) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id, action } = (await request.json().catch(() => ({}))) || {};
  if (!id || !['approve', 'reject', 'delete'].includes(action)) {
    return Response.json({ error: 'Parameter tidak valid.' }, { status: 400 });
  }

  let clients = await loadClientsKv(env);
  if (action === 'delete') {
    clients = clients.filter((c) => c.id !== id);
  } else {
    clients = clients.map((c) =>
      c.id === id ? { ...c, status: action === 'approve' ? 'approved' : 'rejected' } : c,
    );
  }
  await saveClientsKv(env, clients);
  return Response.json({
    ok: true,
    clients: clients.map(serializeClient),
  });
}
