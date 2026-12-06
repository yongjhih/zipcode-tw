/**
 * Decode a front-coded TSV file used by tw-address-tools (`prefixLen\tsuffix\tvalue`).
 */
export function decodePackedTsv(tsv: string): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  let prevKey = '';
  const lines = tsv.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const firstTab = line.indexOf('\t');
    if (firstTab === -1) continue;
    const secondTab = line.indexOf('\t', firstTab + 1);
    if (secondTab === -1) continue;

    const prefixLen = Number.parseInt(line.slice(0, firstTab), 10);
    const suffix = line.slice(firstTab + 1, secondTab);
    const value = line.slice(secondTab + 1);
    const key = prevKey.slice(0, Number.isNaN(prefixLen) ? 0 : prefixLen) + suffix;
    prevKey = key;
    entries.push([key, value]);
  }

  return entries;
}
