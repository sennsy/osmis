"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Power, Eye, Lock, Save, RefreshCw, ExternalLink, Loader2 } from 'lucide-react';
import MaintenanceScreen from '../../../components/MaintenanceScreen';
import styles from '../Backroom.module.css';

interface MaintenanceState {
  enabled: boolean;
  title: string;
  code: string;
  message: string;
  updatedAt: string | null;
  needsSetup: boolean;
  hasEnvPasscode: boolean;
}

interface MaintenancePanelProps {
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
  onStatusChange?: (enabled: boolean) => void;
}

const DEFAULT_TITLE = 'Web Lagi Maintenance';
const DEFAULT_CODE = '503';
const DEFAULT_MESSAGE = 'Web nya maintenance dulu ya, atmin lagi gamon berat 🥀';

export default function MaintenancePanel({
  showToast,
  openConfirm,
  onStatusChange,
}: MaintenancePanelProps) {
  const [state, setState] = useState<MaintenanceState>({
    enabled: false,
    title: DEFAULT_TITLE,
    code: DEFAULT_CODE,
    message: DEFAULT_MESSAGE,
    updatedAt: null,
    needsSetup: false,
    hasEnvPasscode: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editable draft fields
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [code, setCode] = useState(DEFAULT_CODE);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);

  // Admin auth token kept strictly in memory (never in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passcode, setPasscode] = useState('');
  const [passcodeConfirm, setPasscodeConfirm] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const showToastRef = React.useRef(showToast);
  const onStatusChangeRef = React.useRef(onStatusChange);
  useEffect(() => {
    showToastRef.current = showToast;
    onStatusChangeRef.current = onStatusChange;
  }, [showToast, onStatusChange]);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/maintenance', { cache: 'no-store' });
      if (!res.ok) throw new Error('Gagal memuat status maintenance');
      const data = await res.json();
      const next: MaintenanceState = {
        enabled: Boolean(data.enabled),
        title: typeof data.title === 'string' ? data.title : DEFAULT_TITLE,
        code: typeof data.code === 'string' ? data.code : DEFAULT_CODE,
        message: typeof data.message === 'string' ? data.message : DEFAULT_MESSAGE,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
        needsSetup: Boolean(data.needsSetup),
        hasEnvPasscode: Boolean(data.hasEnvPasscode),
      };
      setState(next);
      setTitle(next.title);
      setCode(next.code);
      setMessage(next.message);
      onStatusChangeRef.current?.(next.enabled);
    } catch (err: any) {
      showToastRef.current(err.message || 'Gagal memuat status maintenance.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state.needsSetup) {
      if (passcode.trim().length < 6) {
        showToast('Password minimal 6 karakter.', 'warning');
        return;
      }
      if (passcode !== passcodeConfirm) {
        showToast('Konfirmasi password tidak cocok.', 'warning');
        return;
      }
    } else if (!passcode) {
      showToast('Masukkan password admin maintenance.', 'warning');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch('/api/maintenance/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: state.needsSetup ? 'setup' : 'login',
          passcode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal verifikasi password.', 'error');
        return;
      }
      setAdminToken(data.token);
      setState((prev) => ({
        ...prev,
        needsSetup: Boolean(data.needsSetup),
        hasEnvPasscode: Boolean(data.hasEnvPasscode),
      }));
      setPasscode('');
      setPasscodeConfirm('');
      showToast(
        state.needsSetup
          ? 'Password admin maintenance berhasil dibuat!'
          : 'Akses kontrol maintenance aktif.',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Terjadi kesalahan jaringan.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const submitUpdate = async (patch: Partial<Pick<MaintenanceState, 'enabled' | 'title' | 'code' | 'message'>>) => {
    if (!adminToken) {
      showToast('Verifikasi password admin terlebih dahulu.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.status === 401) {
        setAdminToken(null);
        showToast(data.error || 'Sesi berakhir. Silakan verifikasi ulang password.', 'warning');
        return;
      }
      if (!res.ok) {
        showToast(data.error || 'Gagal memperbarui status maintenance.', 'error');
        return;
      }
      const next: MaintenanceState = {
        enabled: Boolean(data.enabled),
        title: typeof data.title === 'string' ? data.title : DEFAULT_TITLE,
        code: typeof data.code === 'string' ? data.code : DEFAULT_CODE,
        message: typeof data.message === 'string' ? data.message : DEFAULT_MESSAGE,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
        needsSetup: Boolean(data.needsSetup),
        hasEnvPasscode: Boolean(data.hasEnvPasscode),
      };
      setState(next);
      setTitle(next.title);
      setCode(next.code);
      setMessage(next.message);
      onStatusChange?.(next.enabled);
      window.dispatchEvent(new Event('osmis:maintenance-updated'));

      if (typeof patch.enabled === 'boolean') {
        showToast(
          patch.enabled
            ? 'Mode Maintenance DIAKTIFKAN. Pengunjung sekarang melihat halaman maintenance.'
            : 'Mode Maintenance DIMATIKAN. Website kembali online!',
          patch.enabled ? 'warning' : 'success'
        );
      } else {
        showToast('Pesan halaman maintenance berhasil disimpan!', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Gagal menyimpan perubahan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = () => {
    const nextEnabled = !state.enabled;
    openConfirm({
      title: nextEnabled ? 'Aktifkan Mode Maintenance?' : 'Matikan Mode Maintenance?',
      description: nextEnabled
        ? 'Seluruh halaman publik website akan menampilkan layar maintenance sampai kamu mematikannya kembali dari backroom.'
        : 'Website akan langsung kembali online dan dapat diakses normal oleh seluruh pengunjung.',
      warning: nextEnabled ? 'Halaman /backroom tetap dapat diakses seperti biasa agar kamu bisa mematikan mode ini.' : undefined,
      confirmText: nextEnabled ? 'Ya, Nyalakan' : 'Ya, Matikan',
      isDestructive: nextEnabled,
      onConfirm: () => submitUpdate({ enabled: nextEnabled, title, code, message }),
    });
  };

  if (loading) {
    return (
      <div className={styles.card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#a1a1aa', fontSize: '0.9rem' }}>
          <Loader2 size={16} /> Memuat status maintenance...
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Status Banner Card */}
      <div className={styles.card} style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: state.enabled ? '#f59e0b' : '#10b981',
                  boxShadow: state.enabled ? '0 0 12px rgba(245, 158, 11, 0.8)' : '0 0 12px rgba(16, 185, 129, 0.7)',
                  display: 'inline-block',
                }}
              />
              Mode Maintenance
            </h2>
            <p className={styles.cardDesc} style={{ marginBottom: 0 }}>
              Status saat ini:{' '}
              <strong style={{ color: state.enabled ? '#fbbf24' : '#34d399' }}>
                {state.enabled ? 'AKTIF (Web Ditutup Sementara)' : 'NONAKTIF (Website Online)'}
              </strong>
              {state.updatedAt && (
                <span style={{ display: 'block', fontSize: '0.78rem', color: '#71717a', marginTop: '0.3rem' }}>
                  Diperbarui: {new Date(state.updatedAt).toLocaleString('id-ID')}
                </span>
              )}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={fetchStatus}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', fontSize: '0.8rem', border: '1px solid #27272a' }}
            >
              <RefreshCw size={14} /> Segarkan
            </button>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => setPreviewOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', fontSize: '0.8rem', border: '1px solid #3f3f46' }}
            >
              <Eye size={14} /> Preview Desain
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnSecondary}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', fontSize: '0.8rem', border: '1px solid #3f3f46', textDecoration: 'none' }}
            >
              <ExternalLink size={14} /> Lihat Website
            </a>
          </div>
        </div>
      </div>

      {/* Auth Gate or Controls */}
      {!adminToken ? (
        <div className={styles.card} style={{ marginBottom: 0 }}>
          <h3 className={styles.cardTitle} style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={17} color="#eab308" />
            {state.needsSetup ? 'Atur Password Admin Maintenance' : 'Verifikasi Password Admin'}
          </h3>
          <p className={styles.cardDesc}>
            {state.needsSetup
              ? 'Buat password khusus (minimal 6 karakter) untuk mengunci tombol ON/OFF maintenance di server.'
              : 'Masukkan password admin maintenance untuk menyalakan, mematikan, atau mengubah pesan halaman maintenance.'}
          </p>
          <form
            onSubmit={handleAuthSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxWidth: '420px' }}
          >
            <div className={styles.formGroup}>
              <label>{state.needsSetup ? 'Password Baru' : 'Password Admin'}</label>
              <input
                type="password"
                className={styles.input}
                style={{ marginTop: '0.4rem' }}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={state.needsSetup ? 'Minimal 6 karakter...' : 'Masukkan password...'}
                autoComplete={state.needsSetup ? 'new-password' : 'current-password'}
              />
            </div>
            {state.needsSetup && (
              <div className={styles.formGroup}>
                <label>Konfirmasi Password</label>
                <input
                  type="password"
                  className={styles.input}
                  style={{ marginTop: '0.4rem' }}
                  value={passcodeConfirm}
                  onChange={(e) => setPasscodeConfirm(e.target.value)}
                  placeholder="Ulangi password..."
                  autoComplete="new-password"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={authBusy}
              className={styles.btnPrimary}
              style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
            >
              {authBusy ? <Loader2 size={15} /> : <ShieldCheck size={15} />}
              {state.needsSetup ? 'Simpan & Buka Kontrol' : 'Verifikasi & Buka Kontrol'}
            </button>
          </form>
        </div>
      ) : (
        <div className={styles.card} style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1.25rem', borderBottom: '1px solid #27272a' }}>
            <div>
              <h3 className={styles.cardTitle} style={{ fontSize: '1.05rem', marginBottom: '0.25rem' }}>
                Saklar Utama Website
              </h3>
              <p className={styles.cardDesc} style={{ marginBottom: 0 }}>
                Nyalakan saat sedang perbaikan. Pengunjung akan langsung diarahkan ke tampilan layar maintenance.
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleToggle}
              className={state.enabled ? styles.btnPrimary : styles.btnDanger}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.7rem 1.35rem',
                fontSize: '0.9rem',
                fontWeight: 600,
                backgroundColor: state.enabled ? '#10b981' : '#f59e0b',
                color: '#09090b',
                border: 'none',
                borderRadius: '6px',
                cursor: saving ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? <Loader2 size={16} /> : <Power size={16} />}
              {state.enabled ? 'Matikan Maintenance (Go Online)' : 'Nyalakan Maintenance'}
            </button>
          </div>

          <h3 className={styles.cardTitle} style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
            Isi Pesan Halaman Maintenance
          </h3>
          <p className={styles.cardDesc}>
            Sesuaikan teks yang tampil di layar maintenance. Klik Preview Desain untuk melihat animasinya langsung.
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
                placeholder={DEFAULT_TITLE}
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
                placeholder={DEFAULT_CODE}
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
              placeholder={DEFAULT_MESSAGE}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              type="button"
              disabled={saving}
              className={styles.btnPrimary}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
              onClick={() => submitUpdate({ title, code, message })}
            >
              {saving ? <Loader2 size={15} /> : <Save size={15} />}
              Simpan Pesan
            </button>
            <button
              type="button"
              className={styles.btnSecondary}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', border: '1px solid #3f3f46' }}
              onClick={() => {
                setTitle(DEFAULT_TITLE);
                setCode(DEFAULT_CODE);
                setMessage(DEFAULT_MESSAGE);
              }}
            >
              Reset Default
            </button>
            <button
              type="button"
              className={styles.btnSecondary}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', border: '1px solid #3f3f46', marginLeft: 'auto' }}
              onClick={() => setAdminToken(null)}
            >
              Kunci Panel
            </button>
          </div>
        </div>
      )}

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
