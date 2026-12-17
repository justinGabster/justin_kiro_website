import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";
import {
  ADMIN_ACTIVITY_COOKIE,
  adminActivityCookieOptions,
  isAdminActivityExpired,
} from "@/lib/supabase/admin-session";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const AUTH_PAGES = new Set(["/login"]);

function copySessionState(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));

  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header);
    if (value) {
      target.headers.set(header, value);
    }
  }

  return target;
}

function loginRedirect(request: NextRequest, sessionResponse: NextResponse) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set(
    "next",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );

  return copySessionState(
    sessionResponse,
    NextResponse.redirect(loginUrl),
  );
}

function adminErrorResponse(
  request: NextRequest,
  sessionResponse: NextResponse,
  status: 401 | 403,
) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return copySessionState(
      sessionResponse,
      NextResponse.json(
        { error: status === 401 ? "Authentication required." : "Forbidden." },
        { status },
      ),
    );
  }

  if (status === 401) {
    return loginRedirect(request, sessionResponse);
  }

  return copySessionState(
    sessionResponse,
    new NextResponse("Forbidden", { status: 403 }),
  );
}

export async function proxy(request: NextRequest) {
  let sessionResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headersToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set({ name, value, ...options });
          });

          sessionResponse = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            sessionResponse.cookies.set(name, value, options);
          });

          Object.entries(headersToSet).forEach(([name, value]) => {
            sessionResponse.headers.set(name, value);
          });
        },
      },
    },
  );

  // This validates the access token and refreshes it when necessary. Keep this
  // immediately after client creation so refreshed cookies reach the response.
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsError ? undefined : claimsData?.claims.sub;
  const pathname = request.nextUrl.pathname;

  if (AUTH_PAGES.has(pathname) && userId) {
    return copySessionState(
      sessionResponse,
      NextResponse.redirect(new URL("/account", request.url)),
    );
  }

  if (pathname.startsWith("/account") && !userId) {
    return loginRedirect(request, sessionResponse);
  }

  const isAdminPage = pathname.startsWith("/admin");
  const isAdminWriteApi =
    !SAFE_METHODS.has(request.method) &&
    (pathname.startsWith("/api/entries") ||
      pathname.startsWith("/api/settings"));

  if (!isAdminPage && !isAdminWriteApi) {
    return sessionResponse;
  }

  if (!userId) {
    return adminErrorResponse(request, sessionResponse, 401);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return adminErrorResponse(request, sessionResponse, 403);
  }

  const lastActivity = request.cookies.get(ADMIN_ACTIVITY_COOKIE)?.value;

  if (isAdminActivityExpired(lastActivity)) {
    await supabase.auth.signOut({ scope: "local" });
    sessionResponse.cookies.delete(ADMIN_ACTIVITY_COOKIE);

    if (isAdminWriteApi) {
      return adminErrorResponse(request, sessionResponse, 401);
    }

    const redirect = loginRedirect(request, sessionResponse);
    redirect.headers.set("x-auth-reason", "admin-inactivity");
    return redirect;
  }

  sessionResponse.cookies.set(
    ADMIN_ACTIVITY_COOKIE,
    Date.now().toString(),
    adminActivityCookieOptions,
  );

  return sessionResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
