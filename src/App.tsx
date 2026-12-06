import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildGoogleMapsEmbedUrl,
  expandGoogleMapsShortUrlInBrowser,
  loadBrowserEngine,
  parseGoogleMapsInput,
  reverseGeocodeOnline,
  searchOnlineLandmark,
  type AddressLookupOutput,
  type OnlineLandmarkMatch,
  type ZipcodeEngine,
} from './core/index.ts';
import { detectInitialLang, TRANSLATIONS, type UiLang } from './i18n/translations.ts';
import { CopyButton } from './components/CopyButton.tsx';
import {
  ChevronIcon,
  ClearIcon,
  LinkIcon,
  MapPinIcon,
  MoonIcon,
  PasteIcon,
  PostalMarkIcon,
  SunIcon,
} from './components/Icons.tsx';

type Theme = 'light' | 'dark';
type TabMode = 'single' | 'batch';

const SAMPLES = [
  '臺北市信義區市府路1號',
  '101',
  '台北車站',
  '東京車站',
  '東京都渋谷区神宮前1-2-3',
  'No. 1, Shifu Rd., Xinyi Dist., Taipei City',
];

function getInitialTheme(): Theme {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'light' || attr === 'dark') return attr;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialQuery(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('q') ?? params.get('address') ?? '';
}

export function App() {
  const [lang, setLang] = useState<UiLang>(detectInitialLang);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [tab, setTab] = useState<TabMode>('single');
  const [query, setQuery] = useState<string>(getInitialQuery);
  const [batchText, setBatchText] = useState<string>('');
  const [includeZipInZh, setIncludeZipInZh] = useState<boolean>(true);
  const [includeCountry, setIncludeCountry] = useState<boolean>(true);
  const [showMap, setShowMap] = useState<boolean>(true);

  const [engine, setEngine] = useState<ZipcodeEngine | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [expandedShortUrl, setExpandedShortUrl] = useState<{ shortUrl: string; resolvedUrl: string } | null>(null);
  const [expandingShortUrl, setExpandingShortUrl] = useState<boolean>(false);
  const [onlineLandmark, setOnlineLandmark] = useState<{ query: string; match: OnlineLandmarkMatch } | null>(null);
  const [searchingLandmark, setSearchingLandmark] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const t = TRANSLATIONS[lang];

  // Sync theme to documentElement & localStorage
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('zipcode-tw:theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Sync language to documentElement & localStorage
  useEffect(() => {
    document.documentElement.lang = lang === 'zh-TW' ? 'zh-Hant' : 'en';
    try {
      localStorage.setItem('zipcode-tw:lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Load offline TSV tables once
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    loadBrowserEngine({ signal: controller.signal })
      .then((inst) => {
        if (!controller.signal.aborted) {
          setEngine(inst);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setLoadError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [reloadTick]);

  // Sync query param without polluting browser history
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query.trim()) {
      url.searchParams.set('q', query.trim());
    } else {
      url.searchParams.delete('q');
    }
    url.searchParams.set('lang', lang);
    window.history.replaceState(null, '', url.toString());
  }, [query, lang]);

  const rawResult: AddressLookupOutput | null = useMemo(() => {
    if (!engine || !query.trim()) return null;
    return engine.resolve(query, { country: includeCountry ? 'Taiwan (R.O.C.)' : null });
  }, [engine, query, includeCountry]);

  // Auto-expand short Google Maps URLs (maps.app.goo.gl / goo.gl/maps) in the browser
  useEffect(() => {
    const shortUrl = rawResult?.googleMapsShortUrl;
    if (!shortUrl) {
      setExpandingShortUrl(false);
      return;
    }
    if (expandedShortUrl?.shortUrl === shortUrl) {
      setExpandingShortUrl(false);
      return;
    }

    const controller = new AbortController();
    setExpandingShortUrl(true);
    expandGoogleMapsShortUrlInBrowser(shortUrl, { signal: controller.signal })
      .then((resolvedUrl) => {
        if (!controller.signal.aborted) {
          if (resolvedUrl) {
            setExpandedShortUrl({ shortUrl, resolvedUrl });
          }
          setExpandingShortUrl(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setExpandingShortUrl(false);
        }
      });

    return () => controller.abort();
  }, [rawResult?.googleMapsShortUrl, expandedShortUrl?.shortUrl]);

  const expandedResult: AddressLookupOutput | null = useMemo(() => {
    if (!rawResult) return null;
    if (
      engine &&
      rawResult.googleMapsShortUrl &&
      expandedShortUrl?.shortUrl === rawResult.googleMapsShortUrl
    ) {
      return engine.resolve(expandedShortUrl.resolvedUrl, {
        country: includeCountry ? 'Taiwan (R.O.C.)' : null,
      });
    }
    return rawResult;
  }, [engine, rawResult, expandedShortUrl, includeCountry]);

  // Fallback online landmark / coordinate reverse-geocode (OpenStreetMap Nominatim)
  // when local lookup finds nothing — works for both typed landmarks AND Google Maps POI URLs!
  useEffect(() => {
    const trimmed = query.trim();
    if (
      !expandedResult ||
      expandedResult.resolution !== 'none' ||
      expandedResult.googleMapsShortUrl ||
      trimmed.length < 2
    ) {
      setSearchingLandmark(false);
      return;
    }

    const cacheKey = expandedResult.googleMapsCoordinates
      ? `${trimmed}|${expandedResult.googleMapsCoordinates.lat},${expandedResult.googleMapsCoordinates.lng}`
      : trimmed;

    if (onlineLandmark?.query === cacheKey) {
      setSearchingLandmark(false);
      return;
    }

    const controller = new AbortController();
    const delay = expandedResult.fromGoogleMapsUrl ? 50 : 450;
    const timer = window.setTimeout(async () => {
      setSearchingLandmark(true);
      try {
        let match: OnlineLandmarkMatch | null = null;
        if (expandedResult.googleMapsCoordinates) {
          match = await reverseGeocodeOnline(
            expandedResult.googleMapsCoordinates.lat,
            expandedResult.googleMapsCoordinates.lng,
            {
              fallbackName: expandedResult.googleMapsExtractedQuery,
              signal: controller.signal,
            },
          );
        }
        if (!match) {
          const searchTerm = expandedResult.googleMapsExtractedQuery || trimmed;
          match = await searchOnlineLandmark(searchTerm, { signal: controller.signal });
        }
        if (!controller.signal.aborted) {
          if (match) {
            setOnlineLandmark({ query: cacheKey, match });
          }
          setSearchingLandmark(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSearchingLandmark(false);
        }
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, expandedResult, onlineLandmark?.query]);

  const result: AddressLookupOutput | null = useMemo(() => {
    if (!expandedResult) return null;
    const trimmed = query.trim();
    const cacheKey = expandedResult.googleMapsCoordinates
      ? `${trimmed}|${expandedResult.googleMapsCoordinates.lat},${expandedResult.googleMapsCoordinates.lng}`
      : trimmed;

    if (
      engine &&
      expandedResult.resolution === 'none' &&
      onlineLandmark?.query === cacheKey
    ) {
      const resolved = engine.resolve(onlineLandmark.match.address, {
        country: includeCountry ? 'Taiwan (R.O.C.)' : null,
      });
      return {
        ...resolved,
        input: trimmed,
        detectedInputLang: expandedResult.fromGoogleMapsUrl ? 'gmaps' : 'landmark',
        fromGoogleMapsUrl: expandedResult.fromGoogleMapsUrl,
        googleMapsExtractedQuery: expandedResult.googleMapsExtractedQuery,
        googleMapsCoordinates: expandedResult.googleMapsCoordinates,
        landmarkName: onlineLandmark.match.name,
      };
    }
    return expandedResult;
  }, [engine, expandedResult, onlineLandmark, query, includeCountry]);

  const batchResults: AddressLookupOutput[] = useMemo(() => {
    if (!engine || tab !== 'batch') return [];
    const lines = batchText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.map((line) =>
      engine.resolve(line, { country: includeCountry ? 'Taiwan (R.O.C.)' : null }),
    );
  }, [engine, tab, batchText, includeCountry]);

  const batchTsv = useMemo(() => {
    if (batchResults.length === 0) return '';
    const header = [t.batchColInput, t.batchColZip, t.batchColZh, t.batchColEn, 'Google Maps'].join('\t');
    const rows = batchResults.map((r) => [
      r.input,
      r.zipcode6 || r.zipcode3 || r.zipcode,
      includeZipInZh ? r.chineseAddressWithZip : r.chineseAddress,
      includeCountry ? r.englishAddress : r.englishAddressNoCountry,
      r.googleMapsUrl,
    ].join('\t'));
    return [header, ...rows].join('\n');
  }, [batchResults, t, includeZipInZh, includeCountry]);

  const normalizePastedSingle = useCallback((raw: string): string => {
    const parsed = parseGoogleMapsInput(raw);
    if (parsed.isGoogleMapsUrl && parsed.extractedQuery && raw.includes('\n')) {
      return parsed.extractedQuery;
    }
    return raw.replace(/\s+/g, ' ').trim();
  }, []);

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        if (tab === 'single') {
          setQuery(normalizePastedSingle(text));
          inputRef.current?.focus();
        } else {
          setBatchText(text);
        }
      }
    } catch {
      inputRef.current?.focus();
    }
  }, [tab, normalizePastedSingle]);

  const shareUrl = useMemo(() => {
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set('q', query.trim());
    url.searchParams.set('lang', lang);
    return url.toString();
  }, [query, lang]);

  const modeBadgeLabel = useMemo(() => {
    if (!result) return '';
    if (result.detectedInputLang === 'gmaps') return t.modeGmaps;
    if (result.detectedInputLang === 'landmark') return t.modeLandmark;
    if (result.detectedInputLang === 'ja') return t.modeJa;
    if (result.detectedInputLang === 'en') return t.modeEn;
    if (result.detectedInputLang === 'zip') return t.modeZip;
    return t.modeZh;
  }, [result, t]);

  const resolutionInfo = useMemo(() => {
    if (!result) return { label: t.resNone, tone: 'neutral' as const };
    switch (result.resolution) {
      case 'seven-digit':
        return { label: t.resSevenDigit, tone: 'success' as const };
      case 'six-digit':
        return { label: t.resSixDigit, tone: 'success' as const };
      case 'three-digit':
        return { label: t.resThreeDigit, tone: 'warning' as const };
      case 'prefix':
        return { label: t.resPrefix, tone: 'info' as const };
      default:
        return { label: t.resNone, tone: 'neutral' as const };
    }
  }, [result, t]);

  const sourceLabel = useMemo(() => {
    if (!result) return '';
    switch (result.source) {
      case 'precise':
        return t.sourcePrecise;
      case 'gradual':
        return t.sourceGradual;
      case 'mailbox':
        return t.sourceMailbox;
      case 'zip-table':
        return t.sourceZipTable;
      case 'jp-postal':
        return t.sourceJpPostal;
      default:
        return '';
    }
  }, [result, t]);

  const mapEmbedUrl = useMemo(() => {
    if (!result || !result.googleMapsEmbedUrl) return '';
    const mapQuery =
      result.chineseAddressWithZip ||
      result.chineseAddress ||
      result.englishAddress ||
      (result.googleMapsCoordinates
        ? `${result.googleMapsCoordinates.lat},${result.googleMapsCoordinates.lng}`
        : '');
    return mapQuery ? buildGoogleMapsEmbedUrl(mapQuery, lang) : result.googleMapsEmbedUrl;
  }, [result, lang]);

  const mapIframeCode = useMemo(() => {
    if (!mapEmbedUrl) return '';
    return `<iframe src="${mapEmbedUrl}" width="100%" height="320" style="border:0;" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  }, [mapEmbedUrl]);
  const zhDisplay = result
    ? (includeZipInZh ? result.chineseAddressWithZip : result.chineseAddress)
    : '';
  const enDisplay = result
    ? (includeCountry ? result.englishAddress : result.englishAddressNoCountry)
    : '';

  const zhPartEntries = useMemo(() => {
    if (!result) return [];
    const order = [
      'city', 'district', 'postOffice', 'poBox', 'road', 'section',
      'lane', 'alley', 'subAlley', 'number', 'floor', 'room',
    ] as const;
    const labelMap = result.country === 'JP' ? t.jpPartLabels : t.partLabels;
    return order
      .filter((k) => Boolean(result.zhParts[k]))
      .map((k) => ({ key: k, label: labelMap[k] ?? k, value: result.zhParts[k] as string }));
  }, [result, t]);

  const isJp = result?.country === 'JP';
  const zipFirst3 = result?.zipcode ? result.zipcode.replace('-', '').slice(0, 3) : '';
  const zipLastPart = result?.zipcode
    ? isJp
      ? result.zipcode.replace('-', '').slice(3, 7)
      : result.zipcode.slice(3, 6)
    : '';

  return (
    <div className="page">
      <header className="topbar">
        <div className="topbar-inner">
          <a href="./" className="brand" aria-label="zipcode-tw">
            <span className="brand-mark">
              <PostalMarkIcon size={19} />
            </span>
            <span className="brand-name">zipcode-tw</span>
            <span className="brand-tag">TW · JP</span>
          </a>

          <div className="topbar-controls">
            <div className="segmented" role="group" aria-label="Language">
              <button
                type="button"
                className={lang === 'zh-TW' ? 'is-active' : ''}
                onClick={() => setLang('zh-TW')}
              >
                繁中
              </button>
              <button
                type="button"
                className={lang === 'en' ? 'is-active' : ''}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
              title={theme === 'dark' ? t.themeToLight : t.themeToDark}
            >
              {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </button>
          </div>
        </div>
      </header>

      <main className="workspace">
        <section className="intro">
          <h1>{t.title}</h1>
          <p className="subtitle">{t.subtitle}</p>
        </section>

        <div className="mode-tabs" role="tablist" aria-label="Lookup mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'single'}
            className={`mode-tab${tab === 'single' ? ' is-active' : ''}`}
            onClick={() => setTab('single')}
          >
            {t.tabSingle}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'batch'}
            className={`mode-tab${tab === 'batch' ? ' is-active' : ''}`}
            onClick={() => setTab('batch')}
          >
            {t.tabBatch}
          </button>
        </div>

        {loadError && (
          <div className="notice notice-error" role="alert">
            <span>{t.loadError} ({loadError})</span>
            <button
              type="button"
              className="btn btn-default"
              onClick={() => setReloadTick((n) => n + 1)}
            >
              {t.retry}
            </button>
          </div>
        )}

        {tab === 'single' ? (
          <>
            <section className="omnibox-section" aria-label={t.inputLabel}>
              <label htmlFor="address-input" className="sr-only">
                {t.inputLabel}
              </label>
              <div className="omnibox">
                <input
                  id="address-input"
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text');
                    if (pasted && pasted.includes('\n')) {
                      const parsed = parseGoogleMapsInput(pasted);
                      if (parsed.isGoogleMapsUrl && parsed.extractedQuery) {
                        e.preventDefault();
                        setQuery(parsed.extractedQuery);
                      }
                    }
                  }}
                  placeholder={t.inputPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                />
                <div className="omnibox-actions">
                  {result && (
                    <span className="mode-pill" aria-label="Detected input type">
                      {modeBadgeLabel}
                    </span>
                  )}
                  {query ? (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setQuery('');
                        inputRef.current?.focus();
                      }}
                      aria-label={t.clear}
                    >
                      <ClearIcon size={14} />
                      <span className="hide-xs">{t.clear}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={handlePaste}
                    >
                      <PasteIcon size={14} />
                      <span>{t.paste}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="samples-row" aria-label={t.samplesHeading}>
                <span className="samples-label">{t.samplesHeading}</span>
                <div className="samples-list">
                  {SAMPLES.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      className={`sample-chip${query === sample ? ' is-selected' : ''}`}
                      onClick={() => setQuery(sample)}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {loading ? (
              <section className="ledger skeleton-ledger" aria-busy="true" aria-label={t.loadingDict}>
                <div className="skeleton-row">
                  <div className="skeleton-line w-32" />
                  <div className="skeleton-line w-48 lg" />
                </div>
                <div className="skeleton-row">
                  <div className="skeleton-line w-24" />
                  <div className="skeleton-line w-80" />
                </div>
                <div className="skeleton-row">
                  <div className="skeleton-line w-28" />
                  <div className="skeleton-line w-90" />
                </div>
                <p className="loading-caption">{t.loadingDict}</p>
              </section>
            ) : !result ? (
              <section className="empty-state">
                <h2>{t.emptyPromptTitle}</h2>
                <p>{t.emptyPromptBody}</p>
              </section>
            ) : (
              <section className="ledger" aria-live="polite">
                {/* Row 1: Postal Code Readout */}
                <div className="ledger-row ledger-zip">
                  <div className="ledger-head">
                    <div className="ledger-title-group">
                      <h2>{t.zipSectionTitle}</h2>
                      <span className={`status-badge tone-${resolutionInfo.tone}`}>
                        {resolutionInfo.label}
                      </span>
                      {sourceLabel && (
                        <span className="meta-source">{sourceLabel}</span>
                      )}
                    </div>
                    <div className="ledger-actions">
                      {isJp && result.zipcode7 ? (
                        <>
                          <CopyButton
                            text={result.zipcode}
                            label={t.copyZip7}
                            copiedLabel={t.copied}
                            variant="primary"
                          />
                          <CopyButton
                            text={result.zipcode7}
                            label={t.copyZip7Plain}
                            copiedLabel={t.copied}
                            variant="default"
                          />
                        </>
                      ) : (
                        <>
                          {result.zipcode6 && (
                            <CopyButton
                              text={result.zipcode6}
                              label={t.copyZip6}
                              copiedLabel={t.copied}
                              variant="primary"
                            />
                          )}
                          {result.zipcode3 && (
                            <CopyButton
                              text={result.zipcode3}
                              label={t.copyZip3}
                              copiedLabel={t.copied}
                              variant={result.zipcode6 ? 'default' : 'primary'}
                            />
                          )}
                        </>
                      )}
                      <CopyButton
                        text={shareUrl}
                        label={t.copyShareLink}
                        copiedLabel={t.linkCopied}
                        variant="ghost"
                        icon={<LinkIcon size={14} />}
                      />
                      {result.googleMapsUrl && (
                        <a
                          href={result.googleMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-default btn-link"
                        >
                          <MapPinIcon size={14} />
                          <span>{t.openGoogleMaps}</span>
                        </a>
                      )}
                      {result.googleMapsUrl && (
                        <CopyButton
                          text={result.googleMapsUrl}
                          label={t.copyGoogleMaps}
                          copiedLabel={t.copied}
                          variant="ghost"
                        />
                      )}
                    </div>
                  </div>

                  {result.landmarkName && (
                    <p className="gmaps-meta">
                      <MapPinIcon size={13} />
                      <span>{t.landmarkLabel}: <strong>{result.landmarkName}</strong></span>
                    </p>
                  )}

                  {searchingLandmark && result.resolution === 'none' && (
                    <p className="gmaps-meta">{t.searchingLandmark}</p>
                  )}

                  {result.fromGoogleMapsUrl &&
                    result.googleMapsExtractedQuery &&
                    result.googleMapsExtractedQuery !== result.landmarkName && (
                      <p className="gmaps-meta">
                        <MapPinIcon size={13} />
                        <span>{t.gmapsExtractedLabel}: <strong>{result.googleMapsExtractedQuery}</strong></span>
                      </p>
                    )}

                  {result.googleMapsShortUrl && (
                    <p className="inline-warning">
                      {expandingShortUrl ? (
                        t.gmapsExpandingNotice
                      ) : (
                        <>
                          {t.gmapsShortUrlNotice}{' '}
                          <a href={result.googleMapsShortUrl} target="_blank" rel="noreferrer">
                            {t.gmapsOpenShortUrl}
                          </a>
                        </>
                      )}
                    </p>
                  )}

                  {result.fromGoogleMapsUrl && !result.googleMapsExtractedQuery && !result.googleMapsShortUrl && result.googleMapsCoordinates && (
                    <p className="inline-warning">
                      {t.gmapsCoordsOnlyNotice}{' '}
                      <code>{result.googleMapsCoordinates.lat}, {result.googleMapsCoordinates.lng}</code>
                    </p>
                  )}

                  <div className="zip-display">
                    {result.zipcode ? (
                      <div className="zip-digits" aria-label={`ZIP ${result.zipcode}`}>
                        {isJp && <span className="zip-sep" aria-hidden="true">〒</span>}
                        <span className="zip-part zip-major">{zipFirst3}</span>
                        {zipLastPart && (
                          <>
                            <span className="zip-sep" aria-hidden="true">{isJp ? '-' : '·'}</span>
                            <span className="zip-part zip-minor">{zipLastPart}</span>
                          </>
                        )}
                      </div>
                    ) : (
                      <p className="muted-note">{t.noMatchHint}</p>
                    )}
                  </div>
                </div>

                {/* Row 2: Standardized Chinese / Japanese Address */}
                <div className="ledger-row">
                  <div className="ledger-head">
                    <div className="ledger-title-group">
                      <h2>{isJp ? t.jaSectionTitle : t.zhSectionTitle}</h2>
                    </div>
                    <div className="ledger-actions">
                      <label className="inline-toggle">
                        <input
                          type="checkbox"
                          checked={includeZipInZh}
                          onChange={(e) => setIncludeZipInZh(e.target.checked)}
                        />
                        <span>{t.includeZipInZh}</span>
                      </label>
                      <CopyButton
                        text={zhDisplay}
                        label={t.copy}
                        copiedLabel={t.copied}
                      />
                    </div>
                  </div>

                  <p className="address-value address-zh">
                    {zhDisplay || '—'}
                  </p>

                  {zhPartEntries.length > 0 && (
                    <dl className="parts-strip">
                      {zhPartEntries.map((item) => (
                        <div key={item.key} className="part-token">
                          <dt>{item.label}</dt>
                          <dd>{item.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {result.reverseCandidates && result.reverseCandidates.length > 1 && (
                    <div className="candidates-bar">
                      <span className="candidates-label">{t.candidateRoads}</span>
                      <div className="candidates-list">
                        {result.reverseCandidates.map((road) => (
                          <button
                            key={road}
                            type="button"
                            className="sample-chip"
                            onClick={() => {
                              const nextZh = [
                                result.zhParts.city,
                                result.zhParts.district,
                                road,
                                result.zhParts.section,
                                result.zhParts.lane,
                                result.zhParts.alley,
                                result.zhParts.number,
                                result.zhParts.floor,
                                result.zhParts.room,
                              ]
                                .filter(Boolean)
                                .join('');
                              setQuery(nextZh);
                            }}
                          >
                            {road}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 3: English Address */}
                <div className="ledger-row">
                  <div className="ledger-head">
                    <div className="ledger-title-group">
                      <h2>{isJp ? t.enSectionTitleJp : t.enSectionTitle}</h2>
                    </div>
                    <div className="ledger-actions">
                      <label className="inline-toggle">
                        <input
                          type="checkbox"
                          checked={includeCountry}
                          onChange={(e) => setIncludeCountry(e.target.checked)}
                        />
                        <span>{isJp ? t.includeCountryJp : t.includeCountry}</span>
                      </label>
                      <CopyButton
                        text={enDisplay}
                        label={t.copy}
                        copiedLabel={t.copied}
                      />
                    </div>
                  </div>

                  <p className="address-value address-en">
                    {enDisplay || '—'}
                  </p>

                  {result.untranslated.length > 0 && (
                    <p className="inline-warning">
                      {t.untranslatedNotice} <code>{result.untranslated.join(', ')}</code>
                    </p>
                  )}
                </div>

                {/* Row 4: Embedded Google Map */}
                {mapEmbedUrl && (
                  <div className="ledger-row ledger-map">
                    <div className="ledger-head">
                      <div className="ledger-title-group">
                        <h2>{t.mapSectionTitle}</h2>
                      </div>
                      <div className="ledger-actions">
                        <CopyButton
                          text={mapIframeCode}
                          label={t.copyMapEmbed}
                          copiedLabel={t.copied}
                          variant="ghost"
                        />
                        <button
                          type="button"
                          className="btn btn-default"
                          onClick={() => setShowMap((v) => !v)}
                        >
                          {showMap ? t.hideMap : t.showMap}
                        </button>
                      </div>
                    </div>

                    {showMap && (
                      <div className="map-frame-wrap">
                        <iframe
                          className="map-frame"
                          src={mapEmbedUrl}
                          title={result.chineseAddress || result.englishAddress || 'Google Maps'}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
          </>
        ) : (
          <section className="batch-section">
            <div className="batch-input-head">
              <label htmlFor="batch-input">{t.batchLabel}</label>
              <div className="ledger-actions">
                <button type="button" className="btn btn-ghost" onClick={handlePaste}>
                  <PasteIcon size={14} />
                  <span>{t.paste}</span>
                </button>
                {batchText && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setBatchText('')}
                  >
                    <ClearIcon size={14} />
                    <span>{t.clear}</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="batch-input"
              className="batch-textarea"
              rows={5}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder={t.batchPlaceholder}
              spellCheck={false}
            />

            {batchResults.length > 0 && (
              <div className="batch-results">
                <div className="batch-results-bar">
                  <span className="batch-count">{t.batchCount(batchResults.length)}</span>
                  <div className="ledger-actions">
                    <label className="inline-toggle">
                      <input
                        type="checkbox"
                        checked={includeCountry}
                        onChange={(e) => setIncludeCountry(e.target.checked)}
                      />
                      <span>{t.includeCountry}</span>
                    </label>
                    <CopyButton
                      text={batchTsv}
                      label={t.copyAllTsv}
                      copiedLabel={t.copied}
                      variant="primary"
                    />
                  </div>
                </div>

                <div className="table-wrap">
                  <table className="batch-table">
                    <thead>
                      <tr>
                        <th>{t.batchColZip}</th>
                        <th>{t.batchColZh}</th>
                        <th>{t.batchColEn}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batchResults.map((row, idx) => (
                        <tr key={`${row.input}-${idx}`}>
                          <td className="mono-cell">
                            {row.zipcode6 || row.zipcode3 || row.zipcode || '—'}
                          </td>
                          <td>{includeZipInZh ? row.chineseAddressWithZip : row.chineseAddress || '—'}</td>
                          <td className="en-cell">
                            {(includeCountry ? row.englishAddress : row.englishAddressNoCountry) || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <details className="dev-drawer">
          <summary>
            <span>{t.devSummary}</span>
            <ChevronIcon size={15} />
          </summary>

          <div className="dev-grid">
            <div className="dev-block">
              <h3>{t.devCliLabel}</h3>
              <pre><code>{`./bin/zipcode-tw 臺北市信義區市府路1號\n./bin/zipcode-tw "No. 1, Shifu Rd., Xinyi Dist., Taipei City" --json`}</code></pre>
            </div>
            <div className="dev-block">
              <h3>{t.devDockerLabel}</h3>
              <pre><code>{`./docker-wrapper 松江路100號 --markdown`}</code></pre>
            </div>
            <div className="dev-block">
              <h3>{t.devMcpLabel}</h3>
              <pre><code>{`npx ai-proxy add https://yongjhih.github.io/zipcode-tw/mcp.html`}</code></pre>
            </div>
            <div className="dev-block">
              <h3>{t.devLinksLabel}</h3>
              <ul className="dev-links">
                <li><a href="mcp.html">{t.linkMcpPage}</a></li>
                <li><a href="covpages/">{t.linkCovpages}</a></li>
                <li><a href="https://github.com/yongjhih/zipcode-tw/blob/main/skills/zipcode-tw/SKILL.md" target="_blank" rel="noreferrer">{t.linkSkill}</a></li>
                <li><a href="https://github.com/yongjhih/zipcode-tw" target="_blank" rel="noreferrer">{t.linkRepo}</a></li>
              </ul>
            </div>
          </div>
        </details>
      </footer>
    </div>
  );
}
