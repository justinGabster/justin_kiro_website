import { loadEnvConfig } from "@next/env";
import { createClient, type User } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "../lib/database.types";
import { adminSeedSchema } from "../lib/supabase/auth-schemas";

loadEnvConfig(process.cwd());

const seedEnvironmentSchema = z.object({
  email: z.email("ADMIN_EMAIL must be a valid email address.").trim().toLowerCase(),
  password: z.string().optional(),
  supabaseUrl: z.url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL."),
  secretKey: z
    .string()
    .min(1, "SUPABASE_SECRET_KEY is required to seed the admin."),
});

async function findUserByEmail(
  supabase: ReturnType<typeof createAdminClient>,
  email: string,
): Promise<User | null> {
  const perPage = 1_000;

  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw new Error(`Unable to inspect auth users: ${error.message}`);
    }

    const matchingUser = data.users.find(
      (user) => user.email?.toLowerCase() === email,
    );

    if (matchingUser) {
      return matchingUser;
    }

    if (data.users.length < perPage) {
      return null;
    }
  }
}

function createAdminClient(url: string, secretKey: string) {
  return createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

async function seedAdmin() {
  const environment = seedEnvironmentSchema.safeParse({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_INITIAL_PASSWORD,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  });

  if (!environment.success) {
    const messages = z
      .flattenError(environment.error)
      .formErrors.concat(
        Object.values(z.flattenError(environment.error).fieldErrors).flat(),
      );
    throw new Error(messages.join(" "));
  }

  const { email, password, supabaseUrl, secretKey } = environment.data;
  const supabase = createAdminClient(supabaseUrl, secretKey);
  let user = await findUserByEmail(supabase, email);
  let created = false;

  if (!user) {
    const credentials = adminSeedSchema.safeParse({ email, password });
    if (!credentials.success) {
      const errors = z.flattenError(credentials.error);
      throw new Error(
        errors.formErrors.concat(Object.values(errors.fieldErrors).flat()).join(" "),
      );
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email: credentials.data.email,
      password: credentials.data.password,
      email_confirm: true,
      user_metadata: { name: "Justin A Jose" },
    });

    if (error || !data.user) {
      throw new Error(`Unable to create the admin auth user: ${error?.message}`);
    }

    user = data.user;
    created = true;
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", user.id);

  if (profileError) {
    throw new Error(`Unable to assign the admin role: ${profileError.message}`);
  }

  console.log(
    created
      ? "Admin account created and assigned the admin role."
      : "Existing account assigned the admin role; its password was unchanged.",
  );
}

seedAdmin().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown seed error.";
  console.error(`Admin seed failed: ${message}`);
  process.exitCode = 1;
});
