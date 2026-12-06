import { describe, expect, it } from 'vitest';
import { getNodeEngine } from './node.ts';
import { formatJpZip, looksLikeJapanInput } from './japan.ts';

const engine = getNodeEngine();

describe('Japan address detection & formatting', () => {
  it('detects Japanese addresses and postal codes without false positives on Taiwan', () => {
    expect(looksLikeJapanInput('〒100-0001')).toBe(true);
    expect(looksLikeJapanInput('150-0001')).toBe(true);
    expect(looksLikeJapanInput('1000001')).toBe(true);
    expect(looksLikeJapanInput('東京都渋谷区神宮前1-2-3')).toBe(true);
    expect(looksLikeJapanInput('東京都澀谷區神宮前1-2-3')).toBe(true);
    expect(looksLikeJapanInput('1-2-3 Jingumae, Shibuya-ku, Tokyo, Japan')).toBe(true);

    // Taiwan inputs must remain TW
    expect(looksLikeJapanInput('臺北市信義區市府路1號')).toBe(false);
    expect(looksLikeJapanInput('110204')).toBe(false);
    expect(looksLikeJapanInput('110')).toBe(false);
    expect(looksLikeJapanInput('No. 1, Shifu Rd., Xinyi Dist., Taipei City')).toBe(false);
  });

  it('formats 7-digit Japan postal code as NNN-NNNN', () => {
    expect(formatJpZip('1000001')).toBe('100-0001');
  });
});

describe('ZipcodeEngine — Japan postal code & address resolution', () => {
  it('resolves 7-digit Japan ZIP code (with or without 〒 / hyphen)', () => {
    const res = engine.resolve('〒100-0001');
    expect(res.country).toBe('JP');
    expect(res.detectedInputLang).toBe('zip');
    expect(res.zipcode).toBe('100-0001');
    expect(res.zipcode7).toBe('1000001');
    expect(res.resolution).toBe('seven-digit');
    expect(res.chineseAddress).toBe('東京都千代田区千代田');
    expect(res.chineseAddressWithZip).toBe('〒100-0001 東京都千代田区千代田');
    expect(res.englishAddress).toBe('Chiyoda, Chiyoda-ku, Tokyo 100-0001, Japan');
    expect(res.englishAddressNoCountry).toBe('Chiyoda, Chiyoda-ku, Tokyo 100-0001');
    expect(res.googleMapsUrl).toContain('google.com/maps/search');

    const resPlain = engine.resolve('5300001');
    expect(resPlain.country).toBe('JP');
    expect(resPlain.zipcode).toBe('530-0001');
    expect(resPlain.chineseAddress).toBe('大阪府大阪市北区梅田');
    expect(resPlain.englishAddress).toContain('Umeda');
    expect(resPlain.englishAddress).toContain('Osaka');
  });

  it('resolves full Japanese address to 7-digit ZIP and English', () => {
    const res = engine.resolve('東京都渋谷区神宮前1-2-3');
    expect(res.country).toBe('JP');
    expect(res.detectedInputLang).toBe('ja');
    expect(res.zipcode).toBe('150-0001');
    expect(res.resolution).toBe('seven-digit');
    expect(res.chineseAddressWithZip).toBe('〒150-0001 東京都渋谷区神宮前1-2-3');
    expect(res.englishAddress).toBe('1-2-3 Jingumae, Shibuya-ku, Tokyo 150-0001, Japan');
  });

  it('normalizes Traditional Chinese Kanji variants and fills omitted prefecture', () => {
    const trad = engine.resolve('東京都澀谷區神宮前1-2-3');
    expect(trad.country).toBe('JP');
    expect(trad.zipcode).toBe('150-0001');
    expect(trad.chineseAddress).toBe('東京都渋谷区神宮前1-2-3');

    const noPref = engine.resolve('渋谷区神宮前1-2-3');
    expect(noPref.country).toBe('JP');
    expect(noPref.zipcode).toBe('150-0001');
    expect(noPref.chineseAddress).toBe('東京都渋谷区神宮前1-2-3');
  });

  it('converts chome/banchi/go in English output', () => {
    const res = engine.resolve('東京都新宿区新宿3丁目14番1号');
    expect(res.country).toBe('JP');
    expect(res.zipcode).toBe('160-0022');
    expect(res.englishAddress).toBe('3-14-1 Shinjuku, Shinjuku-ku, Tokyo 160-0022, Japan');
  });

  it('reverses English Japanese address to Kanji and 7-digit ZIP', () => {
    const res = engine.resolve('1-2-3 Jingumae, Shibuya-ku, Tokyo, Japan');
    expect(res.country).toBe('JP');
    expect(res.detectedInputLang).toBe('en');
    expect(res.zipcode).toBe('150-0001');
    expect(res.chineseAddress).toBe('東京都渋谷区神宮前1-2-3');
    expect(res.englishAddress).toBe('1-2-3 Jingumae, Shibuya-ku, Tokyo 150-0001, Japan');
  });

  it('resolves Japanese address inside a Google Maps URL', () => {
    const res = engine.resolve(
      'https://www.google.com/maps/place/%E6%9D%B1%E4%BA%AC%E9%83%BD%E6%B8%8B%E8%B0%B7%E5%8C%BA%E7%A5%9E%E5%AE%AE%E5%89%8D1-2-3/@35.67,139.70,17z',
    );
    expect(res.country).toBe('JP');
    expect(res.detectedInputLang).toBe('gmaps');
    expect(res.fromGoogleMapsUrl).toBe(true);
    expect(res.zipcode).toBe('150-0001');
    expect(res.chineseAddress).toBe('東京都渋谷区神宮前1-2-3');
    expect(res.englishAddress).toBe('1-2-3 Jingumae, Shibuya-ku, Tokyo 150-0001, Japan');
  });
});
