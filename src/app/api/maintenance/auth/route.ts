import { NextResponse } from 'next/server';
import {
  claimInitialPasscode,
  getAuthStatus,
  issueMaintenanceToken,
  verifyPasscode,
} from '@/lib/maintenance';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 5 * 60 * 1000;
const attemptsMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = attemptsMap.get(key);
  if (!entry || now > entry.resetAt) {
    attemptsMap.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'local';
}

export async function POST(req: Request) {
  const clientKey = getClientKey(req);
  if (!checkRateLimit(clientKey)) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan. Silakan tunggu beberapa menit.' },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const action = body.action;
  const passcode = typeof body.passcode === 'string' ? body.passcode : '';

  if (action === 'setup') {
    const result = claimInitialPasscode(passcode);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE_HEADERS });
    }
    const token = await issueMaintenanceToken();
    const auth = getAuthStatus();
    return NextResponse.json({ token, ...auth }, { headers: NO_STORE_HEADERS });
  }

  if (action === 'login') {
    const auth = getAuthStatus();
    if (auth.needsSetup) {
      return NextResponse.json(
        { error: 'Password admin belum diatur. Silakan buat password terlebih dahulu.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    if (!verifyPasscode(passcode)) {
      return NextResponse.json({ error: 'Password admin salah.' }, { status: 401, headers: NO_STORE_HEADERS });
    }
    attemptsMap.delete(clientKey);
    const token = await issueMaintenanceToken();
    return NextResponse.json({ token, ...auth }, { headers: NO_STORE_HEADERS });
  }

  return NextResponse.json({ error: 'Aksi tidak dikenali.' }, { status: 400, headers: NO_STORE_HEADERS });
}
