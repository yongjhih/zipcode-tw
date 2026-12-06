import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDataDir = path.join(rootDir, 'node_modules', 'tw-address-tools', 'data');
const targets = [
  path.join(rootDir, 'public', 'data'),
  path.join(rootDir, 'dist', 'data'),
];

const FILES = [
  'gradual.tsv',
  'precise.tsv',
  'mailbox.tsv',
  'road_en.tsv',
  'district_en.tsv',
];

for (const destDir of targets) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of FILES) {
    const src = path.join(srcDataDir, file);
    const dest = path.join(destDir, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing tw-address-tools data file: ${src}`);
    }
    fs.copyFileSync(src, dest);
  }
}

console.log(`Copied ${FILES.length} tw-address-tools TSV files to public/data/ and dist/data/`);
