import { redirect } from 'next/navigation';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dari Fajar ke Amanah — OSMIS v3',
  description: 'Pengalaman cerita 3D berbasis scroll untuk mengenal OSMIS Ma’had Imam Syafi’i Brebes.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function V3RedirectPage() {
  redirect('/v3.html');
}
