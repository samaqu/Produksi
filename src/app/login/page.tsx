import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginExperience } from "@/features/auth/components/LoginExperience";
import { getCurrentUser } from "@/features/auth/session";
import { dayPeriod } from "@/lib/format";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return <LoginExperience period={dayPeriod()} />;
}
