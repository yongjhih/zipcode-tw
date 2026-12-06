import { describe, expect, it } from 'vitest';
import { getNodeEngine } from './node.ts';
import { lookupOfflineLandmark, reverseGeocodeOnline, searchOnlineLandmark } from './landmarks.ts';

const engine = getNodeEngine();

describe('Offline Taiwan & Japan landmarks', () => {
  it('resolves "101" to Taipei 101 with 6-digit ZIP and English', () => {
    const res = engine.resolve('101');
    expect(res.country).toBe('TW');
    expect(res.detectedInputLang).toBe('landmark');
    expect(res.landmarkName).toBe('台北101');
    expect(res.zipcode6.startsWith('110')).toBe(true);
    expect(res.chineseAddress).toBe('臺北市信義區信義路5段7號');
    expect(res.englishAddress).toContain('Xinyi Rd.');
    expect(res.englishAddress).toContain('Taipei City');
  });

  it('resolves "台北車站" and "北車" to Taipei Main Station', () => {
    const res = engine.resolve('台北車站');
    expect(res.country).toBe('TW');
    expect(res.detectedInputLang).toBe('landmark');
    expect(res.landmarkName).toBe('台北車站');
    expect(res.zipcode6.startsWith('100')).toBe(true);
    expect(res.chineseAddress).toBe('臺北市中正區北平西路3號');
    expect(res.englishAddress).toContain('Beiping W. Rd.');

    const resShort = engine.resolve('北車');
    expect(resShort.zipcode6).toBe(res.zipcode6);
  });

  it('resolves "東京車站" and "Tokyo Station" to Tokyo Station (100-0005)', () => {
    const res = engine.resolve('東京車站');
    expect(res.country).toBe('JP');
    expect(res.detectedInputLang).toBe('landmark');
    expect(res.landmarkName).toBe('東京駅（東京車站）');
    expect(res.zipcode).toBe('100-0005');
    expect(res.chineseAddressWithZip).toBe('〒100-0005 東京都千代田区丸の内1-9-1');
    expect(res.englishAddress).toContain('Chiyoda-ku, Tokyo 100-0005, Japan');

    const resEn = engine.resolve('Tokyo Station');
    expect(resEn.zipcode).toBe('100-0005');
  });

  it('resolves other popular TW/JP landmarks offline (晴空塔, USJ, 桃機)', () => {
    expect(engine.resolve('晴空塔').zipcode).toBe('131-0045');
    expect(engine.resolve('USJ').zipcode).toBe('554-0031');
    expect(engine.resolve('桃機').zipcode6.startsWith('337')).toBe(true);
    expect(lookupOfflineLandmark('not-a-landmark-xyz')).toBeNull();
  });
});

describe('Online Nominatim landmark fallback', () => {
  it('parses Nominatim JP landmark response and resolves through ZipcodeEngine', async () => {
    const mockFetch = (async () =>
      ({
        ok: true,
        json: async () => [
          {
            name: '明治神宮',
            lat: '35.6748',
            lon: '139.6996',
            address: {
              country_code: 'jp',
              state: '東京都',
              city: '渋谷区',
              administrative: '代々木神園町',
              house_number: '1',
              postcode: '151-8557',
            },
          },
        ],
      }) as unknown as Response) as typeof globalThis.fetch;

    const match = await searchOnlineLandmark('明治神宮', { fetch: mockFetch });
    expect(match).not.toBeNull();
    expect(match!.country).toBe('JP');
    expect(match!.address).toBe('東京都渋谷区代々木神園町1');

    const resolved = engine.resolve(match!.address);
    expect(resolved.country).toBe('JP');
    expect(resolved.zipcode).toBe('151-0052');
  });

  it('parses Nominatim TW landmark response', async () => {
    const mockFetch = (async () =>
      ({
        ok: true,
        json: async () => [
          {
            name: '臺北大巨蛋',
            lat: '25.0424',
            lon: '121.5600',
            address: {
              country_code: 'tw',
              city: '臺北市',
              suburb: '信義區',
              road: '忠孝東路四段',
              house_number: '515',
            },
          },
        ],
      }) as unknown as Response) as typeof globalThis.fetch;

    const match = await searchOnlineLandmark('台北大巨蛋', { fetch: mockFetch });
    expect(match).not.toBeNull();
    expect(match!.country).toBe('TW');
    expect(match!.address).toBe('臺北市信義區忠孝東路四段515號');

    const resolved = engine.resolve(match!.address);
    expect(resolved.zipcode6.startsWith('110')).toBe(true);
  });

  it('reverse-geocodes Google Maps POI coordinates (e.g. 國立臺灣大學醫學院附設醫院健康大樓)', async () => {
    const mockFetch = (async () =>
      ({
        ok: true,
        json: async () => ({
          name: '',
          lat: '25.0408582',
          lon: '121.5190439',
          address: {
            country_code: 'tw',
            city: '臺北市',
            suburb: '中正區',
            road: '中山南路',
            house_number: '7',
            postcode: '100225',
          },
        }),
      }) as unknown as Response) as typeof globalThis.fetch;

    const match = await reverseGeocodeOnline(25.0408, 121.5193, {
      fallbackName: '國立臺灣大學醫學院附設醫院健康大樓',
      fetch: mockFetch,
    });
    expect(match).not.toBeNull();
    expect(match!.name).toBe('國立臺灣大學醫學院附設醫院健康大樓');
    expect(match!.address).toBe('臺北市中正區中山南路7號');

    const resolved = engine.resolve(match!.address);
    expect(resolved.zipcode6).toBe('100225');
    expect(resolved.englishAddress).toContain('Zhongshan S. Rd.');
  });

  it('prefers localized Chinese/Japanese Nominatim name over English Google Maps URL fallback', async () => {
    const mockFetch = (async () =>
      ({
        ok: true,
        json: async () => ({
          name: '國立臺灣博物館鐵道部園區',
          lat: '25.0478',
          lon: '121.5112',
          address: {
            country_code: 'tw',
            city: '臺北市',
            suburb: '大同區',
            road: '延平北路一段',
            house_number: '2',
          },
        }),
      }) as unknown as Response) as typeof globalThis.fetch;

    const match = await reverseGeocodeOnline(25.0478, 121.5112, {
      fallbackName: 'National Taiwan Museum Railway Department Park',
      fetch: mockFetch,
    });
    expect(match).not.toBeNull();
    expect(match!.name).toBe('國立臺灣博物館鐵道部園區');
  });
});
