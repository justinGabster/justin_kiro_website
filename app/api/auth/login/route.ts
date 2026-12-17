import { cookies } from "next/headers";

import {
  ADMIN_ACTIVITY_COOKIE,
  adminActivityCookieOptions,
} from "@/lib/supabase/admin-session";
import { loginSchema } from "@/lib/supabase/auth-schemas";
import { createClient } from "@/lib/supabase/server";
import { isSameOrigin, json, readAuthBody } from "../request";

const GENERIC_LOGIN_ERROR = "Invalid email or password.";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return json({ error: "Request rejected." }, { status: 403 });
  }

  const input = await readAuthBody(request);
  const parsed = loginSchema.safeParse(input);

  if (!parsed.success) {
    return json({ error: GENERIC_LOGIN_ERROR }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    return json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  const isAdmin = profile?.role === "admin";

  if (!isAdmin) {
    await supabase.auth.signOut({ scope: "local" });
    return json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(
    ADMIN_ACTIVITY_COOKIE,
    Date.now().toString(),
    adminActivityCookieOptions,
  );

  const { error: auditError } = await supabase.from("audit_log").insert({
    action: "login",
    entry_id: null,
    user_id: data.user.id,
  });
  if (auditError) {
    console.error("Unable to record admin login audit event", auditError);
  }

  return json({ ok: true, redirectTo: "/admin" });
}
