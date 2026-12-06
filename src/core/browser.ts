import { ZipcodeEngine } from './engine.ts';

export interface LoadBrowserEngineOptions {
  basePath?: string;
  signal?: AbortSignal;
  fetch?: typeof globalThis.fetch;
}

let cachedPromise: Promise<ZipcodeEngine> | null = null;

export function loadBrowserEngine(options: LoadBrowserEngineOptions = {}): Promise<ZipcodeEngine> {
  if (!options.basePath && !options.signal && !options.fetch && cachedPromise) {
    return cachedPromise;
  }

  const base = (options.basePath ?? './data').replace(/\/+$/, '');
  const fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);

  const loadText = async (file: string): Promise<string> => {
    const res = await fetchFn(`${base}/${file}`, { signal: options.signal });
    if (!res.ok) {
      throw new Error(`Failed to load ${file} (${res.status})`);
    }
    return res.text();
  };

  const loadOptionalText = async (file: string): Promise<string | undefined> => {
    try {
      const res = await fetchFn(`${base}/${file}`, { signal: options.signal });
      if (!res.ok) return undefined;
      return res.text();
    } catch {
      return undefined;
    }
  };

  const promise = Promise.all([
    loadText('gradual.tsv'),
    loadText('precise.tsv'),
    loadText('mailbox.tsv'),
    loadText('road_en.tsv'),
    loadText('district_en.tsv'),
    loadOptionalText('jp_postal.tsv'),
  ]).then(([gradualTsv, preciseTsv, mailboxTsv, roadTsv, districtTsv, jpPostalTsv]) => {
    return new ZipcodeEngine({
      gradualTsv,
      preciseTsv,
      mailboxTsv,
      roadTsv,
      districtTsv,
      jpPostalTsv,
    });
  });

  if (!options.basePath && !options.signal && !options.fetch) {
    cachedPromise = promise.catch((err) => {
      cachedPromise = null;
      throw err;
    });
    return cachedPromise;
  }

  return promise;
}
