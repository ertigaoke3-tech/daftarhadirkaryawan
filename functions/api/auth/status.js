import {
  COOKIE_NAME,
  getAuthConfig,
  getCookie,
  verifyTokenWithPayload,
} from '../../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  const cfg = getAuthConfig(env);
  const token = getCookie(request, COOKIE_NAME);
  const payload = await verifyTokenWithPayload(token, cfg.secret);

  return Response.json({
    authenticated: Boolean(payload),
    role: payload?.role || null,
    username: payload?.user || null,
  });
}
