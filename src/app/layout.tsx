import type { Metadata, Viewport } from 'next';
import { Anton, Cairo, Changa } from 'next/font/google';
import { Providers } from '@/components/Providers';
import './globals.css';

const body = Cairo({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-body', display: 'swap' });
const changa = Changa({ subsets: ['arabic', 'latin'], weight: ['500', '600', '700', '800'], variable: '--font-changa', display: 'swap' });
const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap' });

export const metadata: Metadata = {
  title: 'فورمتك | Formetak: مكملات غذائية وتحديات',
  description: 'متجر فورمتك للمكملات الغذائية والإكسسوارات الرياضية: كرياتين، بروتين، بوكسات، وتحديات بجوايز.',
};

export const viewport: Viewport = { themeColor: '#09090a', width: 'device-width', initialScale: 1 };

const boot = `try{var l=localStorage.getItem('formetak_lang');if(l==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr';}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={`${body.variable} ${changa.variable} ${anton.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body className="grain">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
