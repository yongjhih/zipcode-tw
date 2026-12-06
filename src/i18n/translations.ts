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
  copyAllTsv: string;
  loadingDict: string;
  loadError: string;
  retry: string;
  samplesHeading: string;
  modeZh: string;
  modeEn: string;
  modeZip: string;
  modeGmaps: string;
  openGoogleMaps: string;
  copyGoogleMaps: string;
  gmapsExtractedLabel: string;
  gmapsShortUrlNotice: string;
  gmapsOpenShortUrl: string;
  gmapsCoordsOnlyNotice: string;
  resSixDigit: string;
  resThreeDigit: string;
  resPrefix: string;
  resNone: string;
  sourcePrecise: string;
  sourceGradual: string;
  sourceMailbox: string;
  sourceZipTable: string;
  zipSectionTitle: string;
  zhSectionTitle: string;
  enSectionTitle: string;
  includeZipInZh: string;
  includeCountry: string;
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
}

export const TRANSLATIONS: Record<UiLang, Translations> = {
  'zh-TW': {
    title: '台灣 3+3 郵遞區號與中英地址查詢',
    subtitle: '貼上完整地址、隨打片段、郵政信箱、英文地址或 Google Maps 連結，100% 離線即時推測 6 碼郵遞區號並雙向轉換中英文。',
    tabSingle: '單筆即時查詢',
    tabBatch: '批次貼上',
    inputLabel: '輸入台灣中文地址、英文地址、郵遞區號或 Google Maps 連結',
    inputPlaceholder: '貼上地址或 Google Maps 連結，例如：臺北市信義區市府路1號、No. 1, Shifu Rd. 或 google.com/maps/place/...',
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
    copyAllTsv: '複製全部（TSV）',
    loadingDict: '正在載入離線郵遞區號與中英路名對照表…',
    loadError: '離線字典載入失敗，請確認靜態資源路徑或重試。',
    retry: '重新載入',
    samplesHeading: '快速範例',
    modeZh: '中文地址',
    modeEn: '英文反查中文',
    modeZip: '郵遞區號反查',
    modeGmaps: 'Google Maps 連結',
    openGoogleMaps: 'Google Maps',
    copyGoogleMaps: '複製地圖連結',
    gmapsExtractedLabel: '已從 Google Maps 連結解析',
    gmapsShortUrlNotice: '偵測到 Google Maps 短網址（因瀏覽器 CORS 限制無法在純前端自動展開，請先開啟連結後複製完整網址列貼上，或使用 CLI 自動展開）。',
    gmapsOpenShortUrl: '開啟短網址',
    gmapsCoordsOnlyNotice: '此 Google Maps 連結僅包含經緯度座標，未附帶文字地址。',
    resSixDigit: '3+3 六碼精確',
    resThreeDigit: '3 碼行政區',
    resPrefix: '前綴推測中',
    resNone: '尚未匹配',
    sourcePrecise: '門牌投遞規則',
    sourceGradual: '漸進地址索引',
    sourceMailbox: '郵政信箱表',
    sourceZipTable: '行政區代碼表',
    zipSectionTitle: '郵遞區號',
    zhSectionTitle: '標準中文地址',
    enSectionTitle: '中華郵政英文地址',
    includeZipInZh: '包含郵遞區號',
    includeCountry: '含 Taiwan (R.O.C.)',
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
  },
  en: {
    title: 'Taiwan 3+3 Postal Code & Bilingual Address',
    subtitle: 'Paste or type any Taiwan address, P.O. Box, English address, or Google Maps link to instantly resolve 6-digit ZIP codes and bilingual formats offline.',
    tabSingle: 'Instant Lookup',
    tabBatch: 'Batch Paste',
    inputLabel: 'Enter a Taiwan Chinese address, English address, ZIP code, or Google Maps link',
    inputPlaceholder: 'Paste an address or Google Maps link, e.g. 臺北市信義區市府路1號 or google.com/maps/place/...',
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
    copyAllTsv: 'Copy all (TSV)',
    loadingDict: 'Loading offline Chunghwa Post 3+3 & bilingual tables…',
    loadError: 'Failed to load offline postal tables. Check static assets and retry.',
    retry: 'Retry',
    samplesHeading: 'Quick examples',
    modeZh: 'Chinese address',
    modeEn: 'English → Chinese',
    modeZip: 'ZIP lookup',
    modeGmaps: 'Google Maps link',
    openGoogleMaps: 'Google Maps',
    copyGoogleMaps: 'Copy Maps link',
    gmapsExtractedLabel: 'Extracted from Google Maps link',
    gmapsShortUrlNotice: 'Short Google Maps link detected. Due to browser CORS restrictions, open the link and paste the full URL from your address bar, or use the CLI to expand it automatically.',
    gmapsOpenShortUrl: 'Open short link',
    gmapsCoordsOnlyNotice: 'This Google Maps link contains only coordinates without a text address.',
    resSixDigit: '6-digit (3+3) exact',
    resThreeDigit: '3-digit district',
    resPrefix: 'Prefix narrowing',
    resNone: 'No match yet',
    sourcePrecise: 'Door-number rules',
    sourceGradual: 'Gradual index',
    sourceMailbox: 'P.O. Box table',
    sourceZipTable: 'District ZIP table',
    zipSectionTitle: 'Postal Code',
    zhSectionTitle: 'Standardized Chinese Address',
    enSectionTitle: 'Chunghwa Post English Address',
    includeZipInZh: 'Include ZIP',
    includeCountry: 'Include Taiwan (R.O.C.)',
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
