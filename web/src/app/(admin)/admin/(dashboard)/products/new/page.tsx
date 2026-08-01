import type { Metadata } from "next";
import { AdminProductFormView } from "@/components/admin/admin-product-form-view";

export const metadata: Metadata = {
  title: "Add Product",
  description: "Create a new product.",
};

export default function AdminProductNewPage() {
  return <AdminProductFormView />;
}
