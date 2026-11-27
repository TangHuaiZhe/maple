import test from "node:test";
import assert from "node:assert/strict";

import {
  applyPrimaryCoverSelection,
  hasRecordImages,
  loadAwardRecords,
  removeImageFromDetailRecord,
  readFavoriteIds,
  resolveAppUrl,
  resolveRecordAssetPaths,
  resolveThumbnailUrl,
  setRecordPrimaryCover,
  writeFavoriteIds,
} from "../dataUtils.ts";

function memoryStorage(initialValue = null) {
  let value = initialValue;
  return {
    getItem() {
      return value;
    },
    setItem(_key, nextValue) {
      value = nextValue;
    },
    value() {
      return value;
    },
  };
}

test("resolveAppUrl appends cache busting to user image paths", () => {
  assert.equal(
    resolveAppUrl("/user-images/acer-palmatum-kogane-sakae/01-kogane.webp", {
      baseUrl: "/",
      cacheBust: "test-build",
    }),
    "/user-images/acer-palmatum-kogane-sakae/01-kogane.webp?v=test-build",
  );
});

test("loadAwardRecords loads awards data through the app URL resolver", async () => {
  const calls = [];
  const records = await loadAwardRecords({
    fetchImpl: (url, options) => {
      calls.push([url, options]);
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve([{ id: "acer-palmatum-bloodgood" }]),
      });
    },
    baseUrl: "/maple/",
    cacheBust: "test-build",
  });

  assert.deepEqual(calls, [
    ["/maple/data/awards.json?v=test-build", { cache: "no-store" }],
  ]);
  assert.deepEqual(records, [{ id: "acer-palmatum-bloodgood" }]);
});

test("resolveRecordAssetPaths resolves public_user_paths", () => {
  const record = resolveRecordAssetPaths({
    id: "acer-palmatum-kogane-sakae",
    images: {
      public_user_paths: ["/user-images/acer-palmatum-kogane-sakae/01-kogane.webp"],
    },
  }, {
    baseUrl: "/maple/",
    cacheBust: "test-build",
  });

  assert.deepEqual(record.images.public_user_paths, [
    "/maple/user-images/acer-palmatum-kogane-sakae/01-kogane.webp?v=test-build",
  ]);
});

test("resolveThumbnailUrl uses manifest thumbnails with app base and cache busting", () => {
  const manifest = {
    "/mrmaple-images/acer-palmatum-fireglow/01.jpg": {
      480: "/thumbs/mrmaple-images/acer-palmatum-fireglow/01-w480.webp",
    },
  };

  assert.equal(
    resolveThumbnailUrl("/maple/mrmaple-images/acer-palmatum-fireglow/01.jpg?v=source-build", manifest, 480, {
      baseUrl: "/maple/",
      cacheBust: "thumb-build",
    }),
    "/maple/thumbs/mrmaple-images/acer-palmatum-fireglow/01-w480.webp?v=thumb-build",
  );
});

test("resolveThumbnailUrl falls back to the original image when a thumbnail is not listed", () => {
  assert.equal(
    resolveThumbnailUrl("/rhs-images/a/01.jpg?v=build", {}, 480, {
      baseUrl: "/",
      cacheBust: "build",
    }),
    "/rhs-images/a/01.jpg?v=build",
  );
});

test("resolveThumbnailUrl can omit originals when only deployed thumbnails are allowed", () => {
  assert.equal(
    resolveThumbnailUrl("/rhs-images/a/01.jpg?v=build", {}, 960, {
      baseUrl: "/maple/",
      cacheBust: "build",
      fallbackToOriginal: false,
    }),
    null,
  );
});

test("setRecordPrimaryCover stores normalized public image path", () => {
  const record = setRecordPrimaryCover({
    id: "acer-palmatum-kasagi-yama",
    selected_cover_path: "/old/path.jpg",
  }, "/maple/user-images/acer-palmatum-kasagi-yama/04-IMG_1309.jpg?v=build", {
    baseUrl: "/maple/",
  });

  assert.deepEqual(record, {
    id: "acer-palmatum-kasagi-yama",
    selected_cover_path: "/user-images/acer-palmatum-kasagi-yama/04-IMG_1309.jpg",
  });
});

test("applyPrimaryCoverSelection updates the current record cover immediately", () => {
  const record = applyPrimaryCoverSelection({
    id: "acer-palmatum-kasagi-yama",
    cover_path: "/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
    images: {
      public_cover_path: "/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
      public_paths: [
        "/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
        "/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
      ],
    },
  }, "/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build");

  assert.deepEqual(record, {
    id: "acer-palmatum-kasagi-yama",
    cover_path: "/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
    images: {
      public_cover_path: "/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
      public_paths: [
        "/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
        "/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
      ],
    },
  });
});

test("hasRecordImages detects records with any visible or cover image", () => {
  assert.equal(hasRecordImages({
    cover_path: "/mrmaple-images/acer/a.jpg",
  }), true);

  assert.equal(hasRecordImages({
    images: {
      public_user_paths: ["/user-images/acer/b.jpg"],
    },
  }), true);
});

test("hasRecordImages reports false when a record has no image paths", () => {
  assert.equal(hasRecordImages({
    id: "acer-palmatum-no-image",
    images: {
      public_rhs_paths: [],
      public_user_paths: [],
    },
  }), false);
});

test("removeImageFromDetailRecord removes image from public lists and updates cover", () => {
  const record = removeImageFromDetailRecord({
    id: "acer-palmatum-kasagi-yama",
    cover_path: "/maple/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
    images: {
      public_cover_path: "/maple/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
      public_paths: [
        "/maple/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
        "/maple/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
      ],
      public_user_paths: [
        "/maple/user-images/acer-palmatum-kasagi-yama/01.jpg?v=build",
        "/maple/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
      ],
    },
  }, "/user-images/acer-palmatum-kasagi-yama/01.jpg");

  assert.deepEqual(record, {
    id: "acer-palmatum-kasagi-yama",
    cover_path: "/maple/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
    images: {
      public_cover_path: "/maple/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
      public_paths: [
        "/maple/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
      ],
      public_user_paths: [
        "/maple/user-images/acer-palmatum-kasagi-yama/02.jpg?v=build",
      ],
      public_count: 1,
    },
  });
});

test("favorite storage normalizes duplicate and blank ids", () => {
  const storage = memoryStorage(JSON.stringify(["a", "", "b", "a"]));

  assert.deepEqual(readFavoriteIds(storage), ["a", "b"]);

  writeFavoriteIds(["b", "c", "b"], storage);
  assert.equal(storage.value(), JSON.stringify(["b", "c"]));
});
