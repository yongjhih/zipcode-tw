import type { TranslationParts } from 'tw-address-tools/translate';

export type CountryCode = 'TW' | 'JP';
export type InputLanguage = 'zh' | 'ja' | 'en' | 'zip' | 'gmaps' | 'landmark';
export type LookupResolution = 'seven-digit' | 'six-digit' | 'three-digit' | 'prefix' | 'none';
export type LookupSource = 'precise' | 'gradual' | 'mailbox' | 'zip-table' | 'jp-postal' | 'none';

export interface ChineseAddressParts {
  city?: string;
  district?: string;
  village?: string;
  neighborhood?: string;
  road?: string;
  section?: string;
  lane?: string;
  alley?: string;
  subAlley?: string;
  number?: string;
  floor?: string;
  room?: string;
  poBox?: string;
  postOffice?: string;
}

export interface AddressLookupOutput {
  country: CountryCode;
  input: string;
  detectedInputLang: InputLanguage;
  zipcode: string;
  zipcode3: string;
  zipcode6: string;
  zipcode7?: string;
  resolution: LookupResolution;
  source: LookupSource;
  chineseAddress: string;
  chineseAddressWithZip: string;
  englishAddress: string;
  englishAddressNoCountry: string;
  englishComplete: boolean;
  untranslated: string[];
  zhParts: ChineseAddressParts;
  enParts: TranslationParts;
  reverseCandidates?: string[];
  inputZipcodeHint?: string;
  googleMapsUrl: string;
  googleMapsEmbedUrl: string;
  fromGoogleMapsUrl?: boolean;
  googleMapsShortUrl?: string;
  googleMapsExtractedQuery?: string;
  googleMapsCoordinates?: { lat: number; lng: number };
  landmarkName?: string;
}

export interface EngineData {
  gradualTsv: string;
  preciseTsv: string;
  mailboxTsv: string;
  roadTsv: string;
  districtTsv: string;
  jpPostalTsv?: string;
}

export interface ResolveOptions {
  country?: string | null;
}
