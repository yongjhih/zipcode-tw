import readline from 'node:readline';
import { expandGoogleMapsShortUrl, isShortGoogleMapsUrl } from '../core/googleMaps.ts';
import { reverseGeocodeOnline, searchOnlineLandmark } from '../core/landmarks.ts';
import { getNodeEngine } from '../core/node.ts';
import type { AddressLookupOutput } from '../core/types.ts';

interface CliOptions {
  json: boolean;
  markdown: boolean;
  zipOnly: boolean;
  enOnly: boolean;
  zhOnly: boolean;
  mapsOnly: boolean;
  noCountry: boolean;
  interactive: boolean;
  help: boolean;
  query: string;
}

function printHelp(): void {
  console.log(`zipcode-tw — Taiwan 3+3 postal code & bidirectional Chinese/English address CLI

Usage:
  zipcode-tw <address, zipcode, or Google Maps URL> [options]
  zipcode-tw -i

Examples:
  zipcode-tw 臺北市信義區市府路1號
  zipcode-tw 松江路100號 --json
  zipcode-tw "No. 1, Shifu Rd., Xinyi Dist., Taipei City" --markdown
  zipcode-tw "https://www.google.com/maps/place/臺北市信義區市府路1號/@25.0375,121.5637,17z"
  zipcode-tw "https://maps.app.goo.gl/..." --json
  zipcode-tw 110
  zipcode-tw 基隆愛三路郵局第5號信箱 --zip

Options:
  --json           Output full structured JSON
  --markdown       Output Markdown table
  --zip            Output resolved ZIP code only
  --en             Output English address only
  --zh             Output standardized Chinese address only
  --maps           Output Google Maps URL only
  --no-country     Omit trailing "Taiwan (R.O.C.)" in English address
  -i, --interactive Interactive REPL mode
  -h, --help       Show this help message`);
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    json: false,
    markdown: false,
    zipOnly: false,
    enOnly: false,
    zhOnly: false,
    mapsOnly: false,
    noCountry: false,
    interactive: false,
    help: false,
    query: '',
  };
  const positional: string[] = [];

  for (const arg of argv) {
    switch (arg) {
      case '--json':
        opts.json = true;
        break;
      case '--markdown':
      case '--md':
        opts.markdown = true;
        break;
      case '--zip':
        opts.zipOnly = true;
        break;
      case '--en':
        opts.enOnly = true;
        break;
      case '--zh':
        opts.zhOnly = true;
        break;
      case '--maps':
        opts.mapsOnly = true;
        break;
      case '--no-country':
        opts.noCountry = true;
        break;
      case '-i':
      case '--interactive':
        opts.interactive = true;
        break;
      case '-h':
      case '--help':
        opts.help = true;
        break;
      default:
        positional.push(arg);
    }
  }

  opts.query = positional.join(' ').trim();
  return opts;
}

function formatOutput(res: AddressLookupOutput, opts: CliOptions): string {
  if (opts.json) {
    return JSON.stringify(res, null, 2);
  }
  if (opts.zipOnly) {
    return res.zipcode6 || res.zipcode || res.zipcode3 || '';
  }
  if (opts.enOnly) {
    return opts.noCountry ? res.englishAddressNoCountry : res.englishAddress;
  }
  if (opts.zhOnly) {
    return res.chineseAddressWithZip || res.chineseAddress;
  }
  if (opts.mapsOnly) {
    return res.googleMapsUrl;
  }
  const localLabel = res.country === 'JP' ? '日文地址' : '中文地址';
  if (opts.markdown) {
    const en = opts.noCountry ? res.englishAddressNoCountry : res.englishAddress;
    return [
      '| 欄位 (Field) | 結果 (Result) |',
      '| --- | --- |',
      `| 郵遞區號 (ZIP) | \`${res.zipcode || '—'}\` (${res.country} · ${res.resolution}) |`,
      `| ${localLabel} (${res.country === 'JP' ? 'Japanese' : 'Chinese'}) | ${res.chineseAddressWithZip || '—'} |`,
      `| 英文地址 (English) | ${en || '—'} |`,
      `| Google Maps | ${res.googleMapsUrl || '—'} |`,
    ].join('\n');
  }

  const en = opts.noCountry ? res.englishAddressNoCountry : res.englishAddress;
  const lines = [
    ...(res.landmarkName ? [`地標    : ${res.landmarkName}`] : []),
    `ZIP (${res.country} · ${res.resolution}): ${res.zipcode || '—'}`,
    `${localLabel}: ${res.chineseAddressWithZip || '—'}`,
    `English : ${en || '—'}`,
    `Maps    : ${res.googleMapsUrl || '—'}`,
  ];
  if (res.reverseCandidates && res.reverseCandidates.length > 1) {
    lines.push(`候選路名: ${res.reverseCandidates.join(' / ')}`);
  }
  return lines.join('\n');
}

async function resolveWithShortUrlExpansion(
  rawQuery: string,
  opts: CliOptions,
): Promise<AddressLookupOutput> {
  const engine = getNodeEngine();
  let effectiveQuery = rawQuery;
  if (isShortGoogleMapsUrl(rawQuery)) {
    try {
      effectiveQuery = await expandGoogleMapsShortUrl(rawQuery);
    } catch {
      // Offline or network failure: fall back to raw short URL
    }
  }
  const initial = engine.resolve(effectiveQuery, {
    country: opts.noCountry ? null : 'Taiwan (R.O.C.)',
  });
  if (initial.resolution === 'none' && !initial.googleMapsShortUrl && rawQuery.trim().length >= 2) {
    let online = initial.googleMapsCoordinates
      ? await reverseGeocodeOnline(
          initial.googleMapsCoordinates.lat,
          initial.googleMapsCoordinates.lng,
          { fallbackName: initial.googleMapsExtractedQuery },
        )
      : null;
    if (!online) {
      online = await searchOnlineLandmark(initial.googleMapsExtractedQuery || rawQuery);
    }
    if (online) {
      const resolved = engine.resolve(online.address, {
        country: opts.noCountry ? null : 'Taiwan (R.O.C.)',
      });
      return {
        ...resolved,
        input: rawQuery,
        detectedInputLang: initial.fromGoogleMapsUrl ? 'gmaps' : 'landmark',
        fromGoogleMapsUrl: initial.fromGoogleMapsUrl,
        googleMapsExtractedQuery: initial.googleMapsExtractedQuery,
        googleMapsCoordinates: initial.googleMapsCoordinates,
        landmarkName: online.name,
      };
    }
  }
  return initial;
}

function runInteractive(opts: CliOptions): void {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'zipcode-tw> ',
  });

  console.log('zipcode-tw interactive mode (type an address, ZIP, or Google Maps URL, or "exit" to quit)');
  rl.prompt();
  rl.on('line', (line) => {
    const q = line.trim();
    if (!q || q === 'exit' || q === 'quit') {
      if (q === 'exit' || q === 'quit') {
        rl.close();
        return;
      }
      rl.prompt();
      return;
    }
    void resolveWithShortUrlExpansion(q, opts).then((res) => {
      console.log(formatOutput(res, opts));
      console.log('');
      rl.prompt();
    });
  });
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  if (opts.interactive) {
    runInteractive(opts);
    return;
  }

  if (!opts.query) {
    printHelp();
    process.exitCode = 1;
    return;
  }

  const res = await resolveWithShortUrlExpansion(opts.query, opts);
  console.log(formatOutput(res, opts));
}

void main();
