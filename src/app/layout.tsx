import React from 'react';
import { Metadata } from 'next';
import { ThemeProvider } from '../components/ThemeProvider';
import { LanguageProvider } from '../components/LanguageProvider';
import Navbar from '../components/Navbar';
import CustomCursor from '../components/CustomCursor';
import Footer from '../components/Footer';
import MatraChat from '../components/MatraChat';
import ImageProtection from '../components/ImageProtection';
import { SmoothScrollProvider } from '../components/SmoothScrollProvider';
import V5ScrollController from '../components/V5ScrollController';
import MaintenanceGate from '../components/MaintenanceGate';
import serverOverrides from '../data/overrides.json';
import '../styles/globals.css';
import '../styles/v5-snap.css';

const SERVER_MAINTENANCE_ENABLED = Boolean(
  (serverOverrides as { maintenance?: { enabled?: boolean } }).maintenance?.enabled
);

export const metadata: Metadata = {
  metadataBase: new URL('https://osmis.web.id'),
  title: "OSMIS — Official Website of the Ma'had Imam Syafi'i Organization",
  description: "Website resmi dan arsip digital OSMIS (Organisasi Ma'had Imam Syafi'i). Membina, menjaga, dan mengabdi berlandaskan Al-Qur'an dan As-Sunnah.",
  icons: {
    icon: '/logo_utama.png',
  },
  openGraph: {
    title: "OSMIS — Official Website of the Ma'had Imam Syafi'i Organization",
    description: "Website resmi dan arsip digital OSMIS (Organisasi Ma'had Imam Syafi'i). Membina, menjaga, dan mengabdi berlandaskan Al-Qur'an dan As-Sunnah.",
    url: 'https://osmis.web.id',
    siteName: 'OSMIS',
    locale: 'id_ID',
    type: 'website',
    images: [
      {
        url: '/logo_utama.png',
        alt: "Logo OSMIS - Organisasi Ma'had Imam Syafi'i",
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "OSMIS — Official Website of the Ma'had Imam Syafi'i Organization",
    description: "Website resmi dan arsip digital OSMIS (Organisasi Ma'had Imam Syafi'i). Membina, menjaga, dan mengabdi berlandaskan Al-Qur'an dan As-Sunnah.",
    images: ['/logo_utama.png'],
  },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning data-osmis-maintenance={SERVER_MAINTENANCE_ENABLED ? '1' : undefined}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(location.pathname.indexOf('/backroom')===0){document.documentElement.removeAttribute('data-osmis-maintenance');return;}if(sessionStorage.getItem('osmis_maintenance_dismissed')==='1'){document.documentElement.removeAttribute('data-osmis-maintenance');return;}var enabled=${SERVER_MAINTENANCE_ENABLED ? 'true' : 'false'};var raw=localStorage.getItem('osmis_data_overrides_v2');if(raw){var p=JSON.parse(raw);if(p&&p.maintenance&&typeof p.maintenance.enabled==='boolean'){enabled=p.maintenance.enabled;}}if(enabled){document.documentElement.setAttribute('data-osmis-maintenance','1');}else{document.documentElement.removeAttribute('data-osmis-maintenance');}}catch(e){}})();`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
  function isExtErr(str){
    if(!str)return false;
    var s=String(str);
    return s.indexOf('chrome-extension://')!==-1||s.indexOf('moz-extension://')!==-1||s.indexOf('safari-extension://')!==-1||s.indexOf('chrome: call method')!==-1;
  }
  window.addEventListener('error',function(e){
    if(isExtErr(e.message)||isExtErr(e.filename)||isExtErr(e.error&&e.error.stack)){
      e.preventDefault();
      e.stopImmediatePropagation();
      return false;
    }
  },true);
  window.addEventListener('unhandledrejection',function(e){
    var r=e.reason;
    if(isExtErr(r&&(r.message||r))||isExtErr(r&&r.stack)){
      e.preventDefault();
      e.stopImmediatePropagation();
      return false;
    }
  },true);
  var origErr=console.error;
  console.error=function(){
    for(var i=0;i<arguments.length;i++){
      var a=arguments[i];
      if(isExtErr(a&&(a.message||a))||isExtErr(a&&a.stack))return;
    }
    return origErr.apply(console,arguments);
  };
})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://lh3.googleusercontent.com" />
        <style
          dangerouslySetInnerHTML={{
            __html: `@font-face{font-family:'Inter';font-style:normal;font-weight:300 700;font-display:swap;src:url(https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2) format('woff2');}@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400 700;font-display:swap;src:url(https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwg.woff2) format('woff2');}@font-face{font-family:'Playfair Display';font-style:normal;font-weight:400 900;font-display:swap;src:url(https://fonts.gstatic.com/s/playfairdisplay/v40/nuFiD-vYSZviVYUb_rj3ij__anPXDTzYgA.woff2) format('woff2');}@font-face{font-family:'Playfair Display';font-style:italic;font-weight:400 700;font-display:swap;src:url(https://fonts.gstatic.com/s/playfairdisplay/v40/nuFRD-vYSZviVYUb_rj3ij__anPXDTnCjmHKM4nYO7KN_naUXtHA-Q.woff2) format('woff2');}@font-face{font-family:'Dancing Script';font-style:normal;font-weight:600 700;font-display:swap;src:url(https://fonts.gstatic.com/s/dancingscript/v29/If2RXTr6YS-zF4S-kcSWSVi_szLgiuE.woff2) format('woff2');}@font-face{font-family:'Amiri';font-style:normal;font-weight:400;font-display:swap;src:url(https://fonts.gstatic.com/s/amiri/v30/J7aRnpd8CGxBHpUrtLMA7w.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}@font-face{font-family:'Amiri';font-style:normal;font-weight:400;font-display:swap;src:url(https://fonts.gstatic.com/s/amiri/v30/J7aRnpd8CGxBHpUutLM.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}@font-face{font-family:'Amiri';font-style:normal;font-weight:700;font-display:swap;src:url(https://fonts.gstatic.com/s/amiri/v30/J7acnpd8CGxBHp2VkaY6zp5yGw.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}@font-face{font-family:'Amiri';font-style:normal;font-weight:700;font-display:swap;src:url(https://fonts.gstatic.com/s/amiri/v30/J7acnpd8CGxBHp2VkaY_zp4.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}@font-face{font-family:'Amiri';font-style:italic;font-weight:400;font-display:swap;src:url(https://fonts.gstatic.com/s/amiri/v30/J7afnpd8CGxBHpUrhLQY66NL.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}@font-face{font-family:'Amiri';font-style:italic;font-weight:400;font-display:swap;src:url(https://fonts.gstatic.com/s/amiri/v30/J7afnpd8CGxBHpUrhLEY6w.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider attribute="data-theme" defaultTheme="light" enableSystem={false}>
          <LanguageProvider>
            <SmoothScrollProvider>
              <ImageProtection />
              <div className="paper-texture"></div>
              <CustomCursor />
              <Navbar />
              <div id="v5m-scroller" className="v5-scroller">
                <main>
                  {children}
                </main>
                <Footer />
              </div>
              <V5ScrollController />
              <MatraChat />
              <MaintenanceGate />
            </SmoothScrollProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
