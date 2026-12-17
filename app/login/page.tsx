import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/supabase/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/admin");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#07050c] px-4 py-12 text-[#f5f3ff]">
      <section className="w-full max-w-md rounded-3xl border border-white/15 bg-white/[0.06] p-6 shadow-2xl shadow-violet-950/40 backdrop-blur-xl sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-300">
          Justin A Jose
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Admin login</h1>
        <p className="mt-2 text-sm leading-6 text-violet-100/70">
          Sign in with the administrator credentials configured in Supabase.
        </p>

        <LoginForm />
      </section>
    </main>
  );
}
