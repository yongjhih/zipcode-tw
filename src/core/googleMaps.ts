export interface ParsedGoogleMapsInput {
  /** Whether a Google Maps URL was detected in the input. */
  isGoogleMapsUrl: boolean;
  /** Whether the URL is a short link (maps.app.goo.gl / goo.gl/maps) that requires redirect expansion. */
  isShortUrl: boolean;
  /** Original Google Maps URL found in the input, if any. */
  sourceUrl?: string;
  /** Extracted address or query string ready for ZipcodeEngine resolution. */
  extractedQuery: string;
  /** Extracted lat/lng coordinates if present in the URL. */
  coordinates?: { lat: number; lng: number };
}

const GOOGLE_MAPS_HOST_RE = /^(?:(?:www|maps)\.)?google\.[a-z.]{2,6}$/i;
const SHORT_MAPS_HOST_RE = /^(?:maps\.app\.goo\.gl|goo\.gl)$/i;
const COORDS_ONLY_RE = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;
const AT_COORDS_RE = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/;
const URL_IN_TEXT_RE = /https?:\/\/[^\s<>]+/i;
const TAIWAN_ADDR_HINT_RE = /(?:[縣市區鄉鎮路街道段巷弄號樓]|郵局|信箱|\b(?:Rd\.?|St\.?|Sec\.?|Dist\.?|City|County|Taiwan)\b)/i;

function safeDecode(segment: string): string {
  const replaced = segment.replace(/\+/g, ' ');
  try {
    return decodeURIComponent(replaced).trim();
  } catch {
    return replaced.trim();
  }
}

export function buildGoogleMapsUrl(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

export function isShortGoogleMapsUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.toLowerCase() === 'maps.app.goo.gl') return true;
    if (u.hostname.toLowerCase() === 'goo.gl' && u.pathname.startsWith('/maps')) return true;
    return false;
  } catch {
    return false;
  }
}

function isGoogleMapsUrl(u: URL): boolean {
  if (SHORT_MAPS_HOST_RE.test(u.hostname)) {
    return u.hostname.toLowerCase() === 'maps.app.goo.gl' || u.pathname.startsWith('/maps');
  }
  if (!GOOGLE_MAPS_HOST_RE.test(u.hostname)) return false;
  return (
    u.hostname.toLowerCase().startsWith('maps.') ||
    u.pathname.startsWith('/maps') ||
    u.searchParams.has('q') ||
    u.searchParams.has('query')
  );
}

/**
 * Parse a Google Maps URL (or a multi-line Google Maps mobile share snippet)
 * and extract the Taiwan address string and/or coordinates.
 */
export function parseGoogleMapsInput(rawInput: string): ParsedGoogleMapsInput {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: '' };
  }

  const urlMatch = URL_IN_TEXT_RE.exec(trimmed);
  if (!urlMatch) {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: trimmed };
  }

  const rawUrl = urlMatch[0];
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: trimmed };
  }

  if (!isGoogleMapsUrl(parsedUrl)) {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: trimmed };
  }

  // Extract coordinates from /@lat,lng if present
  let coordinates: { lat: number; lng: number } | undefined;
  const atMatch = AT_COORDS_RE.exec(parsedUrl.pathname);
  if (atMatch) {
    const lat = Number.parseFloat(atMatch[1]);
    const lng = Number.parseFloat(atMatch[2]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      coordinates = { lat, lng };
    }
  }

  // If the user pasted a multi-line Google Maps share snippet (name + address + short link),
  // score lines so real street addresses beat place titles like "臺北市政府".
  const textWithoutUrl = trimmed.replace(rawUrl, '').trim();
  if (textWithoutUrl) {
    const lines = textWithoutUrl
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    let bestLine = '';
    let bestScore = 0;
    for (const line of lines) {
      let score = 0;
      if (/(?:[路街道段巷弄號樓]|郵局|信箱|\b(?:No\.?|Rd\.?|St\.?|Sec\.?|Ln\.?|Aly\.?)\b)/i.test(line)) score += 3;
      if (/(?:[區鄉鎮]|\b(?:Dist\.?|Township)\b)/i.test(line)) score += 2;
      if (/(?:[縣市]|\b(?:City|County|Taiwan)\b)/i.test(line)) score += 1;
      if (/^\d{3,6}\s*/.test(line)) score += 2;
      if (score > bestScore) {
        bestScore = score;
        bestLine = line;
      }
    }
    if (bestLine && TAIWAN_ADDR_HINT_RE.test(bestLine)) {
      return {
        isGoogleMapsUrl: true,
        isShortUrl: false,
        sourceUrl: rawUrl,
        extractedQuery: bestLine,
        coordinates,
      };
    }
  }

  if (isShortGoogleMapsUrl(rawUrl)) {
    return {
      isGoogleMapsUrl: true,
      isShortUrl: true,
      sourceUrl: rawUrl,
      extractedQuery: '',
      coordinates,
    };
  }

  // 1. Check query parameters: query, q, destination, daddr
  for (const key of ['query', 'q', 'destination', 'daddr']) {
    const val = parsedUrl.searchParams.get(key);
    if (val) {
      const decoded = safeDecode(val);
      const coordMatch = COORDS_ONLY_RE.exec(decoded);
      if (coordMatch) {
        coordinates = {
          lat: Number.parseFloat(coordMatch[1]),
          lng: Number.parseFloat(coordMatch[2]),
        };
      } else if (decoded) {
        return {
          isGoogleMapsUrl: true,
          isShortUrl: false,
          sourceUrl: rawUrl,
          extractedQuery: decoded,
          coordinates,
        };
      }
    }
  }

  // 2. Check /maps/place/<segment> or /maps/search/<segment>
  const placeMatch = /\/maps\/(?:place|search)\/([^/]+)/i.exec(parsedUrl.pathname);
  if (placeMatch?.[1]) {
    const decoded = safeDecode(placeMatch[1]);
    const coordMatch = COORDS_ONLY_RE.exec(decoded);
    if (coordMatch) {
      coordinates = {
        lat: Number.parseFloat(coordMatch[1]),
        lng: Number.parseFloat(coordMatch[2]),
      };
    } else if (decoded && !decoded.startsWith('@') && !decoded.startsWith('data=')) {
      return {
        isGoogleMapsUrl: true,
        isShortUrl: false,
        sourceUrl: rawUrl,
        extractedQuery: decoded,
        coordinates,
      };
    }
  }

  // 3. Check /maps/dir/<origin>/<destination>
  const dirMatch = /\/maps\/dir\/(.+)$/i.exec(parsedUrl.pathname);
  if (dirMatch?.[1]) {
    const segments = dirMatch[1]
      .split('/')
      .map((s) => safeDecode(s))
      .filter((s) => s && !s.startsWith('@') && !s.startsWith('data='));
    const destination = segments[segments.length - 1];
    if (destination && !COORDS_ONLY_RE.test(destination)) {
      return {
        isGoogleMapsUrl: true,
        isShortUrl: false,
        sourceUrl: rawUrl,
        extractedQuery: destination,
        coordinates,
      };
    }
  }

  return {
    isGoogleMapsUrl: true,
    isShortUrl: false,
    sourceUrl: rawUrl,
    extractedQuery: '',
    coordinates,
  };
}

/**
 * Expand a short Google Maps URL (maps.app.goo.gl / goo.gl/maps) by following redirects.
 * Intended for Node.js CLI usage where CORS does not restrict redirect inspection.
 */
export async function expandGoogleMapsShortUrl(
  shortUrl: string,
  fetchFn: typeof globalThis.fetch = globalThis.fetch,
): Promise<string> {
  if (!isShortGoogleMapsUrl(shortUrl)) return shortUrl;
  const res = await fetchFn(shortUrl, {
    method: 'HEAD',
    redirect: 'follow',
  });
  return res.url || shortUrl;
}
