import crypto from 'node:crypto';
import type { User } from '../src/types/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'domo-dev-secret';
const ACCESS_TOKEN_TTL_SECONDS = 60 * 15;
const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30;

interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  kind: 'access' | 'refresh';
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function timingSafeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export function issueJwt(user: User, kind: JwtPayload['kind'] = 'access'): string {
  const ttlSeconds = kind === 'refresh' ? REFRESH_TOKEN_TTL_SECONDS : ACCESS_TOKEN_TTL_SECONDS;
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    kind,
    iat: now,
    exp: now + ttlSeconds,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${encodedPayload}`;
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
  return `${data}.${signature}`;
}

export function verifyJwt(token: string, expectedKind?: JwtPayload['kind']): JwtPayload | null {
  const [header, payload, signature] = token.split('.');
  if (!header || !payload || !signature) return null;

  const data = `${header}.${payload}`;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
  if (!timingSafeEqual(signature, expected)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as JwtPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (expectedKind && parsed.kind !== expectedKind) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearerToken(header?: string | null): string | null {
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
}

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  if (!salt || !expectedHash) return false;
  try {
    const { hash } = hashPassword(password, salt);
    return timingSafeEqual(hash, expectedHash);
  } catch {
    return false;
  }
}

export const authCookieNames = {
  access: 'domo_access_token',
  refresh: 'domo_refresh_token',
} as const;

export function buildAuthCookie(token: string, maxAgeSeconds: number) {
  const isProd = process.env.NODE_ENV === 'production';
  return `${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${isProd ? '; Secure' : ''}`;
}
