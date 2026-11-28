import { Header } from '@/components/site/Header';
import { CartDrawer } from '@/components/site/CartDrawer';
import { Footer, FloatingWhatsApp } from '@/components/site/Footer';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="min-h-[60vh]">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingWhatsApp />
    </>
  );
}
