import { uniqueValues } from "./dataUtils";
import type { StorageLike } from "./types";

export type FavoriteSyncStatus = "idle" | "syncing" | "synced" | "offline";
type FavoriteOperation = { kind: "add" | "delete"; cultivarId: string };

export interface FavoriteCloudApi {
  list(userId: string): Promise<string[]>;
  add(userId: string, cultivarId: string): Promise<void>;
  delete(userId: string, cultivarId: string): Promise<void>;
}

function normalizeCultivarIds(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return uniqueValues(value
    .map((item) => String(item || "").trim())
    .filter((item) => /^[a-z0-9][a-z0-9-]{0,159}$/.test(item)))
    .slice(0, 1000);
}

function readJson(storage: StorageLike, key: string): unknown {
  try {
    return JSON.parse(storage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function writeJson(storage: StorageLike, key: string, value: unknown) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {}
}

function normalizeQueue(value: unknown): FavoriteOperation[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item): FavoriteOperation[] => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const operation = item as Partial<FavoriteOperation>;
    const cultivarId = normalizeCultivarIds([operation.cultivarId])[0];
    if (!cultivarId || (operation.kind !== "add" && operation.kind !== "delete")) {
      return [];
    }
    return [{ kind: operation.kind, cultivarId }];
  }).slice(-2000);
}

export class FavoriteSync {
  private userId: string | null = null;
  private favorites: string[] = [];
  private queue: FavoriteOperation[] = [];
  private syncing: Promise<void> | null = null;
  private generation = 0;

  constructor(
    private api: FavoriteCloudApi,
    private storage: StorageLike,
    private onChange: (favorites: string[]) => void,
    private onStatus: (status: FavoriteSyncStatus) => void,
  ) {}

  private cacheKey(userId: string) {
    return `maple-cloud-favorites-${userId}`;
  }

  private queueKey(userId: string) {
    return `maple-cloud-queue-${userId}`;
  }

  private save() {
    if (!this.userId) {
      return;
    }
    writeJson(this.storage, this.cacheKey(this.userId), this.favorites);
    writeJson(this.storage, this.queueKey(this.userId), this.queue);
    this.onChange([...this.favorites]);
  }

  start(userId: string, anonymousFavorites: string[]) {
    if (this.userId === userId) {
      return this.sync();
    }
    this.generation += 1;
    this.userId = userId;
    this.favorites = normalizeCultivarIds(readJson(this.storage, this.cacheKey(userId)));
    this.queue = normalizeQueue(readJson(this.storage, this.queueKey(userId)));
    normalizeCultivarIds(anonymousFavorites).forEach((cultivarId) => this.add(cultivarId, false));
    this.save();
    return this.sync();
  }

  stop() {
    this.generation += 1;
    this.userId = null;
    this.favorites = [];
    this.queue = [];
    this.syncing = null;
    this.onStatus("idle");
  }

  add(cultivarId: string, autoSync = true) {
    if (!this.userId) {
      return;
    }
    const normalizedId = normalizeCultivarIds([cultivarId])[0];
    if (!normalizedId) {
      return;
    }
    this.favorites = uniqueValues([normalizedId, ...this.favorites]);
    this.queue.push({ kind: "add", cultivarId: normalizedId });
    this.save();
    if (autoSync) {
      void this.sync();
    }
  }

  remove(cultivarId: string) {
    if (!this.userId) {
      return;
    }
    const normalizedId = normalizeCultivarIds([cultivarId])[0];
    if (!normalizedId) {
      return;
    }
    this.favorites = this.favorites.filter((item) => item !== normalizedId);
    this.queue.push({ kind: "delete", cultivarId: normalizedId });
    this.save();
    void this.sync();
  }

  retry() {
    return this.sync();
  }

  sync(): Promise<void> {
    if (!this.userId) {
      return Promise.resolve();
    }
    if (this.syncing) {
      return this.syncing;
    }
    const userId = this.userId;
    const generation = this.generation;
    this.onStatus("syncing");
    const task = this.run(userId, generation)
      .then(() => {
        if (this.generation === generation) {
          this.onStatus("synced");
        }
      })
      .catch(() => {
        if (this.generation === generation) {
          this.onStatus("offline");
        }
      })
      .finally(() => {
        if (this.syncing === task) {
          this.syncing = null;
        }
      });
    this.syncing = task;
    return task;
  }

  private async run(userId: string, generation: number) {
    while (this.generation === generation) {
      while (this.queue.length && this.generation === generation) {
        const operation = this.queue[0];
        if (operation.kind === "add") {
          await this.api.add(userId, operation.cultivarId);
        } else {
          await this.api.delete(userId, operation.cultivarId);
        }
        if (this.generation !== generation) {
          return;
        }
        this.queue.shift();
        this.save();
      }
      if (this.generation !== generation) {
        return;
      }
      const remoteFavorites = normalizeCultivarIds(await this.api.list(userId));
      if (this.generation !== generation) {
        return;
      }
      if (this.queue.length) {
        continue;
      }
      this.favorites = remoteFavorites;
      this.save();
      return;
    }
  }
}
