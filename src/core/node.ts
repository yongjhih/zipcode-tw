import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZipcodeEngine } from './engine.ts';

let cachedEngine: ZipcodeEngine | null = null;

function resolveDataDir(): string {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(__dirname, 'data'),
    path.resolve(__dirname, '../data'),
    path.resolve(__dirname, '../../public/data'),
    path.resolve(__dirname, '../../node_modules/tw-address-tools/data'),
    path.resolve(process.cwd(), 'node_modules/tw-address-tools/data'),
    path.resolve(process.cwd(), 'dist/data'),
    path.resolve(process.cwd(), 'public/data'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'gradual.tsv'))) {
      return dir;
    }
  }
  throw new Error(
    `Could not locate tw-address-tools TSV data files. Searched:\n${candidates.join('\n')}`,
  );
}

function resolveJpDataFile(twDir: string): string | null {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(twDir, 'jp_postal.tsv'),
    path.resolve(__dirname, '../../data/jp_postal.tsv'),
    path.resolve(__dirname, '../data/jp_postal.tsv'),
    path.resolve(process.cwd(), 'data/jp_postal.tsv'),
    path.resolve(process.cwd(), 'dist/data/jp_postal.tsv'),
    path.resolve(process.cwd(), 'public/data/jp_postal.tsv'),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  return null;
}

export function getNodeEngine(): ZipcodeEngine {
  if (cachedEngine) return cachedEngine;
  const dir = resolveDataDir();
  const jpFile = resolveJpDataFile(dir);
  cachedEngine = new ZipcodeEngine({
    gradualTsv: fs.readFileSync(path.join(dir, 'gradual.tsv'), 'utf8'),
    preciseTsv: fs.readFileSync(path.join(dir, 'precise.tsv'), 'utf8'),
    mailboxTsv: fs.readFileSync(path.join(dir, 'mailbox.tsv'), 'utf8'),
    roadTsv: fs.readFileSync(path.join(dir, 'road_en.tsv'), 'utf8'),
    districtTsv: fs.readFileSync(path.join(dir, 'district_en.tsv'), 'utf8'),
    jpPostalTsv: jpFile ? fs.readFileSync(jpFile, 'utf8') : undefined,
  });
  return cachedEngine;
}
