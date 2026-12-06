import readline from 'node:readline';
import { getNodeEngine } from '../core/node.ts';
import type { AddressLookupOutput } from '../core/types.ts';

interface CliOptions {
  json: boolean;
  markdown: boolean;
  zipOnly: boolean;
  enOnly: boolean;
  zhOnly: boolean;
  noCountry: boolean;
  interactive: boolean;
  help: boolean;
  query: string;
}

function printHelp(): void {
  console.log(`zipcode-tw — Taiwan 3+3 postal code & bidirectional Chinese/English address CLI

Usage:
  zipcode-tw <address or zipcode> [options]
  zipcode-tw -i

Examples:
  zipcode-tw 臺北市信義區市府路1號
  zipcode-tw 松江路100號 --json
  zipcode-tw "No. 1, Shifu Rd., Xinyi Dist., Taipei City" --markdown
  zipcode-tw 110
  zipcode-tw 基隆愛三路郵局第5號信箱 --zip

Options:
  --json           Output full structured JSON
  --markdown       Output Markdown table
  --zip            Output resolved ZIP code only
  --en             Output English address only
  --zh             Output standardized Chinese address only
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
    return res.zipcode6 || res.zipcode3 || res.zipcode || '';
  }
  if (opts.enOnly) {
    return opts.noCountry ? res.englishAddressNoCountry : res.englishAddress;
  }
  if (opts.zhOnly) {
    return res.chineseAddressWithZip || res.chineseAddress;
  }
  if (opts.markdown) {
    const en = opts.noCountry ? res.englishAddressNoCountry : res.englishAddress;
    return [
      '| 欄位 (Field) | 結果 (Result) |',
      '| --- | --- |',
      `| 郵遞區號 (ZIP) | \`${res.zipcode || '—'}\` (${res.resolution}) |`,
      `| 中文地址 (Chinese) | ${res.chineseAddressWithZip || '—'} |`,
      `| 英文地址 (English) | ${en || '—'} |`,
    ].join('\n');
  }

  const en = opts.noCountry ? res.englishAddressNoCountry : res.englishAddress;
  const lines = [
    `ZIP (${res.resolution}): ${res.zipcode || '—'}`,
    `中文地址: ${res.chineseAddressWithZip || '—'}`,
    `English : ${en || '—'}`,
  ];
  if (res.reverseCandidates && res.reverseCandidates.length > 1) {
    lines.push(`候選路名: ${res.reverseCandidates.join(' / ')}`);
  }
  return lines.join('\n');
}

function runInteractive(opts: CliOptions): void {
  const engine = getNodeEngine();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'zipcode-tw> ',
  });

  console.log('zipcode-tw interactive mode (type an address or ZIP, or "exit" to quit)');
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
    const res = engine.resolve(q, { country: opts.noCountry ? null : 'Taiwan (R.O.C.)' });
    console.log(formatOutput(res, opts));
    console.log('');
    rl.prompt();
  });
}

function main(): void {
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

  const engine = getNodeEngine();
  const res = engine.resolve(opts.query, {
    country: opts.noCountry ? null : 'Taiwan (R.O.C.)',
  });
  console.log(formatOutput(res, opts));
}

main();
