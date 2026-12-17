import "server-only"

import { forbidden, redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { HttpError } from "@/lib/admin/http"

export async function getAdminContext() {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { status: "anonymous" as const, supabase, user: null }
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, name, role")
    .eq("id", user.id)
    .maybeSingle()

  if (profileError) {
    throw new Error("Unable to verify the current user's role.", {
      cause: profileError,
    })
  }

  if (!profile || profile.role !== "admin") {
    return { status: "forbidden" as const, supabase, user, profile }
  }

  return { status: "admin" as const, supabase, user, profile }
}

export async function requireAdminApi() {
  const context = await getAdminContext()
  if (context.status === "anonymous") {
    throw new HttpError(401, "Authentication required.")
  }
  if (context.status === "forbidden") {
    throw new HttpError(403, "Administrator access required.")
  }
  return context
}

export async function requireAdminPage() {
  const context = await getAdminContext()
  if (context.status === "anonymous") {
    redirect("/login?next=%2Fadmin")
  }
  if (context.status === "forbidden") {
    forbidden()
  }
  return context
}
