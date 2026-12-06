export type UiLang = 'zh-TW' | 'en';

export interface Translations {
  title: string;
  subtitle: string;
  tabSingle: string;
  tabBatch: string;
  inputLabel: string;
  inputPlaceholder: string;
  batchLabel: string;
  batchPlaceholder: string;
  paste: string;
  clear: string;
  copy: string;
  copied: string;
  copyShareLink: string;
  linkCopied: string;
  copyZip6: string;
  copyZip3: string;
  copyZip7: string;
  copyZip7Plain: string;
  copyAllTsv: string;
  loadingDict: string;
  loadError: string;
  retry: string;
  samplesHeading: string;
  modeZh: string;
  modeJa: string;
  modeEn: string;
  modeZip: string;
  modeGmaps: string;
  modeLandmark: string;
  landmarkLabel: string;
  searchingLandmark: string;
  openGoogleMaps: string;
  copyGoogleMaps: string;
  mapSectionTitle: string;
  showMap: string;
  hideMap: string;
  copyMapEmbed: string;
  gmapsExtractedLabel: string;
  gmapsExpandingNotice: string;
  gmapsShortUrlNotice: string;
  gmapsOpenShortUrl: string;
  gmapsCoordsOnlyNotice: string;
  resSevenDigit: string;
  resSixDigit: string;
  resThreeDigit: string;
  resPrefix: string;
  resNone: string;
  sourcePrecise: string;
  sourceGradual: string;
  sourceMailbox: string;
  sourceZipTable: string;
  sourceJpPostal: string;
  zipSectionTitle: string;
  zhSectionTitle: string;
  jaSectionTitle: string;
  enSectionTitle: string;
  enSectionTitleJp: string;
  includeZipInZh: string;
  includeCountry: string;
  includeCountryJp: string;
  emptyPromptTitle: string;
  emptyPromptBody: string;
  noMatchHint: string;
  untranslatedNotice: string;
  candidateRoads: string;
  batchColInput: string;
  batchColZip: string;
  batchColZh: string;
  batchColEn: string;
  batchCount: (n: number) => string;
  devSummary: string;
  devCliLabel: string;
  devDockerLabel: string;
  devMcpLabel: string;
  devLinksLabel: string;
  linkMcpPage: string;
  linkCovpages: string;
  linkSkill: string;
  linkRepo: string;
  themeToLight: string;
  themeToDark: string;
  partLabels: Record<string, string>;
  jpPartLabels: Record<string, string>;
}

export const TRANSLATIONS: Record<UiLang, Translations> = {
  'zh-TW': {
    title: '台灣 3+3 · 日本 7 碼郵遞區號與地址查詢',
    subtitle: '貼上台灣或日本地址、郵遞區號、英文地址或 Google Maps 連結，100% 離線即時推測郵遞區號並雙向轉換中／日／英文。',
    tabSingle: '單筆即時查詢',
    tabBatch: '批次貼上',
    inputLabel: '輸入台灣或日本地址、英文地址、郵遞區號或 Google Maps 連結',
    inputPlaceholder: '貼上台日地址或 Google Maps 連結，例如：臺北市信義區市府路1號、東京都渋谷区神宮前1-2-3 或 100-0001',
    batchLabel: '每行貼上一筆地址（支援中英文與郵政信箱混排）',
    batchPlaceholder: '臺北市信義區市府路1號\n松江路100號\nNo. 1, Shifu Rd., Xinyi Dist., Taipei City',
    paste: '貼上',
    clear: '清除',
    copy: '複製',
    copied: '已複製',
    copyShareLink: '分享連結',
    linkCopied: '已複製連結',
    copyZip6: '複製 6 碼',
    copyZip3: '複製 3 碼',
    copyZip7: '複製 7 碼',
    copyZip7Plain: '不含連字號',
    copyAllTsv: '複製全部（TSV）',
    loadingDict: '正在載入離線台日郵遞區號與地址對照表…',
    loadError: '離線字典載入失敗，請確認靜態資源路徑或重試。',
    retry: '重新載入',
    samplesHeading: '快速範例',
    modeZh: '台灣中文地址',
    modeJa: '日本地址',
    modeEn: '英文反查',
    modeZip: '郵遞區號反查',
    modeGmaps: 'Google Maps 連結',
    modeLandmark: '地標查詢',
    landmarkLabel: '地標對應地址',
    searchingLandmark: '正在搜尋台日地標地址…',
    openGoogleMaps: 'Google Maps',
    copyGoogleMaps: '複製地圖連結',
    mapSectionTitle: '地圖預覽',
    showMap: '顯示地圖',
    hideMap: '隱藏地圖',
    copyMapEmbed: '複製嵌入碼',
    gmapsExtractedLabel: '已從 Google Maps 連結解析',
    gmapsExpandingNotice: '正在自動展開 Google Maps 短網址…',
    gmapsShortUrlNotice: '無法自動展開此 Google Maps 短網址（可能離線或達到短網址解析限流），請點開連結後複製完整網址列貼上，或使用 CLI 自動展開。',
    gmapsOpenShortUrl: '開啟短網址',
    gmapsCoordsOnlyNotice: '此 Google Maps 連結僅包含經緯度座標，未附帶文字地址。',
    resSevenDigit: '日本 7 碼精確',
    resSixDigit: '台灣 3+3 六碼精確',
    resThreeDigit: '台灣 3 碼行政區',
    resPrefix: '前綴推測中',
    resNone: '尚未匹配',
    sourcePrecise: '中華郵政門牌規則',
    sourceGradual: '中華郵政漸進索引',
    sourceMailbox: '中華郵政信箱表',
    sourceZipTable: '台灣行政區代碼表',
    sourceJpPostal: '日本郵便對照表',
    zipSectionTitle: '郵遞區號',
    zhSectionTitle: '標準中文地址',
    jaSectionTitle: '標準日文地址',
    enSectionTitle: '中華郵政英文地址',
    enSectionTitleJp: '日本英文地址',
    includeZipInZh: '包含郵遞區號',
    includeCountry: '含 Taiwan (R.O.C.)',
    includeCountryJp: '含 Japan',
    emptyPromptTitle: '直接貼上或開始輸入地址',
    emptyPromptBody: '支援「台／臺」、全半形、中文數字、省略縣市、郵政信箱，以及貼上英文地址反查中文與郵遞區號。',
    noMatchHint: '尚未辨識到有效的台灣行政區或路名，請繼續輸入更完整的縣市、區域或路名。',
    untranslatedNotice: '以下名稱無中華郵政官方英譯，保留原文：',
    candidateRoads: '同名路名候選',
    batchColInput: '輸入',
    batchColZip: '郵遞區號',
    batchColZh: '標準中文地址',
    batchColEn: '英文地址',
    batchCount: (n) => `共 ${n} 筆`,
    devSummary: '開發者工具：CLI · Docker · Agent Skill · MCP Pages · Coverage',
    devCliLabel: 'Node.js CLI',
    devDockerLabel: 'Docker Wrapper（免裝 Node）',
    devMcpLabel: 'MCP Pages（ai-proxy）',
    devLinksLabel: '專案資源',
    linkMcpPage: 'MCP Page 端點',
    linkCovpages: '測試覆蓋率報告 (Covpages)',
    linkSkill: 'Agent Skill',
    linkRepo: 'GitHub 專案',
    themeToLight: '切換為亮色模式',
    themeToDark: '切換為暗色模式',
    partLabels: {
      city: '縣市',
      district: '行政區',
      road: '路街',
      section: '段',
      lane: '巷',
      alley: '弄',
      subAlley: '衖',
      number: '號',
      floor: '樓',
      room: '室',
      postOffice: '郵局',
      poBox: '信箱',
    },
    jpPartLabels: {
      city: '都道府県',
      district: '市区町村',
      road: '町域',
      number: '番地',
    },
  },
  en: {
    title: 'Taiwan 3+3 · Japan 7-Digit Postal Code & Address',
    subtitle: 'Paste or type any Taiwan or Japan address, postal code, English address, or Google Maps link to resolve ZIP codes and bilingual formats offline.',
    tabSingle: 'Instant Lookup',
    tabBatch: 'Batch Paste',
    inputLabel: 'Enter a Taiwan or Japan address, English address, ZIP code, or Google Maps link',
    inputPlaceholder: 'Paste a TW/JP address or Google Maps link, e.g. 臺北市信義區市府路1號, 東京都渋谷区神宮前1-2-3, or 100-0001',
    batchLabel: 'Paste one address per line (Chinese, English, and P.O. Boxes supported)',
    batchPlaceholder: '臺北市信義區市府路1號\n松江路100號\nNo. 1, Shifu Rd., Xinyi Dist., Taipei City',
    paste: 'Paste',
    clear: 'Clear',
    copy: 'Copy',
    copied: 'Copied',
    copyShareLink: 'Share link',
    linkCopied: 'Link copied',
    copyZip6: 'Copy 6-digit',
    copyZip3: 'Copy 3-digit',
    copyZip7: 'Copy 7-digit',
    copyZip7Plain: 'No hyphen',
    copyAllTsv: 'Copy all (TSV)',
    loadingDict: 'Loading offline Taiwan & Japan postal tables…',
    loadError: 'Failed to load offline postal tables. Check static assets and retry.',
    retry: 'Retry',
    samplesHeading: 'Quick examples',
    modeZh: 'Taiwan Chinese',
    modeJa: 'Japan address',
    modeEn: 'English reverse',
    modeZip: 'ZIP lookup',
    modeGmaps: 'Google Maps link',
    modeLandmark: 'Landmark',
    landmarkLabel: 'Landmark',
    searchingLandmark: 'Searching Taiwan/Japan landmark…',
    openGoogleMaps: 'Google Maps',
    copyGoogleMaps: 'Copy Maps link',
    mapSectionTitle: 'Map Preview',
    showMap: 'Show map',
    hideMap: 'Hide map',
    copyMapEmbed: 'Copy iframe',
    gmapsExtractedLabel: 'Extracted from Google Maps link',
    gmapsExpandingNotice: 'Expanding Google Maps short link…',
    gmapsShortUrlNotice: 'Could not auto-expand this short Google Maps link (offline or rate-limited). Open the link and paste the full URL from your address bar, or use the CLI.',
    gmapsOpenShortUrl: 'Open short link',
    gmapsCoordsOnlyNotice: 'This Google Maps link contains only coordinates without a text address.',
    resSevenDigit: 'Japan 7-digit exact',
    resSixDigit: 'Taiwan 6-digit (3+3)',
    resThreeDigit: 'Taiwan 3-digit district',
    resPrefix: 'Prefix narrowing',
    resNone: 'No match yet',
    sourcePrecise: 'Chunghwa Post rules',
    sourceGradual: 'Gradual index',
    sourceMailbox: 'P.O. Box table',
    sourceZipTable: 'TW district table',
    sourceJpPostal: 'Japan Post table',
    zipSectionTitle: 'Postal Code',
    zhSectionTitle: 'Standardized Chinese Address',
    jaSectionTitle: 'Standardized Japanese Address',
    enSectionTitle: 'Chunghwa Post English Address',
    enSectionTitleJp: 'Japan English Address',
    includeZipInZh: 'Include ZIP',
    includeCountry: 'Include Taiwan (R.O.C.)',
    includeCountryJp: 'Include Japan',
    emptyPromptTitle: 'Paste or start typing an address',
    emptyPromptBody: 'Handles 台/臺 normalization, omitted city/district, Chinese numerals, P.O. Boxes, and reverse lookup from English Taiwan addresses.',
    noMatchHint: 'No valid Taiwan district or road recognized yet. Keep typing city, district, or street name.',
    untranslatedNotice: 'No official Chunghwa Post translation for:',
    candidateRoads: 'Matching Chinese road candidates',
    batchColInput: 'Input',
    batchColZip: 'ZIP',
    batchColZh: 'Chinese Address',
    batchColEn: 'English Address',
    batchCount: (n) => `${n} items`,
    devSummary: 'Developer Tools: CLI · Docker · Agent Skill · MCP Pages · Coverage',
    devCliLabel: 'Node.js CLI',
    devDockerLabel: 'Docker Wrapper (No Node required)',
    devMcpLabel: 'MCP Pages (ai-proxy)',
    devLinksLabel: 'Project links',
    linkMcpPage: 'MCP Page endpoint',
    linkCovpages: 'Coverage Report (Covpages)',
    linkSkill: 'Agent Skill',
    linkRepo: 'GitHub Repository',
    themeToLight: 'Switch to light mode',
    themeToDark: 'Switch to dark mode',
    partLabels: {
      city: 'City',
      district: 'District',
      road: 'Road',
      section: 'Sec.',
      lane: 'Ln.',
      alley: 'Aly.',
      subAlley: 'Sub-aly.',
      number: 'No.',
      floor: 'Fl.',
      room: 'Rm.',
      postOffice: 'Post Office',
      poBox: 'P.O. Box',
    },
    jpPartLabels: {
      city: 'Prefecture',
      district: 'City / Ward',
      road: 'Town',
      number: 'Block / No.',
    },
  },
};

export function detectInitialLang(): UiLang {
  const params = new URLSearchParams(window.location.search);
  const qLang = params.get('lang');
  if (qLang === 'en') return 'en';
  if (qLang === 'zh' || qLang === 'zh-TW') return 'zh-TW';
  try {
    const saved = localStorage.getItem('zipcode-tw:lang');
    if (saved === 'en' || saved === 'zh-TW') return saved;
  } catch {
    // ignore storage failures
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh-TW' : 'en';
}
