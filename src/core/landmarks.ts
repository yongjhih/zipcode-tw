import type { CountryCode } from './types.ts';

export interface LandmarkEntry {
  name: string;
  country: CountryCode;
  address: string;
  aliases: string[];
}

export interface OnlineLandmarkMatch {
  name: string;
  country: CountryCode;
  address: string;
  lat?: number;
  lng?: number;
}

export const OFFLINE_LANDMARKS: LandmarkEntry[] = [
  // Taiwan landmarks
  {
    name: '台北101',
    country: 'TW',
    address: '臺北市信義區信義路五段7號',
    aliases: ['101', '台北101', '臺北101', '台北101大樓', '臺北101大樓', 'taipei 101', 'taipei101'],
  },
  {
    name: '台北車站',
    country: 'TW',
    address: '臺北市中正區北平西路3號',
    aliases: ['台北車站', '臺北車站', '台北火車站', '臺北火車站', '北車', 'taipei station', 'taipei main station'],
  },
  {
    name: '台北市政府',
    country: 'TW',
    address: '臺北市信義區市府路1號',
    aliases: ['台北市政府', '臺北市政府', 'taipei city hall'],
  },
  {
    name: '總統府',
    country: 'TW',
    address: '臺北市中正區重慶南路一段122號',
    aliases: ['總統府', '中華民國總統府', 'presidential office', 'presidential office building'],
  },
  {
    name: '桃園國際機場',
    country: 'TW',
    address: '桃園市大園區航站南路9號',
    aliases: ['桃園機場', '桃園國際機場', '桃機', 'tpe', 'taoyuan airport', 'taoyuan international airport'],
  },
  {
    name: '台北松山機場',
    country: 'TW',
    address: '臺北市松山區敦化北路340之9號',
    aliases: ['松山機場', '台北松山機場', '臺北松山機場', 'tsa', 'songshan airport'],
  },
  {
    name: '國立故宮博物院',
    country: 'TW',
    address: '臺北市士林區至善路二段221號',
    aliases: ['故宮', '故宮博物院', '國立故宮博物院', '台北故宮', 'national palace museum'],
  },
  {
    name: '中正紀念堂',
    country: 'TW',
    address: '臺北市中正區中山南路21號',
    aliases: ['中正紀念堂', '自由廣場', 'chiang kai-shek memorial hall', 'cksmh'],
  },
  {
    name: '西門町',
    country: 'TW',
    address: '臺北市萬華區成都路10號',
    aliases: ['西門町', '西門站', '西門紅樓', 'ximending', 'ximen'],
  },
  {
    name: '國立臺灣大學',
    country: 'TW',
    address: '臺北市大安區羅斯福路四段1號',
    aliases: ['台大', '臺大', '台灣大學', '臺灣大學', '國立台灣大學', '國立臺灣大學', 'ntu', 'national taiwan university'],
  },
  {
    name: '板橋車站',
    country: 'TW',
    address: '新北市板橋區縣民大道二段7號',
    aliases: ['板橋車站', '板橋火車站', 'banqiao station'],
  },
  {
    name: '新竹車站',
    country: 'TW',
    address: '新竹市東區中華路二段445號',
    aliases: ['新竹車站', '新竹火車站', 'hsinchu station'],
  },
  {
    name: '高鐵新竹站',
    country: 'TW',
    address: '新竹縣竹北市高鐵七路6號',
    aliases: ['高鐵新竹站', '新竹高鐵站', '新竹高鐵', 'thsr hsinchu'],
  },
  {
    name: '台中車站',
    country: 'TW',
    address: '臺中市中區台灣大道一段1號',
    aliases: ['台中車站', '臺中車站', '台中火車站', '臺中火車站', 'taichung station'],
  },
  {
    name: '高鐵台中站',
    country: 'TW',
    address: '臺中市烏日區站區二路8號',
    aliases: ['高鐵台中站', '高鐵臺中站', '台中高鐵站', '烏日高鐵站', 'thsr taichung'],
  },
  {
    name: '逢甲夜市',
    country: 'TW',
    address: '臺中市西屯區文華路',
    aliases: ['逢甲夜市', '逢甲', 'fengjia night market'],
  },
  {
    name: '台南車站',
    country: 'TW',
    address: '臺南市東區北門路二段4號',
    aliases: ['台南車站', '臺南車站', '台南火車站', '臺南火車站', 'tainan station'],
  },
  {
    name: '高雄車站',
    country: 'TW',
    address: '高雄市三民區建國二路318號',
    aliases: ['高雄車站', '高雄火車站', 'kaohsiung station'],
  },
  {
    name: '高鐵左營站',
    country: 'TW',
    address: '高雄市左營區高鐵路105號',
    aliases: ['高鐵左營站', '左營高鐵站', '左營站', 'thsr zuoying'],
  },
  {
    name: '高雄國際機場',
    country: 'TW',
    address: '高雄市小港區中山四路2號',
    aliases: ['小港機場', '高雄機場', '高雄國際機場', 'khh', 'kaohsiung airport'],
  },
  {
    name: '士林夜市',
    country: 'TW',
    address: '臺北市士林區基河路101號',
    aliases: ['士林夜市', 'shilin night market'],
  },
  {
    name: '九份老街',
    country: 'TW',
    address: '新北市瑞芳區基山街',
    aliases: ['九份', '九份老街', 'jiufen', 'jiufen old street'],
  },
  {
    name: '淡水老街',
    country: 'TW',
    address: '新北市淡水區中正路1號',
    aliases: ['淡水老街', '淡水車站', '淡水站', 'tamsui', 'tamsui old street'],
  },

  // Japan landmarks
  {
    name: '東京駅（東京車站）',
    country: 'JP',
    address: '東京都千代田区丸の内1-9-1',
    aliases: ['東京車站', '東京駅', '東京站', 'tokyo station'],
  },
  {
    name: '東京タワー（東京鐵塔）',
    country: 'JP',
    address: '東京都港区芝公園4-2-8',
    aliases: ['東京鐵塔', '東京鉄塔', '東京タワー', 'tokyo tower'],
  },
  {
    name: '東京スカイツリー（東京晴空塔）',
    country: 'JP',
    address: '東京都墨田区押上1-1-2',
    aliases: ['晴空塔', '東京晴空塔', '東京スカイツリー', 'スカイツリー', 'tokyo skytree', 'skytree'],
  },
  {
    name: '浅草寺（淺草寺）',
    country: 'JP',
    address: '東京都台東区浅草2-3-1',
    aliases: ['淺草寺', '浅草寺', '雷門', 'sensoji', 'senso-ji', 'kaminarimon'],
  },
  {
    name: '新宿駅（新宿車站）',
    country: 'JP',
    address: '東京都新宿区新宿3-38-1',
    aliases: ['新宿車站', '新宿駅', '新宿站', 'shinjuku station'],
  },
  {
    name: '渋谷駅（澀谷車站）',
    country: 'JP',
    address: '東京都渋谷区道玄坂2-1-1',
    aliases: ['澀谷車站', '渋谷駅', '澀谷站', '渋谷車站', 'shibuya station'],
  },
  {
    name: '上野駅（上野車站）',
    country: 'JP',
    address: '東京都台東区上野7-1-1',
    aliases: ['上野車站', '上野駅', '上野站', 'ueno station'],
  },
  {
    name: '秋葉原駅（秋葉原）',
    country: 'JP',
    address: '東京都千代田区外神田1-17-6',
    aliases: ['秋葉原', '秋葉原車站', '秋葉原駅', '秋葉原站', 'akihabara', 'akihabara station'],
  },
  {
    name: '東京ディズニーランド（東京迪士尼樂園）',
    country: 'JP',
    address: '千葉県浦安市舞浜1-1',
    aliases: ['東京迪士尼', '東京迪士尼樂園', '東京ディズニーランド', 'tokyo disneyland', 'disneyland tokyo'],
  },
  {
    name: '成田国際空港（成田機場）',
    country: 'JP',
    address: '千葉県成田市古込1-1',
    aliases: ['成田機場', '成田空港', '成田國際機場', '成田国際空港', 'nrt', 'narita airport'],
  },
  {
    name: '羽田空港（羽田機場）',
    country: 'JP',
    address: '東京都大田区羽田空港3-3-2',
    aliases: ['羽田機場', '羽田空港', '羽田國際機場', 'hnd', 'haneda airport'],
  },
  {
    name: '大阪駅（大阪車站）',
    country: 'JP',
    address: '大阪府大阪市北区梅田3-1-1',
    aliases: ['大阪車站', '大阪駅', '大阪站', 'osaka station'],
  },
  {
    name: '難波駅（難波車站）',
    country: 'JP',
    address: '大阪府大阪市中央区難波5-1-60',
    aliases: ['難波車站', '難波駅', 'なんば駅', '難波站', 'namba station'],
  },
  {
    name: '道頓堀',
    country: 'JP',
    address: '大阪府大阪市中央区道頓堀1-9',
    aliases: ['道頓堀', '道頓堀固力果', 'dotonbori'],
  },
  {
    name: '大阪城',
    country: 'JP',
    address: '大阪府大阪市中央区大阪城1-1',
    aliases: ['大阪城', 'osaka castle'],
  },
  {
    name: 'ユニバーサル・スタジオ・ジャパン（日本環球影城）',
    country: 'JP',
    address: '大阪府大阪市此花区桜島2-1-33',
    aliases: ['環球影城', '日本環球影城', '大阪環球影城', 'usj', 'universal studios japan', 'ユニバーサル・スタジオ・ジャパン'],
  },
  {
    name: '関西国際空港（關西機場）',
    country: 'JP',
    address: '大阪府泉佐野市泉州空港北1',
    aliases: ['關西機場', '関西空港', '關西國際機場', '関西国際空港', 'kix', 'kansai airport'],
  },
  {
    name: '京都駅（京都車站）',
    country: 'JP',
    address: '京都府京都市下京区東塩小路町',
    aliases: ['京都車站', '京都駅', '京都站', 'kyoto station'],
  },
  {
    name: '清水寺',
    country: 'JP',
    address: '京都府京都市東山区清水1-294',
    aliases: ['清水寺', 'kiyomizu-dera', 'kiyomizudera', 'kiyomizu temple'],
  },
  {
    name: '伏見稲荷大社（伏見稻荷大社）',
    country: 'JP',
    address: '京都府京都市伏見区深草薮之内町68',
    aliases: ['伏見稻荷', '伏見稻荷大社', '伏見稲荷大社', 'fushimi inari', 'fushimi inari taisha'],
  },
  {
    name: '札幌駅（札幌車站）',
    country: 'JP',
    address: '北海道札幌市北区北六条西4',
    aliases: ['札幌車站', '札幌駅', '札幌站', 'sapporo station'],
  },
  {
    name: '新千歳空港（新千歲機場）',
    country: 'JP',
    address: '北海道千歳市美々',
    aliases: ['新千歲機場', '新千歳空港', 'cts', 'new chitose airport'],
  },
  {
    name: '博多駅（博多車站）',
    country: 'JP',
    address: '福岡県福岡市博多区博多駅中央街1-1',
    aliases: ['博多車站', '博多駅', '博多站', 'hakata station'],
  },
  {
    name: '名古屋駅（名古屋車站）',
    country: 'JP',
    address: '愛知県名古屋市中村区名駅1-1-4',
    aliases: ['名古屋車站', '名古屋駅', '名古屋站', 'nagoya station'],
  },
  {
    name: '那覇空港（那霸機場）',
    country: 'JP',
    address: '沖縄県那覇市鏡水150',
    aliases: ['那霸機場', '那覇空港', 'oka', 'naha airport'],
  },
  {
    name: '国際通り（國際通）',
    country: 'JP',
    address: '沖縄県那覇市牧志1-2',
    aliases: ['國際通', '国際通り', 'kokusai dori', 'kokusai street'],
  },
];

function normalizeLandmarkKey(raw: string): string {
  return raw
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/臺/g, '台')
    .replace(/\s+/g, ' ');
}

const LANDMARK_INDEX = new Map<string, LandmarkEntry>();
for (const entry of OFFLINE_LANDMARKS) {
  for (const alias of entry.aliases) {
    LANDMARK_INDEX.set(normalizeLandmarkKey(alias), entry);
  }
}

export function lookupOfflineLandmark(rawInput: string): LandmarkEntry | null {
  const key = normalizeLandmarkKey(rawInput);
  if (!key) return null;
  return LANDMARK_INDEX.get(key) ?? null;
}

const onlineLandmarkCache = new Map<string, OnlineLandmarkMatch | null>();

interface NominatimItem {
  name?: string;
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: {
    country_code?: string;
    postcode?: string;
    state?: string;
    province?: string;
    city?: string;
    county?: string;
    suburb?: string;
    city_district?: string;
    borough?: string;
    town?: string;
    village?: string;
    neighbourhood?: string;
    quarter?: string;
    road?: string;
    house_number?: string;
    administrative?: string;
  };
}

function nominatimItemToMatch(
  top: NominatimItem | undefined,
  fallbackName: string,
): OnlineLandmarkMatch | null {
  if (!top?.address) return null;

  const cc = (top.address.country_code ?? '').toLowerCase();
  if (cc && cc !== 'tw' && cc !== 'jp') return null;
  const country: CountryCode = cc === 'jp' ? 'JP' : 'TW';
  const a = top.address;

  let address = '';
  if (country === 'JP') {
    const pref = a.province || a.state || '';
    const city = a.city || a.county || a.town || '';
    const ward = a.city_district || a.borough || a.suburb || '';
    const town = a.quarter || a.neighbourhood || a.administrative || '';
    const num = a.house_number || '';
    const combined = [pref, city, ward !== city ? ward : '', town, num]
      .filter(Boolean)
      .join('');
    address = combined || (a.postcode ? `〒${a.postcode}` : '');
  } else {
    const city = a.city || a.county || a.state || '';
    const dist = a.suburb || a.city_district || a.town || '';
    const road = a.road || '';
    const num = a.house_number ? (a.house_number.endsWith('號') ? a.house_number : `${a.house_number}號`) : '';
    const combined = [city, dist !== city ? dist : '', road, num]
      .filter(Boolean)
      .join('');
    address = combined || (a.postcode ?? '');
  }

  if (!address) return null;

  return {
    name: top.name || fallbackName,
    country,
    address,
    lat: top.lat ? Number.parseFloat(top.lat) : undefined,
    lng: top.lon ? Number.parseFloat(top.lon) : undefined,
  };
}

/**
 * Fallback online landmark search via OpenStreetMap Nominatim (CORS-enabled, zero API key)
 * scoped to Taiwan (`tw`) and Japan (`jp`).
 */
export async function searchOnlineLandmark(
  rawQuery: string,
  options: { signal?: AbortSignal; fetch?: typeof globalThis.fetch } = {},
): Promise<OnlineLandmarkMatch | null> {
  const q = rawQuery.trim();
  if (q.length < 2) return null;

  const cacheKey = normalizeLandmarkKey(q);
  if (onlineLandmarkCache.has(cacheKey)) {
    return onlineLandmarkCache.get(cacheKey) ?? null;
  }

  const fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);
  try {
    const url =
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=tw,jp&limit=1&q=${encodeURIComponent(q)}`;
    const headers: Record<string, string> = {
      'Accept-Language': 'zh-TW,ja,en',
    };
    if (typeof window === 'undefined') {
      headers['User-Agent'] = 'zipcode-tw/1.0 (+https://github.com/yongjhih/zipcode-tw)';
    }
    const res = await fetchFn(url, {
      signal: options.signal,
      headers,
    });
    if (!res.ok) return null;
    const items = (await res.json()) as NominatimItem[];
    const match = nominatimItemToMatch(items?.[0], q);
    onlineLandmarkCache.set(cacheKey, match);
    return match;
  } catch {
    return null;
  }
}

const reverseGeocodeCache = new Map<string, OnlineLandmarkMatch | null>();

/**
 * Reverse geocode coordinates (e.g. from a Google Maps POI URL) via OpenStreetMap Nominatim
 * to recover the Taiwan or Japan street address and resolve its exact postal code.
 */
export async function reverseGeocodeOnline(
  lat: number,
  lng: number,
  options: { fallbackName?: string; signal?: AbortSignal; fetch?: typeof globalThis.fetch } = {},
): Promise<OnlineLandmarkMatch | null> {
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  if (reverseGeocodeCache.has(key)) {
    return reverseGeocodeCache.get(key) ?? null;
  }

  const fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`;
    const headers: Record<string, string> = {
      'Accept-Language': 'zh-TW,ja,en',
    };
    if (typeof window === 'undefined') {
      headers['User-Agent'] = 'zipcode-tw/1.0 (+https://github.com/yongjhih/zipcode-tw)';
    }
    const res = await fetchFn(url, {
      signal: options.signal,
      headers,
    });
    if (!res.ok) return null;
    const item = (await res.json()) as NominatimItem;
    const match = nominatimItemToMatch(item, options.fallbackName || key);
    if (match && options.fallbackName) {
      const hasCjk = (s: string) => /[\u4e00-\u9fff\u3040-\u30ff]/.test(s);
      const itemName = (item.name || '').trim();
      // Prefer localized CJK name from Nominatim over an English URL fallback name
      if (itemName && hasCjk(itemName)) {
        match.name = itemName;
      } else if (!itemName || hasCjk(options.fallbackName)) {
        match.name = options.fallbackName;
      }
    }
    reverseGeocodeCache.set(key, match);
    return match;
  } catch {
    return null;
  }
}
