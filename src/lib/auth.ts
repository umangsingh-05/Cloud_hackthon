export const SESSION_COOKIE_NAME = 'cloudwise_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours

export interface SessionPayload {
  email: string;
  name: string;
  iat: number;
  exp: number;
}

const DEFAULT_DEMO_EMAIL = 'demo@cloudwise.dev';
const DEFAULT_DEMO_PASSWORD = 'CloudWise@2026';
const DEFAULT_DEMO_NAME = 'Demo User';

// Fallback secret keeps demo deployments working out of the box across
// serverless instances when AUTH_SECRET is not explicitly configured.
const FALLBACK_AUTH_SECRET = 'cloudwise-demo-session-signing-secret-v1-abes-2026';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getAuthSecret(): string {
  return process.env.AUTH_SECRET?.trim() || FALLBACK_AUTH_SECRET;
}

export function getDemoCredentials() {
  return {
    email: (process.env.DEMO_USER_EMAIL?.trim() || DEFAULT_DEMO_EMAIL).toLowerCase(),
    password: process.env.DEMO_USER_PASSWORD || DEFAULT_DEMO_PASSWORD,
    name: DEFAULT_DEMO_NAME,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const padded = input
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(input.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(getAuthSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

/**
 * Constant-time string comparison using UTF-8 bytes.
 */
export function safeEqual(a: string, b: string): boolean {
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

export function verifyDemoCredentials(
  email: string,
  password: string
): { email: string; name: string } | null {
  const demo = getDemoCredentials();
  const normalizedEmail = email.trim().toLowerCase();
  const emailMatch = safeEqual(normalizedEmail, demo.email);
  const passwordMatch = safeEqual(password, demo.password);
  if (!emailMatch || !passwordMatch) {
    return null;
  }
  return { email: demo.email, name: demo.name };
}

export async function createSessionToken(user: {
  email: string;
  name: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    email: user.email,
    name: user.name,
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };
  const encodedPayload = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey('sign');
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(encodedPayload)
  );
  const encodedSignature = bytesToBase64Url(new Uint8Array(signatureBuffer));
  return `${encodedPayload}.${encodedSignature}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSignature] = parts;
  if (!encodedPayload || !encodedSignature) return null;

  const signatureBytes = base64UrlToBytes(encodedSignature);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!signatureBytes || !payloadBytes) return null;

  try {
    const key = await importHmacKey('verify');
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBytes.buffer as ArrayBuffer,
      encoder.encode(encodedPayload)
    );
    if (!valid) return null;

    const payload = JSON.parse(decoder.decode(payloadBytes)) as SessionPayload;
    if (
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Only allow relative internal redirect targets to prevent open redirects.
 */
export function getSafeNextPath(raw: string | null | undefined): string {
  if (!raw) return '/';
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed === '/login' ||
    trimmed.startsWith('/login?')
  ) {
    return '/';
  }
  return trimmed;
}
