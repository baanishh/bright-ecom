import type { Metadata } from "next";
import { LoginPageView } from "@/components/client/auth/login-page-view";

export const metadata: Metadata = {
  title: "Sign in | Bright Store",
  description: "Member sign-in for Bright Store.",
};

export default function LoginPage() {
  return <LoginPageView />;
}
