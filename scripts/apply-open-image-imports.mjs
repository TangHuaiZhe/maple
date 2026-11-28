import fs from "node:fs/promises";
import path from "node:path";

const appRoot = process.cwd();
const publicDataRoot = path.join(appRoot, "public/data");
const imageRoot = path.join(appRoot, "data-source/Resource/园艺/raw/user-images");
const retrievedAt = "2026-11-28";

const imports = [
  {
    id: "acer-palmatum-beni-chidori",
    images: [
      {
        file: "01-beni-chidori-tree.jpg",
        title: "04. Beni-chidori Japanese maple (Acer palmatum 'Beni-chidori')",
        creator: "Wobbly Monkey",
        creator_url: "https://www.flickr.com/photos/194065639@N07",
        source_page: "https://www.flickr.com/photos/194065639@N07/54005111938",
        original_url: "https://live.staticflickr.com/65535/54005111938_ae3bc558a1_b.jpg",
        license: "CC BY 2.0",
        license_url: "https://creativecommons.org/licenses/by/2.0/",
      },
      {
        file: "02-beni-chidori-leaves.jpg",
        title: "04. Beni-chidori Japanese maple (Acer palmatum 'Beni-chidori') leaves",
        creator: "Wobbly Monkey",
        creator_url: "https://www.flickr.com/photos/194065639@N07",
        source_page: "https://www.flickr.com/photos/194065639@N07/54005297865",
        original_url: "https://live.staticflickr.com/65535/54005297865_3f53bc4966_b.jpg",
        license: "CC BY 2.0",
        license_url: "https://creativecommons.org/licenses/by/2.0/",
      },
    ],
  },
  {
    id: "acer-palmatum-kagero",
    images: [
      {
        file: "01-kagero-leaves.jpg",
        title: "Acer palmatum 'Kagero' JPG1F",
        creator: "Jean-Pol GRANDMONT",
        creator_url: "https://commons.wikimedia.org/wiki/User:Jean-Pol_GRANDMONT",
        source_page: "https://commons.wikimedia.org/wiki/File:Acer_palmatum_%27Kagero%27_JPG1F.jpg",
        original_url: "https://upload.wikimedia.org/wikipedia/commons/4/40/Acer_palmatum_%27Kagero%27_JPG1F.jpg",
        license: "CC BY 3.0",
        license_url: "https://creativecommons.org/licenses/by/3.0/",
      },
    ],
  },
  {
    id: "acer-palmatum-rubrum",
    images: [
      {
        file: "01-rubrum-tree.jpg",
        title: "Villa Taranto - Acer palmatum rubrum",
        creator: "Wolfgang Sauber",
        creator_url: "https://commons.wikimedia.org/wiki/User:W. Sauber",
        source_page: "https://commons.wikimedia.org/wiki/File:Villa_Taranto_-_Acer_palmatum_rubrum.jpg",
        original_url: "https://upload.wikimedia.org/wikipedia/commons/7/72/Villa_Taranto_-_Acer_palmatum_rubrum.jpg",
        license: "CC BY-SA 3.0",
        license_url: "https://creativecommons.org/licenses/by-sa/3.0/",
      },
    ],
  },
  {
    id: "acer-palmatum-shime-no-uchi",
    images: [
      {
        file: "01-shime-no-uchi-leaves.jpg",
        title: "Acer palmatum 'Shime-no-uchi' leaves",
        creator: "Averater",
        creator_url: "https://commons.wikimedia.org/wiki/User:Averater",
        source_page: "https://commons.wikimedia.org/wiki/File:Acer_palmatum_%27Shime-no-uchi%27_leaves.jpg",
        original_url: "https://upload.wikimedia.org/wikipedia/commons/c/c2/Acer_palmatum_%27Shime-no-uchi%27_leaves.jpg",
        license: "CC BY-SA 3.0",
        license_url: "https://creativecommons.org/licenses/by-sa/3.0/",
      },
      {
        file: "02-shime-no-uchi-seeds.jpg",
        title: "Acer palmatum 'Shime-no-uchi' seeds",
        creator: "Averater",
        creator_url: "https://commons.wikimedia.org/wiki/User:Averater",
        source_page: "https://commons.wikimedia.org/wiki/File:Acer_palmatum_%27Shime-no-uchi%27_seeds.jpg",
        original_url: "https://upload.wikimedia.org/wikipedia/commons/2/2f/Acer_palmatum_%27Shime-no-uchi%27_seeds.jpg",
        license: "CC BY-SA 3.0",
        license_url: "https://creativecommons.org/licenses/by-sa/3.0/",
      },
      {
        file: "03-shime-no-uchi-tree.jpg",
        title: "Acer palmatum 'Shime-no-uchi' tree",
        creator: "Averater",
        creator_url: "https://commons.wikimedia.org/wiki/User:Averater",
        source_page: "https://commons.wikimedia.org/wiki/File:Acer_palmatum_%27Shime-no-uchi%27_tree.jpg",
        original_url: "https://upload.wikimedia.org/wikipedia/commons/3/3b/Acer_palmatum_%27Shime-no-uchi%27_tree.jpg",
        license: "CC BY-SA 3.0",
        license_url: "https://creativecommons.org/licenses/by-sa/3.0/",
      },
    ],
  },
  {
    id: "acer-pseudoplatanus-nizetii",
    images: [
      {
        file: "01-nizetii-leaves.jpg",
        title: "Acer pseudoplatanus Nizetii 2017-06-25 3001",
        creator: "Salicyna",
        creator_url: "https://commons.wikimedia.org/wiki/User:Salicyna",
        source_page: "https://commons.wikimedia.org/wiki/File:Acer_pseudoplatanus_Nizetii_2017-06-25_3001.jpg",
        original_url: "https://upload.wikimedia.org/wikipedia/commons/c/c0/Acer_pseudoplatanus_Nizetii_2017-06-25_3001.jpg",
        license: "CC BY-SA 4.0",
        license_url: "https://creativecommons.org/licenses/by-sa/4.0/",
      },
    ],
  },
  {
    id: "acer-pseudosieboldianum-ice-dragon",
    images: [
      {
        file: "01-ice-dragon-leaves.jpg",
        title: "Acer x pseudosieboldianum 'IslID' [Ice Dragon] leaves",
        creator: "F. D. Richards",
        creator_url: "https://www.flickr.com/photos/50697352@N00",
        source_page: "https://www.flickr.com/photos/50697352@N00/50233495572",
        original_url: "https://live.staticflickr.com/65535/50233495572_1f0f9e8800_b.jpg",
        license: "CC BY-SA 2.0",
        license_url: "https://creativecommons.org/licenses/by-sa/2.0/",
      },
      {
        file: "02-ice-dragon-tree.jpg",
        title: "Acer x pseudosieboldianum 'IslID' [Ice Dragon] tree",
        creator: "F. D. Richards",
        creator_url: "https://www.flickr.com/photos/50697352@N00",
        source_page: "https://www.flickr.com/photos/50697352@N00/50233279521",
        original_url: "https://live.staticflickr.com/65535/50233279521_55e0a15a57_b.jpg",
        license: "CC BY-SA 2.0",
        license_url: "https://creativecommons.org/licenses/by-sa/2.0/",
      },
    ],
  },
];

function rawPath(id, file) {
  return `Resource/园艺/raw/user-images/${id}/${file}`;
}

function publicPath(id, file) {
  return `/user-images/${id}/${file}`;
}

function thumbnailPath(id, file, width) {
  const fileBase = path.basename(file, path.extname(file));
  return `/thumbs/user-images/${id}/${fileBase}-w${width}.webp`;
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, "utf8"));
}

async function writeJson(filePath, value) {
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function updateImportedRecord(record, imageImport) {
  const publicPaths = imageImport.images.map((image) => publicPath(imageImport.id, image.file));
  const userImages = imageImport.images.map((image) => rawPath(imageImport.id, image.file));
  const attributions = imageImport.images.map((image) => ({
    path: publicPath(imageImport.id, image.file),
    title: image.title,
    creator: image.creator,
    creator_url: image.creator_url,
    source_page: image.source_page,
    original_url: image.original_url,
    license: image.license,
    license_url: image.license_url,
    retrieved_at: retrievedAt,
    changes: "Original JPEG retained; WebP thumbnails are resized and format-converted without editorial alteration.",
  }));

  return {
    ...record,
    images: {
      ...(record.images || {}),
      public_user_paths: publicPaths,
      public_cover_path: publicPaths[0],
      public_paths: publicPaths,
      public_count: publicPaths.length,
    },
    user_images: userImages,
    image_attributions: attributions,
  };
}

function reuseArakawaImages(records) {
  const source = records.find((record) => record.id === "acer-palmatum-arakawa");
  const targetIndex = records.findIndex((record) => record.id === "acer-palmatumarakawa");
  if (!source || targetIndex < 0 || !source.images?.public_cover_path) {
    throw new Error("Cannot reuse Arakawa images: source or target record missing.");
  }

  records[targetIndex] = {
    ...records[targetIndex],
    images: {
      ...(records[targetIndex].images || {}),
      public_mrmaple_paths: source.images.public_mrmaple_paths || [],
      public_cover_path: source.images.public_cover_path,
      public_paths: source.images.public_paths || [],
      public_count: source.images.public_count || source.images.public_paths?.length || 0,
    },
    has_mrmaple: true,
  };
}

async function main() {
  const catalogPath = path.join(publicDataRoot, "catalog.json");
  const mergedPath = path.join(publicDataRoot, "merged-cultivars.json");
  const detailsRoot = path.join(publicDataRoot, "details");
  const attributionPath = path.join(publicDataRoot, "image-attributions.json");
  const thumbnailManifestPath = path.join(publicDataRoot, "image-thumbs.json");
  const [catalog, merged, thumbnailManifest] = await Promise.all([
    readJson(catalogPath),
    readJson(mergedPath),
    readJson(thumbnailManifestPath),
  ]);

  for (const imageImport of imports) {
    for (const image of imageImport.images) {
      await fs.access(path.join(imageRoot, imageImport.id, image.file));
      thumbnailManifest[publicPath(imageImport.id, image.file)] = {
        480: thumbnailPath(imageImport.id, image.file, 480),
        960: thumbnailPath(imageImport.id, image.file, 960),
      };
    }

    const detailPath = path.join(detailsRoot, `${imageImport.id}.json`);
    const detail = await readJson(detailPath);
    await writeJson(detailPath, updateImportedRecord(detail, imageImport));

    const mergedIndex = merged.findIndex((record) => record.id === imageImport.id);
    const catalogIndex = catalog.findIndex((record) => record.id === imageImport.id);
    if (mergedIndex < 0 || catalogIndex < 0) {
      throw new Error(`Missing final data record for ${imageImport.id}`);
    }

    merged[mergedIndex] = updateImportedRecord(merged[mergedIndex], imageImport);
    catalog[catalogIndex] = {
      ...catalog[catalogIndex],
      cover_path: publicPath(imageImport.id, imageImport.images[0].file),
      cover_source: "User",
      image_count: imageImport.images.length,
    };
  }

  reuseArakawaImages(merged);
  const arakawaDetailPath = path.join(detailsRoot, "acer-palmatumarakawa.json");
  const arakawaDetail = await readJson(arakawaDetailPath);
  const arakawaRecords = [arakawaDetail, merged.find((record) => record.id === "acer-palmatum-arakawa")];
  reuseArakawaImages(arakawaRecords);
  await writeJson(arakawaDetailPath, arakawaRecords[0]);

  const arakawaCatalogIndex = catalog.findIndex((record) => record.id === "acer-palmatumarakawa");
  const arakawaSource = merged.find((record) => record.id === "acer-palmatum-arakawa");
  catalog[arakawaCatalogIndex] = {
    ...catalog[arakawaCatalogIndex],
    cover_path: arakawaSource.images.public_cover_path,
    cover_source: "Mr Maple",
    image_count: arakawaSource.images.public_count,
    has_mrmaple: true,
  };

  const attributionRecords = imports.flatMap((imageImport) => (
    updateImportedRecord({ images: {} }, imageImport).image_attributions.map((entry) => ({
      cultivar_id: imageImport.id,
      ...entry,
    }))
  ));

  await Promise.all([
    writeJson(catalogPath, catalog),
    writeJson(mergedPath, merged),
    writeJson(thumbnailManifestPath, thumbnailManifest),
    writeJson(attributionPath, {
      updated_at: retrievedAt,
      note: "Each entry applies to the original JPEG and generated responsive WebP thumbnails. Follow the linked license and source page for reuse.",
      images: attributionRecords,
    }),
  ]);

  console.log(`Applied ${attributionRecords.length} open-license images to ${imports.length} cultivars and reused Arakawa images.`);
}

await main();
