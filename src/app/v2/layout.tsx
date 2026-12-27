import React from 'react';
import type { Metadata } from 'next';
import './v2.css';

export const metadata: Metadata = {
  title: 'OSMIS v2 — Preview Editorial',
  description: "Preview desain editorial modern untuk website resmi OSMIS (Organisasi Ma'had Imam Syafi'i).",
  robots: {
    index: false,
    follow: false,
  },
};

export default function V2Layout({ children }: { children: React.ReactNode }) {
  return <div className="v2-root">{children}</div>;
}
