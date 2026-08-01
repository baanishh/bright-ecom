import type { Metadata } from "next";
import { AdminDashboardView } from "@/components/admin/admin-dashboard-view";

export const metadata: Metadata = {
  title: "Admin",
  description: "Bright Store administration.",
};

export default function AdminHomePage() {
  return <AdminDashboardView />;
}
