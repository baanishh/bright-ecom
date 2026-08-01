import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/client/product/product-detail-view";
import { getCatalogProductDetail } from "@/lib/catalog/get-catalog-product-detail";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { product, images } = await getCatalogProductDetail(slug);
  if (!product) {
    notFound();
  }
  return <ProductDetailView key={product.id} product={product} images={images} />;
}
