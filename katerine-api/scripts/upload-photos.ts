// Uploads the original photos to the image bucket as resized WebP files.
// Usage: npm run photos:upload [-- <source folder, default ../images>]
import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.join(__dirname, '../.env') });

import { createHash } from 'crypto';
import { readdirSync } from 'fs';
import {
  BlobServiceClient,
  BlockBlobClient,
  RestError,
} from '@azure/storage-blob';
import sharp from 'sharp';
import photos from '../prisma/seed-data/photos.json';
import { IMAGE_WIDTHS, imageFileName } from '../src/common/images/image-urls';

// WebP quality 75, stepped down for busy photos until the file fits its budget.
const QUALITY = 75;
const MIN_QUALITY = 50;
const MAX_BYTES = { 480: 60_000, 960: 120_000 };
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

// Every mapped file must be there, and every file there must be mapped.
function checkSource(dir: string) {
  const files = readdirSync(dir, { withFileTypes: true })
    .filter((f) => !f.isDirectory() && !f.name.startsWith('.'))
    .map((f) => f.name);
  const mapped = Object.keys(photos);
  const missing = mapped.filter((name) => !files.includes(name));
  const unknown = files.filter((name) => !mapped.includes(name));
  const problems = [
    ...missing.map((name) => `missing source file: ${name}`),
    ...unknown.map((name) => `not in photos.json: ${name}`),
  ];
  if (problems.length > 0) {
    throw new Error(`Nothing uploaded from ${dir}\n${problems.join('\n')}`);
  }
}

async function resize(file: string, width: (typeof IMAGE_WIDTHS)[number]) {
  const source = sharp(file)
    .autoOrient()
    .toColourspace('srgb')
    .resize({ width, withoutEnlargement: true });
  for (let quality = QUALITY; ; quality -= 5) {
    const data = await source.clone().webp({ quality, effort: 6 }).toBuffer();
    if (data.length <= MAX_BYTES[width] || quality <= MIN_QUALITY) return data;
  }
}

async function storedMd5(blob: BlockBlobClient) {
  try {
    const { contentMD5 } = await blob.getProperties();
    return contentMD5 ? Buffer.from(contentMD5) : null;
  } catch (error) {
    if (error instanceof RestError && error.statusCode === 404) return null;
    throw error;
  }
}

async function main() {
  const connection = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connection)
    throw new Error('AZURE_STORAGE_CONNECTION_STRING is not set');

  const dir = path.resolve(process.argv[2] ?? '../images');
  checkSource(dir);

  const container = BlobServiceClient.fromConnectionString(
    connection,
  ).getContainerClient(process.env.AZURE_STORAGE_CONTAINER || 'images');
  await container.createIfNotExists({ access: 'blob' });

  let uploaded = 0;
  let skipped = 0;
  let bytes = 0;
  for (const [file, key] of Object.entries(photos)) {
    for (const width of IMAGE_WIDTHS) {
      const data = await resize(path.join(dir, file), width);
      bytes += data.length;

      const md5 = createHash('md5').update(data).digest();
      const blob = container.getBlockBlobClient(imageFileName(key, width));
      if ((await storedMd5(blob))?.equals(md5)) {
        skipped++;
        continue;
      }
      await blob.uploadData(data, {
        blobHTTPHeaders: {
          blobContentType: 'image/webp',
          blobCacheControl: CACHE_CONTROL,
          blobContentMD5: md5,
        },
      });
      uploaded++;
    }
  }

  const size = (bytes / 1024 / 1024).toFixed(1);
  console.log(`Uploaded ${uploaded}, skipped ${skipped}, total ${size} MB`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
