import test from "node:test";
import assert from "node:assert/strict";

import {
  DISCOVERY_VISIBILITY_STORAGE_KEY,
  LOCALE_STORAGE_KEY,
  detectBrowserLocale,
  readDiscoveryVisibility,
  readLocalePreference,
  readStoredLocalePreference,
  writeDiscoveryVisibility,
  writeLocalePreference,
} from "../preferences.ts";

function memoryStorage(expectedKey, initialValue = null) {
  let value = initialValue;
  return {
    getItem(key) {
      assert.equal(key, expectedKey);
      return value;
    },
    setItem(key, nextValue) {
      assert.equal(key, expectedKey);
      value = nextValue;
    },
    value() {
      return value;
    },
  };
}

test("readDiscoveryVisibility reads enabled state from storage", () => {
  assert.equal(readDiscoveryVisibility(memoryStorage(DISCOVERY_VISIBILITY_STORAGE_KEY, "1")), true);
  assert.equal(readDiscoveryVisibility(memoryStorage(DISCOVERY_VISIBILITY_STORAGE_KEY, "0")), false);
  assert.equal(readDiscoveryVisibility(undefined), false);
});

test("writeDiscoveryVisibility stores enabled state as 1 or 0", () => {
  const storage = memoryStorage(DISCOVERY_VISIBILITY_STORAGE_KEY);

  writeDiscoveryVisibility(true, storage);
  assert.equal(storage.value(), "1");

  writeDiscoveryVisibility(false, storage);
  assert.equal(storage.value(), "0");
});

test("detectBrowserLocale uses Chinese for zh browsers and English otherwise", () => {
  assert.equal(detectBrowserLocale(["zh-CN", "en-US"]), "zh");
  assert.equal(detectBrowserLocale(["zh-TW"]), "zh");
  assert.equal(detectBrowserLocale(["en-GB", "zh-CN"]), "en");
  assert.equal(detectBrowserLocale(["ja-JP"]), "en");
});

test("readLocalePreference lets an explicit choice override the browser language", () => {
  assert.equal(readLocalePreference(memoryStorage(LOCALE_STORAGE_KEY, "zh"), ["en-US"]), "zh");
  assert.equal(readLocalePreference(memoryStorage(LOCALE_STORAGE_KEY, null), ["en-US"]), "en");
  assert.equal(readStoredLocalePreference(memoryStorage(LOCALE_STORAGE_KEY, "invalid")), null);
});

test("writeLocalePreference persists the manual language choice", () => {
  const storage = memoryStorage(LOCALE_STORAGE_KEY);

  writeLocalePreference("en", storage);
  assert.equal(storage.value(), "en");
});
