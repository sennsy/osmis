"use client";

import React, { useEffect, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import MaintenanceScreen from './MaintenanceScreen';

interface MaintenanceInfo {
  enabled: boolean;
  title: string;
  code: string;
  message: string;
}

export default function MaintenanceGate() {
  const pathname = usePathname();
  const isBypassed = pathname?.startsWith('/backroom');
  const [maintenance, setMaintenance] = useState<MaintenanceInfo | null>(null);

  const checkStatus = useCallback(async () => {
    if (isBypassed) return;
    try {
      const res = await fetch('/api/maintenance', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setMaintenance({
        enabled: Boolean(data.enabled),
        title: typeof data.title === 'string' ? data.title : 'Web Lagi Maintenance',
        code: typeof data.code === 'string' ? data.code : '503',
        message:
          typeof data.message === 'string'
            ? data.message
            : 'Web nya maintenance dulu ya, atmin lagi gamon berat 🥀',
      });
    } catch {
      // Keep site accessible if status check fails transiently
    }
  }, [isBypassed]);

  useEffect(() => {
    if (isBypassed) {
      setMaintenance(null);
      return;
    }
    checkStatus();

    const onFocus = () => checkStatus();
    const onCustomUpdate = () => checkStatus();
    window.addEventListener('focus', onFocus);
    window.addEventListener('osmis:maintenance-updated', onCustomUpdate);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('osmis:maintenance-updated', onCustomUpdate);
    };
  }, [isBypassed, checkStatus]);

  if (isBypassed || !maintenance?.enabled) return null;

  return (
    <MaintenanceScreen
      title={maintenance.title}
      code={maintenance.code}
      message={maintenance.message}
    />
  );
}
