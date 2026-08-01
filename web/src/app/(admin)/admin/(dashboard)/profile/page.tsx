import type { Metadata } from "next";
import { AdminProfileView } from "@/components/admin/admin-profile-view";

export const metadata: Metadata = {
  title: "Admin Profile",
  description: "Profile settings for admin portal.",
};

export default function AdminProfilePage() {
  return <AdminProfileView />;
}
