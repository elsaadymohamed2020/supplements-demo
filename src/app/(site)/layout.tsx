import { Header } from '@/components/site/Header';
import { CartDrawer } from '@/components/site/CartDrawer';
import { Footer, FloatingWhatsApp } from '@/components/site/Footer';
import { FlyLayer } from '@/components/site/FlyToCart';
import { SmoothScroll } from '@/components/site/SmoothScroll';
import { Intro } from '@/components/site/Intro';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Intro />
      <SmoothScroll />
      <Header />
      <main className="min-h-[60vh]">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingWhatsApp />
      <FlyLayer />
    </>
  );
}
