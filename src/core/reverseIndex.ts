import { decodePackedTsv } from './tsv.ts';
import type { ChineseAddressParts } from './types.ts';

export interface DistrictEntry {
  zhCity: string;
  zhDistrict: string;
  enDistrict: string;
  enCity: string;
}

export interface MailboxEntry {
  zhOffice: string;
  zipcode: string;
  enOffice: string;
}

export interface ReverseIndex {
  enCityToZh: Map<string, string>;
  enDistrictToEntries: Map<string, DistrictEntry[]>;
  enRoadToZh: Map<string, string[]>;
  enMailboxToEntry: Map<string, MailboxEntry>;
  allDistricts: DistrictEntry[];
}

export interface ReverseParseResult {
  chineseAddress: string;
  zhParts: ChineseAddressParts;
  candidates: string[];
  inputZipcodeHint?: string;
}

const CITY_RE = /^(.+?[縣市])(.*)$/u;

/**
 * Normalize an English address segment for resilient matching:
 * - lowercases
 * - standardizes curly apostrophes and dashes
 * - normalizes common street/district abbreviations
 * - collapses punctuation and whitespace
 */
export function normalizeEnKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/\bsec\b\.?/g, 'sec')
    .replace(/\bsection\b/g, 'sec')
    .replace(/\brd\b\.?/g, 'rd')
    .replace(/\broad\b/g, 'rd')
    .replace(/\bst\b\.?/g, 'st')
    .replace(/\bstreet\b/g, 'st')
    .replace(/\bblvd\b\.?/g, 'blvd')
    .replace(/\bboulevard\b/g, 'blvd')
    .replace(/\bave\b\.?/g, 'ave')
    .replace(/\bavenue\b/g, 'ave')
    .replace(/\bln\b\.?/g, 'ln')
    .replace(/\blane\b/g, 'ln')
    .replace(/\baly\b\.?/g, 'aly')
    .replace(/\balley\b/g, 'aly')
    .replace(/\bdist\b\.?/g, 'dist')
    .replace(/\bdistrict\b/g, 'dist')
    .replace(/\btwp\b\.?/g, 'township')
    .replace(/\bcounty\b/g, 'county')
    .replace(/\bcity\b/g, 'city')
    .replace(/\bnorth\b/g, 'n')
    .replace(/\bsouth\b/g, 's')
    .replace(/\beast\b/g, 'e')
    .replace(/\bwest\b/g, 'w')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function addToMultiMap<T>(map: Map<string, T[]>, key: string, value: T): void {
  if (!key) return;
  const existing = map.get(key);
  if (existing) {
    if (!existing.includes(value)) existing.push(value);
  } else {
    map.set(key, [value]);
  }
}

export function buildReverseIndex(
  districtTsv: string,
  roadTsv: string,
  mailboxTsv: string,
): ReverseIndex {
  const enCityToZh = new Map<string, string>();
  const enDistrictToEntries = new Map<string, DistrictEntry[]>();
  const enRoadToZh = new Map<string, string[]>();
  const enMailboxToEntry = new Map<string, MailboxEntry>();
  const allDistricts: DistrictEntry[] = [];

  for (const [zhKey, enVal] of decodePackedTsv(districtTsv)) {
    const match = CITY_RE.exec(zhKey);
    if (!match) continue;
    const [, zhCity, zhDistrict] = match;
    if (!zhDistrict) {
      const normCity = normalizeEnKey(enVal);
      enCityToZh.set(normCity, zhCity);
      const bareCity = normCity.replace(/\s+(city|county)$/, '');
      if (bareCity && !enCityToZh.has(bareCity)) {
        enCityToZh.set(bareCity, zhCity);
      }
      continue;
    }

    const parts = enVal.split(',').map((s) => s.trim());
    if (parts.length < 2) continue;
    const enDistrict = parts[0];
    const enCity = parts.slice(1).join(', ');
    const entry: DistrictEntry = { zhCity, zhDistrict, enDistrict, enCity };
    allDistricts.push(entry);

    const normDist = normalizeEnKey(enDistrict);
    addToMultiMap(enDistrictToEntries, normDist, entry);
    const bareDist = normDist.replace(/\s+(dist|township|city)$/, '');
    if (bareDist) {
      addToMultiMap(enDistrictToEntries, bareDist, entry);
    }

    const normCity = normalizeEnKey(enCity);
    if (!enCityToZh.has(normCity)) {
      enCityToZh.set(normCity, zhCity);
    }
  }

  for (const [zhRoad, enRoad] of decodePackedTsv(roadTsv)) {
    const norm = normalizeEnKey(enRoad);
    addToMultiMap(enRoadToZh, norm, zhRoad);
    const noSpace = norm.replace(/\s+/g, '');
    if (noSpace !== norm) {
      addToMultiMap(enRoadToZh, noSpace, zhRoad);
    }
  }

  for (const [zhOffice, rawVal] of decodePackedTsv(mailboxTsv)) {
    const fields = rawVal.split('\x1f');
    if (fields.length < 2) continue;
    const zipcode = fields[0].trim();
    const enOffice = fields.slice(1).join(' ').trim();
    const normOffice = normalizeEnKey(enOffice);
    if (normOffice && !enMailboxToEntry.has(normOffice)) {
      enMailboxToEntry.set(normOffice, { zhOffice, zipcode, enOffice });
    }
  }

  return {
    enCityToZh,
    enDistrictToEntries,
    enRoadToZh,
    enMailboxToEntry,
    allDistricts,
  };
}

function formatSubNumber(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, '');
  const parts = cleaned.split(/[-–—]/);
  if (parts.length === 2 && parts[0] && parts[1]) {
    return `${parts[0]}之${parts[1]}`;
  }
  return parts[0] ?? cleaned;
}

export function parseAndReverseEnglishAddress(
  rawInput: string,
  index: ReverseIndex,
  knowsRoad?: (addr: string) => boolean,
): ReverseParseResult {
  const zhParts: ChineseAddressParts = {};
  let text = rawInput.trim();
  let inputZipcodeHint: string | undefined;

  // Strip trailing country variants
  text = text.replace(/,?\s*Taiwan\s*(\(R\.?O\.?C\.?\))?\s*$/i, '').trim();
  text = text.replace(/,?\s*R\.?O\.?C\.?\s*$/i, '').trim();

  // Extract trailing ZIP code (3, 5, or 6 digits) if present at the end
  const zipMatch = text.match(/(?:^|[\s,])(\d{6}|\d{5}|\d{3})\s*$/);
  if (zipMatch) {
    inputZipcodeHint = zipMatch[1];
    text = text.slice(0, zipMatch.index).replace(/,\s*$/, '').trim();
  }

  // Handle P.O. Box format: e.g. "P.O. Box 5, Keelung Ai 3rd Road, Keelung City"
  const poBoxMatch = text.match(/\bP\.?\s*O\.?\s*Box\s+(\d+)\b/i);
  if (poBoxMatch) {
    zhParts.poBox = `第${poBoxMatch[1]}號信箱`;
    const rest = text
      .replace(poBoxMatch[0], '')
      .replace(/^[\s,]+|[\s,]+$/g, '');
    const segments = rest.split(',').map((s) => s.trim()).filter(Boolean);
    const joined = normalizeEnKey(segments.join(' '));
    const exactOffice = index.enMailboxToEntry.get(joined);
    if (exactOffice) {
      zhParts.postOffice = exactOffice.zhOffice;
      return {
        chineseAddress: `${exactOffice.zhOffice}${zhParts.poBox}`,
        zhParts,
        candidates: [],
        inputZipcodeHint,
      };
    }
    // Try prefix/substring match on mailbox office names
    for (const [normKey, entry] of index.enMailboxToEntry.entries()) {
      if (joined && (normKey === joined || normKey.includes(joined) || joined.includes(normKey))) {
        zhParts.postOffice = entry.zhOffice;
        return {
          chineseAddress: `${entry.zhOffice}${zhParts.poBox}`,
          zhParts,
          candidates: [],
          inputZipcodeHint,
        };
      }
    }
  }

  // Split by comma into segments (Chunghwa Post order is smallest-to-largest)
  const rawSegments = text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const remainingSegments: string[] = [];

  for (const seg of rawSegments) {
    // Room: Rm. 3 / Room 3A
    const rmMatch = seg.match(/^(?:Rm\.?|Room)\s*([0-9A-Za-z-]+)$/i);
    if (rmMatch && !zhParts.room) {
      zhParts.room = `${rmMatch[1]}室`;
      continue;
    }

    // Floor: 5F / 5F. / 5F-2 / B1 / 10th Fl.
    const flMatch = seg.match(/^(?:(B\d+)|(\d+)(?:st|nd|rd|th)?\s*(?:F\.?|Fl\.?|Floor)(?:\s*[-–—]\s*(\d+))?)$/i);
    if (flMatch && !zhParts.floor) {
      if (flMatch[1]) {
        zhParts.floor = `地下${flMatch[1].slice(1)}樓`;
      } else {
        zhParts.floor = flMatch[3] ? `${flMatch[2]}樓之${flMatch[3]}` : `${flMatch[2]}樓`;
      }
      continue;
    }

    // Combined Floor + No., e.g. "5F, No. 1" already split by comma; handle "5F No. 1"
    const flNoMatch = seg.match(/^(\d+)(?:st|nd|rd|th)?\s*(?:F\.?|Fl\.?)(?:\s*[-–—]\s*(\d+))?\s+No\.?\s*(\d+(?:\s*[-–—]\s*\d+)?)$/i);
    if (flNoMatch) {
      zhParts.floor = flNoMatch[2] ? `${flNoMatch[1]}樓之${flNoMatch[2]}` : `${flNoMatch[1]}樓`;
      zhParts.number = `${formatSubNumber(flNoMatch[3])}號`;
      continue;
    }

    // Door number: No. 1 / No. 1-2
    const noMatch = seg.match(/^No\.?\s*(\d+(?:\s*[-–—]\s*\d+)?)$/i);
    if (noMatch && !zhParts.number) {
      zhParts.number = `${formatSubNumber(noMatch[1])}號`;
      continue;
    }

    // Sub-alley: Sub-alley 3
    const subAlleyMatch = seg.match(/^Sub-?alley\s+(\d+)$/i);
    if (subAlleyMatch && !zhParts.subAlley) {
      zhParts.subAlley = `${subAlleyMatch[1]}衖`;
      continue;
    }

    // Alley: Aly. 5 / Alley 5
    const alleyMatch = seg.match(/^(?:Aly\.?|Alley)\s+(\d+)$/i);
    if (alleyMatch && !zhParts.alley) {
      zhParts.alley = `${alleyMatch[1]}弄`;
      continue;
    }

    // Lane: Ln. 12 / Lane 12
    const laneMatch = seg.match(/^(?:Ln\.?|Lane)\s+(\d+)$/i);
    if (laneMatch && !zhParts.lane) {
      zhParts.lane = `${laneMatch[1]}巷`;
      continue;
    }

    // Section: Sec. 4 / Section 4
    const secMatch = seg.match(/^(?:Sec\.?|Section)\s+(\d+)$/i);
    if (secMatch && !zhParts.section) {
      zhParts.section = `${secMatch[1]}段`;
      continue;
    }

    remainingSegments.push(seg);
  }

  // Match city & district from the end of remainingSegments
  const unmatchedSegments: string[] = [];

  for (let i = remainingSegments.length - 1; i >= 0; i--) {
    const seg = remainingSegments[i];
    const norm = normalizeEnKey(seg);

    // Strip any inline zip code from city segment (e.g. "Taipei City 110204")
    const inlineZip = seg.match(/\b(\d{6}|\d{5}|\d{3})\b/);
    const segWithoutZip = inlineZip ? seg.replace(inlineZip[0], '').trim() : seg;
    if (inlineZip && !inputZipcodeHint) {
      inputZipcodeHint = inlineZip[1];
    }
    const normNoZip = normalizeEnKey(segWithoutZip);

    // Check city
    if (!zhParts.city) {
      const cityHit = index.enCityToZh.get(normNoZip) ?? index.enCityToZh.get(norm);
      if (cityHit) {
        zhParts.city = cityHit;
        continue;
      }
    }

    // Check district
    if (!zhParts.district) {
      const distEntries = index.enDistrictToEntries.get(normNoZip) ?? index.enDistrictToEntries.get(norm);
      if (distEntries && distEntries.length > 0) {
        const picked = zhParts.city
          ? (distEntries.find((e) => e.zhCity === zhParts.city) ?? distEntries[0])
          : distEntries[0];
        zhParts.district = picked.zhDistrict;
        if (!zhParts.city) {
          zhParts.city = picked.zhCity;
        }
        continue;
      }
    }

    unmatchedSegments.unshift(segWithoutZip);
  }

  // Match road from unmatchedSegments (also handle "Sec. 4, Zhongxiao E. Rd." or "Zhongxiao E. Rd. Sec. 4")
  let candidates: string[] = [];
  for (const seg of unmatchedSegments) {
    if (zhParts.road) break;

    let roadCandidate = seg;
    // Extract embedded Section if attached to road segment
    const embeddedSec = roadCandidate.match(/\b(?:Sec\.?|Section)\s+(\d+)\b/i);
    if (embeddedSec && !zhParts.section) {
      zhParts.section = `${embeddedSec[1]}段`;
      roadCandidate = roadCandidate.replace(embeddedSec[0], '').trim();
    }

    const normRoad = normalizeEnKey(roadCandidate);
    const hits =
      index.enRoadToZh.get(normRoad) ??
      index.enRoadToZh.get(normRoad.replace(/\s+/g, '')) ??
      [];

    if (hits.length === 1) {
      zhParts.road = hits[0];
    } else if (hits.length > 1) {
      candidates = [...hits];
      // Disambiguate using Directory.knowsRoad if we know city/district!
      if (knowsRoad && (zhParts.city || zhParts.district)) {
        const prefix = `${zhParts.city ?? ''}${zhParts.district ?? ''}`;
        const verified = hits.filter((road) =>
          knowsRoad(`${prefix}${road}${zhParts.section ?? ''}`),
        );
        if (verified.length > 0) {
          zhParts.road = verified[0];
          candidates = verified;
        } else {
          zhParts.road = hits[0];
        }
      } else {
        zhParts.road = hits[0];
      }
    }
  }

  const chineseAddress = [
    zhParts.city,
    zhParts.district,
    zhParts.road,
    zhParts.section,
    zhParts.lane,
    zhParts.alley,
    zhParts.subAlley,
    zhParts.number,
    zhParts.floor,
    zhParts.room,
  ]
    .filter(Boolean)
    .join('');

  return {
    chineseAddress,
    zhParts,
    candidates: candidates.length > 1 ? candidates : [],
    inputZipcodeHint,
  };
}
