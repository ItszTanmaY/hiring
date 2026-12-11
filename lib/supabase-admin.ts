import { createClient, type SupabaseClient } from "@supabase/supabase-js";

declare global {
  var __supabaseAdminClient: SupabaseClient | undefined;
}

function getSupabaseCredentials(): { url: string; serviceKey: string } | null {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).trim();

  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();

  if (!url || !serviceKey) {
    return null;
  }

  return { url, serviceKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseCredentials() !== null;
}

/**
 * Server-only Supabase client authenticated with the service_role/secret key.
 * Never import or expose this in client components.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const creds = getSupabaseCredentials();
  if (!creds) {
    throw new Error(
      "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured."
    );
  }

  if (!globalThis.__supabaseAdminClient) {
    globalThis.__supabaseAdminClient = createClient(creds.url, creds.serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return globalThis.__supabaseAdminClient;
}
