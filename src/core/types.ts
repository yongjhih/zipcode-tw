import type { TranslationParts } from 'tw-address-tools/translate';

export type InputLanguage = 'zh' | 'en' | 'zip' | 'gmaps';
export type LookupResolution = 'six-digit' | 'three-digit' | 'prefix' | 'none';
export type LookupSource = 'precise' | 'gradual' | 'mailbox' | 'zip-table' | 'none';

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
  input: string;
  detectedInputLang: InputLanguage;
  zipcode: string;
  zipcode3: string;
  zipcode6: string;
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
  fromGoogleMapsUrl?: boolean;
  googleMapsShortUrl?: string;
  googleMapsExtractedQuery?: string;
  googleMapsCoordinates?: { lat: number; lng: number };
}

export interface EngineData {
  gradualTsv: string;
  preciseTsv: string;
  mailboxTsv: string;
  roadTsv: string;
  districtTsv: string;
}

export interface ResolveOptions {
  country?: string | null;
}
