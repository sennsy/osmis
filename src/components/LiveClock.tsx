"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLanguage } from './LanguageProvider';
import { toArabicNumerals } from '../utils/arabicNumerals';

export default function LiveClock() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState(() => new Date());
  const dateCacheRef = useRef<{ key: string; masehi: string; hijri: string }>({
    key: '',
    masehi: '',
    hijri: '',
  });

  const formatters = useMemo(() => {
    const timeFmt = new Intl.DateTimeFormat('id-ID', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const masehiFmt = new Intl.DateTimeFormat(
      language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'id-ID',
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }
    );
    let hijriFmt: Intl.DateTimeFormat | null = null;
    try {
      hijriFmt = new Intl.DateTimeFormat(
        language === 'ar' ? 'ar-SA-u-ca-islamic' : 'id-ID-u-ca-islamic',
        {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }
      );
    } catch {
      hijriFmt = null; // Fallback if browser doesn't support
    }
    return { timeFmt, masehiFmt, hijriFmt };
  }, [language]);

  useEffect(() => {
    setMounted(true);
    let timer: ReturnType<typeof setInterval> | null = null;
    const mq = window.matchMedia('(min-width: 1025px)');

    const syncTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (mq.matches) {
        setTime(new Date());
        timer = setInterval(() => setTime(new Date()), 1000);
      }
    };

    syncTimer();
    mq.addEventListener('change', syncTimer);
    return () => {
      mq.removeEventListener('change', syncTimer);
      if (timer) clearInterval(timer);
    };
  }, []);

  if (!mounted) {
    return <div style={{ height: '32px' }}></div>;
  }

  // Format time (HH:mm:ss) using cached formatter
  const timeString = formatters.timeFmt.format(time).replace(/\./g, ':');

  // Reformat Masehi & Hijri strings only when the calendar day or language changes
  const dayKey = `${language}:${time.getFullYear()}-${time.getMonth()}-${time.getDate()}`;
  if (dateCacheRef.current.key !== dayKey) {
    const masehi = formatters.masehiFmt.format(time);
    let hijri = '';
    try {
      hijri = formatters.hijriFmt ? formatters.hijriFmt.format(time) : '';
    } catch {
      hijri = '';
    }
    dateCacheRef.current = { key: dayKey, masehi, hijri };
  }
  const masehiString = dateCacheRef.current.masehi;
  const hijriString = dateCacheRef.current.hijri;

  const displayTime = language === 'ar' ? toArabicNumerals(timeString) : timeString;
  const displayMasehi = language === 'ar' && !masehiString.match(/[\u0600-\u06FF]/) ? toArabicNumerals(masehiString) : masehiString;
  const displayHijri = language === 'ar' && !hijriString.match(/[\u0600-\u06FF]/) ? toArabicNumerals(hijriString) : hijriString;
  
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      color: 'inherit',
    }} className="mono-font">
      <div style={{ fontSize: '0.8rem', color: 'var(--osmis-yellow, #eab308)', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
        {displayTime} {language === 'ar' ? 'توقيت إندونيسيا' : 'WIB'}
      </div>
      <div style={{ height: '20px', width: '1px', backgroundColor: 'var(--ast-border-color, rgba(100,100,100,0.3))' }}></div>
      <div style={{ fontSize: '0.75rem', opacity: 0.8, display: 'flex', flexDirection: 'column', whiteSpace: 'nowrap' }}>
        <span>{displayMasehi}</span>
        <span>{displayHijri}</span>
      </div>
    </div>
  );
}
