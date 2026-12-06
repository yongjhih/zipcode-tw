import { describe, expect, it } from 'vitest';
import { getNodeEngine } from './node.ts';
import { detectInputLanguage } from './engine.ts';
import { decodePackedTsv } from './tsv.ts';
import { normalizeEnKey } from './reverseIndex.ts';

const engine = getNodeEngine();

describe('detectInputLanguage', () => {
  it('detects Chinese, English, and pure ZIP inputs', () => {
    expect(detectInputLanguage('臺北市信義區市府路1號')).toBe('zh');
    expect(detectInputLanguage('No. 1, Shifu Rd., Xinyi Dist., Taipei City')).toBe('en');
    expect(detectInputLanguage('110204')).toBe('zip');
    expect(detectInputLanguage('110')).toBe('zip');
  });
});

describe('decodePackedTsv & normalizeEnKey', () => {
  it('decodes front-coded TSV rows', () => {
    const tsv = '0\t臺北市\tTaipei City\n3\t信義區\tXinyi Dist., Taipei City\n3\t大安區\tDa’an Dist., Taipei City\n';
    expect(decodePackedTsv(tsv)).toEqual([
      ['臺北市', 'Taipei City'],
      ['臺北市信義區', 'Xinyi Dist., Taipei City'],
      ['臺北市大安區', 'Da’an Dist., Taipei City'],
    ]);
  });

  it('normalizes English street/district abbreviations consistently', () => {
    expect(normalizeEnKey('Sec. 4, Zhongxiao E. Rd.')).toBe('sec 4 zhongxiao e rd');
    expect(normalizeEnKey('Section 4, Zhongxiao East Road')).toBe('sec 4 zhongxiao e rd');
    expect(normalizeEnKey('Da’an Dist., Taipei City')).toBe('daan dist taipei city');
  });
});

describe('ZipcodeEngine — Chinese address lookup & translation', () => {
  it('resolves a full Taipei address to 3+3 (6-digit) ZIP and English', () => {
    const res = engine.resolve('臺北市信義區市府路1號');
    expect(res.detectedInputLang).toBe('zh');
    expect(res.zipcode).toBe('110204');
    expect(res.zipcode3).toBe('110');
    expect(res.zipcode6).toBe('110204');
    expect(res.resolution).toBe('six-digit');
    expect(res.englishComplete).toBe(true);
    expect(res.englishAddress).toContain('Shifu Rd.');
    expect(res.englishAddress).toContain('Xinyi Dist.');
    expect(res.englishAddress).toContain('Taipei City 110204');
    expect(res.englishAddress).toContain('Taiwan (R.O.C.)');
    expect(res.englishAddressNoCountry).not.toContain('Taiwan');
  });

  it('normalizes 台 to 臺 and enriches omitted city/district when road is unique', () => {
    const res = engine.resolve('松江路100號');
    expect(res.zipcode6).toBe('104091');
    expect(res.resolution).toBe('six-digit');
    expect(res.chineseAddress).toBe('臺北市中山區松江路100號');
    expect(res.englishComplete).toBe(true);
    expect(res.englishAddress).toContain('Songjiang Rd.');
    expect(res.englishAddress).toContain('Zhongshan Dist.');
  });

  it('handles progressive typing: city prefix -> district 3-digit -> road 6-digit', () => {
    const cityOnly = engine.resolve('台北市');
    expect(cityOnly.resolution).toBe('prefix');
    expect(cityOnly.zipcode).toBe('1');
    expect(cityOnly.zipcode3).toBe('');

    const distOnly = engine.resolve('台北市大安區');
    expect(distOnly.resolution).toBe('three-digit');
    expect(distOnly.zipcode).toBe('106');
    expect(distOnly.zipcode3).toBe('106');
    expect(distOnly.zipcode6).toBe('');
    expect(distOnly.englishAddress).toContain('Da’an Dist., Taipei City 106');

    const fullAddr = engine.resolve('台北市大安區忠孝東路四段100號5樓之2');
    expect(fullAddr.resolution).toBe('six-digit');
    expect(fullAddr.zipcode6.length).toBe(6);
    expect(fullAddr.englishAddress).toContain('5F.-2');
    expect(fullAddr.englishAddress).toContain('Sec. 4');
  });

  it('strips leading old zipcode or 台灣 prefix', () => {
    const res = engine.resolve('110 台灣台北市信義區市府路1號');
    expect(res.inputZipcodeHint).toBe('110');
    expect(res.zipcode6).toBe('110204');
    expect(res.chineseAddress).toBe('臺北市信義區市府路1號');
  });

  it('resolves P.O. Box (郵政信箱) addresses', () => {
    const res = engine.resolve('基隆愛三路郵局第5號信箱');
    expect(res.source).toBe('mailbox');
    expect(res.zipcode6).toBe('200900');
    expect(res.resolution).toBe('six-digit');
    expect(res.englishAddress).toContain('P.O. Box 5');
  });

  it('handles empty input gracefully', () => {
    const res = engine.resolve('   ');
    expect(res.zipcode).toBe('');
    expect(res.resolution).toBe('none');
    expect(res.chineseAddress).toBe('');
    expect(res.englishAddress).toBe('');
  });
});

describe('ZipcodeEngine — Pure ZIP lookup', () => {
  it('resolves 3-digit ZIP code to Chinese and English district', () => {
    const res = engine.resolve('110');
    expect(res.detectedInputLang).toBe('zip');
    expect(res.zipcode3).toBe('110');
    expect(res.resolution).toBe('three-digit');
    expect(res.chineseAddress).toBe('臺北市信義區');
    expect(res.englishAddress).toContain('Xinyi Dist., Taipei City 110');
  });

  it('resolves 6-digit ZIP code prefix to district', () => {
    const res = engine.resolve('407201');
    expect(res.detectedInputLang).toBe('zip');
    expect(res.zipcode3).toBe('407');
    expect(res.zipcode6).toBe('407201');
    expect(res.chineseAddress).toBe('臺中市西屯區');
  });
});

describe('ZipcodeEngine — Reverse English address lookup', () => {
  it('reverses Chunghwa Post English address to Chinese and verifies 6-digit ZIP', () => {
    const res = engine.resolve('No. 1, Shifu Rd., Xinyi Dist., Taipei City, Taiwan (R.O.C.)');
    expect(res.detectedInputLang).toBe('en');
    expect(res.chineseAddress).toBe('臺北市信義區市府路1號');
    expect(res.zipcode6).toBe('110204');
    expect(res.resolution).toBe('six-digit');
    expect(res.englishComplete).toBe(true);
  });

  it('handles floor, room, section, lane, alley in English address', () => {
    const res = engine.resolve('Rm. 3, 5F-2, No. 100, Sec. 4, Zhongxiao E. Rd., Da\'an Dist., Taipei City');
    expect(res.detectedInputLang).toBe('en');
    expect(res.zhParts.city).toBe('臺北市');
    expect(res.zhParts.district).toBe('大安區');
    expect(res.zhParts.road).toBe('忠孝東路');
    expect(res.zhParts.section).toBe('4段');
    expect(res.zhParts.number).toBe('100號');
    expect(res.zhParts.floor).toBe('5樓之2');
    expect(res.zhParts.room).toBe('3室');
    expect(res.resolution).toBe('six-digit');
    expect(res.zipcode6.startsWith('106')).toBe(true);
  });

  it('reverses English district-only input to 3-digit ZIP and Chinese', () => {
    const res = engine.resolve('Xinyi Dist., Taipei City');
    expect(res.detectedInputLang).toBe('en');
    expect(res.chineseAddress).toBe('臺北市信義區');
    expect(res.zipcode3).toBe('110');
    expect(res.resolution).toBe('three-digit');
  });

  it('reverses English P.O. Box address', () => {
    const res = engine.resolve('P.O. Box 5, Keelung Ai 3rd Road, Keelung City');
    expect(res.detectedInputLang).toBe('en');
    expect(res.zipcode6).toBe('200900');
    expect(res.chineseAddress).toBe('基隆愛3路郵局第5號信箱');
  });
});
