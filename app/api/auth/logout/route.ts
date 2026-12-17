import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_ACTIVITY_COOKIE } from "@/lib/supabase/admin-session";
import { createClient } from "@/lib/supabase/server";
import { isSameOrigin, json } from "../request";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return json({ error: "Request rejected." }, { status: 403 });
  }

  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });

  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_ACTIVITY_COOKIE);

  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
