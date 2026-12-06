import { Zipcode, normalize } from 'tw-address-tools/browser';
import { Translator } from 'tw-address-tools/translate';
import { buildGoogleMapsEmbedUrl, buildGoogleMapsUrl, parseGoogleMapsInput } from './googleMaps.ts';
import { JapanPostalEngine, looksLikeJapanInput } from './japan.ts';
import { lookupOfflineLandmark } from './landmarks.ts';
import { buildReverseIndex, parseAndReverseEnglishAddress, type ReverseIndex } from './reverseIndex.ts';
import { decodePackedTsv } from './tsv.ts';
import type {
  AddressLookupOutput,
  ChineseAddressParts,
  EngineData,
  InputLanguage,
  LookupResolution,
  LookupSource,
  ResolveOptions,
} from './types.ts';

const CJK_RE = /[\u4e00-\u9fff]/u;
const LATIN_RE = /[A-Za-z]/;
const PURE_ZIP_RE = /^\s*(\d{3}(?:\d{2,3})?)\s*$/;
const LEADING_PREFIX_RE = /^\s*(?:(\d{3}(?:\d{2,3})?)\s*)?(?:臺灣|台灣|中華民國|Taiwan)?\s*/u;

const CHINESE_ADDR_PARSE_RE =
  /^(?<city>.+?[縣市])?(?<district>[^路街段巷弄號樓室]+?[區鄉鎮市])?(?<rest>.*)$/u;

export function detectInputLanguage(raw: string): InputLanguage {
  const trimmed = raw.trim();
  if (PURE_ZIP_RE.test(trimmed)) return 'zip';
  const cjkCount = (trimmed.match(/[\u4e00-\u9fff]/gu) ?? []).length;
  const latinCount = (trimmed.match(/[A-Za-z]/g) ?? []).length;
  // Handle Google Maps mixed English strings like "No. 1號, Shifu Rd., Taipei City"
  if (latinCount >= 6 && cjkCount <= 2) return 'en';
  if (CJK_RE.test(trimmed)) return 'zh';
  if (LATIN_RE.test(trimmed)) return 'en';
  return 'zh';
}

function buildZip3Map(
  districtTsv: string,
  zipcode: Zipcode,
): Map<string, { zhCity: string; zhDistrict: string; enDistrict: string; enCity: string }> {
  const map = new Map<string, { zhCity: string; zhDistrict: string; enDistrict: string; enCity: string }>();
  for (const [zhKey, enVal] of decodePackedTsv(districtTsv)) {
    const m = /^(.+?[縣市])(.+)$/u.exec(zhKey);
    if (!m) continue;
    const [, zhCity, zhDistrict] = m;
    const found = zipcode.find(zhKey);
    if (found && found.length >= 3) {
      const zip3 = found.slice(0, 3);
      if (!map.has(zip3)) {
        const parts = enVal.split(',').map((s) => s.trim());
        map.set(zip3, {
          zhCity,
          zhDistrict,
          enDistrict: parts[0] ?? '',
          enCity: parts.slice(1).join(', '),
        });
      }
    }
  }
  return map;
}

function extractChineseParts(addr: string): ChineseAddressParts {
  const parts: ChineseAddressParts = {};
  const normalized = normalize(addr);
  const m = CHINESE_ADDR_PARSE_RE.exec(normalized);
  if (m?.groups) {
    if (m.groups.city) parts.city = m.groups.city;
    if (m.groups.district) parts.district = m.groups.district;
    let rest = m.groups.rest ?? '';

    const roomM = rest.match(/(\d+[室房])$/u);
    if (roomM) {
      parts.room = roomM[1];
      rest = rest.slice(0, -roomM[0].length);
    }

    const floorM = rest.match(/((?:地下)?\d+樓(?:之\d+)?)$/u);
    if (floorM) {
      parts.floor = floorM[1];
      rest = rest.slice(0, -floorM[0].length);
    }

    const numM = rest.match(/(\d+(?:之\d+)?號)$/u);
    if (numM) {
      parts.number = numM[1];
      rest = rest.slice(0, -numM[0].length);
    }

    const subAlleyM = rest.match(/(\d+衖)$/u);
    if (subAlleyM) {
      parts.subAlley = subAlleyM[1];
      rest = rest.slice(0, -subAlleyM[0].length);
    }

    const alleyM = rest.match(/(\d+弄)$/u);
    if (alleyM) {
      parts.alley = alleyM[1];
      rest = rest.slice(0, -alleyM[0].length);
    }

    const laneM = rest.match(/(\d+巷)$/u);
    if (laneM) {
      parts.lane = laneM[1];
      rest = rest.slice(0, -laneM[0].length);
    }

    const secM = rest.match(/(\d+段)$/u);
    if (secM) {
      parts.section = secM[1];
      rest = rest.slice(0, -secM[0].length);
    }

    if (rest) {
      parts.road = rest;
    }
  }
  return parts;
}

export class ZipcodeEngine {
  readonly zipcode: Zipcode;
  readonly translator: Translator;
  readonly reverseIndex: ReverseIndex;
  readonly zip3Map: Map<string, { zhCity: string; zhDistrict: string; enDistrict: string; enCity: string }>;
  readonly japanEngine: JapanPostalEngine | null;

  constructor(data: EngineData) {
    this.zipcode = new Zipcode({
      gradualTsv: data.gradualTsv,
      preciseTsv: data.preciseTsv,
      mailboxTsv: data.mailboxTsv,
    });
    this.translator = new Translator({
      roadTsv: data.roadTsv,
      districtTsv: data.districtTsv,
      verify: (addr: string) => this.zipcode.directory.knowsRoad(addr),
      mailbox: this.zipcode.mailbox,
    });
    this.reverseIndex = buildReverseIndex(data.districtTsv, data.roadTsv, data.mailboxTsv);
    this.zip3Map = buildZip3Map(data.districtTsv, this.zipcode);
    this.japanEngine = data.jpPostalTsv ? new JapanPostalEngine(data.jpPostalTsv) : null;
  }

  resolve(rawInput: string, options: ResolveOptions = {}): AddressLookupOutput {
    const input = rawInput.trim();
    const country = options.country === undefined ? 'Taiwan (R.O.C.)' : options.country;

    if (!input) {
      return {
        country: 'TW',
        input: '',
        detectedInputLang: 'zh',
        zipcode: '',
        zipcode3: '',
        zipcode6: '',
        resolution: 'none',
        source: 'none',
        chineseAddress: '',
        chineseAddressWithZip: '',
        englishAddress: '',
        englishAddressNoCountry: '',
        englishComplete: false,
        untranslated: [],
        zhParts: {},
        enParts: {},
        googleMapsUrl: '',
        googleMapsEmbedUrl: '',
      };
    }

    // 0. Check if input is (or contains) a Google Maps URL
    const gmaps = parseGoogleMapsInput(input);
    if (gmaps.isGoogleMapsUrl) {
      if (!gmaps.extractedQuery) {
        const fallbackMapsQuery = gmaps.coordinates
          ? `${gmaps.coordinates.lat},${gmaps.coordinates.lng}`
          : '';
        const fallbackMapsUrl = fallbackMapsQuery
          ? buildGoogleMapsUrl(fallbackMapsQuery)
          : (gmaps.sourceUrl ?? '');
        return {
          country: 'TW',
          input,
          detectedInputLang: 'gmaps',
          zipcode: '',
          zipcode3: '',
          zipcode6: '',
          resolution: 'none',
          source: 'none',
          chineseAddress: '',
          chineseAddressWithZip: '',
          englishAddress: '',
          englishAddressNoCountry: '',
          englishComplete: false,
          untranslated: [],
          zhParts: {},
          enParts: {},
          googleMapsUrl: fallbackMapsUrl,
          googleMapsEmbedUrl: fallbackMapsQuery ? buildGoogleMapsEmbedUrl(fallbackMapsQuery) : '',
          fromGoogleMapsUrl: true,
          googleMapsShortUrl: gmaps.isShortUrl ? gmaps.sourceUrl : undefined,
          googleMapsCoordinates: gmaps.coordinates,
        };
      }

      const inner = this.resolve(gmaps.extractedQuery, options);
      return {
        ...inner,
        input,
        detectedInputLang: 'gmaps',
        fromGoogleMapsUrl: true,
        googleMapsExtractedQuery: gmaps.extractedQuery,
        googleMapsCoordinates: gmaps.coordinates,
        googleMapsUrl:
          inner.googleMapsUrl ||
          buildGoogleMapsUrl(gmaps.extractedQuery) ||
          (gmaps.sourceUrl ?? ''),
        googleMapsEmbedUrl:
          inner.googleMapsEmbedUrl ||
          buildGoogleMapsEmbedUrl(gmaps.extractedQuery),
      };
    }

    // 0.25. Check offline Taiwan & Japan landmarks (e.g. "101", "台北車站", "東京車站")
    const landmark = lookupOfflineLandmark(input);
    if (landmark) {
      const inner = this.resolve(landmark.address, options);
      return {
        ...inner,
        input,
        detectedInputLang: 'landmark',
        landmarkName: landmark.name,
      };
    }

    // 0.5. Route Japan addresses & 7-digit postal codes to JapanPostalEngine
    if (this.japanEngine && looksLikeJapanInput(input)) {
      return this.japanEngine.resolve(input, options);
    }

    const detectedInputLang = detectInputLanguage(input);

    // 1. Pure 3-digit or 6-digit ZIP code lookup
    if (detectedInputLang === 'zip') {
      const zip3 = input.slice(0, 3);
      const hit = this.zip3Map.get(zip3);
      if (hit) {
        const zhAddr = `${hit.zhCity}${hit.zhDistrict}`;
        const enNoCountry = `${hit.enDistrict}, ${hit.enCity} ${input}`;
        const enFull = country ? `${enNoCountry}, ${country}` : enNoCountry;
        return {
          country: 'TW',
          input,
          detectedInputLang: 'zip',
          zipcode: input,
          zipcode3: zip3,
          zipcode6: input.length === 6 ? input : '',
          resolution: input.length === 6 ? 'six-digit' : 'three-digit',
          source: 'zip-table',
          chineseAddress: zhAddr,
          chineseAddressWithZip: `${input} ${zhAddr}`,
          englishAddress: enFull,
          englishAddressNoCountry: enNoCountry,
          englishComplete: true,
          untranslated: [],
          zhParts: { city: hit.zhCity, district: hit.zhDistrict },
          enParts: { city: hit.enCity, district: hit.enDistrict, zipcode: input },
          googleMapsUrl: buildGoogleMapsUrl(`${input} ${zhAddr}`),
          googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(`${input} ${zhAddr}`),
        };
      }
    }

    // 2. English Taiwan address -> Reverse lookup to Chinese + Zipcode
    if (detectedInputLang === 'en') {
      const reversed = parseAndReverseEnglishAddress(
        input,
        this.reverseIndex,
        (addr) => this.zipcode.directory.knowsRoad(addr),
      );
      const zhCandidate = reversed.chineseAddress;
      const lookupRes = zhCandidate ? this.zipcode.lookup(zhCandidate) : null;
      const resolvedZip = lookupRes?.zipcode ?? '';
      const validZip =
        lookupRes && (lookupRes.resolution === 'six-digit' || lookupRes.resolution === 'three-digit')
          ? resolvedZip
          : '';
      const effectiveZip = validZip || reversed.inputZipcodeHint || '';
      const effectiveResolution: LookupResolution = lookupRes?.resolution
        ?? (reversed.inputZipcodeHint?.length === 6
          ? 'six-digit'
          : reversed.inputZipcodeHint?.length === 3
            ? 'three-digit'
            : 'none');
      const effectiveSource: LookupSource = lookupRes?.source ?? (reversed.inputZipcodeHint ? 'zip-table' : 'none');

      const translated = zhCandidate
        ? this.translator.translate(zhCandidate, { zipcode: effectiveZip || undefined, country })
        : { english: '', parts: {}, untranslated: [], complete: false };
      const translatedNoCountry = zhCandidate
        ? this.translator.translate(zhCandidate, { zipcode: effectiveZip || undefined, country: null })
        : { english: '', parts: {}, untranslated: [], complete: false };

      return {
        country: 'TW',
        input,
        detectedInputLang: 'en',
        zipcode: resolvedZip || effectiveZip,
        zipcode3: effectiveZip.length >= 3 ? effectiveZip.slice(0, 3) : '',
        zipcode6: effectiveZip.length === 6 ? effectiveZip : '',
        resolution: effectiveResolution,
        source: effectiveSource,
        chineseAddress: zhCandidate,
        chineseAddressWithZip: effectiveZip && zhCandidate ? `${effectiveZip} ${zhCandidate}` : zhCandidate,
        englishAddress: translated.english,
        englishAddressNoCountry: translatedNoCountry.english,
        englishComplete: translated.complete,
        untranslated: translated.untranslated,
        zhParts: reversed.zhParts,
        enParts: translated.parts,
        reverseCandidates: reversed.candidates.length > 0 ? reversed.candidates : undefined,
        inputZipcodeHint: reversed.inputZipcodeHint,
        googleMapsUrl: buildGoogleMapsUrl(
          (effectiveZip && zhCandidate ? `${effectiveZip} ${zhCandidate}` : zhCandidate) ||
            translated.english ||
            input,
        ),
        googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(
          (effectiveZip && zhCandidate ? `${effectiveZip} ${zhCandidate}` : zhCandidate) ||
            translated.english ||
            input,
        ),
      };
    }

    // 3. Chinese Taiwan address (full, partial, fuzzy, or P.O. box)
    const prefixMatch = LEADING_PREFIX_RE.exec(input);
    const inputZipcodeHint = prefixMatch?.[1];
    const stripped = input.replace(LEADING_PREFIX_RE, '').trim();
    const lookupRes = this.zipcode.lookup(stripped);

    const rawZip = lookupRes?.zipcode ?? '';
    const resolution: LookupResolution = lookupRes?.resolution ?? 'none';
    const source: LookupSource = lookupRes?.source ?? 'none';

    const usableZip = resolution === 'six-digit' || resolution === 'three-digit' ? rawZip : '';
    const zipcode3 = usableZip.length >= 3 ? usableZip.slice(0, 3) : '';
    const zipcode6 = resolution === 'six-digit' ? usableZip : '';

    // Normalize Chinese address and enrich missing city/district from zip3Map when available
    let normalizedZh = normalize(stripped);
    const parsedZhParts = extractChineseParts(normalizedZh);
    if (zipcode3 && (!parsedZhParts.city || !parsedZhParts.district)) {
      const area = this.zip3Map.get(zipcode3);
      if (area) {
        if (!parsedZhParts.city && !parsedZhParts.district && source !== 'mailbox') {
          normalizedZh = `${area.zhCity}${area.zhDistrict}${normalizedZh}`;
          parsedZhParts.city = area.zhCity;
          parsedZhParts.district = area.zhDistrict;
        } else if (!parsedZhParts.city && parsedZhParts.district === area.zhDistrict) {
          normalizedZh = `${area.zhCity}${normalizedZh}`;
          parsedZhParts.city = area.zhCity;
        }
      }
    }

    const translated = this.translator.translate(normalizedZh, {
      zipcode: usableZip || undefined,
      country,
    });
    const translatedNoCountry = this.translator.translate(normalizedZh, {
      zipcode: usableZip || undefined,
      country: null,
    });

    return {
      country: 'TW',
      input,
      detectedInputLang: 'zh',
      zipcode: rawZip,
      zipcode3,
      zipcode6,
      resolution,
      source,
      chineseAddress: normalizedZh,
      chineseAddressWithZip: usableZip ? `${usableZip} ${normalizedZh}` : normalizedZh,
      englishAddress: translated.english,
      englishAddressNoCountry: translatedNoCountry.english,
      englishComplete: translated.complete,
      untranslated: translated.untranslated,
      zhParts: parsedZhParts,
      enParts: translated.parts,
      inputZipcodeHint,
      googleMapsUrl: buildGoogleMapsUrl(
        (usableZip ? `${usableZip} ${normalizedZh}` : normalizedZh) ||
          translated.english ||
          stripped,
      ),
      googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(
        (usableZip ? `${usableZip} ${normalizedZh}` : normalizedZh) ||
          translated.english ||
          stripped,
      ),
    };
  }
}
