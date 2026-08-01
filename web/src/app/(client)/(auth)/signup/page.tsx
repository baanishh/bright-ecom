import type { Metadata } from "next";
import { RegisterPageView } from "@/components/client/auth/register-page-view";

export const metadata: Metadata = {
  title: "Create account | Bright Store",
  description: "Sign up for Bright Store.",
};

export default function SignupPage() {
  return <RegisterPageView />;
}
