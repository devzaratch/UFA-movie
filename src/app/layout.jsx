import { LibraryProvider } from '../components/Library.jsx';
import { Analytics } from '@vercel/analytics/react';
import StickyAd from '../components/StickyAd.jsx';
import { SITE } from './sitemap.js';
import './globals.css';

const title = 'ເບິ່ງໜັງອອນໄລນ໌ ແລະ ໜັງ HD | BOENGNANG';
const description = 'ເລືອກເບິ່ງໜັງ ແລະ ຊີຣີອອນໄລນ໌ຕາມແນວທີ່ມັກ. ຄົ້ນຫາຕາມຊື່ເລື່ອງ ຫຼື ເລືອກຕາມປີທີ່ອອກສາຍ.';

export const metadata = {
    metadataBase: new URL(SITE),
    title,
    description,
    openGraph: { title, description, locale: 'lo_LA', images: ['/og/default.jpg'] },
    icons: { icon: '/favicon.png' },
};

export default function RootLayout({ children }) {
    return (
        <html lang="lo">
            <body>
                {/* React hoists these link/meta tags to <head>.
                    preconnect to every third-party origin we load resources from
                    (fonts, icons, player CDNs) — saves a full DNS+TLS roundtrip
                    on slow mobile connections. */}
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link rel="preconnect" href="https://cdnjs.cloudflare.com" />
                <link rel="preconnect" href="https://cdn.jsdelivr.net" />
                <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" />
                <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600&display=swap" rel="stylesheet" />
                <LibraryProvider>{children}</LibraryProvider>
                <StickyAd />
                {/* Vercel Analytics (privacy-friendly, no cookie banner needed) */}
                <Analytics />
            </body>
        </html>
    );
}
