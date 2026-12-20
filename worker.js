import { onRequestGet as authStatusGet } from './functions/api/auth/status.js';
import { onRequestPost as authVerifyPost } from './functions/api/auth/verify.js';
import { onRequestPost as authLogoutPost } from './functions/api/auth/logout.js';
import { onRequestPost as authRegisterPost } from './functions/api/auth/register.js';
import {
  onRequestGet as authClientsGet,
  onRequestPatch as authClientsPatch,
} from './functions/api/auth/clients.js';
import { onRequestGet as stateGet, onRequestPut as statePut } from './functions/api/state.js';
import { handleFileRequest } from './functions/api/files/[id].js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/auth/status' && request.method === 'GET') {
      return authStatusGet({ request, env });
    }
    if (pathname === '/api/auth/verify' && request.method === 'POST') {
      return authVerifyPost({ request, env });
    }
    if (pathname === '/api/auth/logout' && request.method === 'POST') {
      return authLogoutPost({ request, env });
    }
    if (pathname === '/api/auth/register' && request.method === 'POST') {
      return authRegisterPost({ request, env });
    }
    if (pathname === '/api/auth/clients') {
      if (request.method === 'GET') return authClientsGet({ request, env });
      if (request.method === 'PATCH') return authClientsPatch({ request, env });
    }
    if (pathname === '/api/state') {
      if (request.method === 'GET') return stateGet({ request, env });
      if (request.method === 'PUT') return statePut({ request, env });
    }
    if (pathname.startsWith('/api/files/')) {
      const id = decodeURIComponent(pathname.slice('/api/files/'.length));
      return handleFileRequest({ request, env, id });
    }

    return env.ASSETS.fetch(request);
  },
};
