import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

import publicConfig from "../supabase.public.json";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || publicConfig.url;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || publicConfig.publishableKey;
const authOriginSupported = typeof window !== "undefined" && (
  window.location.protocol === "https:"
  || window.location.hostname === "localhost"
  || window.location.hostname === "127.0.0.1"
);

function isValidPublicConfig(url: string, publishableKey: string) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === "https:"
      && parsedUrl.hostname.endsWith(".supabase.co")
      && publishableKey.startsWith("sb_publishable_");
  } catch {
    return false;
  }
}

export const cloudConfigured = isValidPublicConfig(supabaseUrl, supabasePublishableKey);

export const cloud: SupabaseClient | null = cloudConfigured && authOriginSupported
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        persistSession: true,
        storageKey: "maple-atlas-auth",
      },
    })
  : null;

function clearAuthCallbackUrl() {
  const url = new URL(window.location.href);
  const callbackParameters = [
    "code",
    "error",
    "error_code",
    "error_description",
    "token_hash",
    "type",
  ];
  let changed = false;

  callbackParameters.forEach((parameter) => {
    if (url.searchParams.has(parameter)) {
      url.searchParams.delete(parameter);
      changed = true;
    }
  });

  if (/access_token=|refresh_token=|error_description=/.test(url.hash)) {
    url.hash = "";
    changed = true;
  }

  if (changed) {
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
}

export function onSessionChange(callback: (session: Session | null) => void) {
  if (!cloud) {
    queueMicrotask(() => callback(null));
    return () => {};
  }

  const { data } = cloud.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "SIGNED_OUT") {
      if (event === "SIGNED_IN") {
        clearAuthCallbackUrl();
      }
      queueMicrotask(() => callback(session));
    }
  });

  return () => data.subscription.unsubscribe();
}

export async function sendLoginLink(email: string) {
  if (!cloud) {
    throw new Error("云端登录尚未配置。");
  }

  const redirectTo = new URL(import.meta.env.BASE_URL, window.location.origin).href;
  const { error } = await cloud.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: redirectTo,
      shouldCreateUser: true,
    },
  });
  if (error) {
    throw error;
  }
}

export async function signOut() {
  if (!cloud) {
    return;
  }
  const { error } = await cloud.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function listCloudFavorites(userId: string): Promise<string[]> {
  if (!cloud) {
    throw new Error("云端登录尚未配置。");
  }
  const { data, error } = await cloud
    .from("maple_favorites")
    .select("cultivar_id,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) {
    throw error;
  }
  return (data || []).map((item) => String(item.cultivar_id || "")).filter(Boolean);
}

export async function saveCloudFavorite(userId: string, cultivarId: string) {
  if (!cloud) {
    throw new Error("云端登录尚未配置。");
  }
  const { error } = await cloud
    .from("maple_favorites")
    .upsert(
      { user_id: userId, cultivar_id: cultivarId },
      { ignoreDuplicates: true, onConflict: "user_id,cultivar_id" },
    );
  if (error) {
    throw error;
  }
}

export async function deleteCloudFavorite(userId: string, cultivarId: string) {
  if (!cloud) {
    throw new Error("云端登录尚未配置。");
  }
  const { error } = await cloud
    .from("maple_favorites")
    .delete()
    .eq("user_id", userId)
    .eq("cultivar_id", cultivarId);
  if (error) {
    throw error;
  }
}
