import "server-only";

import type { User } from "@supabase/supabase-js";

import type { Tables } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export type Profile = Tables<"profiles">;

export type CurrentAuth = {
  user: User | null;
  profile: Profile | null;
};

export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  return error ? null : user;
}

export async function getCurrentAuth(): Promise<CurrentAuth> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, name, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return { user, profile };
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  const { profile } = await getCurrentAuth();
  return profile?.role === "admin";
}
