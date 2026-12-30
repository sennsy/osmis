"use client";

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useOsmisData, DEFAULT_MAINTENANCE } from '../lib/storage';
import MaintenanceScreen from './MaintenanceScreen';
import styles from './MaintenanceScreen.module.css';

const DISMISS_KEY = 'osmis_maintenance_dismissed';
const ATTR = 'data-osmis-maintenance';

export default function MaintenanceGate() {
  const pathname = usePathname();
  const isBypassed = Boolean(pathname?.startsWith('/backroom'));
  const { data } = useOsmisData();
  const maintenance = data.maintenance || DEFAULT_MAINTENANCE;

  const [dismissed, setDismissed] = useState(false);

  // Sync HTML pre-paint curtain & sessionStorage dismissal immediately on mount and state changes
  useEffect(() => {
    const root = document.documentElement;
    if (isBypassed || !maintenance.enabled) {
      root.removeAttribute(ATTR);
      if (!maintenance.enabled) {
        setDismissed(false);
        try {
          sessionStorage.removeItem(DISMISS_KEY);
        } catch {
          // Ignore storage restrictions
        }
      }
      return;
    }

    let isSessionDismissed = false;
    try {
      isSessionDismissed = sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      isSessionDismissed = false;
    }

    if (isSessionDismissed || dismissed) {
      setDismissed(true);
      root.removeAttribute(ATTR);
    } else {
      root.setAttribute(ATTR, '1');
    }
  }, [isBypassed, maintenance.enabled, dismissed]);

  if (isBypassed || !maintenance.enabled) {
    return null;
  }

  const handleDismiss = () => {
    document.documentElement.removeAttribute(ATTR);
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleReopen = () => {
    setDismissed(false);
    document.documentElement.setAttribute(ATTR, '1');
    try {
      sessionStorage.removeItem(DISMISS_KEY);
    } catch {
      // Ignore storage restrictions
    }
  };

  if (dismissed) {
    return (
      <button
        type="button"
        className={styles.activeBanner}
        onClick={handleReopen}
        aria-label="Website sedang dalam mode maintenance. Klik untuk melihat pemberitahuan."
      >
        <span className={styles.activeBannerDot} aria-hidden="true" />
        Website Sedang Maintenance
      </button>
    );
  }

  return (
    <MaintenanceScreen
      title={maintenance.title}
      code={maintenance.code}
      message={maintenance.message}
      onDismiss={handleDismiss}
    />
  );
}
