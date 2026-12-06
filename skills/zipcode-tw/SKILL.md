---
name: zipcode-tw
description: Resolve Taiwan 3+3 (6-digit) and 3-digit postal codes (郵遞區號), standardize Chinese addresses, translate Chinese Taiwan addresses into Chunghwa Post English format, and reverse-lookup English Taiwan addresses or postal codes into Chinese addresses offline. Use when the user needs a Taiwan postal code, English address translation for shipping/forms, or Chinese address recovery from an English Taiwan address.
---

# zipcode-tw Skill

Offline Taiwan 3+3 postal code (`郵遞區號`) and bidirectional Chinese ↔ English address lookup powered by `tw-address-tools`.

## Quick Invocation

### 1. Local Node.js CLI

```bash
# Chinese address -> 6-digit ZIP + standardized Chinese + English address
./bin/zipcode-tw 臺北市信義區市府路1號
./bin/zipcode-tw 松江路100號 --markdown
./bin/zipcode-tw 基隆愛三路郵局第5號信箱 --json

# English address -> reverse-lookup Chinese address + verified 6-digit ZIP
./bin/zipcode-tw "No. 1, Shifu Rd., Xinyi Dist., Taipei City" --markdown

# Pure 3-digit or 6-digit ZIP -> district in Chinese & English
./bin/zipcode-tw 110 --json

# Extract a single field
./bin/zipcode-tw 臺北市大安區忠孝東路四段100號 --zip
./bin/zipcode-tw 臺北市大安區忠孝東路四段100號 --en --no-country
./bin/zipcode-tw 臺北市信義區市府路1號 --maps

# Paste a Google Maps URL (full URL or maps.app.goo.gl short link)
./bin/zipcode-tw "https://www.google.com/maps/place/臺北市信義區市府路1號/@25.0375,121.5637,17z" --json
./bin/zipcode-tw "https://maps.app.goo.gl/..." --markdown
```

If `dist/cli.mjs` has not been built yet:

```bash
npm run copy:data && npm run build:cli
```

### 2. Docker Wrapper (No local Node.js required)

```bash
./docker-wrapper 臺北市信義區市府路1號 --markdown
./docker-wrapper "No. 1, Shifu Rd., Xinyi Dist., Taipei City" --json
```

### 3. Programmatic TypeScript / JavaScript API

```ts
import { getNodeEngine } from './src/core/node.ts';

const engine = getNodeEngine();
const res = engine.resolve('臺北市信義區市府路1號');
console.log(res.zipcode6);       // '110204'
console.log(res.chineseAddress); // '臺北市信義區市府路1號'
console.log(res.englishAddress); // 'No. 1, Shifu Rd., Xinyi Dist., Taipei City 110204, Taiwan (R.O.C.)'
```

## Output Schema (`--json`)

- `detectedInputLang`: `'zh' | 'en' | 'zip'`
- `zipcode`: raw matched ZIP (6-digit, 3-digit, or prefix)
- `zipcode3`: 3-digit district ZIP
- `zipcode6`: 6-digit 3+3 ZIP when exact
- `resolution`: `'six-digit' | 'three-digit' | 'prefix' | 'none'`
- `source`: `'precise' | 'gradual' | 'mailbox' | 'zip-table' | 'none'`
- `chineseAddress` / `chineseAddressWithZip`
- `englishAddress` / `englishAddressNoCountry`
- `englishComplete`: boolean
- `zhParts` & `enParts`: structured address components
