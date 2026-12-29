import { NextResponse } from 'next/server';
import {
  getAuthStatus,
  readMaintenanceState,
  verifyMaintenanceToken,
  writeMaintenanceState,
} from '@/lib/maintenance';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

export async function GET() {
  const state = readMaintenanceState();
  const auth = getAuthStatus();
  return NextResponse.json(
    {
      ...state,
      needsSetup: auth.needsSetup,
      hasEnvPasscode: auth.hasEnvPasscode,
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function POST(req: Request) {
  const authorized = await verifyMaintenanceToken(req.headers.get('authorization'));
  if (!authorized) {
    return NextResponse.json(
      { error: 'Sesi admin belum terverifikasi. Silakan masukkan password admin maintenance.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  if (body.enabled !== undefined && typeof body.enabled !== 'boolean') {
    return NextResponse.json({ error: 'Nilai status maintenance harus boolean.' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const next = writeMaintenanceState({
    enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
    title: typeof body.title === 'string' ? body.title : undefined,
    code: typeof body.code === 'string' ? body.code : undefined,
    message: typeof body.message === 'string' ? body.message : undefined,
  });

  const auth = getAuthStatus();
  return NextResponse.json(
    {
      ...next,
      needsSetup: auth.needsSetup,
      hasEnvPasscode: auth.hasEnvPasscode,
    },
    { headers: NO_STORE_HEADERS }
  );
}
