export function runtimeConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const origin = env.APP_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://localhost:5173';
  const port = Number(env.PORT || 3001);
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT.');
  let url;
  try { url = new URL(origin); } catch { throw new Error('Invalid APP_ORIGIN.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin)
    throw new Error('APP_ORIGIN must be an HTTP(S) origin without a path or trailing slash.');
  if (production && url.protocol !== 'https:') throw new Error('Production requires an HTTPS origin.');
  const trustProxyHops = Number(env.TRUST_PROXY_HOPS || 0);
  if (![0,1].includes(trustProxyHops)) throw new Error('TRUST_PROXY_HOPS must be 0 or 1.');
  return { production, origin, port, trustProxyHops, host: production ? '0.0.0.0' : '127.0.0.1' };
}
