import test from "node:test";
import assert from "node:assert/strict";

import { FavoriteSync } from "../favoriteSync.ts";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem(key: string) {
      return values.get(key) || null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
    has(key: string) {
      return values.has(key);
    },
  };
}

test("FavoriteSync migrates local favorites, retries offline changes, and isolates accounts", async () => {
  const storage = memoryStorage();
  const records = new Map<string, Set<string>>();
  let offline = false;
  const api = {
    async list(userId: string) {
      if (offline) throw new Error("offline");
      return [...(records.get(userId) || [])];
    },
    async add(userId: string, cultivarId: string) {
      if (offline) throw new Error("offline");
      const favorites = records.get(userId) || new Set<string>();
      favorites.add(cultivarId);
      records.set(userId, favorites);
    },
    async delete(userId: string, cultivarId: string) {
      if (offline) throw new Error("offline");
      records.get(userId)?.delete(cultivarId);
    },
  };
  let current: string[] = [];
  const statuses: string[] = [];
  const sync = new FavoriteSync(
    api,
    storage,
    (favorites) => { current = favorites; },
    (status) => { statuses.push(status); },
  );

  await sync.start("alice", ["acer-palmatum-bloodgood"]);
  assert.deepEqual([...records.get("alice") || []], ["acer-palmatum-bloodgood"]);

  offline = true;
  sync.add("acer-palmatum-sango-kaku");
  await sync.sync();
  assert.deepEqual(current, ["acer-palmatum-sango-kaku", "acer-palmatum-bloodgood"]);
  assert.equal(statuses.at(-1), "offline");
  sync.stop();
  assert.equal(storage.has("maple-cloud-queue-alice"), true);

  offline = false;
  await sync.start("alice", []);
  assert.equal(records.get("alice")?.has("acer-palmatum-sango-kaku"), true);
  sync.remove("acer-palmatum-bloodgood");
  await sync.sync();
  assert.equal(records.get("alice")?.has("acer-palmatum-bloodgood"), false);

  sync.stop();
  await sync.start("bob", []);
  assert.deepEqual(current, []);
  sync.add("acer-palmatum-bloodgood");
  await sync.sync();
  assert.deepEqual([...records.get("bob") || []], ["acer-palmatum-bloodgood"]);
  assert.deepEqual([...records.get("alice") || []], ["acer-palmatum-sango-kaku"]);
});
