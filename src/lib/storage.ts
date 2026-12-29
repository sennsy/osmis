"use client";

import { useState, useEffect } from 'react';

// Import types for static data while using serverOverrides as single runtime source of truth
import type { organization as initialOrg } from '../data/organization';
import type { periods as initialPeriods } from '../data/periods';
import type { galleryCategories as initialGallery } from '../data/gallery';
import serverOverrides from '../data/overrides.json';

const STORAGE_KEY = 'osmis_data_overrides_v2';

export type MaintenanceConfig = {
  enabled: boolean;
  title: string;
  code: string;
  message: string;
};

export const DEFAULT_MAINTENANCE: MaintenanceConfig = {
  enabled: false,
  title: 'Web Lagi Maintenance',
  code: '503',
  message: 'Web nya maintenance dulu ya, atmin lagi gamon berat 🥀',
};

export type OsmisDataOverrides = {
  organization?: typeof initialOrg;
  periods?: typeof initialPeriods;
  gallery?: typeof initialGallery;
  socialMedia?: {
    instagram: string;
    tiktok: string;
  };
  tiktokFolders?: { id: string; name: string; folderId: string }[];
  maintenance?: MaintenanceConfig;
};

// Global event name for syncing updates across components
const STORAGE_EVENT = 'osmis_data_updated';

function getStoredOverrides(): OsmisDataOverrides {
  if (typeof window === 'undefined') return serverOverrides as unknown as OsmisDataOverrides;
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    // Merge server overrides with local storage overrides
    const localData = data ? JSON.parse(data) : {};
    return { ...(serverOverrides as unknown as OsmisDataOverrides), ...localData };
  } catch (e) {
    return serverOverrides as unknown as OsmisDataOverrides;
  }
}

export function updateOsmisData(newOverrides: Partial<OsmisDataOverrides>) {
  if (typeof window === 'undefined') return;
  const current = getStoredOverrides();
  const updated = { ...current, ...newOverrides };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

function buildMergedData(overrides: OsmisDataOverrides) {
  const defaultOverrides = serverOverrides as unknown as Required<OsmisDataOverrides>;
  const baseGallery = overrides.gallery ? [...overrides.gallery] : [...defaultOverrides.gallery];
  if (overrides.gallery && defaultOverrides.gallery) {
    defaultOverrides.gallery.forEach((initialCat) => {
      if (!baseGallery.find((c) => c.id === initialCat.id)) {
        baseGallery.push(initialCat);
      }
    });
  }

  return {
    organization: overrides.organization || defaultOverrides.organization,
    periods: overrides.periods || defaultOverrides.periods,
    gallery: baseGallery,
    socialMedia: overrides.socialMedia || defaultOverrides.socialMedia || { instagram: 'harmatra_id', tiktok: 'osmis_official' },
    tiktokFolders: overrides.tiktokFolders || defaultOverrides.tiktokFolders || [
      { id: '1', name: 'Kegiatan', folderId: '' },
      { id: '2', name: 'Kajian', folderId: '' },
      { id: '3', name: 'Hiburan', folderId: '' },
    ],
    maintenance: {
      ...DEFAULT_MAINTENANCE,
      ...(defaultOverrides.maintenance || {}),
      ...(overrides.maintenance || {}),
    },
  };
}

const BASE_DATA = buildMergedData(serverOverrides as unknown as OsmisDataOverrides);

export function useOsmisData() {
  const [data, setData] = useState(BASE_DATA);
  const [isLoaded, setIsLoaded] = useState(true);

  useEffect(() => {
    const loadData = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          setData(BASE_DATA);
          setIsLoaded(true);
          return;
        }
        const localData = JSON.parse(raw);
        if (!localData || Object.keys(localData).length === 0) {
          setData(BASE_DATA);
          setIsLoaded(true);
          return;
        }
        const overrides = { ...(serverOverrides as OsmisDataOverrides), ...localData };
        setData(buildMergedData(overrides));
        setIsLoaded(true);
      } catch {
        setIsLoaded(true);
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === STORAGE_KEY) {
        loadData();
      }
    };

    loadData();

    window.addEventListener(STORAGE_EVENT, loadData);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(STORAGE_EVENT, loadData);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return { data, isLoaded, updateData: updateOsmisData };
}
