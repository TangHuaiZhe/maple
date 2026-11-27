import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distRoot = path.join(repoRoot, "dist");
const siteUrl = (process.env.VITE_SITE_URL || "https://tanghuaizhe.github.io/maple").replace(/\/$/, "");
let activeSiteUrl = siteUrl;

interface SeoRecord {
  id: string;
  canonical_name?: string;
  display_name?: string;
  chinese_name?: string;
  scientific_name?: string;
  top_category?: string;
  web_group?: string;
  preferred_description?: string;
  cover_path?: string;
}

interface SeoMetadata {
  title: string;
  description: string;
  pathname: string;
  image?: string;
  imageAlt?: string;
  type?: "article" | "website";
  robots?: string;
  schemaType?: "CollectionPage" | "WebPage" | "WebSite";
  aboutName?: string;
}

type ThumbnailManifest = Record<string, Partial<Record<"480" | "960", string>>>;

function escapeHtml(value: unknown): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function summarize(value: unknown, maxLength = 170): string {
  const normalized = String(value || "").replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function absoluteUrl(value: string | undefined): string {
  if (!value) return "";
  if (/^(?:[a-z]+:)?\/\//i.test(value)) return value;

  const siteBase = new URL(`${activeSiteUrl}/`);
  const pathname = value.startsWith(siteBase.pathname)
    ? value
    : `${siteBase.pathname}${value.replace(/^\/+/, "")}`;
  return new URL(pathname, siteBase.origin).toString();
}

function jsonForHtml(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function structuredData(metadata: SeoMetadata, canonical: string, imageUrl: string): Record<string, unknown> {
  const schemaType = metadata.schemaType || "WebPage";
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: metadata.title,
    description: metadata.description,
    url: canonical,
    inLanguage: ["zh-CN", "en"],
  };

  if (imageUrl) {
    data.image = imageUrl;
  }

  if (metadata.aboutName) {
    data.about = {
      "@type": "Thing",
      name: metadata.aboutName,
    };
  }

  if (schemaType === "WebSite") {
    data.potentialAction = {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: absoluteUrl("/catalog?q={search_term_string}"),
      },
      "query-input": "required name=search_term_string",
    };
  }

  return data;
}

function pageHead(metadata: SeoMetadata): string {
  const { title, description, pathname, image = "", type = "website" } = metadata;
  const canonical = absoluteUrl(pathname);
  const imageUrl = image ? absoluteUrl(image) : "";
  const imageAlt = metadata.imageAlt || title;
  const robots = metadata.robots || "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
  const imageTags = imageUrl ? `
    <meta property="og:image" content="${escapeHtml(imageUrl)}" />
    <meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
    <meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />` : "";
  return `    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="${escapeHtml(robots)}" />
    <meta property="og:type" content="${type}" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:site_name" content="Maple Atlas" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />${imageTags}
    <meta name="twitter:card" content="${imageUrl ? "summary_large_image" : "summary"}" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <script id="seo-structured-data" type="application/ld+json">${jsonForHtml(structuredData(metadata, canonical, imageUrl))}</script>`;
}

function replaceSeoTags(html: string, metadata: SeoMetadata): string {
  const head = pageHead(metadata);
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(metadata.title)}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeHtml(metadata.description)}" />`)
    .replace("<!-- seo:generated -->", head);
}

function fallbackMarkup(record: SeoRecord, imagePath = ""): string {
  const name = record.display_name || record.canonical_name || record.id;
  const scientificName = record.scientific_name || record.canonical_name || "";
  const description = summarize(record.preferred_description, 420);
  const image = imagePath
    ? `<img src="${escapeHtml(absoluteUrl(imagePath))}" alt="${escapeHtml(`${name} 日本枫树品种`)}" />`
    : "";
  return `<main class="seo-fallback">
      <article>
        <h1>${escapeHtml(name)}${record.chinese_name ? `（${escapeHtml(record.chinese_name)}）` : ""}</h1>
        ${scientificName ? `<p><em>${escapeHtml(scientificName)}</em></p>` : ""}
        ${record.top_category || record.web_group ? `<p>${escapeHtml([record.top_category, record.web_group].filter(Boolean).join(" · "))}</p>` : ""}
        ${image}
        ${description ? `<p>${escapeHtml(description)}</p>` : ""}
        <p><a href="${escapeHtml(absoluteUrl("/catalog"))}">浏览全部日本枫树品种</a></p>
      </article>
    </main>`;
}

function staticPageMarkup({ title, description, heading, body }: SeoMetadata & { heading: string; body?: string }): string {
  return `<main class="seo-fallback"><article><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(body || description)}</p></article></main>`;
}

async function writePage(html: string, outputRoot: string, relativeDirectory: string, metadata: SeoMetadata, markup: string): Promise<void> {
  const output = replaceSeoTags(html, metadata).replace('<div id="root"></div>', `<div id="root">${markup}</div>`);
  const target = path.join(outputRoot, relativeDirectory, "index.html");
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, output, "utf8");
}

function xmlEscape(value: unknown): string {
  return escapeHtml(value);
}

export async function generateSeoFiles({
  root = repoRoot,
  output = distRoot,
  baseUrl = siteUrl,
}: { root?: string; output?: string; baseUrl?: string } = {}): Promise<{ cultivarCount: number; sitemapCount: number }> {
  const indexPath = path.join(output, "index.html");
  const catalogFile = path.join(root, "public", "data", "catalog.json");
  const thumbnailManifestFile = path.join(root, "public", "data", "image-thumbs.json");
  const [indexHtml, catalogRaw, thumbnailManifestRaw] = await Promise.all([
    fs.readFile(indexPath, "utf8"),
    fs.readFile(catalogFile, "utf8"),
    fs.readFile(thumbnailManifestFile, "utf8"),
  ]);
  const catalog = JSON.parse(catalogRaw) as SeoRecord[];
  const thumbnailManifest = JSON.parse(thumbnailManifestRaw) as ThumbnailManifest;
  const normalizedBaseUrl = baseUrl.replace(/\/$/, "");
  const originalSiteUrl = activeSiteUrl;
  activeSiteUrl = normalizedBaseUrl;
  const previewRecord = catalog.find((record) => record.id === "acer-palmatum-bloodgood")
    || catalog.find((record) => record.cover_path && thumbnailManifest[record.cover_path]?.["960"]);
  const previewImage = previewRecord?.cover_path
    ? thumbnailManifest[previewRecord.cover_path]?.["960"] || ""
    : "";

  const homeMetadata = {
    title: "日本枫树品种百科｜580+ 品种、养护与图片",
    description: "收录 580+ 日本枫树与槭树品种，提供中英文名称、叶色、株形、养护信息、图片与来源。",
    pathname: "/",
    image: previewImage,
    imageAlt: "日本枫树品种",
    schemaType: "WebSite" as const,
  };
  await fs.writeFile(indexPath, replaceSeoTags(indexHtml, homeMetadata), "utf8");

  const routePages = [
    {
      directory: "catalog",
      metadata: { title: "日本枫树品种目录｜按名称、叶色与株形浏览", description: "浏览日本枫树与槭树品种目录，支持中英文及拼音搜索。", pathname: "/catalog", image: previewImage, imageAlt: "日本枫树品种", schemaType: "CollectionPage" as const },
      heading: "日本枫树品种目录",
    },
    {
      directory: "rhs-awards",
      metadata: { title: "RHS 获奖日本枫树品种｜皇家园艺学会推荐", description: "浏览英国皇家园艺学会推荐的日本枫树品种及其图片和养护信息。", pathname: "/rhs-awards", image: previewImage, imageAlt: "RHS 获奖日本枫树", schemaType: "CollectionPage" as const },
      heading: "RHS 获奖日本枫树品种",
    },
  ];
  await Promise.all(routePages.map(({ directory, metadata, heading }) => writePage(
    indexHtml,
    output,
    directory,
    metadata,
    staticPageMarkup({ ...metadata, heading }),
  )));

  await Promise.all(catalog.map((record) => {
    const name = record.display_name || record.canonical_name || record.id;
    const chineseName = record.chinese_name ? `（${record.chinese_name}）` : "";
    const title = `${name}${chineseName}｜日本枫树品种百科`;
    const description = summarize(record.preferred_description)
      || `${name}${chineseName}的叶色、株形、图片与养护信息。`;
    const coverThumbnail = record.cover_path
      ? thumbnailManifest[record.cover_path]?.["960"] || ""
      : "";
    return writePage(indexHtml, output, path.join("cultivar", record.id), {
      title,
      description,
      pathname: `/cultivar/${record.id}`,
      image: coverThumbnail,
      imageAlt: `${name}${chineseName}`,
      type: "article",
      schemaType: "WebPage",
      aboutName: record.scientific_name || record.canonical_name,
    }, fallbackMarkup(record, coverThumbnail));
  }));

  const urls = ["/", "/catalog", "/rhs-awards", ...catalog.map((record) => `/cultivar/${record.id}`)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${xmlEscape(absoluteUrl(url))}</loc></url>`).join("\n")}\n</urlset>\n`;
  await fs.writeFile(path.join(output, "sitemap.xml"), sitemap, "utf8");
  await fs.writeFile(path.join(output, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${normalizedBaseUrl}/sitemap.xml\n`, "utf8");

  activeSiteUrl = originalSiteUrl;
  return { cultivarCount: catalog.length, sitemapCount: urls.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateSeoFiles()
    .then(({ cultivarCount, sitemapCount }) => {
      console.log(`Generated SEO files for ${cultivarCount} cultivars (${sitemapCount} sitemap URLs).`);
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    });
}
