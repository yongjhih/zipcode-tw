import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsUrl,
  expandGoogleMapsShortUrl,
  expandGoogleMapsShortUrlInBrowser,
  isShortGoogleMapsUrl,
  parseGoogleMapsInput,
} from './googleMaps.ts';
import { getNodeEngine } from './node.ts';

const engine = getNodeEngine();

describe('googleMaps parser & builder', () => {
  it('builds a canonical Google Maps search URL', () => {
    expect(buildGoogleMapsUrl('110204 臺北市信義區市府路1號')).toBe(
      'https://www.google.com/maps/search/?api=1&query=110204%20%E8%87%BA%E5%8C%97%E5%B8%82%E4%BF%A1%E7%BE%A9%E5%8D%80%E5%B8%82%E5%BA%9C%E8%B7%AF1%E8%99%9F',
    );
    expect(buildGoogleMapsUrl('   ')).toBe('');
  });

  it('parses /maps/place/ Chinese URL and extracts coordinates', () => {
    const url =
      'https://www.google.com/maps/place/%E8%87%BA%E5%8C%97%E5%B8%82%E4%BF%A1%E7%BE%A9%E5%8D%80%E5%B8%82%E5%BA%9C%E8%B7%AF1%E8%99%9F/@25.0375,121.5637,17z/data=!3m1!4b1';
    const parsed = parseGoogleMapsInput(url);
    expect(parsed.isGoogleMapsUrl).toBe(true);
    expect(parsed.isShortUrl).toBe(false);
    expect(parsed.extractedQuery).toBe('臺北市信義區市府路1號');
    expect(parsed.coordinates).toEqual({ lat: 25.0375, lng: 121.5637 });
  });

  it('parses /maps/place/ English URL with plus signs', () => {
    const url =
      'https://www.google.com/maps/place/No.+1,+Shifu+Rd.,+Xinyi+Dist.,+Taipei+City/@25.0375,121.5637,17z';
    const parsed = parseGoogleMapsInput(url);
    expect(parsed.isGoogleMapsUrl).toBe(true);
    expect(parsed.extractedQuery).toBe('No. 1, Shifu Rd., Xinyi Dist., Taipei City');
  });

  it('parses /maps/search/?api=1&query= and maps.google.com/?q= URLs', () => {
    const s1 = parseGoogleMapsInput(
      'https://www.google.com/maps/search/?api=1&query=%E6%9D%BE%E6%B1%9F%E8%B7%AF100%E8%99%9F',
    );
    expect(s1.isGoogleMapsUrl).toBe(true);
    expect(s1.extractedQuery).toBe('松江路100號');

    const s2 = parseGoogleMapsInput('https://maps.google.com/?q=臺北市大安區忠孝東路四段100號');
    expect(s2.isGoogleMapsUrl).toBe(true);
    expect(s2.extractedQuery).toBe('臺北市大安區忠孝東路四段100號');
  });

  it('parses /maps/dir/ destination segment', () => {
    const parsed = parseGoogleMapsInput(
      'https://www.google.com/maps/dir/台北車站/臺北市信義區市府路1號/@25.04,121.54,14z',
    );
    expect(parsed.isGoogleMapsUrl).toBe(true);
    expect(parsed.extractedQuery).toBe('臺北市信義區市府路1號');
  });

  it('extracts address line from multi-line Google Maps mobile share snippet with short link', () => {
    const snippet = '臺北市政府\n110臺北市信義區市府路1號\nhttps://maps.app.goo.gl/abc123XYZ';
    const parsed = parseGoogleMapsInput(snippet);
    expect(parsed.isGoogleMapsUrl).toBe(true);
    expect(parsed.isShortUrl).toBe(false);
    expect(parsed.extractedQuery).toBe('110臺北市信義區市府路1號');
  });

  it('detects bare maps.app.goo.gl and goo.gl/maps short links', () => {
    expect(isShortGoogleMapsUrl('https://maps.app.goo.gl/abc123XYZ')).toBe(true);
    expect(isShortGoogleMapsUrl('https://goo.gl/maps/abc123XYZ')).toBe(true);
    expect(isShortGoogleMapsUrl('https://www.google.com/maps/place/foo')).toBe(false);

    const parsed = parseGoogleMapsInput('https://maps.app.goo.gl/abc123XYZ');
    expect(parsed.isGoogleMapsUrl).toBe(true);
    expect(parsed.isShortUrl).toBe(true);
    expect(parsed.extractedQuery).toBe('');
  });

  it('detects coordinates-only Google Maps URL', () => {
    const parsed = parseGoogleMapsInput('https://www.google.com/maps/@25.033964,121.564468,17z');
    expect(parsed.isGoogleMapsUrl).toBe(true);
    expect(parsed.extractedQuery).toBe('');
    expect(parsed.coordinates).toEqual({ lat: 25.033964, lng: 121.564468 });
  });

  it('expands short URL via fetch redirect', async () => {
    const mockFetch = (async () =>
      ({
        url: 'https://www.google.com/maps/place/%E8%87%BA%E5%8C%97%E5%B8%82%E4%BF%A1%E7%BE%A9%E5%8D%80%E5%B8%82%E5%BA%9C%E8%B7%AF1%E8%99%9F/@25.0375,121.5637,17z',
      }) as Response) as typeof globalThis.fetch;

    const expanded = await expandGoogleMapsShortUrl('https://maps.app.goo.gl/abc123', mockFetch);
    expect(expanded).toContain('/maps/place/');
  });
});

describe('ZipcodeEngine — Google Maps integration', () => {
  it('outputs googleMapsUrl for resolved Chinese address', () => {
    const res = engine.resolve('臺北市信義區市府路1號');
    expect(res.googleMapsUrl).toBe(buildGoogleMapsUrl('110204 臺北市信義區市府路1號'));
  });

  it('resolves pasted Chinese Google Maps URL to 6-digit ZIP, Chinese, and English', () => {
    const res = engine.resolve(
      'https://www.google.com/maps/place/%E8%87%BA%E5%8C%97%E5%B8%82%E4%BF%A1%E7%BE%A9%E5%8D%80%E5%B8%82%E5%BA%9C%E8%B7%AF1%E8%99%9F/@25.0375,121.5637,17z',
    );
    expect(res.detectedInputLang).toBe('gmaps');
    expect(res.fromGoogleMapsUrl).toBe(true);
    expect(res.googleMapsExtractedQuery).toBe('臺北市信義區市府路1號');
    expect(res.zipcode6).toBe('110204');
    expect(res.chineseAddress).toBe('臺北市信義區市府路1號');
    expect(res.englishAddress).toContain('Shifu Rd.');
    expect(res.googleMapsUrl).toContain('google.com/maps/search');
  });

  it('resolves pasted English Google Maps URL to 6-digit ZIP and Chinese', () => {
    const res = engine.resolve(
      'https://www.google.com/maps/place/No.+1,+Shifu+Rd.,+Xinyi+Dist.,+Taipei+City/@25.0375,121.5637,17z',
    );
    expect(res.detectedInputLang).toBe('gmaps');
    expect(res.zipcode6).toBe('110204');
    expect(res.chineseAddress).toBe('臺北市信義區市府路1號');
  });

  it('extracts canonical Chinese address from Google Maps !15s protobuf data (e.g. expanded maps.app.goo.gl)', () => {
    const expanded =
      'https://www.google.com/maps/place/Taipei+City+Hall,+No.+1%E8%99%9F,+City+Hall+Rd,+Xicun+Village,+Xinyi+District,+Taipei+City,+110204/@25.0376461,121.5642139,17z/data=!4m7!3m6!1s0x3442abb75c721995:0xd44afb95ba7fa42b!8m2!3d25.0367629!4d121.5636308!15sCiYxMTAyMDQg6Ie65YyX5biC5L-h576p5Y2A5biC5bqc6LevMeiZn5IBEWNvbXBvdW5kX2J1aWxkaW5n4AEA!16s%2Fg%2F1yg585nws';
    const res = engine.resolve(expanded);
    expect(res.detectedInputLang).toBe('gmaps');
    expect(res.zipcode6).toBe('110204');
    expect(res.chineseAddress).toBe('臺北市信義區市府路1號');
    expect(res.englishAddress).toContain('Shifu Rd.');
    expect(res.googleMapsEmbedUrl).toContain('output=embed');
  });

  it('unwraps consent.google.com/ml?continue= URLs returned by unshorten.me', async () => {
    const mockFetch = (async () =>
      ({
        ok: true,
        json: async () => ({
          success: true,
          resolved_url:
            'https://consent.google.com/ml?continue=https://www.google.com/maps/place/Taipei%2BCity%2BHall/@25.0376,121.5642,17z/data%3D!15sCiYxMTAyMDQg6Ie65YyX5biC5L-h576p5Y2A5biC5bqc6LevMeiZn5IBEWNvbXBvdW5kX2J1aWxkaW5n4AEA&gl=FI',
        }),
      }) as unknown as Response) as typeof globalThis.fetch;

    const expanded = await expandGoogleMapsShortUrlInBrowser(
      'https://maps.app.goo.gl/2ANakCFnaBJVgtu68',
      { fetch: mockFetch },
    );
    expect(expanded).toContain('google.com/maps/place/');
    const res = engine.resolve(expanded!);
    expect(res.zipcode6).toBe('110204');
    expect(res.chineseAddress).toBe('臺北市信義區市府路1號');
  });

  it('flags bare short Google Maps link cleanly for UI/CLI handling', () => {
    const res = engine.resolve('https://maps.app.goo.gl/abc123XYZ');
    expect(res.detectedInputLang).toBe('gmaps');
    expect(res.googleMapsShortUrl).toBe('https://maps.app.goo.gl/abc123XYZ');
    expect(res.resolution).toBe('none');
  });
});
