import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { SignJWT, jwtVerify } from 'jose';

export interface MaintenanceState {
  enabled: boolean;
  title: string;
  code: string;
  message: string;
  updatedAt: string | null;
}

interface AuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

export const DEFAULT_MAINTENANCE_STATE: MaintenanceState = {
  enabled: false,
  title: 'Web Lagi Maintenance',
  code: '503',
  message: 'Web nya maintenance dulu ya, atmin lagi gamon berat 🥀',
  updatedAt: null,
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'maintenance.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'maintenance-auth.json');

function assertInsideDataDir(targetPath: string) {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSigningKey(): Uint8Array {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return new TextEncoder().encode(envSecret);
  }
  const g = globalThis as typeof globalThis & { __osmisMaintSigningKey?: Uint8Array };
  if (!g.__osmisMaintSigningKey) {
    g.__osmisMaintSigningKey = crypto.randomBytes(32);
  }
  return g.__osmisMaintSigningKey;
}

function sanitizeText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function readMaintenanceState(): MaintenanceState {
  try {
    const filePath = assertInsideDataDir(STATE_FILE);
    if (!fs.existsSync(filePath)) return { ...DEFAULT_MAINTENANCE_STATE };
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      title: sanitizeText(parsed.title, DEFAULT_MAINTENANCE_STATE.title, 80),
      code: sanitizeText(parsed.code, DEFAULT_MAINTENANCE_STATE.code, 16),
      message: sanitizeText(parsed.message, DEFAULT_MAINTENANCE_STATE.message, 280),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return { ...DEFAULT_MAINTENANCE_STATE };
  }
}

export function writeMaintenanceState(input: Partial<MaintenanceState>): MaintenanceState {
  ensureDataDir();
  const current = readMaintenanceState();
  const next: MaintenanceState = {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : current.enabled,
    title: input.title !== undefined ? sanitizeText(input.title, DEFAULT_MAINTENANCE_STATE.title, 80) : current.title,
    code: input.code !== undefined ? sanitizeText(input.code, DEFAULT_MAINTENANCE_STATE.code, 16) : current.code,
    message: input.message !== undefined ? sanitizeText(input.message, DEFAULT_MAINTENANCE_STATE.message, 280) : current.message,
    updatedAt: new Date().toISOString(),
  };
  const filePath = assertInsideDataDir(STATE_FILE);
  const tmpPath = assertInsideDataDir(path.resolve(DATA_DIR, `maintenance.${process.pid}.${Date.now()}.tmp`));
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
  return next;
}

export function getEnvPasscode(): string {
  return (process.env.BACKROOM_PASSCODE || '').trim();
}

function readAuthRecord(): AuthRecord | null {
  try {
    const filePath = assertInsideDataDir(AUTH_FILE);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed?.salt === 'string' && typeof parsed?.hash === 'string') {
      return parsed as AuthRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export function getAuthStatus(): { needsSetup: boolean; hasEnvPasscode: boolean } {
  const hasEnvPasscode = getEnvPasscode().length > 0;
  if (hasEnvPasscode) {
    return { needsSetup: false, hasEnvPasscode: true };
  }
  const existing = readAuthRecord();
  return { needsSetup: !existing, hasEnvPasscode: false };
}

function hashPasscode(passcode: string, saltHex: string): Buffer {
  return crypto.scryptSync(passcode, Buffer.from(saltHex, 'hex'), 64);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

export function claimInitialPasscode(passcode: string): { ok: boolean; error?: string } {
  if (getEnvPasscode().length > 0) {
    return { ok: false, error: 'Password admin sudah diatur melalui konfigurasi server.' };
  }
  const filePath = assertInsideDataDir(AUTH_FILE);
  if (fs.existsSync(filePath)) {
    return { ok: false, error: 'Password admin sudah pernah dibuat sebelumnya.' };
  }
  if (typeof passcode !== 'string' || passcode.trim().length < 6) {
    return { ok: false, error: 'Password minimal 6 karakter.' };
  }

  ensureDataDir();
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasscode(passcode, salt).toString('hex');
  const record: AuthRecord = {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };

  try {
    // Exclusive create prevents race condition on first-run setup
    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    return { ok: true };
  } catch {
    return { ok: false, error: 'Password admin sudah pernah dibuat sebelumnya.' };
  }
}

export function verifyPasscode(passcode: string): boolean {
  if (typeof passcode !== 'string' || passcode.length === 0) return false;

  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return safeEqualStrings(passcode, envPass);
  }

  const record = readAuthRecord();
  if (!record) return false;

  try {
    const derived = hashPasscode(passcode, record.salt);
    const stored = Buffer.from(record.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export async function issueMaintenanceToken(): Promise<string> {
  return await new SignJWT({ role: 'backroom-admin', scope: 'maintenance' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(getSigningKey());
}

export async function verifyMaintenanceToken(authHeader: string | null): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getSigningKey(), { algorithms: ['HS256'] });
    return payload.role === 'backroom-admin' && payload.scope === 'maintenance';
  } catch {
    return false;
  }
}
