import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createBuildInfo, createWebBuildInfoModule, repoRoot } from "./scripts/build-info";

const execFileAsync = promisify(execFile);
const appRoot = process.cwd();
const enhancedJson = path.join(appRoot, "data-source/Resource/园艺/raw/merged-cultivars-with-rhs.json");
const userImagesRoot = path.join(appRoot, "data-source/Resource/园艺/raw/user-images");
const rawImagesRoot = path.join(appRoot, "data-source/Resource/园艺/raw");
let saveQueue = Promise.resolve();

function normalizeBasePath(value) {
  if (!value || value === "/") {
    return "/";
  }

  const trimmed = String(value).trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function loadRawRecords() {
  const raw = await fs.readFile(enhancedJson, "utf8");
  return JSON.parse(raw);
}

function parseMultipart(body, boundary) {
  const files = [];
  const boundaryBuffer = Buffer.from(`--${boundary}`);
  const parts = [];
  let start = 0;

  while (true) {
    const idx = body.indexOf(boundaryBuffer, start);
    if (idx < 0) break;
    if (start > 0) {
      parts.push(body.slice(start, idx - 2)); // -2 for \r\n before boundary
    }
    start = idx + boundaryBuffer.length + 2; // +2 for \r\n after boundary
  }

  for (const part of parts) {
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd < 0) continue;

    const headers = part.slice(0, headerEnd).toString("utf8");
    const data = part.slice(headerEnd + 4);

    const filenameMatch = headers.match(/filename="([^"]+)"/);
    if (!filenameMatch) continue;

    files.push({ filename: filenameMatch[1], data });
  }

  return files;
}

function normalizeRawImagePath(value) {
  return String(value || "")
    .replace(/^data-source[\\/]/, "")
    .replace(/\\/g, "/");
}

function decodePublicImagePath(value) {
  const pathname = String(value || "").split("?")[0].split("#")[0];
  return pathname
    .split("/")
    .filter(Boolean)
    .map((part) => decodeURIComponent(part))
    .join("/");
}

function publicToRawImagePath(publicPath) {
  const decoded = decodePublicImagePath(publicPath);
  const mapping = [
    { publicPrefix: "rhs-images/", rawPrefix: "Resource/园艺/raw/rhs-images/" },
    { publicPrefix: "mrmaple-images/", rawPrefix: "Resource/园艺/raw/mrmaple-images/" },
    { publicPrefix: "herter-images/", rawPrefix: "Resource/园艺/raw/herter-images/" },
    { publicPrefix: "ncsu-images/", rawPrefix: "Resource/园艺/raw/ncsu-images/" },
    { publicPrefix: "coniferkingdom-images/", rawPrefix: "Resource/园艺/raw/coniferkingdom-images/" },
    { publicPrefix: "jmac-images/", rawPrefix: "Resource/园艺/raw/jmac-images/" },
    { publicPrefix: "user-images/", rawPrefix: "Resource/园艺/raw/user-images/" },
  ];

  for (const entry of mapping) {
    if (decoded.startsWith(entry.publicPrefix)) {
      return `${entry.rawPrefix}${decoded.slice(entry.publicPrefix.length)}`;
    }
  }

  return "";
}

function normalizePublicImagePath(value) {
  const decoded = decodePublicImagePath(value);
  return decoded ? `/${decoded}` : "";
}

function removeImageFromRecord(record, rawPath, publicPath) {
  const normalizedTarget = normalizeRawImagePath(rawPath);
  const normalizedSelectedCover = normalizePublicImagePath(record.selected_cover_path || "");
  const normalizedPublicTarget = normalizePublicImagePath(publicPath);
  const hidden = new Set((record.hidden_images || []).map((item) => normalizeRawImagePath(item)));
  hidden.delete(normalizedTarget);

  const filterList = (list) => (list || []).filter((item) => normalizeRawImagePath(item) !== normalizedTarget);

  return {
    ...record,
    selected_cover_path: normalizedSelectedCover === normalizedPublicTarget ? "" : record.selected_cover_path,
    hidden_images: [...hidden],
    user_images: filterList(record.user_images),
    rhs: record.rhs ? {
      ...record.rhs,
      images: record.rhs.images ? {
        ...record.rhs.images,
        local_files: filterList(record.rhs.images.local_files),
      } : record.rhs.images,
    } : record.rhs,
    mrmaple: record.mrmaple ? { ...record.mrmaple, local_files: filterList(record.mrmaple.local_files) } : record.mrmaple,
    herter: record.herter ? { ...record.herter, local_files: filterList(record.herter.local_files) } : record.herter,
    ncsu: record.ncsu ? { ...record.ncsu, local_files: filterList(record.ncsu.local_files) } : record.ncsu,
    conifer_kingdom: record.conifer_kingdom ? { ...record.conifer_kingdom, local_files: filterList(record.conifer_kingdom.local_files) } : record.conifer_kingdom,
    jmac: record.jmac ? { ...record.jmac, local_files: filterList(record.jmac.local_files) } : record.jmac,
  };
}

function buildInfoPlugin() {
  const buildInfoPath = path.join(appRoot, "src/buildInfo.generated.mjs");

  return {
    name: "build-info",
    async buildStart() {
      const info = createBuildInfo();
      const module = createWebBuildInfoModule(info);
      await fs.writeFile(buildInfoPath, module, "utf8");
    },
  };
}

const publicAssetDirectories = [
  "data",
  "thumbs",
  "rhs-images",
  "mrmaple-images",
  "herter-images",
  "ncsu-images",
  "coniferkingdom-images",
  "jmac-images",
  "user-images",
];

const contentTypes = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function staticDataAssetsPlugin() {
  const basePath = normalizeBasePath(process.env.VITE_PUBLIC_BASE);
  const requestRoots = publicAssetDirectories.map((directory) => ({
    prefix: `${basePath}${directory}/`,
    root: path.join(appRoot, "public", directory),
  }));

  return {
    name: "static-data-assets",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") {
          next();
          return;
        }

        let pathname;
        try {
          pathname = new URL(req.url || "/", "http://127.0.0.1").pathname;
        } catch {
          next();
          return;
        }

        const match = requestRoots.find(({ prefix }) => pathname.startsWith(prefix));
        if (!match) {
          next();
          return;
        }

        let relativePath;
        try {
          relativePath = decodeURIComponent(pathname.slice(match.prefix.length));
        } catch {
          res.statusCode = 400;
          res.end("Invalid asset path");
          return;
        }

        const root = path.resolve(match.root);
        const filePath = path.resolve(root, relativePath);
        if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
          res.statusCode = 403;
          res.end("Forbidden");
          return;
        }

        try {
          const stat = await fs.stat(filePath);
          if (!stat.isFile()) {
            next();
            return;
          }

          res.statusCode = 200;
          res.setHeader("Content-Type", contentTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream");
          res.setHeader("Cache-Control", "no-cache");
          if (req.method === "HEAD") {
            res.end();
            return;
          }

          createReadStream(filePath).pipe(res);
        } catch {
          next();
        }
      });
    },
    async generateBundle(outputOptions) {
      const outputRoot = path.resolve(appRoot, outputOptions.dir || "dist");
      for (const directory of ["data", "thumbs"]) {
        await fs.cp(
          path.join(appRoot, "public", directory),
          path.join(outputRoot, directory),
          { recursive: true },
        );
      }
      await fs.copyFile(
        path.join(appRoot, "public", "favicon.svg"),
        path.join(outputRoot, "favicon.svg"),
      );
    },
  };
}

function devRecordEditorPlugin() {
  return {
    name: "dev-record-editor",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // Image upload endpoint
        if (req.url?.startsWith("/__dev/upload-image/") && req.method === "POST") {
          const url = new URL(req.url, "http://127.0.0.1");
          const id = decodeURIComponent(url.pathname.replace(/^\/__dev\/upload-image\//, ""));

          if (!id) {
            sendJson(res, 400, { error: "Missing cultivar id" });
            return;
          }

          try {
            const chunks = [];
            let totalSize = 0;

            await new Promise((resolve, reject) => {
              req.on("data", (chunk) => {
                totalSize += chunk.length;
                if (totalSize > 20 * 1024 * 1024) {
                  reject(new Error("Upload too large (max 20MB)"));
                  return;
                }
                chunks.push(chunk);
              });
              req.on("end", resolve);
              req.on("error", reject);
            });

            const body = Buffer.concat(chunks);
            const boundary = req.headers["content-type"]?.match(/boundary=(.+)/)?.[1];

            if (!boundary) {
              sendJson(res, 400, { error: "Missing multipart boundary" });
              return;
            }

            const files = parseMultipart(body, boundary);

            if (!files.length) {
              sendJson(res, 400, { error: "No files uploaded" });
              return;
            }

            const targetDir = path.join(userImagesRoot, id);
            await fs.mkdir(targetDir, { recursive: true });

            const existing = await fs.readdir(targetDir).catch(() => []);
            let nextIndex = existing.length + 1;

            const uploadedPaths = [];

            for (const file of files) {
              const ext = path.extname(file.filename) || ".jpg";
              const baseName = path.basename(file.filename, ext).replace(/[^a-zA-Z0-9_-]/g, "_");
              const fileName = `${String(nextIndex).padStart(2, "0")}-${baseName}${ext}`;
              await fs.writeFile(path.join(targetDir, fileName), file.data);
              uploadedPaths.push(`Resource/园艺/raw/user-images/${id}/${fileName}`);
              nextIndex++;
            }

            // Update raw record
            const task = saveQueue.then(async () => {
              const records = await loadRawRecords();
              const index = records.findIndex((item) => item.id === id);

              if (index < 0) {
                throw new Error(`Cultivar not found: ${id}`);
              }

              const record = records[index];
              record.user_images = [...(record.user_images || []), ...uploadedPaths];
              records[index] = record;

              await fs.writeFile(enhancedJson, JSON.stringify(records, null, 2), "utf8");
              await execFileAsync(process.execPath, ["./scripts/sync-data.mjs"], { cwd: appRoot });

              return uploadedPaths;
            });

            saveQueue = task.catch(() => {});
            const paths = await task;
            sendJson(res, 200, { ok: true, paths });
            return;
          } catch (error) {
            sendJson(res, 500, { error: error.message || "Upload failed" });
            return;
          }
        }

        if (!req.url?.startsWith("/__dev/record/")) {
          if (req.url?.startsWith("/__dev/image-action/") && req.method === "POST") {
            const url = new URL(req.url, "http://127.0.0.1");
            const id = decodeURIComponent(url.pathname.replace(/^\/__dev\/image-action\//, ""));

            if (!id) {
              sendJson(res, 400, { error: "Missing cultivar id" });
              return;
            }

            try {
              const task = saveQueue.then(async () => {
                const payload = JSON.parse(await readBody(req) || "{}");
                const action = String(payload.action || "");
                const rawImagePath = publicToRawImagePath(payload.imagePath);
                const publicImagePath = normalizePublicImagePath(payload.imagePath);

                if (!rawImagePath) {
                  throw new Error("Invalid image path");
                }
                if (!["hide", "delete"].includes(action)) {
                  throw new Error("Unsupported action");
                }

                const records = await loadRawRecords();
                const index = records.findIndex((item) => item.id === id);
                if (index < 0) {
                  throw new Error(`Cultivar not found: ${id}`);
                }

                const normalizedTarget = normalizeRawImagePath(rawImagePath);
                const record = { ...records[index] };
                if (action === "hide") {
                  record.hidden_images = [...new Set([...(record.hidden_images || []), normalizedTarget])];
                } else {
                  const absoluteTarget = path.join(rawImagesRoot, normalizedTarget.replace(/^Resource\/园艺\/raw\//, ""));
                  await fs.rm(absoluteTarget, { force: true });
                  Object.assign(record, removeImageFromRecord(record, normalizedTarget, publicImagePath));
                }

                records[index] = record;
                await fs.writeFile(enhancedJson, JSON.stringify(records, null, 2), "utf8");
                await execFileAsync(process.execPath, ["./scripts/sync-data.mjs"], { cwd: appRoot });
                return { action, rawImagePath: normalizedTarget };
              });

              saveQueue = task.catch(() => {});
              const result = await task;
              sendJson(res, 200, { ok: true, ...result });
              return;
            } catch (error) {
              sendJson(res, 500, { error: error.message || "Image action failed" });
              return;
            }
          }

          next();
          return;
        }

        const url = new URL(req.url, "http://127.0.0.1");
        const id = decodeURIComponent(url.pathname.replace(/^\/__dev\/record\//, ""));

        if (!id) {
          sendJson(res, 400, { error: "Missing cultivar id" });
          return;
        }

        try {
          if (req.method === "GET") {
            const records = await loadRawRecords();
            const record = records.find((item) => item.id === id);

            if (!record) {
              sendJson(res, 404, { error: `Cultivar not found: ${id}` });
              return;
            }

            sendJson(res, 200, { record });
            return;
          }

          if (req.method === "POST") {
            const task = saveQueue.then(async () => {
              const payload = JSON.parse(await readBody(req) || "{}");
              const nextRecord = payload.record;

              if (!nextRecord || typeof nextRecord !== "object" || Array.isArray(nextRecord)) {
                throw new Error("Invalid record payload");
              }

              const records = await loadRawRecords();
              const index = records.findIndex((item) => item.id === id);

              if (index < 0) {
                throw new Error(`Cultivar not found: ${id}`);
              }

              records[index] = {
                ...nextRecord,
                id,
              };

              await fs.writeFile(enhancedJson, JSON.stringify(records, null, 2), "utf8");
              await execFileAsync(process.execPath, ["./scripts/sync-data.mjs"], { cwd: appRoot });

              return records[index];
            });

            saveQueue = task.catch(() => {});
            const record = await task;
            sendJson(res, 200, { ok: true, record });
            return;
          }

          sendJson(res, 405, { error: "Method not allowed" });
        } catch (error) {
          sendJson(res, 500, { error: error.message || "Unknown error" });
        }
      });
    },
  };
}

export default defineConfig({
  base: normalizeBasePath(process.env.VITE_PUBLIC_BASE),
  publicDir: false,
  plugins: [react(), buildInfoPlugin(), staticDataAssetsPlugin(), devRecordEditorPlugin()],
  server: {
    host: "0.0.0.0",
    port: 4173,
  },
});
