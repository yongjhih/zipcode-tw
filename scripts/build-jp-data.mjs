import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outFile = path.join(rootDir, 'data', 'jp_postal.tsv');
const tmpDir = path.join(rootDir, '.tmp-jp-postal');
const tgzPath = path.join(tmpDir, 'jpostcode.tgz');
const TARBALL_URL = 'https://registry.npmjs.org/jpostcode/-/jpostcode-1.0.202611.tgz';

const KANA_DIGRAPHS = {
  キャ: 'kya', キュ: 'kyu', キョ: 'kyo',
  シャ: 'sha', シュ: 'shu', ショ: 'sho',
  チャ: 'cha', チュ: 'chu', チョ: 'cho',
  ニャ: 'nya', ニュ: 'nyu', ニョ: 'nyo',
  ヒャ: 'hya', ヒュ: 'hyu', ヒョ: 'hyo',
  ミャ: 'mya', ミュ: 'myu', ミョ: 'myo',
  リャ: 'rya', リュ: 'ryu', リョ: 'ryo',
  ギャ: 'gya', ギュ: 'gyu', ギョ: 'gyo',
  ジャ: 'ja', ジュ: 'ju', ジョ: 'jo',
  ビャ: 'bya', ビュ: 'byu', ビョ: 'byo',
  ピャ: 'pya', ピュ: 'pyu', ピョ: 'pyo',
  ヴァ: 'va', ヴィ: 'vi', ヴェ: 've', ヴォ: 'vo',
  ファ: 'fa', フィ: 'fi', フェ: 'fe', フォ: 'fo',
  ティ: 'ti', ディ: 'di', ツァ: 'tsa', ツェ: 'tse', ツォ: 'tso',
  シェ: 'she', ジェ: 'je', チェ: 'che',
  ウィ: 'wi', ウェ: 'we', ウォ: 'wo',
};

const KANA_MONOGRAPHS = {
  ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o',
  カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko',
  サ: 'sa', シ: 'shi', ス: 'su', セ: 'se', ソ: 'so',
  タ: 'ta', チ: 'chi', ツ: 'tsu', テ: 'te', ト: 'to',
  ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no',
  ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho',
  マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo',
  ヤ: 'ya', ユ: 'yu', ヨ: 'yo',
  ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro',
  ワ: 'wa', ヰ: 'i', ヱ: 'e', ヲ: 'o', ン: 'n',
  ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go',
  ザ: 'za', ジ: 'ji', ズ: 'zu', ゼ: 'ze', ゾ: 'zo',
  ダ: 'da', ヂ: 'ji', ヅ: 'zu', デ: 'de', ド: 'do',
  バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo',
  パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po',
  ヴ: 'vu',
  ァ: 'a', ィ: 'i', ゥ: 'u', ェ: 'e', ォ: 'o',
  ャ: 'ya', ュ: 'yu', ョ: 'yo',
};

// Half-width katakana to full-width katakana via NFKC
function toFullKatakana(str) {
  return str.normalize('NFKC');
}

function kanaToHepburn(rawKana) {
  const s = toFullKatakana(rawKana).replace(/[（(][^）)]*[）)]/g, '').trim();
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === 'ッ') {
      const next2 = KANA_DIGRAPHS[s.slice(i + 1, i + 3)];
      const next1 = KANA_MONOGRAPHS[s[i + 1]];
      const nextRoma = next2 || next1 || '';
      if (nextRoma.startsWith('ch')) {
        out += 't';
      } else if (nextRoma) {
        out += nextRoma[0];
      }
      continue;
    }
    if (ch === 'ー') {
      // Standard Hepburn omits macrons in ASCII postal addresses
      continue;
    }
    const pair = KANA_DIGRAPHS[s.slice(i, i + 2)];
    if (pair) {
      out += pair;
      i++;
      continue;
    }
    const mono = KANA_MONOGRAPHS[ch];
    if (mono) {
      out += mono;
      continue;
    }
    if (/[A-Za-z0-9\s-]/.test(ch)) {
      out += ch;
    }
  }
  return out
    .replace(/ou/g, 'o')
    .replace(/oo/g, 'o')
    .replace(/uu/g, 'u')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleCase(s) {
  return s.replace(/\b([a-z])/g, (_, c) => c.toUpperCase());
}

const PREF_EN_MAP = {
  北海道: 'Hokkaido',
  青森県: 'Aomori',
  岩手県: 'Iwate',
  宮城県: 'Miyagi',
  秋田県: 'Akita',
  山形県: 'Yamagata',
  福島県: 'Fukushima',
  茨城県: 'Ibaraki',
  栃木県: 'Tochigi',
  群馬県: 'Gunma',
  埼玉県: 'Saitama',
  千葉県: 'Chiba',
  東京都: 'Tokyo',
  神奈川県: 'Kanagawa',
  新潟県: 'Niigata',
  富山県: 'Toyama',
  石川県: 'Ishikawa',
  福井県: 'Fukui',
  山梨県: 'Yamanashi',
  長野県: 'Nagano',
  岐阜県: 'Gifu',
  静岡県: 'Shizuoka',
  愛知県: 'Aichi',
  三重県: 'Mie',
  滋賀県: 'Shiga',
  京都府: 'Kyoto',
  大阪府: 'Osaka',
  兵庫県: 'Hyogo',
  奈良県: 'Nara',
  和歌山県: 'Wakayama',
  鳥取県: 'Tottori',
  島根県: 'Shimane',
  岡山県: 'Okayama',
  広島県: 'Hiroshima',
  山口県: 'Yamaguchi',
  徳島県: 'Tokushima',
  香川県: 'Kagawa',
  愛媛県: 'Ehime',
  高知県: 'Kochi',
  福岡県: 'Fukuoka',
  佐賀県: 'Saga',
  長崎県: 'Nagasaki',
  熊本県: 'Kumamoto',
  大分県: 'Oita',
  宮崎県: 'Miyazaki',
  鹿児島県: 'Kagoshima',
  沖縄県: 'Okinawa',
};

function formatCityEn(cityJa, cityKana) {
  // Handle special wards/cities cleanly: e.g. 千代田区 -> Chiyoda-ku, 渋谷区 -> Shibuya-ku, 横浜市西区 -> Nishi-ku, Yokohama-shi
  const roma = kanaToHepburn(cityKana);
  // Split compound "X-shi Y-ku" or "X-gun Y-cho"
  const mShiKu = /^(.+?)shi(.+?)ku$/.exec(roma);
  if (cityJa.includes('市') && cityJa.endsWith('区') && mShiKu) {
    return `${titleCase(mShiKu[2])}-ku, ${titleCase(mShiKu[1])}-shi`;
  }
  const mGun = /^(.+?)gun(.+?)(cho|machi|mura|son)$/.exec(roma);
  if (cityJa.includes('郡') && mGun) {
    return `${titleCase(mGun[2])}-${mGun[3]}, ${titleCase(mGun[1])}-gun`;
  }
  for (const [kanjiSuffix, enSuffix] of [
    ['市', '-shi'],
    ['区', '-ku'],
    ['町', '-cho'],
    ['村', '-mura'],
  ]) {
    if (cityJa.endsWith(kanjiSuffix)) {
      const stem = roma.replace(/(shi|ku|cho|machi|mura|son)$/, '');
      if (stem) {
        const actualSuffix = roma.slice(stem.length);
        return `${titleCase(stem)}-${actualSuffix || enSuffix.slice(1)}`;
      }
    }
  }
  return titleCase(roma);
}

function cleanTownJa(raw) {
  if (!raw) return '';
  return raw.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
}

function formatTownEn(townJa, townKana) {
  if (!townJa || !townKana) return '';
  const roma = kanaToHepburn(townKana);
  return titleCase(roma);
}

async function main() {
  fs.mkdirSync(tmpDir, { recursive: true });
  fs.mkdirSync(path.dirname(outFile), { recursive: true });

  console.log('Downloading jpostcode npm tarball...');
  const res = await fetch(TARBALL_URL);
  if (!res.ok) {
    throw new Error(`Failed to download ${TARBALL_URL}: ${res.status}`);
  }
  fs.writeFileSync(tgzPath, Buffer.from(await res.arrayBuffer()));

  execFileSync('tar', ['-xzf', tgzPath, '-C', tmpDir]);
  const jsonDir = path.join(tmpDir, 'package', 'dist', 'jpostcode-data', 'data', 'json');
  const files = fs.readdirSync(jsonDir).filter((f) => f.endsWith('.json')).sort();

  const prefs = new Map();
  const cities = new Map();
  const rows = [];
  const seen = new Set();

  for (const file of files) {
    const prefix = file.replace('.json', '');
    const obj = JSON.parse(fs.readFileSync(path.join(jsonDir, file), 'utf8'));
    for (const [suffix, entries] of Object.entries(obj)) {
      const list = Array.isArray(entries) ? entries : [entries];
      for (const entry of list) {
        // Skip corporate/office-specific postal codes (they have office_name) to keep table compact & clean
        if (entry.office_name) continue;
        const zip7 = entry.postcode || `${prefix}${suffix}`;
        if (!/^\d{7}$/.test(zip7)) continue;

        const prefJa = (entry.prefecture || '').trim();
        const cityJa = (entry.city || '').trim();
        const townJa = cleanTownJa(entry.town || '');
        if (!prefJa || !cityJa) continue;

        const prefEn = PREF_EN_MAP[prefJa] || titleCase(kanaToHepburn(entry.prefecture_kana || ''));
        const cityEn = formatCityEn(cityJa, entry.city_kana || '');
        const townEn = formatTownEn(townJa, entry.town_kana || '');

        let pref = prefs.get(prefJa);
        if (!pref) {
          pref = { id: prefs.size, prefJa, prefEn };
          prefs.set(prefJa, pref);
        }

        const cityKey = `${pref.id}|${cityJa}`;
        let city = cities.get(cityKey);
        if (!city) {
          city = { id: cities.size, prefId: pref.id, cityJa, cityEn };
          cities.set(cityKey, city);
        }

        const rowKey = `${zip7}|${city.id}|${townJa}`;
        if (seen.has(rowKey)) continue;
        seen.add(rowKey);

        rows.push(`${zip7}\t${city.id}\t${townJa}\t${townEn}`);
      }
    }
  }

  const outLines = [
    '#P',
    ...[...prefs.values()].map((p) => `${p.id}\t${p.prefJa}\t${p.prefEn}`),
    '#C',
    ...[...cities.values()].map((c) => `${c.id}\t${c.prefId}\t${c.cityJa}\t${c.cityEn}`),
    '#T',
    ...rows,
  ];

  fs.writeFileSync(outFile, outLines.join('\n') + '\n', 'utf8');
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const sizeMb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
  console.log(
    `Generated ${outFile} (${sizeMb} MB): ${prefs.size} prefectures, ${cities.size} cities, ${rows.length} postal entries`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
