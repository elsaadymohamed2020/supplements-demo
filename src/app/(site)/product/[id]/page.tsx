import { PRODUCTS } from '@/data/catalog';
import { ProductView } from '@/components/site/ProductView';

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export default function ProductPage({ params }: { params: { id: string } }) {
  return <ProductView id={params.id} />;
}
