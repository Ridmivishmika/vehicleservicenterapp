export const SESSION_COOKIE_NAME = 'autocare_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function toBase64Url(bytes) {
  let binary = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getAuthSecret() {
  return String(process.env.AUTH_SECRET || '').trim();
}

async function importHmacKey(secret) {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(username, role = 'admin') {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error('AUTH_SECRET is not configured in environment variables.');
  }
  const payload = {
    sub: String(username || 'admin'),
    role: String(role || 'admin'),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const payloadB64 = toBase64Url(payloadBytes);
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url(sig)}`;
}

export async function verifySessionToken(token) {
  try {
    const secret = getAuthSecret();
    if (!secret || !token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(payloadB64)
    );
    if (!valid) return null;
    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson);
    if (!payload || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPassword(password) {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const hex = await sha256Hex(`${salt}:${password}`);
  return `${salt}:${hex}`;
}

export async function verifyPasswordHash(password, storedHash) {
  const cleanHash = String(storedHash || '').trim();
  if (!cleanHash) return false;
  if (cleanHash.includes(':')) {
    const [salt, expectedHex] = cleanHash.split(':');
    const actualHex = await sha256Hex(`${salt}:${password}`);
    return timingSafeEqualStr(actualHex, expectedHex);
  }
  const actualHex = await sha256Hex(password);
  return timingSafeEqualStr(actualHex, cleanHash);
}

/**
 * Verifies password against ADMIN_PASSWORD_HASH (format: "salt:sha256hex" or "sha256hex").
 */
export async function verifyAdminPassword(password) {
  const storedHash = String(process.env.ADMIN_PASSWORD_HASH || '').trim();
  if (!storedHash) {
    return { configured: false, ok: false };
  }
  return { configured: true, ok: await verifyPasswordHash(password, storedHash) };
}
