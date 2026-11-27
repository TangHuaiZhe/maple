import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { generateSeoFiles } from "../generate-seo.ts";

test("generateSeoFiles emits indexable metadata, structured data, and subpath URLs", async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "maple-seo-"));
  const output = path.join(tempRoot, "output");
  const dataDir = path.join(tempRoot, "public", "data");
  t.after(() => fs.rm(tempRoot, { recursive: true, force: true }));

  await fs.mkdir(output, { recursive: true });
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(output, "index.html"), `<!doctype html>
<html lang="zh-CN"><head>
  <title>Default title</title>
  <meta name="description" content="Default description" />
  <!-- seo:generated -->
</head><body><div id="root"></div></body></html>`);
  await fs.writeFile(path.join(dataDir, "catalog.json"), JSON.stringify([{
    id: "acer-palmatum-bloodgood",
    canonical_name: "Bloodgood",
    display_name: "Bloodgood",
    chinese_name: "血红",
    scientific_name: "Acer palmatum 'Bloodgood'",
    preferred_description: "经典红叶日本枫品种。",
    cover_path: "/mrmaple-images/bloodgood.jpg",
  }]));
  await fs.writeFile(path.join(dataDir, "image-thumbs.json"), JSON.stringify({
    "/mrmaple-images/bloodgood.jpg": {
      960: "/thumbs/mrmaple-images/bloodgood-w960.webp",
    },
  }));

  const result = await generateSeoFiles({
    root: tempRoot,
    output,
    baseUrl: "https://example.com/maple",
  });

  assert.deepEqual(result, { cultivarCount: 1, sitemapCount: 4 });

  const homeHtml = await fs.readFile(path.join(output, "index.html"), "utf8");
  assert.match(homeHtml, /<link rel="canonical" href="https:\/\/example\.com\/maple\/"/);
  assert.match(homeHtml, /<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"/);
  assert.match(homeHtml, /<meta name="twitter:image" content="https:\/\/example\.com\/maple\/thumbs\/mrmaple-images\/bloodgood-w960\.webp"/);
  assert.match(homeHtml, /<script id="seo-structured-data" type="application\/ld\+json">/);
  assert.match(homeHtml, /"@type":"WebSite"/);
  assert.match(homeHtml, /"@type":"SearchAction"/);

  const detailHtml = await fs.readFile(
    path.join(output, "cultivar", "acer-palmatum-bloodgood", "index.html"),
    "utf8",
  );
  assert.match(detailHtml, /<link rel="canonical" href="https:\/\/example\.com\/maple\/cultivar\/acer-palmatum-bloodgood"/);
  assert.match(detailHtml, /"@type":"WebPage"/);
  assert.match(detailHtml, /"name":"Acer palmatum 'Bloodgood'"/);
  assert.doesNotMatch(detailHtml, /mrmaple-images\/bloodgood\.jpg/);

  const sitemap = await fs.readFile(path.join(output, "sitemap.xml"), "utf8");
  assert.match(sitemap, /https:\/\/example\.com\/maple\/cultivar\/acer-palmatum-bloodgood/);
  const robots = await fs.readFile(path.join(output, "robots.txt"), "utf8");
  assert.match(robots, /Sitemap: https:\/\/example\.com\/maple\/sitemap\.xml/);
});
