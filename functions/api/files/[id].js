import { COOKIE_NAME, getAuthConfig, getCookie, verifyToken } from '../../_shared/auth.js';

export async function handleFileRequest({ request, env, id }) {
  const cfg = getAuthConfig(env);
  const token = getCookie(request, COOKIE_NAME);
  if (!(await verifyToken(token, cfg.secret))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!id) {
    return Response.json({ error: 'File ID wajib diisi' }, { status: 400 });
  }

  const kvKey = `file:${id}`;

  if (request.method === 'GET') {
    if (!env.APP_STATE) {
      return Response.json({ error: 'KV APP_STATE belum dipasang' }, { status: 404 });
    }
    const raw = await env.APP_STATE.get(kvKey);
    if (!raw) {
      return Response.json({ error: 'File tidak ditemukan' }, { status: 404 });
    }
    return new Response(raw, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (request.method === 'PUT') {
    if (!env.APP_STATE) {
      return Response.json({ ok: true, persisted: 'client-only' });
    }
    const body = await request.text();
    await env.APP_STATE.put(kvKey, body);
    return Response.json({ ok: true, persisted: 'cloudflare-kv' });
  }

  if (request.method === 'DELETE') {
    if (env.APP_STATE) {
      await env.APP_STATE.delete(kvKey);
    }
    return Response.json({ ok: true });
  }

  return Response.json({ error: 'Method not allowed' }, { status: 405 });
}

export async function onRequest(context) {
  return handleFileRequest({
    request: context.request,
    env: context.env,
    id: context.params?.id,
  });
}
