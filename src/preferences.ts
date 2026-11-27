import type { Locale, StorageLike } from "./types";

export const DISCOVERY_VISIBILITY_STORAGE_KEY = "maple-show-discovery-cultivars";
export const LOCALE_STORAGE_KEY = "maple-locale";

export function detectBrowserLocale(languages: readonly string[] = globalThis.navigator?.languages || []): Locale {
  const primaryLanguage = String(languages[0] || globalThis.navigator?.language || "").toLowerCase();
  return primaryLanguage.startsWith("zh") ? "zh" : "en";
}

export function readStoredLocalePreference(
  storage: StorageLike | undefined = globalThis.window?.localStorage,
): Locale | null {
  if (!storage) {
    return null;
  }

  try {
    const storedLocale = storage.getItem(LOCALE_STORAGE_KEY);
    return storedLocale === "zh" || storedLocale === "en" ? storedLocale : null;
  } catch {
    return null;
  }
}

export function readLocalePreference(
  storage: StorageLike | undefined = globalThis.window?.localStorage,
  languages: readonly string[] = globalThis.navigator?.languages || [],
): Locale {
  return readStoredLocalePreference(storage) || detectBrowserLocale(languages);
}

export function writeLocalePreference(
  locale: Locale,
  storage: StorageLike | undefined = globalThis.window?.localStorage,
) {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {}
}

export function readDiscoveryVisibility(storage: StorageLike | undefined = globalThis.window?.localStorage) {
  if (!storage) {
    return false;
  }

  try {
    const raw = storage.getItem(DISCOVERY_VISIBILITY_STORAGE_KEY);
    return raw === "1";
  } catch {
    return false;
  }
}

export function writeDiscoveryVisibility(enabled: boolean, storage: StorageLike | undefined = globalThis.window?.localStorage) {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(DISCOVERY_VISIBILITY_STORAGE_KEY, enabled ? "1" : "0");
  } catch {}
}
