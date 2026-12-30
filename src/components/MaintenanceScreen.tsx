"use client";

import React, { useEffect, useRef, useState } from 'react';
import styles from './MaintenanceScreen.module.css';

interface MaintenanceScreenProps {
  title?: string;
  code?: string;
  message?: string;
  onDismiss?: () => void;
  onPreviewClose?: () => void;
}

interface StickFigure {
  top?: string;
  bottom?: string;
  src: string;
  transform?: string;
  speedX: number;
  speedRotation?: number;
}

interface Circulo {
  x: number;
  y: number;
  size: number;
}

const STICK_FIGURES: StickFigure[] = [
  {
    top: '0%',
    src: 'https://cdn.21st.dev/assets/mirror/54/54f366bdbf75b7a2d3b9f2264c3ada12aefcaf6e6a467bcecc856ffcd686e52e.svg',
    transform: 'rotateZ(-90deg)',
    speedX: 1500,
  },
  {
    top: '10%',
    src: 'https://cdn.21st.dev/assets/mirror/7e/7e48603d6fd3fac9720b25b4b6a06d107feea2d21ef8fa0720921808b9808514.svg',
    speedX: 3000,
    speedRotation: 2000,
  },
  {
    top: '20%',
    src: 'https://cdn.21st.dev/assets/mirror/4f/4fd3a604a36cc8811c341ef3221010ed11e2563d4add29901922d7464c28c186.svg',
    speedX: 5000,
    speedRotation: 1000,
  },
  {
    top: '25%',
    src: 'https://cdn.21st.dev/assets/mirror/54/54f366bdbf75b7a2d3b9f2264c3ada12aefcaf6e6a467bcecc856ffcd686e52e.svg',
    speedX: 2500,
    speedRotation: 1500,
  },
  {
    top: '35%',
    src: 'https://cdn.21st.dev/assets/mirror/54/54f366bdbf75b7a2d3b9f2264c3ada12aefcaf6e6a467bcecc856ffcd686e52e.svg',
    speedX: 2000,
    speedRotation: 300,
  },
  {
    bottom: '5%',
    src: 'https://cdn.21st.dev/assets/mirror/66/668d66f4c4d1dbc5c421692b4e5ad644c0f11f0327da214bcae21f78816c6b2f.svg',
    speedX: 0,
  },
];

export default function MaintenanceScreen({
  title = 'Web Lagi Maintenance',
  code = '503',
  message = 'Web nya maintenance dulu ya, atmin lagi gamon berat 🥀',
  onDismiss,
  onPreviewClose,
}: MaintenanceScreenProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <div className={styles.root} role="alert" aria-live="polite">
      {onPreviewClose && (
        <button
          type="button"
          className={styles.previewCloseBtn}
          onClick={onPreviewClose}
        >
          Tutup Preview
        </button>
      )}
      <CircleAnimation />
      <CharactersAnimation />
      <MessageDisplay
        title={title}
        code={code}
        message={message}
        onDismiss={onDismiss}
        onPreviewClose={onPreviewClose}
      />
    </div>
  );
}

function MessageDisplay({
  title,
  code,
  message,
  onDismiss,
  onPreviewClose,
}: {
  title: string;
  code: string;
  message: string;
  onDismiss?: () => void;
  onPreviewClose?: () => void;
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const handleGoBack = () => {
    if (onPreviewClose) {
      onPreviewClose();
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
    } else if (onDismiss) {
      onDismiss();
    }
  };

  const handleEnterWeb = () => {
    if (onPreviewClose) {
      onPreviewClose();
      return;
    }
    if (onDismiss) {
      onDismiss();
      return;
    }
    window.location.href = '/';
  };

  return (
    <div className={styles.messageLayer}>
      <div className={`${styles.messageInner} ${isVisible ? styles.messageVisible : ''}`}>
        <div className={styles.warningBadge}>
          <span className={styles.warningDot} aria-hidden="true" />
          Peringatan · Sedang Maintenance
        </div>
        <div className={styles.title}>{title}</div>
        <div className={styles.code}>{code}</div>
        <div className={styles.description}>{message}</div>
        <div className={styles.actions}>
          <button type="button" onClick={handleGoBack} className={styles.btnOutline}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
            Go Back
          </button>
          <button type="button" onClick={handleEnterWeb} className={styles.btnSolid}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Lihat Web
          </button>
        </div>
      </div>
    </div>
  );
}

function CharactersAnimation() {
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const [resizeKey, setResizeKey] = useState(0);

  useEffect(() => {
    const animations: Animation[] = [];

    STICK_FIGURES.forEach((figure, index) => {
      const stick = imgRefs.current[index];
      if (!stick || index === 5) return;

      const moveAnim = stick.animate(
        [{ left: '100%' }, { left: '-20%' }],
        { duration: figure.speedX, easing: 'linear', fill: 'forwards' }
      );
      animations.push(moveAnim);

      if (index === 0 || !figure.speedRotation) return;

      const spinAnim = stick.animate(
        [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-360deg)' }],
        { duration: figure.speedRotation, iterations: Infinity, easing: 'linear' }
      );
      animations.push(spinAnim);
    });

    return () => {
      animations.forEach((anim) => anim.cancel());
    };
  }, [resizeKey]);

  useEffect(() => {
    const handleResize = () => {
      setResizeKey((k) => k + 1);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className={styles.charactersLayer} aria-hidden="true">
      {STICK_FIGURES.map((figure, index) => (
        <img
          key={index}
          ref={(el) => {
            imgRefs.current[index] = el;
          }}
          src={figure.src}
          alt=""
          className={`${styles.character} ${index === 5 ? styles.characterStatic : ''}`}
          style={{
            top: figure.top,
            bottom: figure.bottom,
            transform: index === 5 ? undefined : figure.transform,
          }}
        />
      ))}
    </div>
  );
}

function CircleAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestIdRef = useRef<number | null>(null);
  const timerRef = useRef(0);
  const circulosRef = useRef<Circulo[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const initArr = () => {
      circulosRef.current = [];
      const w = canvas.width;
      const h = canvas.height;
      const refDim = Math.max(w, h);
      for (let index = 0; index < 300; index++) {
        const randomX = Math.floor(Math.random() * (w * 3 - w * 1.2 + 1)) + w * 1.2;
        const randomY = Math.floor(Math.random() * (h - h * -0.2 + 1)) + h * -0.2;
        const size = Math.max(1, refDim / 1000);
        circulosRef.current.push({ x: randomX, y: randomY, size });
      }
    };

    const draw = () => {
      timerRef.current += 1;
      const w = canvas.width;
      const h = canvas.height;
      const refDim = Math.max(w, h);
      const distanceX = w / 80;
      const growthRate = refDim / 1000;

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, w, h);
      context.fillStyle = '#ffffff';

      for (let i = 0; i < circulosRef.current.length; i++) {
        const circulo = circulosRef.current[i];
        context.beginPath();

        if (timerRef.current < 65) {
          circulo.x -= distanceX;
          circulo.size += growthRate;
        } else if (timerRef.current > 65 && timerRef.current < 500) {
          circulo.x -= distanceX * 0.02;
          circulo.size += growthRate * 0.2;
        }

        context.arc(circulo.x, circulo.y, Math.max(0.5, circulo.size), 0, Math.PI * 2);
        context.fill();
      }

      if (timerRef.current > 500) {
        if (requestIdRef.current !== null) {
          cancelAnimationFrame(requestIdRef.current);
          requestIdRef.current = null;
        }
        return;
      }

      requestIdRef.current = requestAnimationFrame(draw);
    };

    const start = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      timerRef.current = 0;
      if (requestIdRef.current !== null) {
        cancelAnimationFrame(requestIdRef.current);
        requestIdRef.current = null;
      }
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      initArr();
      draw();
    };

    start();

    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (Math.abs(w - lastW) <= 10 && Math.abs(h - lastH) <= 120) return;
      lastW = w;
      lastH = h;
      start();
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (requestIdRef.current !== null) {
        cancelAnimationFrame(requestIdRef.current);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.canvas} />;
}
