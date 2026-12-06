import { buildGoogleMapsEmbedUrl, buildGoogleMapsUrl } from './googleMaps.ts';
import type { AddressLookupOutput, ChineseAddressParts, ResolveOptions } from './types.ts';

interface JpPref {
  id: number;
  ja: string;
  en: string;
}

interface JpCity {
  id: number;
  prefId: number;
  ja: string;
  en: string;
}

interface JpTown {
  zip7: string;
  cityId: number;
  ja: string;
  en: string;
}

const TRAD_TO_JP_MAP: Record<string, string> = {
  縣: '県',
  區: '区',
  廣: '広',
  澀: '渋',
  澤: '沢',
  驛: '駅',
  櫻: '桜',
  濱: '浜',
  淺: '浅',
  邊: '辺',
  榮: '栄',
  國: '国',
  島: '島',
  嶋: '島',
  關: '関',
  豐: '豊',
  龍: '竜',
  橫: '横',
  靜: '静',
  岡: '岡',
  崎: '崎',
  鹽: '塩',
  鐵: '鉄',
  萬: '万',
  與: '与',
  龜: '亀',
};

const JP_PREF_RE =
  /(?:北海道|東京都|京都府|大阪府|(?:青森|岩手|宮城|秋田|山形|福島|茨城|栃木|群馬|埼玉|千葉|神奈川|新潟|富山|石川|福井|山梨|長野|岐阜|静岡|愛知|三重|滋賀|兵庫|奈良|和歌山|鳥取|島根|岡山|広島|山口|徳島|香川|愛媛|高知|福岡|佐賀|長崎|熊本|大分|宮崎|鹿児島|沖縄)[県縣])/;

const JP_ZIP_ONLY_RE = /^\s*〒?\s*(\d{3})\s*[-ー－]?\s*(\d{4})\s*$/;
const JP_ZIP_IN_TEXT_RE = /〒\s*(\d{3})\s*[-ー－]?\s*(\d{4})|\b(\d{3})-(\d{4})\b/;
const HIRAGANA_KATAKANA_RE = /[\u3040-\u30ff]/;
const JP_EN_HINT_RE =
  /(?:\bJapan\b|\bTokyo\b|\bOsaka\b|\bKyoto\b|\bHokkaido\b|\bKanagawa\b|\bYokohama\b|\bNagoya\b|\bSapporo\b|\bFukuoka\b|\bOkinawa\b|\bShibuya\b|\bShinjuku\b|\bChiyoda\b|\bMinato\b|\bGinza\b|\bUmeda\b|\b[A-Za-z]+-(?:ku|shi|gun|cho|machi|mura|to|fu|ken)\b)/i;

export function normalizeJpText(raw: string): string {
  let s = raw.normalize('NFKC').trim();
  let out = '';
  for (const ch of s) {
    out += TRAD_TO_JP_MAP[ch] ?? ch;
  }
  return out
    .replace(/[−ー―‐–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeEnToken(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function looksLikeJapanInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (JP_ZIP_ONLY_RE.test(trimmed)) return true;
  if (trimmed.includes('〒')) return true;
  if (JP_ZIP_IN_TEXT_RE.test(trimmed)) return true;
  if (JP_PREF_RE.test(trimmed)) return true;
  if (HIRAGANA_KATAKANA_RE.test(trimmed)) return true;
  if (/(?:丁目|番地)/.test(trimmed)) return true;
  if (!/[\u4e00-\u9fff]/.test(trimmed) && JP_EN_HINT_RE.test(trimmed)) return true;
  // Check common Japanese city/ward names in Kanji (e.g. 渋谷区, 新宿区, 中央区... note Taiwan has 中央路 not 中央区)
  const norm = normalizeJpText(trimmed);
  if (/(?:渋谷区|新宿区|千代田区|港区|品川区|目黒区|世田谷区|豊島区|台東区|墨田区|江東区|杉並区|中野区|文京区|練馬区|板橋区|大田区|北区梅田|中央区銀座)/.test(norm)) {
    return true;
  }
  return false;
}

export function formatJpZip(zip7: string): string {
  if (zip7.length === 7) return `${zip7.slice(0, 3)}-${zip7.slice(3)}`;
  return zip7;
}

function formatBlockEn(restJa: string): string {
  if (!restJa) return '';
  let s = restJa.normalize('NFKC').trim();
  // Convert "1丁目2番3号" / "1丁目2-3" -> "1-2-3"
  s = s
    .replace(/(\d+)\s*丁目\s*(\d+)\s*(?:番地?|[-−ー])\s*(\d+)\s*号?/g, '$1-$2-$3')
    .replace(/(\d+)\s*丁目\s*(\d+)\s*番地?/g, '$1-$2')
    .replace(/(\d+)\s*丁目/g, '$1-chome')
    .replace(/(\d+)\s*番地?\s*(\d+)\s*号?/g, '$1-$2')
    .replace(/(\d+)\s*番地?/g, '$1')
    .replace(/[−ー―‐–—]/g, '-')
    .trim();
  return s;
}

export class JapanPostalEngine {
  private readonly prefsById = new Map<number, JpPref>();
  private readonly prefsByJa = new Map<string, JpPref>();
  private readonly prefsByEn = new Map<string, JpPref>();
  private readonly citiesById = new Map<number, JpCity>();
  private readonly citiesByPrefId = new Map<number, JpCity[]>();
  private readonly citiesByJa = new Map<string, JpCity[]>();
  private readonly citiesByEn = new Map<string, JpCity[]>();
  private readonly townsByZip = new Map<string, JpTown[]>();
  private readonly townsByCityId = new Map<number, JpTown[]>();

  constructor(tsv: string) {
    let section: 'P' | 'C' | 'T' | '' = '';
    for (const line of tsv.split(/\r?\n/)) {
      if (!line) continue;
      if (line === '#P') {
        section = 'P';
        continue;
      }
      if (line === '#C') {
        section = 'C';
        continue;
      }
      if (line === '#T') {
        section = 'T';
        continue;
      }

      const parts = line.split('\t');
      if (section === 'P' && parts.length >= 3) {
        const pref: JpPref = {
          id: Number.parseInt(parts[0], 10),
          ja: parts[1],
          en: parts[2],
        };
        this.prefsById.set(pref.id, pref);
        this.prefsByJa.set(pref.ja, pref);
        this.prefsByEn.set(normalizeEnToken(pref.en), pref);
        this.prefsByEn.set(normalizeEnToken(`${pref.en} prefecture`), pref);
      } else if (section === 'C' && parts.length >= 4) {
        const city: JpCity = {
          id: Number.parseInt(parts[0], 10),
          prefId: Number.parseInt(parts[1], 10),
          ja: parts[2],
          en: parts[3],
        };
        this.citiesById.set(city.id, city);
        const byPref = this.citiesByPrefId.get(city.prefId) ?? [];
        byPref.push(city);
        this.citiesByPrefId.set(city.prefId, byPref);

        const byJa = this.citiesByJa.get(city.ja) ?? [];
        byJa.push(city);
        this.citiesByJa.set(city.ja, byJa);

        const enKey = normalizeEnToken(city.en);
        const byEn = this.citiesByEn.get(enKey) ?? [];
        byEn.push(city);
        this.citiesByEn.set(enKey, byEn);

        // Also index bare stem without "-ku"/"-shi" (e.g. "shibuya", "chiyoda")
        const bareEn = enKey.replace(/-(?:ku|shi|cho|machi|mura|son)$/, '');
        if (bareEn && bareEn !== enKey && !enKey.includes(',')) {
          const byBare = this.citiesByEn.get(bareEn) ?? [];
          byBare.push(city);
          this.citiesByEn.set(bareEn, byBare);
        }
      } else if (section === 'T' && parts.length >= 4) {
        const town: JpTown = {
          zip7: parts[0],
          cityId: Number.parseInt(parts[1], 10),
          ja: parts[2],
          en: parts[3],
        };
        const byZip = this.townsByZip.get(town.zip7) ?? [];
        byZip.push(town);
        this.townsByZip.set(town.zip7, byZip);

        const byCity = this.townsByCityId.get(town.cityId) ?? [];
        byCity.push(town);
        this.townsByCityId.set(town.cityId, byCity);
      }
    }

    // Sort cities per pref & towns per city by descending Kanji length for longest-prefix matching
    for (const list of this.citiesByPrefId.values()) {
      list.sort((a, b) => b.ja.length - a.ja.length);
    }
    for (const list of this.townsByCityId.values()) {
      list.sort((a, b) => b.ja.length - a.ja.length);
    }
  }

  private buildOutput(params: {
    input: string;
    detectedInputLang: 'ja' | 'en' | 'zip';
    zip7: string;
    pref?: JpPref;
    city?: JpCity;
    town?: JpTown;
    restJa?: string;
    restEn?: string;
    country: string | null;
  }): AddressLookupOutput {
    const { input, detectedInputLang, zip7, pref, city, town, restJa = '', restEn, country } = params;
    const formattedZip = formatJpZip(zip7);
    const jaAddr = [pref?.ja, city?.ja, town?.ja, restJa].filter(Boolean).join('');
    const jaWithZip = formattedZip && jaAddr ? `〒${formattedZip} ${jaAddr}` : jaAddr;

    const blockEn = restEn !== undefined ? restEn : formatBlockEn(restJa);
    const enMainParts: string[] = [];
    if (blockEn && town?.en) {
      enMainParts.push(`${blockEn} ${town.en}`);
    } else if (blockEn) {
      enMainParts.push(blockEn);
    } else if (town?.en) {
      enMainParts.push(town.en);
    }
    if (city?.en) enMainParts.push(city.en);
    if (pref?.en) {
      enMainParts.push(formattedZip ? `${pref.en} ${formattedZip}` : pref.en);
    }

    const enNoCountry = enMainParts.join(', ');
    const enFull = enNoCountry && country ? `${enNoCountry}, ${country}` : enNoCountry;

    const zhParts: ChineseAddressParts = {};
    if (pref?.ja) zhParts.city = pref.ja;
    if (city?.ja) zhParts.district = city.ja;
    if (town?.ja) zhParts.road = town.ja;
    if (restJa) zhParts.number = restJa;

    return {
      country: 'JP',
      input,
      detectedInputLang,
      zipcode: formattedZip,
      zipcode3: zip7.length >= 3 ? zip7.slice(0, 3) : '',
      zipcode6: '',
      zipcode7: zip7.length === 7 ? zip7 : '',
      resolution: zip7.length === 7 ? 'seven-digit' : pref || city ? 'prefix' : 'none',
      source: zip7.length === 7 || pref || city ? 'jp-postal' : 'none',
      chineseAddress: jaAddr,
      chineseAddressWithZip: jaWithZip,
      englishAddress: enFull,
      englishAddressNoCountry: enNoCountry,
      englishComplete: Boolean(enNoCountry && pref),
      untranslated: [],
      zhParts,
      enParts: {
        city: pref?.en,
        district: city?.en,
        road: town?.en,
        number: blockEn || undefined,
        zipcode: formattedZip || undefined,
      },
      googleMapsUrl: buildGoogleMapsUrl(jaWithZip || enFull || input),
      googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(jaWithZip || enFull || input),
    };
  }

  resolve(rawInput: string, options: ResolveOptions = {}): AddressLookupOutput {
    const input = rawInput.trim();
    const jpCountry =
      options.country === null
        ? null
        : options.country === undefined || options.country === 'Taiwan (R.O.C.)'
          ? 'Japan'
          : options.country;

    // 1. Pure 7-digit Japanese postal code (e.g. 100-0001, 〒100-0001, 1000001)
    const pureZip = JP_ZIP_ONLY_RE.exec(input);
    if (pureZip) {
      const zip7 = `${pureZip[1]}${pureZip[2]}`;
      const hits = this.townsByZip.get(zip7);
      if (hits && hits.length > 0) {
        const town = hits[0];
        const city = this.citiesById.get(town.cityId);
        const pref = city ? this.prefsById.get(city.prefId) : undefined;
        return this.buildOutput({
          input,
          detectedInputLang: 'zip',
          zip7,
          pref,
          city,
          town,
          country: jpCountry,
        });
      }
      return this.buildOutput({
        input,
        detectedInputLang: 'zip',
        zip7: '',
        country: jpCountry,
      });
    }

    // 2. English Japanese address
    if (!/[\u4e00-\u9fff\u3040-\u30ff]/.test(input)) {
      return this.resolveEnglish(input, jpCountry);
    }

    // 3. Japanese Kanji/Kana address (strip leading 〒NNN-NNNN or 日本)
    const norm = normalizeJpText(input);
    let zipHint = '';
    const zipMatch = JP_ZIP_IN_TEXT_RE.exec(norm);
    if (zipMatch) {
      zipHint = zipMatch[1] ? `${zipMatch[1]}${zipMatch[2]}` : `${zipMatch[3]}${zipMatch[4]}`;
    }
    let rest = norm
      .replace(/〒?\s*\d{3}-?\d{4}\s*/g, '')
      .replace(/^日本\s*/, '')
      .replace(/\s+/g, '')
      .trim();

    let pref: JpPref | undefined;
    for (const [prefJa, p] of this.prefsByJa.entries()) {
      if (rest.startsWith(prefJa)) {
        pref = p;
        rest = rest.slice(prefJa.length);
        break;
      }
    }

    let city: JpCity | undefined;
    if (pref) {
      const candidates = this.citiesByPrefId.get(pref.id) ?? [];
      for (const c of candidates) {
        if (rest.startsWith(c.ja)) {
          city = c;
          rest = rest.slice(c.ja.length);
          break;
        }
      }
    } else {
      // Try matching city directly when prefecture is omitted (e.g. "渋谷区神宮前1-2-3")
      let bestCity: JpCity | undefined;
      for (const [cityJa, list] of this.citiesByJa.entries()) {
        if (rest.startsWith(cityJa) && (!bestCity || cityJa.length > bestCity.ja.length)) {
          bestCity = list[0];
        }
      }
      if (bestCity) {
        city = bestCity;
        pref = this.prefsById.get(bestCity.prefId);
        rest = rest.slice(bestCity.ja.length);
      }
    }

    let town: JpTown | undefined;
    let resolvedZip = '';
    if (city) {
      const towns = this.townsByCityId.get(city.id) ?? [];
      for (const t of towns) {
        if (t.ja && rest.startsWith(t.ja)) {
          town = t;
          resolvedZip = t.zip7;
          rest = rest.slice(t.ja.length);
          break;
        }
      }
      // Fallback: city-level default entry (town.ja === '')
      if (!town) {
        const defaultTown = towns.find((t) => t.ja === '');
        if (defaultTown) {
          resolvedZip = defaultTown.zip7;
        }
      }
    }

    // If zipHint was provided and we didn't match a town yet, verify zipHint
    if (!resolvedZip && zipHint && this.townsByZip.has(zipHint)) {
      const hit = this.townsByZip.get(zipHint)![0];
      town = town ?? hit;
      city = city ?? this.citiesById.get(hit.cityId);
      pref = pref ?? (city ? this.prefsById.get(city.prefId) : undefined);
      resolvedZip = zipHint;
    }

    return this.buildOutput({
      input,
      detectedInputLang: 'ja',
      zip7: resolvedZip,
      pref,
      city,
      town,
      restJa: rest,
      country: jpCountry,
    });
  }

  private resolveEnglish(input: string, jpCountry: string | null): AddressLookupOutput {
    let text = input
      .replace(/,?\s*Japan\s*$/i, '')
      .trim();

    let zipHint = '';
    const zipMatch = text.match(/(?:^|[\s,])(\d{3})-?(\d{4})(?=\s*$|\s*,)/);
    if (zipMatch) {
      zipHint = `${zipMatch[1]}${zipMatch[2]}`;
      text = text.replace(zipMatch[0], ' ').replace(/\s+,/g, ',').trim();
    }

    const segments = text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    let pref: JpPref | undefined;
    let city: JpCity | undefined;
    const remaining: string[] = [];

    // Scan from the end for prefecture & city
    for (let i = segments.length - 1; i >= 0; i--) {
      const seg = segments[i];
      const norm = normalizeEnToken(seg.replace(/\b\d{3}-?\d{4}\b/, '').trim());

      if (!pref) {
        const pHit = this.prefsByEn.get(norm);
        if (pHit) {
          pref = pHit;
          continue;
        }
      }

      if (!city) {
        // Handle compound "Kita-ku, Osaka-shi" across two segments
        const prevSeg = i > 0 ? normalizeEnToken(segments[i - 1]) : '';
        const compoundKey = prevSeg ? `${prevSeg} ${norm}` : '';
        const compoundHit = compoundKey ? this.citiesByEn.get(compoundKey) : undefined;
        if (compoundHit && compoundHit.length > 0) {
          city = pref ? (compoundHit.find((c) => c.prefId === pref!.id) ?? compoundHit[0]) : compoundHit[0];
          pref = pref ?? this.prefsById.get(city.prefId);
          i--;
          continue;
        }

        const cHits = this.citiesByEn.get(norm);
        if (cHits && cHits.length > 0) {
          city = pref ? (cHits.find((c) => c.prefId === pref!.id) ?? cHits[0]) : cHits[0];
          pref = pref ?? this.prefsById.get(city.prefId);
          continue;
        }
      }

      remaining.unshift(seg);
    }

    let town: JpTown | undefined;
    let blockRest = '';

    if (city && remaining.length > 0) {
      const towns = this.townsByCityId.get(city.id) ?? [];
      for (const seg of remaining) {
        // e.g. "1-2-3 Jingumae" or "Jingumae 1-2-3" or "Jingumae"
        const numLead = /^(\d+(?:-\d+)*(?:\s*[A-Za-z0-9#-]*)?)\s+(.+)$/.exec(seg);
        const numTrail = /^([A-Za-z\s-]+?)\s+(\d+(?:-\d+)*)$/.exec(seg);
        const candidatesToTry = [
          { townStr: seg, numStr: '' },
          ...(numLead ? [{ townStr: numLead[2], numStr: numLead[1] }] : []),
          ...(numTrail ? [{ townStr: numTrail[1], numStr: numTrail[2] }] : []),
        ];

        for (const cand of candidatesToTry) {
          const normTown = normalizeEnToken(cand.townStr).replace(/[\s-]/g, '');
          const hit = towns.find(
            (t) => t.en && normalizeEnToken(t.en).replace(/[\s-]/g, '') === normTown,
          );
          if (hit) {
            town = hit;
            if (cand.numStr) blockRest = cand.numStr;
            break;
          }
        }
        if (town) break;
      }

      if (!blockRest && remaining.length > 1) {
        const numSeg = remaining.find((s) => /^\d+(?:-\d+)*$/.test(s.trim()));
        if (numSeg) blockRest = numSeg.trim();
      }
    }

    let resolvedZip = town?.zip7 ?? '';
    if (!resolvedZip && zipHint && this.townsByZip.has(zipHint)) {
      const hit = this.townsByZip.get(zipHint)![0];
      town = town ?? hit;
      city = city ?? this.citiesById.get(hit.cityId);
      pref = pref ?? (city ? this.prefsById.get(city.prefId) : undefined);
      resolvedZip = zipHint;
    }

    return this.buildOutput({
      input,
      detectedInputLang: 'en',
      zip7: resolvedZip,
      pref,
      city,
      town,
      restJa: blockRest,
      restEn: blockRest,
      country: jpCountry,
    });
  }
}
