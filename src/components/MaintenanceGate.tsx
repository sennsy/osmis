"use client";

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useOsmisData, DEFAULT_MAINTENANCE } from '../lib/storage';
import MaintenanceScreen from './MaintenanceScreen';

const DISMISS_KEY = 'osmis_maintenance_dismissed';

export default function MaintenanceGate() {
  const pathname = usePathname();
  const isBypassed = pathname?.startsWith('/backroom');
  const { data } = useOsmisData();
  const maintenance = data.maintenance || DEFAULT_MAINTENANCE;

  const [dismissed, setDismissed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === '1') {
        setDismissed(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    if (!maintenance.enabled) {
      setDismissed(false);
      try {
        sessionStorage.removeItem(DISMISS_KEY);
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [maintenance.enabled]);

  if (!hydrated || isBypassed || !maintenance.enabled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  return (
    <MaintenanceScreen
      title={maintenance.title}
      code={maintenance.code}
      message={maintenance.message}
      onDismiss={handleDismiss}
    />
  );
}
