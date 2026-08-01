import type { Metadata } from "next";
import { AdminProductFormView } from "@/components/admin/admin-product-form-view";

export const metadata: Metadata = {
  title: "Edit Product",
  description: "Update product details.",
};

export default async function AdminProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminProductFormView productId={id} />;
}
