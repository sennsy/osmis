"use client";

import React, { useEffect, useState } from 'react';
import { Eye, Save, ExternalLink, CloudUpload, Loader2 } from 'lucide-react';
import { DEFAULT_MAINTENANCE, type MaintenanceConfig } from '../../../lib/storage';
import MaintenanceScreen from '../../../components/MaintenanceScreen';
import styles from '../Backroom.module.css';

interface MaintenancePanelProps {
  data: any;
  updateData: (patch: { maintenance: MaintenanceConfig }) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  openConfirm: (opts: {
    title: string;
    description?: string;
    warning?: string;
    info?: string;
    confirmText?: string;
    cancelText?: string;
    isDestructive?: boolean;
    onConfirm: () => void | Promise<void>;
  }) => void;
}

export default function MaintenancePanel({
  data,
  updateData,
  showToast,
  openConfirm,
}: MaintenancePanelProps) {
  const current: MaintenanceConfig = {
    ...DEFAULT_MAINTENANCE,
    ...(data?.maintenance || {}),
  };

  const [title, setTitle] = useState(current.title);
  const [code, setCode] = useState(current.code);
  const [message, setMessage] = useState(current.message);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);

  useEffect(() => {
    setTitle(current.title);
    setCode(current.code);
    setMessage(current.message);
  }, [current.title, current.code, current.message]);

  const handleToggle = (nextEnabled: boolean) => {
    if (nextEnabled === current.enabled) return;
    const nextConfig: MaintenanceConfig = {
      enabled: nextEnabled,
      title: title.trim() || DEFAULT_MAINTENANCE.title,
      code: code.trim() || DEFAULT_MAINTENANCE.code,
      message: message.trim() || DEFAULT_MAINTENANCE.message,
    };
    updateData({ maintenance: nextConfig });
    try {
      sessionStorage.removeItem('osmis_maintenance_dismissed');
    } catch {}
    showToast(
      nextEnabled
        ? 'Maintenance ON! Peringatan akan muncul di awal saat website dibuka.'
        : 'Maintenance OFF! Website tampil langsung tanpa peringatan.',
      nextEnabled ? 'warning' : 'success'
    );
  };

  const handleSaveText = () => {
    const nextConfig: MaintenanceConfig = {
      enabled: current.enabled,
      title: title.trim() || DEFAULT_MAINTENANCE.title,
      code: code.trim() || DEFAULT_MAINTENANCE.code,
      message: message.trim() || DEFAULT_MAINTENANCE.message,
    };
    updateData({ maintenance: nextConfig });
    showToast('Pesan peringatan maintenance berhasil disimpan!', 'success');
  };

  const handleDeployPublic = () => {
    const nextData = {
      ...data,
      maintenance: {
        enabled: current.enabled,
        title: title.trim() || DEFAULT_MAINTENANCE.title,
        code: code.trim() || DEFAULT_MAINTENANCE.code,
        message: message.trim() || DEFAULT_MAINTENANCE.message,
      },
    };
    openConfirm({
      title: 'Terapkan ke Publik (Auto-Deploy)',
      description: 'Status ON/OFF dan pesan maintenance akan disimpan ke GitHub dan diterapkan ke seluruh pengunjung website.',
      info: 'Website tetap aktif dan pengunjung bisa klik "Lihat Web" untuk masuk.',
      confirmText: 'Terapkan Sekarang',
      onConfirm: async () => {
        setIsDeploying(true);
        showToast('Sedang menerapkan ke publik...', 'info');
        try {
          const res = await fetch('/api/deploy', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nextData),
          });
          const raw = await res.text();
          let result: any = {};
          try {
            result = raw ? JSON.parse(raw) : {};
          } catch {
            result = { error: raw || 'Respons server tidak valid' };
          }
          if (res.ok) {
            showToast('Berhasil diterapkan! Vercel akan memperbarui website (~1 menit).', 'success');
          } else {
            showToast('Gagal deploy: ' + (result.error || `HTTP ${res.status}`), 'error');
          }
        } catch (e: any) {
          showToast('Terjadi kesalahan: ' + (e.message || 'Gagal terhubung'), 'error');
        } finally {
          setIsDeploying(false);
        }
      },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Simple ON / OFF Card */}
      <div className={styles.card} style={{ marginBottom: 0 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
          }}
        >
          <div>
            <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: current.enabled ? '#f59e0b' : '#10b981',
                  boxShadow: current.enabled
                    ? '0 0 12px rgba(245, 158, 11, 0.85)'
                    : '0 0 12px rgba(16, 185, 129, 0.7)',
                  display: 'inline-block',
                }}
              />
              Mode Maintenance
            </h2>
            <p className={styles.cardDesc} style={{ marginBottom: 0 }}>
              Website tetap aktif. Saat <strong>ON</strong>, pengunjung melihat peringatan maintenance di awal dan bisa klik{' '}
              <strong>&quot;Lihat Web&quot;</strong> untuk masuk.
            </p>
          </div>

          <div
            style={{
              display: 'inline-flex',
              borderRadius: '10px',
              border: '1px solid #27272a',
              padding: '4px',
              background: '#18181b',
              gap: '4px',
            }}
          >
            <button
              type="button"
              onClick={() => handleToggle(true)}
              style={{
                padding: '0.55rem 1.4rem',
                borderRadius: '7px',
                border: 'none',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: current.enabled ? '#f59e0b' : 'transparent',
                color: current.enabled ? '#09090b' : '#71717a',
                transition: 'all 0.2s ease',
              }}
            >
              ON
            </button>
            <button
              type="button"
              onClick={() => handleToggle(false)}
              style={{
                padding: '0.55rem 1.4rem',
                borderRadius: '7px',
                border: 'none',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: !current.enabled ? '#10b981' : 'transparent',
                color: !current.enabled ? '#09090b' : '#71717a',
                transition: 'all 0.2s ease',
              }}
            >
              OFF
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #27272a' }}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => setPreviewOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 0.95rem', fontSize: '0.82rem', border: '1px solid #3f3f46' }}
          >
            <Eye size={14} /> Preview Desain
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.btnSecondary}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 0.95rem', fontSize: '0.82rem', border: '1px solid #3f3f46', textDecoration: 'none' }}
          >
            <ExternalLink size={14} /> Lihat Website
          </a>
          <button
            type="button"
            disabled={isDeploying}
            onClick={handleDeployPublic}
            className={styles.btnPrimary}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.5rem 1rem',
              fontSize: '0.82rem',
              background: '#eab308',
              color: '#09090b',
              marginLeft: 'auto',
            }}
          >
            {isDeploying ? <Loader2 size={14} /> : <CloudUpload size={14} />}
            Terapkan ke Publik
          </button>
        </div>
      </div>

      {/* Editable Message Card */}
      <div className={styles.card} style={{ marginBottom: 0 }}>
        <h3 className={styles.cardTitle} style={{ fontSize: '1.05rem', marginBottom: '0.4rem' }}>
          Pesan Peringatan Maintenance
        </h3>
        <p className={styles.cardDesc}>
          Teks ini muncul di atas website saat status <strong>ON</strong>. Klik <strong>Preview Desain</strong> untuk mencoba tombol <strong>&quot;Lihat Web&quot;</strong>.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
          <div className={styles.formGroup}>
            <label>Judul Utama</label>
            <input
              type="text"
              className={styles.input}
              style={{ marginTop: '0.4rem' }}
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={DEFAULT_MAINTENANCE.title}
            />
          </div>
          <div className={styles.formGroup}>
            <label>Angka / Kode Besar</label>
            <input
              type="text"
              className={styles.input}
              style={{ marginTop: '0.4rem' }}
              value={code}
              maxLength={16}
              onChange={(e) => setCode(e.target.value)}
              placeholder={DEFAULT_MAINTENANCE.code}
            />
          </div>
        </div>

        <div className={styles.formGroup} style={{ marginBottom: '1.25rem' }}>
          <label>Pesan Keterangan</label>
          <textarea
            className={styles.input}
            rows={3}
            maxLength={280}
            style={{ marginTop: '0.4rem', resize: 'vertical', lineHeight: 1.5 }}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={DEFAULT_MAINTENANCE.message}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            className={styles.btnPrimary}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
            onClick={handleSaveText}
          >
            <Save size={15} /> Simpan Pesan
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', border: '1px solid #3f3f46' }}
            onClick={() => {
              setTitle(DEFAULT_MAINTENANCE.title);
              setCode(DEFAULT_MAINTENANCE.code);
              setMessage(DEFAULT_MAINTENANCE.message);
            }}
          >
            Reset Default
          </button>
        </div>
      </div>

      {previewOpen && (
        <MaintenanceScreen
          title={title}
          code={code}
          message={message}
          onPreviewClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
