import type { Metadata } from "next";
import { AdminUsersView } from "@/components/admin/admin-users-view";

export const metadata: Metadata = {
  title: "Admin Users",
  description: "Manage platform users and access state.",
};

export default function AdminUsersPage() {
  return <AdminUsersView />;
}
