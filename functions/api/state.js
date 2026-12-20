import { COOKIE_NAME, getAuthConfig, getCookie, verifyToken } from '../_shared/auth.js';

const KV_KEY = 'daftar_hadir_state_v2';

export async function onRequestGet({ request, env }) {
  const cfg = getAuthConfig(env);
  const token = getCookie(request, COOKIE_NAME);
  if (!(await verifyToken(token, cfg.secret))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (env.APP_STATE) {
    try {
      const raw = await env.APP_STATE.get(KV_KEY);
      if (raw) {
        return Response.json({ exists: true, data: JSON.parse(raw) });
      }
    } catch {
      // Fallback
    }
  }

  return Response.json({ exists: false, data: null });
}

export async function onRequestPut({ request, env }) {
  const cfg = getAuthConfig(env);
  const token = getCookie(request, COOKIE_NAME);
  if (!(await verifyToken(token, cfg.secret))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (env.APP_STATE) {
    try {
      const body = await request.json();
      await env.APP_STATE.put(KV_KEY, JSON.stringify(body));
      return Response.json({ ok: true, persisted: 'cloudflare-kv' });
    } catch {
      return Response.json({ ok: true, persisted: 'client-only' });
    }
  }

  return Response.json({ ok: true, persisted: 'client-only' });
}
