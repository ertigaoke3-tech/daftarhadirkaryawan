import { COOKIE_NAME, getAuthConfig, getCookie, verifyToken } from '../../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  const cfg = getAuthConfig(env);
  const token = getCookie(request, COOKIE_NAME);
  const authenticated = await verifyToken(token, cfg.secret);

  return Response.json({
    authenticated,
    usingDefaultCredentials: cfg.usingDefaultCredentials,
  });
}
