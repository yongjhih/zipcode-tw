// node_modules/tw-address-tools/src/zipcodetw.mjs
var NO = 0;
var SUBNO = 1;
var NAME = 2;
var UNIT = 3;
var TO_REPLACE_MAP = new Map(Object.entries({
  "-": "\u4E4B",
  "~": "\u4E4B",
  "\u53F0": "\u81FA",
  "\uFF11": "1",
  "\uFF12": "2",
  "\uFF13": "3",
  "\uFF14": "4",
  "\uFF15": "5",
  "\uFF16": "6",
  "\uFF17": "7",
  "\uFF18": "8",
  "\uFF19": "9",
  "\uFF10": "0",
  "\u4E00": "1",
  "\u4E8C": "2",
  "\u4E09": "3",
  "\u56DB": "4",
  "\u4E94": "5",
  "\u516D": "6",
  "\u4E03": "7",
  "\u516B": "8",
  "\u4E5D": "9"
}));
var CHINESE_NUMERALS = new Set("\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341");
var TO_REPLACE_RE = /[ 　,，台~-]|[０-９]|[一二三四五六七八九]?十?[一二三四五六七八九](?=[段路街巷弄號樓])/g;
var TOKEN_RE = /(?:(?<no>\d+)(?<subno>之\d+)?(?=[巷弄號樓]|$)|(?<name>.+?))(?:(?<unit>[縣市鄉鎮市區村里鄰路街段巷弄號樓])|(?=\d+(?:之\d+)?[巷弄號樓]|$))/gu;
var RULE_TOKEN_RE = /及以上附號|含附號以下|含附號全|含附號|以下|以上|附號全|[連至單雙全](?=[\d全]|$)/g;
function normalize(s) {
  return s.replace(TO_REPLACE_RE, (found) => {
    const mapped = TO_REPLACE_MAP.get(found);
    if (mapped !== void 0) return mapped;
    if (CHINESE_NUMERALS.has(found[0])) {
      if (found.length === 2) return "1" + (TO_REPLACE_MAP.get(found[1]) ?? "");
      if (found.length === 3) {
        return (TO_REPLACE_MAP.get(found[0]) ?? "") + (TO_REPLACE_MAP.get(found[2]) ?? "");
      }
    }
    return "";
  });
}
function tokenize(addrStr) {
  const out = [];
  for (const m of normalize(addrStr).matchAll(TOKEN_RE)) {
    const g = m.groups ?? {};
    out.push([g.no ?? "", g.subno ?? "", g.name ?? "", g.unit ?? ""]);
  }
  return out;
}
var tokenEq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
var cmpPair = (a, b) => a[0] - b[0] || a[1] - b[1];
var Address = class {
  /** @param {string} addrStr */
  constructor(addrStr) {
    this.tokens = tokenize(addrStr);
  }
  // Mirrors flat(sarg=None, *sargs) -> tokens[slice(sarg, *sargs)]:
  // one arg is a *stop*, two args are start/stop.
  /**
   * @param {...number} args
   * @returns {string}
   */
  flat(...args) {
    let part;
    if (args.length === 0) part = this.tokens;
    else if (args.length === 1) part = this.tokens.slice(0, args[0]);
    else part = this.tokens.slice(args[0], args[1]);
    return part.map((t) => t.join("")).join("");
  }
  /**
   * @param {...number} idxs
   * @returns {string}
   */
  pickToFlat(...idxs) {
    return idxs.map((i) => this.tokens[i].join("")).join("");
  }
  /**
   * @param {number} idx
   * @returns {[number, number]}
   */
  parse(idx) {
    const i = idx < 0 ? this.tokens.length + idx : idx;
    const token = i < 0 || i >= this.tokens.length ? void 0 : this.tokens[i];
    if (token === void 0) return [0, 0];
    return [
      parseInt(token[NO] || "0", 10),
      parseInt(token[SUBNO].slice(1) || "0", 10)
    ];
  }
};
var Rule = class extends Address {
  /** @param {string} ruleStr */
  constructor(ruleStr) {
    const ruleTokens = /* @__PURE__ */ new Set();
    const addrStr = normalize(ruleStr).replace(RULE_TOKEN_RE, (m) => {
      let token = m, retval = "";
      if (token === "\u9023") token = "";
      else if (token === "\u9644\u865F\u5168") retval = "\u865F";
      if (token) ruleTokens.add(token);
      return retval;
    });
    super(addrStr);
    this.ruleTokens = ruleTokens;
  }
  /**
   * @param {Address} addr
   * @returns {boolean}
   */
  match(addr) {
    let myLastPos = this.tokens.length - 1;
    myLastPos -= this.ruleTokens.size > 0 && !this.ruleTokens.has("\u5168") ? 1 : 0;
    myLastPos -= this.ruleTokens.has("\u81F3") ? 1 : 0;
    if (myLastPos >= addr.tokens.length) return false;
    for (let i = myLastPos; i >= 0; i--) {
      if (!tokenEq(this.tokens[i], addr.tokens[i])) return false;
    }
    const his = addr.parse(myLastPos + 1);
    if (this.ruleTokens.size > 0 && his[0] === 0 && his[1] === 0) return false;
    const my = this.parse(-1);
    const myAsst = this.parse(-2);
    for (const rt of this.ruleTokens) {
      if (rt === "\u55AE" && !((his[0] & 1) === 1) || rt === "\u96D9" && !((his[0] & 1) === 0) || rt === "\u4EE5\u4E0A" && !(cmpPair(his, my) >= 0) || rt === "\u4EE5\u4E0B" && !(cmpPair(his, my) <= 0) || rt === "\u81F3" && !(cmpPair(myAsst, his) <= 0 && cmpPair(his, my) <= 0 || this.ruleTokens.has("\u542B\u9644\u865F\u5168") && his[0] === my[0]) || rt === "\u542B\u9644\u865F" && !(his[0] === my[0]) || rt === "\u9644\u865F\u5168" && !(his[0] === my[0] && his[1] > 0) || rt === "\u53CA\u4EE5\u4E0A\u9644\u865F" && !(cmpPair(his, my) >= 0) || rt === "\u542B\u9644\u865F\u4EE5\u4E0B" && !(cmpPair(his, my) <= 0 || his[0] === my[0])) return false;
    }
    return true;
  }
};
var US = "";
var RS = "";
function decodeFrontCoded(text, onRow) {
  let prev = "";
  for (const line of text.split("\n")) {
    const t1 = line.indexOf("	");
    const t2 = line.indexOf("	", t1 + 1);
    const key = prev.slice(0, parseInt(line.slice(0, t1), 16)) + line.slice(t1 + 1, t2);
    prev = key;
    onRow(key, line.slice(t2 + 1));
  }
}
var MapStore = class {
  /** @param {DirectoryData} data */
  constructor({ gradualTsv, preciseTsv }) {
    this.gradual = /* @__PURE__ */ new Map();
    decodeFrontCoded(gradualTsv, (k, v) => this.gradual.set(k, v));
    this.precise = /* @__PURE__ */ new Map();
    decodeFrontCoded(preciseTsv, (k, v) => this.precise.set(k, v));
  }
  /** @type {(key: string) => string | undefined} */
  gradualGet(key) {
    return this.gradual.get(key);
  }
  /** @type {(key: string) => boolean} */
  preciseHas(key) {
    return this.precise.has(key);
  }
  /** @type {() => Iterable<string>} */
  preciseKeys() {
    return this.precise.keys();
  }
  /** @type {(key: string) => [ruleStr: string, zipcode: string][]} */
  preciseRules(key) {
    const entry = this.precise.get(key);
    if (entry === void 0) return [];
    if (typeof entry !== "string") return entry;
    const decoded = decodeRules(key, entry);
    this.precise.set(key, decoded);
    return decoded;
  }
};
var UTF16_LABEL = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1 ? "utf-16le" : "utf-16be";
var decodeUtf16 = (units) => units.length === 0 ? "" : new TextDecoder(UTF16_LABEL, { ignoreBOM: true }).decode(units);
function measureFrontCoded(text) {
  let count = 0, keyChars = 0, valChars = 0, pos = 0;
  while (pos < text.length) {
    let end = text.indexOf("\n", pos);
    if (end < 0) end = text.length;
    const t1 = text.indexOf("	", pos);
    const t2 = text.indexOf("	", t1 + 1);
    keyChars += parseInt(text.slice(pos, t1), 16) + (t2 - t1 - 1);
    valChars += end - t2 - 1;
    count += 1;
    pos = end + 1;
  }
  return { count, keyChars, valChars };
}
var PackedTable = class {
  /** @param {string} tsv */
  constructor(tsv) {
    const { count, keyChars, valChars } = measureFrontCoded(tsv);
    this.count = count;
    this.keyOffsets = new Int32Array(count + 1);
    this.valOffsets = new Int32Array(count + 1);
    const keyUnits = new Uint16Array(keyChars);
    const valUnits = new Uint16Array(valChars);
    let i = 0, keyAt = 0, valAt = 0, pos = 0, prevAt = 0, prevLen = -1;
    while (pos < tsv.length) {
      let end = tsv.indexOf("\n", pos);
      if (end < 0) end = tsv.length;
      const t1 = tsv.indexOf("	", pos);
      const t2 = tsv.indexOf("	", t1 + 1);
      const shared = parseInt(tsv.slice(pos, t1), 16);
      this.keyOffsets[i] = keyAt;
      if (shared > 0) keyUnits.copyWithin(keyAt, prevAt, prevAt + shared);
      let write = keyAt + shared;
      for (let s = t1 + 1; s < t2; s++) keyUnits[write++] = tsv.charCodeAt(s);
      const len = write - keyAt;
      if (prevLen >= 0) {
        const ordered = shared >= prevLen ? len > prevLen : len > shared && keyUnits[keyAt + shared] > keyUnits[prevAt + shared];
        if (!ordered) {
          throw new Error(`Postal data is not sorted at row ${i}; binary search needs ascending keys.`);
        }
      }
      this.valOffsets[i] = valAt;
      for (let s = t2 + 1; s < end; s++) valUnits[valAt++] = tsv.charCodeAt(s);
      prevAt = keyAt;
      prevLen = len;
      keyAt = write;
      i += 1;
      pos = end + 1;
    }
    this.keyOffsets[count] = keyAt;
    this.valOffsets[count] = valAt;
    this.keyBlob = decodeUtf16(keyUnits);
    this.valBlob = decodeUtf16(valUnits);
  }
  // Compares blob[start, end) against key without slicing it out first —
  // a probe runs ~17 of these, and the allocations dominated otherwise.
  /**
   * @param {number} index
   * @param {string} key
   * @returns {number}
   */
  compareAt(index, key) {
    const start = this.keyOffsets[index];
    const len = this.keyOffsets[index + 1] - start;
    const shorter = len < key.length ? len : key.length;
    for (let i = 0; i < shorter; i++) {
      const diff = this.keyBlob.charCodeAt(start + i) - key.charCodeAt(i);
      if (diff !== 0) return diff;
    }
    return len - key.length;
  }
  /**
   * @param {string} key
   * @returns {number} index, or -1
   */
  indexOf(key) {
    let lo = 0, hi = this.count - 1;
    while (lo <= hi) {
      const mid = lo + hi >> 1;
      const diff = this.compareAt(mid, key);
      if (diff === 0) return mid;
      if (diff < 0) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }
  /**
   * @param {string} key
   * @returns {string | undefined}
   */
  get(key) {
    const i = this.indexOf(key);
    return i < 0 ? void 0 : this.valBlob.slice(this.valOffsets[i], this.valOffsets[i + 1]);
  }
  /** @returns {IterableIterator<string>} */
  *keys() {
    for (let i = 0; i < this.count; i++) {
      yield this.keyBlob.slice(this.keyOffsets[i], this.keyOffsets[i + 1]);
    }
  }
};
var PackedStore = class {
  /** @param {DirectoryData} data */
  constructor({ gradualTsv, preciseTsv }) {
    this.gradual = new PackedTable(gradualTsv);
    this.precise = new PackedTable(preciseTsv);
    this.decoded = /* @__PURE__ */ new Map();
  }
  /** @type {(key: string) => string | undefined} */
  gradualGet(key) {
    return this.gradual.get(key);
  }
  /** @type {(key: string) => boolean} */
  preciseHas(key) {
    return this.precise.indexOf(key) >= 0;
  }
  /** @type {() => Iterable<string>} */
  preciseKeys() {
    return this.precise.keys();
  }
  /** @type {(key: string) => [ruleStr: string, zipcode: string][]} */
  preciseRules(key) {
    const memo = this.decoded.get(key);
    if (memo !== void 0) return memo;
    const entry = this.precise.get(key);
    if (entry === void 0) return [];
    const rules = decodeRules(key, entry);
    this.decoded.set(key, rules);
    return rules;
  }
};
function decodeRules(key, entry) {
  if (entry === "") return [];
  return entry.split(RS).map((r) => {
    const i = r.indexOf(US);
    return (
      /** @type {[string, string]} */
      [key + r.slice(0, i), r.slice(i + 1)]
    );
  });
}
function startLenOf(addr) {
  let startLen = addr.tokens.length;
  while (startLen >= 0) {
    const p = addr.parse(startLen - 1);
    if (p[0] === 0 && p[1] === 0) break;
    startLen -= 1;
  }
  return startLen;
}
var gradualLookup = (zipcode) => {
  if (zipcode.length >= 6) {
    return { zipcode, source: "gradual", resolution: "six-digit" };
  }
  if (zipcode.length >= 3) {
    return { zipcode: zipcode.slice(0, 3), source: "gradual", resolution: "three-digit" };
  }
  return { zipcode, source: "gradual", resolution: "prefix" };
};
var RULE_CACHE_MAX = 5e3;
var Directory = class {
  /** @param {DirectoryData} data */
  constructor({ gradualTsv, preciseTsv, storage = "packed" }) {
    this.store = storage === "map" ? new MapStore({ gradualTsv, preciseTsv }) : new PackedStore({ gradualTsv, preciseTsv });
    this.alias = null;
    this.ruleCache = /* @__PURE__ */ new Map();
  }
  // Rules are immutable and match() only reads, so one parse per string is
  // enough — rebuilding them per lookup dominated the hot path.
  /**
   * @param {string} ruleStr
   * @returns {Rule}
   */
  rule(ruleStr) {
    const cached = this.ruleCache.get(ruleStr);
    if (cached !== void 0) {
      this.ruleCache.delete(ruleStr);
      this.ruleCache.set(ruleStr, cached);
      return cached;
    }
    const built = new Rule(ruleStr);
    if (this.ruleCache.size >= RULE_CACHE_MAX) {
      this.ruleCache.delete(
        /** @type {string} */
        this.ruleCache.keys().next().value
      );
    }
    this.ruleCache.set(ruleStr, built);
    return built;
  }
  // Decoded on first use by whichever store is backing this directory.
  /**
   * @param {string} key
   * @returns {[ruleStr: string, zipcode: string][]}
   */
  preciseRules(key) {
    return this.store.preciseRules(key);
  }
  // 臺北市松江路 / 中山區松江路 / 松江路 -> 臺北市中山區松江路; null when the
  // form names more than one address. ~100ms to build, hence the laziness.
  /** @returns {Map<string, string | null>} */
  aliasIndex() {
    if (this.alias) return this.alias;
    const alias = this.alias = /* @__PURE__ */ new Map();
    for (const key of this.store.preciseKeys()) {
      const tokens = tokenize(key);
      if (tokens.length < 3) continue;
      if (!"\u7E23\u5E02".includes(tokens[0][UNIT])) continue;
      if (!"\u9109\u93AE\u5E02\u5340".includes(tokens[1][UNIT])) continue;
      for (const dropped of [[0], [1], [0, 1]]) {
        const form = tokens.filter((_, i) => !dropped.includes(i)).map((t) => t.join("")).join("");
        if (!alias.has(form)) alias.set(form, key);
        else if (alias.get(form) !== key) alias.set(form, null);
      }
    }
    return alias;
  }
  // The precise index only has full 縣市 + 鄉鎮市區 + 路名 keys, but the gradual
  // index has the abbreviated ones, so lookup() would stop there and never reach
  // the rules. Restore the dropped tokens when the abbreviation is unambiguous.
  /** @param {Address} addr */
  canonicalize(addr) {
    for (let i = startLenOf(addr); i > 0; i--) {
      const key = addr.flat(i);
      if (this.store.preciseHas(key)) return;
      const alias = this.aliasIndex();
      if (!alias.has(key)) continue;
      const canonical = alias.get(key);
      if (canonical) addr.tokens.splice(0, i, ...tokenize(canonical));
      return;
    }
  }
  // '松江路100號' -> '臺北市中山區松江路100號'. Left alone when the address
  // names more than one place, or already names its city and district.
  /**
   * @param {string} addrStr
   * @returns {string}
   */
  canonical(addrStr) {
    const addr = new Address(addrStr);
    this.canonicalize(addr);
    return addr.flat();
  }
  // Whether the directory lists this address's road *at this location*. The
  // bilingual tables are nationwide and location-blind, so 臺北市信義區四維三路
  // translates as readily as the 高雄市苓雅區 street it actually is; this is the
  // question that catches it. True when the address names no road at all —
  // there is nothing to contradict — and for a 村里 that carries no road, which
  // the precise index files without the village token just as lookup() does.
  /**
   * @param {string} addrStr
   * @returns {boolean}
   */
  knowsRoad(addrStr) {
    const addr = new Address(addrStr);
    this.canonicalize(addr);
    if (addr.tokens.length <= 2) return true;
    for (let i = 2; i < addr.tokens.length; i++) {
      if ("\u6751\u91CC".includes(addr.tokens[i][UNIT])) return true;
    }
    for (let i = addr.tokens.length; i >= 3; i--) {
      const key = addr.flat(i);
      if (this.store.preciseHas(key) || this.store.gradualGet(key) !== void 0) return true;
    }
    return this.store.gradualGet(addr.flat(2)) === void 0;
  }
  /**
   * @param {string} addrStr
   * @returns {LookupResult | null}
   */
  lookup(addrStr) {
    const addr = new Address(addrStr);
    this.canonicalize(addr);
    return this.resolveCanonical(addr);
  }
  // The rest of lookup(), split out so a caller that already has a
  // canonicalized Address (see canonicalAndFind()) does not pay to
  // canonicalize it again. Mutates `addr.tokens` past this point — a caller
  // that still needs the address text should read it out first.
  /**
   * @param {Address} addr already run through canonicalize()
   * @returns {LookupResult | null}
   */
  resolveCanonical(addr) {
    let lenAddrTokens = addr.tokens.length;
    const startLen = startLenOf(addr);
    for (let i = startLen; i > 0; i--) {
      const key = addr.flat(i);
      let rzpairs = this.preciseRules(key);
      if (i === startLen && lenAddrTokens >= 4 && "\u6751\u91CC".includes(addr.tokens[2][UNIT]) && rzpairs.length === 0) {
        if (addr.tokens[3][UNIT] === "\u9130") {
          addr.tokens.splice(3, 1);
          lenAddrTokens -= 1;
        }
        if (lenAddrTokens >= 4 && addr.tokens[3][UNIT] === "\u865F") {
          addr.tokens[2] = ["", "", addr.tokens[2][NAME], ""];
        } else {
          addr.tokens.splice(2, 1);
        }
        rzpairs = this.preciseRules(addr.flat(3));
      }
      for (const [ruleStr, zipcode] of rzpairs) {
        if (this.rule(ruleStr).match(addr)) {
          return { zipcode, source: "precise", resolution: "six-digit" };
        }
      }
      const gzipcode = this.store.gradualGet(key);
      if (gzipcode) return gradualLookup(gzipcode);
    }
    return null;
  }
  /**
   * @param {string} addrStr
   * @returns {string}
   */
  find(addrStr) {
    const match = this.lookup(addrStr);
    return match === null || match.resolution === "prefix" ? "" : match.zipcode;
  }
  // canonical() and find() each canonicalize their own Address; a caller that
  // wants both, such as translate() in node.mjs, would otherwise pay for it
  // twice. Not part of the published API — same bargain as
  // translate.mjs's stripAddressPrefix.
  /**
   * @param {string} addrStr
   * @returns {{ canonical: string, zipcode: string }}
   */
  canonicalAndFind(addrStr) {
    const addr = new Address(addrStr);
    this.canonicalize(addr);
    const canonical = addr.flat();
    const match = this.resolveCanonical(addr);
    const zipcode = match === null || match.resolution === "prefix" ? "" : match.zipcode;
    return { canonical, zipcode };
  }
};

// node_modules/tw-address-tools/src/mailbox.mjs
var MAILBOX_RE = /^(?<poName>.+?郵局)第?\s*(?<box>[0-9]+)\s*號信箱$/u;
var US2 = "";
var XIN = 20449;
var XIANG = 31665;
var TRAILING = " \u3000,\uFF0C	\n\r";
function couldBeMailbox(addrStr) {
  let end = addrStr.length;
  while (end > 0 && TRAILING.includes(addrStr[end - 1])) end -= 1;
  return end >= 2 && addrStr.charCodeAt(end - 1) === XIANG && addrStr.charCodeAt(end - 2) === XIN;
}
var Mailbox = class {
  /** @param {MailboxData} data */
  constructor({ mailboxTsv }) {
    this.table = new PackedTable(mailboxTsv);
  }
  /**
   * Everything the packed row holds about this address, or `null` when it
   * isn't a P.O. box address or names an office with no box.
   *
   * @param {string} addrStr
   * @returns {MailboxRecord | null}
   */
  parse(addrStr) {
    if (!couldBeMailbox(addrStr)) return null;
    const match = normalize(addrStr.trim()).match(MAILBOX_RE);
    if (!match || !match.groups) return null;
    const entry = this.table.get(match.groups.poName);
    if (entry === void 0) return null;
    const [zipcode, postOffice, city] = entry.split(US2);
    return { zipcode, box: match.groups.box, postOffice, city };
  }
  /**
   * @param {string} addrStr
   * @returns {string} 6-digit ZIP code, or '' if this isn't a recognized P.O. box address
   */
  find(addrStr) {
    return this.parse(addrStr)?.zipcode ?? "";
  }
};

// node_modules/tw-address-tools/src/zipcode.mjs
var Zipcode = class {
  // Either the raw tables or already-built instances; the latter lets a caller
  // that has loaded a `Directory` for its own reasons reuse it rather than
  // spend another 4.3MB.
  /** @param {ZipcodeData} data */
  constructor(data) {
    const { gradualTsv, preciseTsv, mailboxTsv, storage, directory, mailbox } = (
      /** @type {AnyZipcodeData} */
      data
    );
    if (!directory && (typeof gradualTsv !== "string" || typeof preciseTsv !== "string")) {
      throw new TypeError("Zipcode needs either a directory or both gradualTsv and preciseTsv.");
    }
    if (!mailbox && typeof mailboxTsv !== "string") {
      throw new TypeError("Zipcode needs either a mailbox or mailboxTsv.");
    }
    this.directory = directory ?? new Directory({
      gradualTsv: (
        /** @type {string} */
        gradualTsv
      ),
      preciseTsv: (
        /** @type {string} */
        preciseTsv
      ),
      storage
    });
    this.mailbox = mailbox ?? new Mailbox({
      mailboxTsv: (
        /** @type {string} */
        mailboxTsv
      )
    });
  }
  // The two forms don't overlap, and Mailbox.find() rejects a door-number
  // address by reading its tail, so leading with it costs the common case
  // ~1-2% rather than the ~11% the unguarded check used to.
  /**
   * @param {string} addrStr
   * @returns {string}
   */
  find(addrStr) {
    return this.mailbox.find(addrStr) || this.directory.find(addrStr);
  }
  /**
   * @param {string} addrStr
   * @returns {LookupResult | MailboxLookupResult | null}
   */
  lookup(addrStr) {
    return this.lookupMailbox(addrStr) ?? this.directory.lookup(addrStr);
  }
  /**
   * @param {string} addrStr
   * @returns {string}
   */
  findAddress(addrStr) {
    return this.directory.find(addrStr);
  }
  /**
   * @param {string} addrStr
   * @returns {LookupResult | null}
   */
  lookupAddress(addrStr) {
    return this.directory.lookup(addrStr);
  }
  /**
   * @param {string} addrStr
   * @returns {string}
   */
  findMailbox(addrStr) {
    return this.mailbox.find(addrStr);
  }
  // A post office name either matches the table or it doesn't, so there is no
  // partial resolution to report the way the door-number index has.
  /**
   * @param {string} addrStr
   * @returns {MailboxLookupResult | null}
   */
  lookupMailbox(addrStr) {
    const zipcode = this.mailbox.find(addrStr);
    return zipcode ? { zipcode, source: "mailbox", resolution: "six-digit" } : null;
  }
};

// node_modules/tw-address-tools/src/translate.mjs
var NO2 = 0;
var SUBNO2 = 1;
var NAME2 = 2;
var UNIT2 = 3;
var CITY_RE = /^.+?[縣市]/u;
var MAX_PLACE_CHARS = 6;
var MAX_ROAD_CHARS = 14;
var DEFAULT_COUNTRY = "Taiwan (R.O.C.)";
var LEADING_ZIPCODE_RE = /^\s*(?:\d{3}(?:\d{2,3})?)?\s*(?:臺灣|台灣|Taiwan)?\s*/u;
var EXTRA_UNITS_RE = /(\d+)\s*([室房衖])/gu;
var FLOOR_SUB_RE = /(\d+)\s*[樓F]\s*之\s*(\d+)/u;
var FLOOR_LATIN_RE = /(\d+)\s*F(?![A-Za-z])/u;
var CLOSING_FIELDS = (
  /** @type {Record<string, 'section' | 'lane' | 'alley' | undefined>} */
  {
    \u6BB5: "section",
    \u5DF7: "lane",
    \u5F04: "alley"
  }
);
var FIELD_ORDER = (
  /** @type {const} */
  [
    "city",
    "postOffice",
    "poBox",
    "district",
    "village",
    "neighborhood",
    "road",
    "section",
    "lane",
    "alley",
    "subAlley",
    "number",
    "floor",
    "room"
  ]
);
function endsCleanly(name, rest) {
  return "\u8DEF\u8857\u9053\u5DF7\u5F04\u6BB5\u6751\u91CC\u865F".includes(name.slice(-1)) || rest === "" || /^\d+(?:之\d+)?\s*[號樓巷弄段鄰]/u.test(rest);
}
function stripAddressPrefix(addrStr) {
  return addrStr.replace(LEADING_ZIPCODE_RE, "");
}
var Translator = class _Translator {
  /** @param {TranslationData} data */
  constructor({ roadTsv, districtTsv, verify = null, mailbox = null }) {
    this.roads = new PackedTable(roadTsv);
    this.places = new PackedTable(districtTsv);
    this.mailbox = mailbox;
    this.verify = verify;
    this.districts = null;
  }
  // '信義區' -> '臺北市信義區', for addresses that name no city. Ambiguous
  // district names map to null and stay untranslated rather than guess, the
  // same bargain Directory.aliasIndex() makes.
  /** @returns {Map<string, string | null>} */
  districtIndex() {
    if (this.districts) return this.districts;
    const index = this.districts = /* @__PURE__ */ new Map();
    for (const key of this.places.keys()) {
      const value = this.places.get(key);
      if (value === void 0 || !value.includes(", ")) continue;
      const city = CITY_RE.exec(key);
      if (!city) continue;
      const district = key.slice(city[0].length);
      if (!index.has(district)) index.set(district, key);
      else if (index.get(district) !== key) index.set(district, null);
    }
    return index;
  }
  // Place names are matched on the raw text, before tokenizing, because unit
  // characters are ordinary name characters too and the tokenizer has no way
  // to know which is which: 前鎮區中山2路 comes back as 前鎮 + 區中山2路, with
  // the 區 fused to the road. Matching the longest prefix the place table
  // recognizes sidesteps the ambiguity — and since every key ends in its own
  // unit character, a road can never be mistaken for a district.
  /**
   * @param {string} text
   * @param {(name: string) => boolean} known
   * @param {number} [max] longest name the table can hold
   * @returns {string} the matched prefix, or ''
   */
  static longestPlace(text, known, max = MAX_PLACE_CHARS) {
    let found = "";
    for (let n = 1; n <= max && n <= text.length; n++) {
      const name = text.slice(0, n);
      if (known(name)) found = name;
    }
    return found;
  }
  // The postal table keys roads by their whole name, so the name is looked up
  // whole. A miss on a name that carries a 村/里 is retried as the two halves
  // it usually is ('永和村' + '中正路'); anything still unmatched stays Chinese
  // in one piece, since fragments of a name are no use to a postal worker.
  /**
   * @param {AddressToken[]} nameTokens
   * @param {TranslationParts} parts
   * @param {(chunk: string) => string} keepChinese
   * @param {{ field: 'section' | 'lane' | 'alley', suffix: string } | null} [closing]
   *   the numbered unit that ended this name, e.g. 2巷
   */
  translateName(nameTokens, parts, keepChinese, closing = null) {
    if (nameTokens.length === 0) return;
    const join = (tokens) => tokens.map((t) => t.join("")).join("");
    const setRoad = (value) => {
      parts.road = parts.road ? `${parts.road} ${value}` : value;
    };
    const lastUnit = nameTokens[nameTokens.length - 1][UNIT2];
    const isVillage = lastUnit === "\u6751" || lastUnit === "\u91CC";
    const whole = join(nameTokens);
    const english = this.roads.get(whole);
    if (english !== void 0) {
      if (isVillage) parts.village = english;
      else setRoad(english);
      return;
    }
    if (closing) {
      const withUnit = this.roads.get(whole + closing.suffix);
      if (withUnit !== void 0) {
        setRoad(withUnit);
        delete parts[closing.field];
        return;
      }
      for (let k = nameTokens.length - 1; k > 0; k--) {
        const road2 = this.roads.get(join(nameTokens.slice(0, k)));
        const named = this.roads.get(join(nameTokens.slice(k)) + closing.suffix);
        if (road2 !== void 0 && named !== void 0) {
          setRoad(road2);
          parts[closing.field] = named;
          return;
        }
      }
    }
    let split = nameTokens.length - 1;
    while (split >= 0 && nameTokens[split][UNIT2] !== "\u6751" && nameTokens[split][UNIT2] !== "\u91CC") {
      split -= 1;
    }
    if (split < 0 || split === nameTokens.length - 1) {
      if (split < 0) setRoad(keepChinese(whole));
      else parts.village = keepChinese(whole);
      return;
    }
    const village = join(nameTokens.slice(0, split + 1));
    const road = join(nameTokens.slice(split + 1));
    parts.village = this.roads.get(village) ?? keepChinese(village);
    setRoad(this.roads.get(road) ?? keepChinese(road));
  }
  /**
   * @param {string} addrStr
   * @param {TranslateOptions} [options]
   * @returns {TranslationResult}
   */
  translate(addrStr, { zipcode = "", country = DEFAULT_COUNTRY } = {}) {
    const box = this.mailbox?.parse(addrStr);
    if (box) return formatMailbox(box, zipcode, country);
    const parts = {};
    const untranslated = [];
    const keepChinese = (chunk) => {
      untranslated.push(chunk);
      return chunk;
    };
    let text = normalize(stripAddressPrefix(addrStr));
    text = text.replace(EXTRA_UNITS_RE, (_, no, unit) => {
      if (unit === "\u8856") parts.subAlley = `Sub-alley ${no}`;
      else parts.room = `Rm. ${no}`;
      return "";
    }).replace(FLOOR_SUB_RE, (_, floor, sub) => {
      parts.floor = `${floor}F.-${sub}`;
      return "";
    }).replace(FLOOR_LATIN_RE, (match, floor) => {
      if (parts.floor) return match;
      parts.floor = `${floor}F.`;
      return "";
    });
    const located = this.verify === null || this.verify(text);
    let city = _Translator.longestPlace(text, (name2) => {
      const value = this.places.get(name2);
      return value !== void 0 && !value.includes(", ");
    });
    text = text.slice(city.length);
    const district = city ? _Translator.longestPlace(text, (name2) => this.places.indexOf(city + name2) >= 0) : _Translator.longestPlace(text, (name2) => this.districtIndex().has(name2));
    text = text.slice(district.length);
    if (!city && district) {
      const canonical = this.districtIndex().get(district);
      if (canonical) city = canonical.slice(0, canonical.length - district.length);
      else parts.district = keepChinese(district);
    }
    const takeName = (max) => _Translator.longestPlace(text, (n) => this.roads.indexOf(n) >= 0, max);
    const first = takeName(MAX_ROAD_CHARS);
    if (first && "\u6751\u91CC".includes(first.slice(-1))) {
      parts.village = /** @type {string} */
      this.roads.get(first);
      text = text.slice(first.length);
      const after = takeName(MAX_ROAD_CHARS);
      if (after && endsCleanly(after, text.slice(after.length))) {
        parts.road = /** @type {string} */
        this.roads.get(after);
        text = text.slice(after.length);
      }
    } else if (first && endsCleanly(first, text.slice(first.length))) {
      parts.road = /** @type {string} */
      this.roads.get(first);
      text = text.slice(first.length);
    }
    const tokens = tokenize(text);
    let name = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const unit = token[UNIT2];
      const chunk = token.join("");
      if (unit === "\u6BB5" && /^\d+$/.test(token[NAME2])) {
        parts.section = `Sec. ${token[NAME2]}`;
      } else if (unit === "\u9130" && /^\d+$/.test(token[NAME2])) {
        parts.neighborhood = `Neighborhood ${token[NAME2]}`;
      } else if (unit === "\u5DF7" && token[NO2]) {
        parts.lane = `Ln. ${token[NO2]}`;
      } else if (unit === "\u5F04" && token[NO2]) {
        parts.alley = `Aly. ${token[NO2]}`;
      } else if (unit === "\u865F" && token[NO2]) {
        parts.number = `No. ${token[NO2]}${token[SUBNO2] ? `-${token[SUBNO2].slice(1)}` : ""}`;
      } else if (unit === "\u6A13" && token[NO2]) {
        parts.floor = `${token[NO2]}F.${token[SUBNO2] ? `-${token[SUBNO2].slice(1)}` : ""}`;
      } else if (chunk) {
        name.push(token);
        continue;
      }
      const field = CLOSING_FIELDS[unit];
      this.translateName(name, parts, keepChinese, field ? { field, suffix: chunk } : null);
      name = [];
    }
    this.translateName(name, parts, keepChinese);
    if (district && city) {
      const english = (
        /** @type {string} */
        this.places.get(city + district)
      );
      const split = english.lastIndexOf(", ");
      parts.district = english.slice(0, split);
      parts.city = english.slice(split + 2);
    } else if (city) {
      parts.city = /** @type {string} */
      this.places.get(city);
    }
    if (zipcode) parts.zipcode = zipcode;
    const complete = untranslated.length === 0 && parts.city !== void 0 && located;
    return {
      english: complete ? formatEnglish(parts, country) : "",
      parts,
      untranslated,
      complete
    };
  }
};
function formatMailbox(box, zipcode, country) {
  const parts = {
    poBox: `P.O. Box ${box.box}`,
    postOffice: box.postOffice,
    city: box.city,
    zipcode: zipcode || box.zipcode
  };
  return {
    english: formatEnglish(parts, country),
    parts,
    untranslated: [],
    complete: true
  };
}
function formatEnglish(parts, country = DEFAULT_COUNTRY) {
  const fields = [];
  for (let i = FIELD_ORDER.length - 1; i >= 0; i--) {
    const value = parts[FIELD_ORDER[i]];
    if (value) fields.push(value);
  }
  if (parts.zipcode && fields.length > 0) {
    fields[fields.length - 1] += ` ${parts.zipcode}`;
  } else if (parts.zipcode) {
    fields.push(parts.zipcode);
  }
  if (country && fields.length > 0) fields.push(country);
  return fields.join(", ");
}

// src/core/googleMaps.ts
var GOOGLE_MAPS_HOST_RE = /^(?:(?:www|maps)\.)?google\.[a-z.]{2,6}$/i;
var SHORT_MAPS_HOST_RE = /^(?:maps\.app\.goo\.gl|goo\.gl)$/i;
var COORDS_ONLY_RE = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;
var PIN_COORDS_RE = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/;
var AT_COORDS_RE = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/;
var URL_IN_TEXT_RE = /https?:\/\/[^\s<>]+/i;
var TAIWAN_ADDR_HINT_RE = /(?:[縣市區鄉鎮路街道段巷弄號樓]|郵局|信箱|\b(?:Rd\.?|St\.?|Sec\.?|Dist\.?|City|County|Taiwan)\b)/i;
function safeDecode(segment) {
  const replaced = segment.replace(/\+/g, " ");
  try {
    return decodeURIComponent(replaced).trim();
  } catch {
    return replaced.trim();
  }
}
function buildGoogleMapsUrl(query) {
  const trimmed = query.trim();
  if (!trimmed) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}
function buildGoogleMapsEmbedUrl(query, lang = "zh-TW") {
  const trimmed = query.trim();
  if (!trimmed) return "";
  const hl = lang === "en" ? "en" : "zh-TW";
  return `https://maps.google.com/maps?q=${encodeURIComponent(trimmed)}&output=embed&hl=${hl}`;
}
function extractAddressFromData15s(rawUrl) {
  const m = /!15s([A-Za-z0-9_-]+)/.exec(rawUrl);
  if (!m?.[1]) return "";
  try {
    const b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - b64.length % 4) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    if (bytes.length > 2 && bytes[0] === 10) {
      let len = 0;
      let shift = 0;
      let pos = 1;
      while (pos < bytes.length) {
        const b = bytes[pos++];
        len |= (b & 127) << shift;
        if ((b & 128) === 0) break;
        shift += 7;
      }
      if (len > 0 && pos + len <= bytes.length) {
        const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(pos, pos + len)).trim();
        if (text && TAIWAN_ADDR_HINT_RE.test(text)) {
          return text;
        }
      }
    }
  } catch {
  }
  return "";
}
function cleanPlaceSegment(segment) {
  return safeDecode(segment).replace(/\b(No\.?\s*\d+(?:\s*[-–—]\s*\d+)?)號\b/gi, "$1").replace(/\b(No\.?\s*\d+(?:\s*[-–—]\s*\d+)?)號(?=[,\s]|$)/gi, "$1").trim();
}
function isShortGoogleMapsUrl(rawUrl) {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.toLowerCase() === "maps.app.goo.gl") return true;
    if (u.hostname.toLowerCase() === "goo.gl" && u.pathname.startsWith("/maps")) return true;
    return false;
  } catch {
    return false;
  }
}
function isGoogleMapsUrl(u) {
  if (SHORT_MAPS_HOST_RE.test(u.hostname)) {
    return u.hostname.toLowerCase() === "maps.app.goo.gl" || u.pathname.startsWith("/maps");
  }
  if (!GOOGLE_MAPS_HOST_RE.test(u.hostname)) return false;
  return u.hostname.toLowerCase().startsWith("maps.") || u.pathname.startsWith("/maps") || u.searchParams.has("q") || u.searchParams.has("query");
}
function unwrapConsentUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.toLowerCase() === "consent.google.com") {
      const cont = u.searchParams.get("continue");
      if (cont) return cont;
    }
  } catch {
  }
  return rawUrl;
}
function parseGoogleMapsInput(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: "" };
  }
  const urlMatch = URL_IN_TEXT_RE.exec(trimmed);
  if (!urlMatch) {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: trimmed };
  }
  const rawUrl = unwrapConsentUrl(urlMatch[0]);
  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: trimmed };
  }
  if (!isGoogleMapsUrl(parsedUrl)) {
    return { isGoogleMapsUrl: false, isShortUrl: false, extractedQuery: trimmed };
  }
  let coordinates;
  const pinMatch = PIN_COORDS_RE.exec(rawUrl);
  const atMatch = AT_COORDS_RE.exec(parsedUrl.pathname);
  const coordSource = pinMatch ?? atMatch;
  if (coordSource) {
    const lat = Number.parseFloat(coordSource[1]);
    const lng = Number.parseFloat(coordSource[2]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      coordinates = { lat, lng };
    }
  }
  const textWithoutUrl = trimmed.replace(rawUrl, "").trim();
  if (textWithoutUrl) {
    const lines = textWithoutUrl.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let bestLine = "";
    let bestScore = 0;
    for (const line of lines) {
      let score = 0;
      if (/(?:[路街道段巷弄號樓]|郵局|信箱|\b(?:No\.?|Rd\.?|St\.?|Sec\.?|Ln\.?|Aly\.?)\b)/i.test(line)) score += 3;
      if (/(?:[區鄉鎮]|\b(?:Dist\.?|Township)\b)/i.test(line)) score += 2;
      if (/(?:[縣市]|\b(?:City|County|Taiwan)\b)/i.test(line)) score += 1;
      if (/^\d{3,6}\s*/.test(line)) score += 2;
      if (score > bestScore) {
        bestScore = score;
        bestLine = line;
      }
    }
    if (bestLine && TAIWAN_ADDR_HINT_RE.test(bestLine)) {
      return {
        isGoogleMapsUrl: true,
        isShortUrl: false,
        sourceUrl: rawUrl,
        extractedQuery: bestLine,
        coordinates
      };
    }
  }
  if (isShortGoogleMapsUrl(rawUrl)) {
    return {
      isGoogleMapsUrl: true,
      isShortUrl: true,
      sourceUrl: rawUrl,
      extractedQuery: "",
      coordinates
    };
  }
  const data15sAddr = extractAddressFromData15s(rawUrl);
  if (data15sAddr) {
    return {
      isGoogleMapsUrl: true,
      isShortUrl: false,
      sourceUrl: rawUrl,
      extractedQuery: data15sAddr,
      coordinates
    };
  }
  for (const key of ["query", "q", "destination", "daddr"]) {
    const val = parsedUrl.searchParams.get(key);
    if (val) {
      const decoded = safeDecode(val);
      const coordMatch = COORDS_ONLY_RE.exec(decoded);
      if (coordMatch) {
        coordinates = {
          lat: Number.parseFloat(coordMatch[1]),
          lng: Number.parseFloat(coordMatch[2])
        };
      } else if (decoded) {
        return {
          isGoogleMapsUrl: true,
          isShortUrl: false,
          sourceUrl: rawUrl,
          extractedQuery: decoded,
          coordinates
        };
      }
    }
  }
  const placeMatch = /\/maps\/(?:place|search)\/([^/]+)/i.exec(parsedUrl.pathname);
  if (placeMatch?.[1]) {
    const decoded = cleanPlaceSegment(placeMatch[1]);
    const coordMatch = COORDS_ONLY_RE.exec(decoded);
    if (coordMatch) {
      coordinates = {
        lat: Number.parseFloat(coordMatch[1]),
        lng: Number.parseFloat(coordMatch[2])
      };
    } else if (decoded && !decoded.startsWith("@") && !decoded.startsWith("data=")) {
      return {
        isGoogleMapsUrl: true,
        isShortUrl: false,
        sourceUrl: rawUrl,
        extractedQuery: decoded,
        coordinates
      };
    }
  }
  const dirMatch = /\/maps\/dir\/(.+)$/i.exec(parsedUrl.pathname);
  if (dirMatch?.[1]) {
    const segments = dirMatch[1].split("/").map((s) => safeDecode(s)).filter((s) => s && !s.startsWith("@") && !s.startsWith("data="));
    const destination = segments[segments.length - 1];
    if (destination && !COORDS_ONLY_RE.test(destination)) {
      return {
        isGoogleMapsUrl: true,
        isShortUrl: false,
        sourceUrl: rawUrl,
        extractedQuery: destination,
        coordinates
      };
    }
  }
  return {
    isGoogleMapsUrl: true,
    isShortUrl: false,
    sourceUrl: rawUrl,
    extractedQuery: "",
    coordinates
  };
}

// src/core/japan.ts
var TRAD_TO_JP_MAP = {
  \u7E23: "\u770C",
  \u5340: "\u533A",
  \u5EE3: "\u5E83",
  \u6F80: "\u6E0B",
  \u6FA4: "\u6CA2",
  \u9A5B: "\u99C5",
  \u6AFB: "\u685C",
  \u6FF1: "\u6D5C",
  \u6DFA: "\u6D45",
  \u908A: "\u8FBA",
  \u69AE: "\u6804",
  \u570B: "\u56FD",
  \u5CF6: "\u5CF6",
  \u5D8B: "\u5CF6",
  \u95DC: "\u95A2",
  \u8C50: "\u8C4A",
  \u9F8D: "\u7ADC",
  \u6A6B: "\u6A2A",
  \u975C: "\u9759",
  \u5CA1: "\u5CA1",
  \u5D0E: "\u5D0E",
  \u9E7D: "\u5869",
  \u9435: "\u9244",
  \u842C: "\u4E07",
  \u8207: "\u4E0E",
  \u9F9C: "\u4E80"
};
var JP_PREF_RE = /(?:北海道|東京都|京都府|大阪府|(?:青森|岩手|宮城|秋田|山形|福島|茨城|栃木|群馬|埼玉|千葉|神奈川|新潟|富山|石川|福井|山梨|長野|岐阜|静岡|愛知|三重|滋賀|兵庫|奈良|和歌山|鳥取|島根|岡山|広島|山口|徳島|香川|愛媛|高知|福岡|佐賀|長崎|熊本|大分|宮崎|鹿児島|沖縄)[県縣])/;
var JP_ZIP_ONLY_RE = /^\s*〒?\s*(\d{3})\s*[-ー－]?\s*(\d{4})\s*$/;
var JP_ZIP_IN_TEXT_RE = /〒\s*(\d{3})\s*[-ー－]?\s*(\d{4})|\b(\d{3})-(\d{4})\b/;
var HIRAGANA_KATAKANA_RE = /[\u3040-\u30ff]/;
var JP_EN_HINT_RE = /(?:\bJapan\b|\bTokyo\b|\bOsaka\b|\bKyoto\b|\bHokkaido\b|\bKanagawa\b|\bYokohama\b|\bNagoya\b|\bSapporo\b|\bFukuoka\b|\bOkinawa\b|\bShibuya\b|\bShinjuku\b|\bChiyoda\b|\bMinato\b|\bGinza\b|\bUmeda\b|\b[A-Za-z]+-(?:ku|shi|gun|cho|machi|mura|to|fu|ken)\b)/i;
function normalizeJpText(raw) {
  let s = raw.normalize("NFKC").trim();
  let out = "";
  for (const ch of s) {
    out += TRAD_TO_JP_MAP[ch] ?? ch;
  }
  return out.replace(/[−ー―‐–—]/g, "-").replace(/\s+/g, " ").trim();
}
function normalizeEnToken(s) {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
}
function looksLikeJapanInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (JP_ZIP_ONLY_RE.test(trimmed)) return true;
  if (trimmed.includes("\u3012")) return true;
  if (JP_ZIP_IN_TEXT_RE.test(trimmed)) return true;
  if (JP_PREF_RE.test(trimmed)) return true;
  if (HIRAGANA_KATAKANA_RE.test(trimmed)) return true;
  if (/(?:丁目|番地)/.test(trimmed)) return true;
  if (!/[\u4e00-\u9fff]/.test(trimmed) && JP_EN_HINT_RE.test(trimmed)) return true;
  const norm = normalizeJpText(trimmed);
  if (/(?:渋谷区|新宿区|千代田区|港区|品川区|目黒区|世田谷区|豊島区|台東区|墨田区|江東区|杉並区|中野区|文京区|練馬区|板橋区|大田区|北区梅田|中央区銀座)/.test(norm)) {
    return true;
  }
  return false;
}
function formatJpZip(zip7) {
  if (zip7.length === 7) return `${zip7.slice(0, 3)}-${zip7.slice(3)}`;
  return zip7;
}
function formatBlockEn(restJa) {
  if (!restJa) return "";
  let s = restJa.normalize("NFKC").trim();
  s = s.replace(/(\d+)\s*丁目\s*(\d+)\s*(?:番地?|[-−ー])\s*(\d+)\s*号?/g, "$1-$2-$3").replace(/(\d+)\s*丁目\s*(\d+)\s*番地?/g, "$1-$2").replace(/(\d+)\s*丁目/g, "$1-chome").replace(/(\d+)\s*番地?\s*(\d+)\s*号?/g, "$1-$2").replace(/(\d+)\s*番地?/g, "$1").replace(/[−ー―‐–—]/g, "-").trim();
  return s;
}
var JapanPostalEngine = class {
  prefsById = /* @__PURE__ */ new Map();
  prefsByJa = /* @__PURE__ */ new Map();
  prefsByEn = /* @__PURE__ */ new Map();
  citiesById = /* @__PURE__ */ new Map();
  citiesByPrefId = /* @__PURE__ */ new Map();
  citiesByJa = /* @__PURE__ */ new Map();
  citiesByEn = /* @__PURE__ */ new Map();
  townsByZip = /* @__PURE__ */ new Map();
  townsByCityId = /* @__PURE__ */ new Map();
  constructor(tsv) {
    let section = "";
    for (const line of tsv.split(/\r?\n/)) {
      if (!line) continue;
      if (line === "#P") {
        section = "P";
        continue;
      }
      if (line === "#C") {
        section = "C";
        continue;
      }
      if (line === "#T") {
        section = "T";
        continue;
      }
      const parts = line.split("	");
      if (section === "P" && parts.length >= 3) {
        const pref = {
          id: Number.parseInt(parts[0], 10),
          ja: parts[1],
          en: parts[2]
        };
        this.prefsById.set(pref.id, pref);
        this.prefsByJa.set(pref.ja, pref);
        this.prefsByEn.set(normalizeEnToken(pref.en), pref);
        this.prefsByEn.set(normalizeEnToken(`${pref.en} prefecture`), pref);
      } else if (section === "C" && parts.length >= 4) {
        const city = {
          id: Number.parseInt(parts[0], 10),
          prefId: Number.parseInt(parts[1], 10),
          ja: parts[2],
          en: parts[3]
        };
        this.citiesById.set(city.id, city);
        const byPref = this.citiesByPrefId.get(city.prefId) ?? [];
        byPref.push(city);
        this.citiesByPrefId.set(city.prefId, byPref);
        const byJa = this.citiesByJa.get(city.ja) ?? [];
        byJa.push(city);
        this.citiesByJa.set(city.ja, byJa);
        const enKey = normalizeEnToken(city.en);
        const byEn = this.citiesByEn.get(enKey) ?? [];
        byEn.push(city);
        this.citiesByEn.set(enKey, byEn);
        const bareEn = enKey.replace(/-(?:ku|shi|cho|machi|mura|son)$/, "");
        if (bareEn && bareEn !== enKey && !enKey.includes(",")) {
          const byBare = this.citiesByEn.get(bareEn) ?? [];
          byBare.push(city);
          this.citiesByEn.set(bareEn, byBare);
        }
      } else if (section === "T" && parts.length >= 4) {
        const town = {
          zip7: parts[0],
          cityId: Number.parseInt(parts[1], 10),
          ja: parts[2],
          en: parts[3]
        };
        const byZip = this.townsByZip.get(town.zip7) ?? [];
        byZip.push(town);
        this.townsByZip.set(town.zip7, byZip);
        const byCity = this.townsByCityId.get(town.cityId) ?? [];
        byCity.push(town);
        this.townsByCityId.set(town.cityId, byCity);
      }
    }
    for (const list of this.citiesByPrefId.values()) {
      list.sort((a, b) => b.ja.length - a.ja.length);
    }
    for (const list of this.townsByCityId.values()) {
      list.sort((a, b) => b.ja.length - a.ja.length);
    }
  }
  buildOutput(params) {
    const { input, detectedInputLang, zip7, pref, city, town, restJa = "", restEn, country } = params;
    const formattedZip = formatJpZip(zip7);
    const jaAddr = [pref?.ja, city?.ja, town?.ja, restJa].filter(Boolean).join("");
    const jaWithZip = formattedZip && jaAddr ? `\u3012${formattedZip} ${jaAddr}` : jaAddr;
    const blockEn = restEn !== void 0 ? restEn : formatBlockEn(restJa);
    const enMainParts = [];
    if (blockEn && town?.en) {
      enMainParts.push(`${blockEn} ${town.en}`);
    } else if (blockEn) {
      enMainParts.push(blockEn);
    } else if (town?.en) {
      enMainParts.push(town.en);
    }
    if (city?.en) enMainParts.push(city.en);
    if (pref?.en) {
      enMainParts.push(formattedZip ? `${pref.en} ${formattedZip}` : pref.en);
    }
    const enNoCountry = enMainParts.join(", ");
    const enFull = enNoCountry && country ? `${enNoCountry}, ${country}` : enNoCountry;
    const zhParts = {};
    if (pref?.ja) zhParts.city = pref.ja;
    if (city?.ja) zhParts.district = city.ja;
    if (town?.ja) zhParts.road = town.ja;
    if (restJa) zhParts.number = restJa;
    return {
      country: "JP",
      input,
      detectedInputLang,
      zipcode: formattedZip,
      zipcode3: zip7.length >= 3 ? zip7.slice(0, 3) : "",
      zipcode6: "",
      zipcode7: zip7.length === 7 ? zip7 : "",
      resolution: zip7.length === 7 ? "seven-digit" : pref || city ? "prefix" : "none",
      source: zip7.length === 7 || pref || city ? "jp-postal" : "none",
      chineseAddress: jaAddr,
      chineseAddressWithZip: jaWithZip,
      englishAddress: enFull,
      englishAddressNoCountry: enNoCountry,
      englishComplete: Boolean(enNoCountry && pref),
      untranslated: [],
      zhParts,
      enParts: {
        city: pref?.en,
        district: city?.en,
        road: town?.en,
        number: blockEn || void 0,
        zipcode: formattedZip || void 0
      },
      googleMapsUrl: buildGoogleMapsUrl(jaWithZip || enFull || input),
      googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(jaWithZip || enFull || input)
    };
  }
  resolve(rawInput, options = {}) {
    const input = rawInput.trim();
    const jpCountry = options.country === null ? null : options.country === void 0 || options.country === "Taiwan (R.O.C.)" ? "Japan" : options.country;
    const pureZip = JP_ZIP_ONLY_RE.exec(input);
    if (pureZip) {
      const zip7 = `${pureZip[1]}${pureZip[2]}`;
      const hits = this.townsByZip.get(zip7);
      if (hits && hits.length > 0) {
        const town2 = hits[0];
        const city2 = this.citiesById.get(town2.cityId);
        const pref2 = city2 ? this.prefsById.get(city2.prefId) : void 0;
        return this.buildOutput({
          input,
          detectedInputLang: "zip",
          zip7,
          pref: pref2,
          city: city2,
          town: town2,
          country: jpCountry
        });
      }
      return this.buildOutput({
        input,
        detectedInputLang: "zip",
        zip7: "",
        country: jpCountry
      });
    }
    if (!/[\u4e00-\u9fff\u3040-\u30ff]/.test(input)) {
      return this.resolveEnglish(input, jpCountry);
    }
    const norm = normalizeJpText(input);
    let zipHint = "";
    const zipMatch = JP_ZIP_IN_TEXT_RE.exec(norm);
    if (zipMatch) {
      zipHint = zipMatch[1] ? `${zipMatch[1]}${zipMatch[2]}` : `${zipMatch[3]}${zipMatch[4]}`;
    }
    let rest = norm.replace(/〒?\s*\d{3}-?\d{4}\s*/g, "").replace(/^日本\s*/, "").replace(/\s+/g, "").trim();
    let pref;
    for (const [prefJa, p] of this.prefsByJa.entries()) {
      if (rest.startsWith(prefJa)) {
        pref = p;
        rest = rest.slice(prefJa.length);
        break;
      }
    }
    let city;
    if (pref) {
      const candidates = this.citiesByPrefId.get(pref.id) ?? [];
      for (const c of candidates) {
        if (rest.startsWith(c.ja)) {
          city = c;
          rest = rest.slice(c.ja.length);
          break;
        }
      }
    } else {
      let bestCity;
      for (const [cityJa, list] of this.citiesByJa.entries()) {
        if (rest.startsWith(cityJa) && (!bestCity || cityJa.length > bestCity.ja.length)) {
          bestCity = list[0];
        }
      }
      if (bestCity) {
        city = bestCity;
        pref = this.prefsById.get(bestCity.prefId);
        rest = rest.slice(bestCity.ja.length);
      }
    }
    let town;
    let resolvedZip = "";
    if (city) {
      const towns = this.townsByCityId.get(city.id) ?? [];
      for (const t of towns) {
        if (t.ja && rest.startsWith(t.ja)) {
          town = t;
          resolvedZip = t.zip7;
          rest = rest.slice(t.ja.length);
          break;
        }
      }
      if (!town) {
        const defaultTown = towns.find((t) => t.ja === "");
        if (defaultTown) {
          resolvedZip = defaultTown.zip7;
        }
      }
    }
    if (!resolvedZip && zipHint && this.townsByZip.has(zipHint)) {
      const hit = this.townsByZip.get(zipHint)[0];
      town = town ?? hit;
      city = city ?? this.citiesById.get(hit.cityId);
      pref = pref ?? (city ? this.prefsById.get(city.prefId) : void 0);
      resolvedZip = zipHint;
    }
    return this.buildOutput({
      input,
      detectedInputLang: "ja",
      zip7: resolvedZip,
      pref,
      city,
      town,
      restJa: rest,
      country: jpCountry
    });
  }
  resolveEnglish(input, jpCountry) {
    let text = input.replace(/,?\s*Japan\s*$/i, "").trim();
    let zipHint = "";
    const zipMatch = text.match(/(?:^|[\s,])(\d{3})-?(\d{4})(?=\s*$|\s*,)/);
    if (zipMatch) {
      zipHint = `${zipMatch[1]}${zipMatch[2]}`;
      text = text.replace(zipMatch[0], " ").replace(/\s+,/g, ",").trim();
    }
    const segments = text.split(",").map((s) => s.trim()).filter(Boolean);
    let pref;
    let city;
    const remaining = [];
    for (let i = segments.length - 1; i >= 0; i--) {
      const seg = segments[i];
      const norm = normalizeEnToken(seg.replace(/\b\d{3}-?\d{4}\b/, "").trim());
      if (!pref) {
        const pHit = this.prefsByEn.get(norm);
        if (pHit) {
          pref = pHit;
          continue;
        }
      }
      if (!city) {
        const prevSeg = i > 0 ? normalizeEnToken(segments[i - 1]) : "";
        const compoundKey = prevSeg ? `${prevSeg} ${norm}` : "";
        const compoundHit = compoundKey ? this.citiesByEn.get(compoundKey) : void 0;
        if (compoundHit && compoundHit.length > 0) {
          city = pref ? compoundHit.find((c) => c.prefId === pref.id) ?? compoundHit[0] : compoundHit[0];
          pref = pref ?? this.prefsById.get(city.prefId);
          i--;
          continue;
        }
        const cHits = this.citiesByEn.get(norm);
        if (cHits && cHits.length > 0) {
          city = pref ? cHits.find((c) => c.prefId === pref.id) ?? cHits[0] : cHits[0];
          pref = pref ?? this.prefsById.get(city.prefId);
          continue;
        }
      }
      remaining.unshift(seg);
    }
    let town;
    let blockRest = "";
    if (city && remaining.length > 0) {
      const towns = this.townsByCityId.get(city.id) ?? [];
      for (const seg of remaining) {
        const numLead = /^(\d+(?:-\d+)*(?:\s*[A-Za-z0-9#-]*)?)\s+(.+)$/.exec(seg);
        const numTrail = /^([A-Za-z\s-]+?)\s+(\d+(?:-\d+)*)$/.exec(seg);
        const candidatesToTry = [
          { townStr: seg, numStr: "" },
          ...numLead ? [{ townStr: numLead[2], numStr: numLead[1] }] : [],
          ...numTrail ? [{ townStr: numTrail[1], numStr: numTrail[2] }] : []
        ];
        for (const cand of candidatesToTry) {
          const normTown = normalizeEnToken(cand.townStr).replace(/[\s-]/g, "");
          const hit = towns.find(
            (t) => t.en && normalizeEnToken(t.en).replace(/[\s-]/g, "") === normTown
          );
          if (hit) {
            town = hit;
            if (cand.numStr) blockRest = cand.numStr;
            break;
          }
        }
        if (town) break;
      }
      if (!blockRest && remaining.length > 1) {
        const numSeg = remaining.find((s) => /^\d+(?:-\d+)*$/.test(s.trim()));
        if (numSeg) blockRest = numSeg.trim();
      }
    }
    let resolvedZip = town?.zip7 ?? "";
    if (!resolvedZip && zipHint && this.townsByZip.has(zipHint)) {
      const hit = this.townsByZip.get(zipHint)[0];
      town = town ?? hit;
      city = city ?? this.citiesById.get(hit.cityId);
      pref = pref ?? (city ? this.prefsById.get(city.prefId) : void 0);
      resolvedZip = zipHint;
    }
    return this.buildOutput({
      input,
      detectedInputLang: "en",
      zip7: resolvedZip,
      pref,
      city,
      town,
      restJa: blockRest,
      restEn: blockRest,
      country: jpCountry
    });
  }
};

// src/core/landmarks.ts
var OFFLINE_LANDMARKS = [
  // Taiwan landmarks
  {
    name: "\u53F0\u5317101",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u4FE1\u7FA9\u5340\u4FE1\u7FA9\u8DEF\u4E94\u6BB57\u865F",
    aliases: ["101", "\u53F0\u5317101", "\u81FA\u5317101", "\u53F0\u5317101\u5927\u6A13", "\u81FA\u5317101\u5927\u6A13", "taipei 101", "taipei101"]
  },
  {
    name: "\u53F0\u5317\u8ECA\u7AD9",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u4E2D\u6B63\u5340\u5317\u5E73\u897F\u8DEF3\u865F",
    aliases: ["\u53F0\u5317\u8ECA\u7AD9", "\u81FA\u5317\u8ECA\u7AD9", "\u53F0\u5317\u706B\u8ECA\u7AD9", "\u81FA\u5317\u706B\u8ECA\u7AD9", "\u5317\u8ECA", "taipei station", "taipei main station"]
  },
  {
    name: "\u53F0\u5317\u5E02\u653F\u5E9C",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u4FE1\u7FA9\u5340\u5E02\u5E9C\u8DEF1\u865F",
    aliases: ["\u53F0\u5317\u5E02\u653F\u5E9C", "\u81FA\u5317\u5E02\u653F\u5E9C", "taipei city hall"]
  },
  {
    name: "\u7E3D\u7D71\u5E9C",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u4E2D\u6B63\u5340\u91CD\u6176\u5357\u8DEF\u4E00\u6BB5122\u865F",
    aliases: ["\u7E3D\u7D71\u5E9C", "\u4E2D\u83EF\u6C11\u570B\u7E3D\u7D71\u5E9C", "presidential office", "presidential office building"]
  },
  {
    name: "\u6843\u5712\u570B\u969B\u6A5F\u5834",
    country: "TW",
    address: "\u6843\u5712\u5E02\u5927\u5712\u5340\u822A\u7AD9\u5357\u8DEF9\u865F",
    aliases: ["\u6843\u5712\u6A5F\u5834", "\u6843\u5712\u570B\u969B\u6A5F\u5834", "\u6843\u6A5F", "tpe", "taoyuan airport", "taoyuan international airport"]
  },
  {
    name: "\u53F0\u5317\u677E\u5C71\u6A5F\u5834",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u677E\u5C71\u5340\u6566\u5316\u5317\u8DEF340\u4E4B9\u865F",
    aliases: ["\u677E\u5C71\u6A5F\u5834", "\u53F0\u5317\u677E\u5C71\u6A5F\u5834", "\u81FA\u5317\u677E\u5C71\u6A5F\u5834", "tsa", "songshan airport"]
  },
  {
    name: "\u570B\u7ACB\u6545\u5BAE\u535A\u7269\u9662",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u58EB\u6797\u5340\u81F3\u5584\u8DEF\u4E8C\u6BB5221\u865F",
    aliases: ["\u6545\u5BAE", "\u6545\u5BAE\u535A\u7269\u9662", "\u570B\u7ACB\u6545\u5BAE\u535A\u7269\u9662", "\u53F0\u5317\u6545\u5BAE", "national palace museum"]
  },
  {
    name: "\u4E2D\u6B63\u7D00\u5FF5\u5802",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u4E2D\u6B63\u5340\u4E2D\u5C71\u5357\u8DEF21\u865F",
    aliases: ["\u4E2D\u6B63\u7D00\u5FF5\u5802", "\u81EA\u7531\u5EE3\u5834", "chiang kai-shek memorial hall", "cksmh"]
  },
  {
    name: "\u897F\u9580\u753A",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u842C\u83EF\u5340\u6210\u90FD\u8DEF10\u865F",
    aliases: ["\u897F\u9580\u753A", "\u897F\u9580\u7AD9", "\u897F\u9580\u7D05\u6A13", "ximending", "ximen"]
  },
  {
    name: "\u570B\u7ACB\u81FA\u7063\u5927\u5B78",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u5927\u5B89\u5340\u7F85\u65AF\u798F\u8DEF\u56DB\u6BB51\u865F",
    aliases: ["\u53F0\u5927", "\u81FA\u5927", "\u53F0\u7063\u5927\u5B78", "\u81FA\u7063\u5927\u5B78", "\u570B\u7ACB\u53F0\u7063\u5927\u5B78", "\u570B\u7ACB\u81FA\u7063\u5927\u5B78", "ntu", "national taiwan university"]
  },
  {
    name: "\u677F\u6A4B\u8ECA\u7AD9",
    country: "TW",
    address: "\u65B0\u5317\u5E02\u677F\u6A4B\u5340\u7E23\u6C11\u5927\u9053\u4E8C\u6BB57\u865F",
    aliases: ["\u677F\u6A4B\u8ECA\u7AD9", "\u677F\u6A4B\u706B\u8ECA\u7AD9", "banqiao station"]
  },
  {
    name: "\u65B0\u7AF9\u8ECA\u7AD9",
    country: "TW",
    address: "\u65B0\u7AF9\u5E02\u6771\u5340\u4E2D\u83EF\u8DEF\u4E8C\u6BB5445\u865F",
    aliases: ["\u65B0\u7AF9\u8ECA\u7AD9", "\u65B0\u7AF9\u706B\u8ECA\u7AD9", "hsinchu station"]
  },
  {
    name: "\u9AD8\u9435\u65B0\u7AF9\u7AD9",
    country: "TW",
    address: "\u65B0\u7AF9\u7E23\u7AF9\u5317\u5E02\u9AD8\u9435\u4E03\u8DEF6\u865F",
    aliases: ["\u9AD8\u9435\u65B0\u7AF9\u7AD9", "\u65B0\u7AF9\u9AD8\u9435\u7AD9", "\u65B0\u7AF9\u9AD8\u9435", "thsr hsinchu"]
  },
  {
    name: "\u53F0\u4E2D\u8ECA\u7AD9",
    country: "TW",
    address: "\u81FA\u4E2D\u5E02\u4E2D\u5340\u53F0\u7063\u5927\u9053\u4E00\u6BB51\u865F",
    aliases: ["\u53F0\u4E2D\u8ECA\u7AD9", "\u81FA\u4E2D\u8ECA\u7AD9", "\u53F0\u4E2D\u706B\u8ECA\u7AD9", "\u81FA\u4E2D\u706B\u8ECA\u7AD9", "taichung station"]
  },
  {
    name: "\u9AD8\u9435\u53F0\u4E2D\u7AD9",
    country: "TW",
    address: "\u81FA\u4E2D\u5E02\u70CF\u65E5\u5340\u7AD9\u5340\u4E8C\u8DEF8\u865F",
    aliases: ["\u9AD8\u9435\u53F0\u4E2D\u7AD9", "\u9AD8\u9435\u81FA\u4E2D\u7AD9", "\u53F0\u4E2D\u9AD8\u9435\u7AD9", "\u70CF\u65E5\u9AD8\u9435\u7AD9", "thsr taichung"]
  },
  {
    name: "\u9022\u7532\u591C\u5E02",
    country: "TW",
    address: "\u81FA\u4E2D\u5E02\u897F\u5C6F\u5340\u6587\u83EF\u8DEF",
    aliases: ["\u9022\u7532\u591C\u5E02", "\u9022\u7532", "fengjia night market"]
  },
  {
    name: "\u53F0\u5357\u8ECA\u7AD9",
    country: "TW",
    address: "\u81FA\u5357\u5E02\u6771\u5340\u5317\u9580\u8DEF\u4E8C\u6BB54\u865F",
    aliases: ["\u53F0\u5357\u8ECA\u7AD9", "\u81FA\u5357\u8ECA\u7AD9", "\u53F0\u5357\u706B\u8ECA\u7AD9", "\u81FA\u5357\u706B\u8ECA\u7AD9", "tainan station"]
  },
  {
    name: "\u9AD8\u96C4\u8ECA\u7AD9",
    country: "TW",
    address: "\u9AD8\u96C4\u5E02\u4E09\u6C11\u5340\u5EFA\u570B\u4E8C\u8DEF318\u865F",
    aliases: ["\u9AD8\u96C4\u8ECA\u7AD9", "\u9AD8\u96C4\u706B\u8ECA\u7AD9", "kaohsiung station"]
  },
  {
    name: "\u9AD8\u9435\u5DE6\u71DF\u7AD9",
    country: "TW",
    address: "\u9AD8\u96C4\u5E02\u5DE6\u71DF\u5340\u9AD8\u9435\u8DEF105\u865F",
    aliases: ["\u9AD8\u9435\u5DE6\u71DF\u7AD9", "\u5DE6\u71DF\u9AD8\u9435\u7AD9", "\u5DE6\u71DF\u7AD9", "thsr zuoying"]
  },
  {
    name: "\u9AD8\u96C4\u570B\u969B\u6A5F\u5834",
    country: "TW",
    address: "\u9AD8\u96C4\u5E02\u5C0F\u6E2F\u5340\u4E2D\u5C71\u56DB\u8DEF2\u865F",
    aliases: ["\u5C0F\u6E2F\u6A5F\u5834", "\u9AD8\u96C4\u6A5F\u5834", "\u9AD8\u96C4\u570B\u969B\u6A5F\u5834", "khh", "kaohsiung airport"]
  },
  {
    name: "\u58EB\u6797\u591C\u5E02",
    country: "TW",
    address: "\u81FA\u5317\u5E02\u58EB\u6797\u5340\u57FA\u6CB3\u8DEF101\u865F",
    aliases: ["\u58EB\u6797\u591C\u5E02", "shilin night market"]
  },
  {
    name: "\u4E5D\u4EFD\u8001\u8857",
    country: "TW",
    address: "\u65B0\u5317\u5E02\u745E\u82B3\u5340\u57FA\u5C71\u8857",
    aliases: ["\u4E5D\u4EFD", "\u4E5D\u4EFD\u8001\u8857", "jiufen", "jiufen old street"]
  },
  {
    name: "\u6DE1\u6C34\u8001\u8857",
    country: "TW",
    address: "\u65B0\u5317\u5E02\u6DE1\u6C34\u5340\u4E2D\u6B63\u8DEF1\u865F",
    aliases: ["\u6DE1\u6C34\u8001\u8857", "\u6DE1\u6C34\u8ECA\u7AD9", "\u6DE1\u6C34\u7AD9", "tamsui", "tamsui old street"]
  },
  // Japan landmarks
  {
    name: "\u6771\u4EAC\u99C5\uFF08\u6771\u4EAC\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u5343\u4EE3\u7530\u533A\u4E38\u306E\u51851-9-1",
    aliases: ["\u6771\u4EAC\u8ECA\u7AD9", "\u6771\u4EAC\u99C5", "\u6771\u4EAC\u7AD9", "tokyo station"]
  },
  {
    name: "\u6771\u4EAC\u30BF\u30EF\u30FC\uFF08\u6771\u4EAC\u9435\u5854\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u6E2F\u533A\u829D\u516C\u57124-2-8",
    aliases: ["\u6771\u4EAC\u9435\u5854", "\u6771\u4EAC\u9244\u5854", "\u6771\u4EAC\u30BF\u30EF\u30FC", "tokyo tower"]
  },
  {
    name: "\u6771\u4EAC\u30B9\u30AB\u30A4\u30C4\u30EA\u30FC\uFF08\u6771\u4EAC\u6674\u7A7A\u5854\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u58A8\u7530\u533A\u62BC\u4E0A1-1-2",
    aliases: ["\u6674\u7A7A\u5854", "\u6771\u4EAC\u6674\u7A7A\u5854", "\u6771\u4EAC\u30B9\u30AB\u30A4\u30C4\u30EA\u30FC", "\u30B9\u30AB\u30A4\u30C4\u30EA\u30FC", "tokyo skytree", "skytree"]
  },
  {
    name: "\u6D45\u8349\u5BFA\uFF08\u6DFA\u8349\u5BFA\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u53F0\u6771\u533A\u6D45\u83492-3-1",
    aliases: ["\u6DFA\u8349\u5BFA", "\u6D45\u8349\u5BFA", "\u96F7\u9580", "sensoji", "senso-ji", "kaminarimon"]
  },
  {
    name: "\u65B0\u5BBF\u99C5\uFF08\u65B0\u5BBF\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u65B0\u5BBF\u533A\u65B0\u5BBF3-38-1",
    aliases: ["\u65B0\u5BBF\u8ECA\u7AD9", "\u65B0\u5BBF\u99C5", "\u65B0\u5BBF\u7AD9", "shinjuku station"]
  },
  {
    name: "\u6E0B\u8C37\u99C5\uFF08\u6F80\u8C37\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u6E0B\u8C37\u533A\u9053\u7384\u57422-1-1",
    aliases: ["\u6F80\u8C37\u8ECA\u7AD9", "\u6E0B\u8C37\u99C5", "\u6F80\u8C37\u7AD9", "\u6E0B\u8C37\u8ECA\u7AD9", "shibuya station"]
  },
  {
    name: "\u4E0A\u91CE\u99C5\uFF08\u4E0A\u91CE\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u53F0\u6771\u533A\u4E0A\u91CE7-1-1",
    aliases: ["\u4E0A\u91CE\u8ECA\u7AD9", "\u4E0A\u91CE\u99C5", "\u4E0A\u91CE\u7AD9", "ueno station"]
  },
  {
    name: "\u79CB\u8449\u539F\u99C5\uFF08\u79CB\u8449\u539F\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u5343\u4EE3\u7530\u533A\u5916\u795E\u75301-17-6",
    aliases: ["\u79CB\u8449\u539F", "\u79CB\u8449\u539F\u8ECA\u7AD9", "\u79CB\u8449\u539F\u99C5", "\u79CB\u8449\u539F\u7AD9", "akihabara", "akihabara station"]
  },
  {
    name: "\u6771\u4EAC\u30C7\u30A3\u30BA\u30CB\u30FC\u30E9\u30F3\u30C9\uFF08\u6771\u4EAC\u8FEA\u58EB\u5C3C\u6A02\u5712\uFF09",
    country: "JP",
    address: "\u5343\u8449\u770C\u6D66\u5B89\u5E02\u821E\u6D5C1-1",
    aliases: ["\u6771\u4EAC\u8FEA\u58EB\u5C3C", "\u6771\u4EAC\u8FEA\u58EB\u5C3C\u6A02\u5712", "\u6771\u4EAC\u30C7\u30A3\u30BA\u30CB\u30FC\u30E9\u30F3\u30C9", "tokyo disneyland", "disneyland tokyo"]
  },
  {
    name: "\u6210\u7530\u56FD\u969B\u7A7A\u6E2F\uFF08\u6210\u7530\u6A5F\u5834\uFF09",
    country: "JP",
    address: "\u5343\u8449\u770C\u6210\u7530\u5E02\u53E4\u8FBC1-1",
    aliases: ["\u6210\u7530\u6A5F\u5834", "\u6210\u7530\u7A7A\u6E2F", "\u6210\u7530\u570B\u969B\u6A5F\u5834", "\u6210\u7530\u56FD\u969B\u7A7A\u6E2F", "nrt", "narita airport"]
  },
  {
    name: "\u7FBD\u7530\u7A7A\u6E2F\uFF08\u7FBD\u7530\u6A5F\u5834\uFF09",
    country: "JP",
    address: "\u6771\u4EAC\u90FD\u5927\u7530\u533A\u7FBD\u7530\u7A7A\u6E2F3-3-2",
    aliases: ["\u7FBD\u7530\u6A5F\u5834", "\u7FBD\u7530\u7A7A\u6E2F", "\u7FBD\u7530\u570B\u969B\u6A5F\u5834", "hnd", "haneda airport"]
  },
  {
    name: "\u5927\u962A\u99C5\uFF08\u5927\u962A\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u5927\u962A\u5E9C\u5927\u962A\u5E02\u5317\u533A\u6885\u75303-1-1",
    aliases: ["\u5927\u962A\u8ECA\u7AD9", "\u5927\u962A\u99C5", "\u5927\u962A\u7AD9", "osaka station"]
  },
  {
    name: "\u96E3\u6CE2\u99C5\uFF08\u96E3\u6CE2\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u5927\u962A\u5E9C\u5927\u962A\u5E02\u4E2D\u592E\u533A\u96E3\u6CE25-1-60",
    aliases: ["\u96E3\u6CE2\u8ECA\u7AD9", "\u96E3\u6CE2\u99C5", "\u306A\u3093\u3070\u99C5", "\u96E3\u6CE2\u7AD9", "namba station"]
  },
  {
    name: "\u9053\u9813\u5800",
    country: "JP",
    address: "\u5927\u962A\u5E9C\u5927\u962A\u5E02\u4E2D\u592E\u533A\u9053\u9813\u58001-9",
    aliases: ["\u9053\u9813\u5800", "\u9053\u9813\u5800\u56FA\u529B\u679C", "dotonbori"]
  },
  {
    name: "\u5927\u962A\u57CE",
    country: "JP",
    address: "\u5927\u962A\u5E9C\u5927\u962A\u5E02\u4E2D\u592E\u533A\u5927\u962A\u57CE1-1",
    aliases: ["\u5927\u962A\u57CE", "osaka castle"]
  },
  {
    name: "\u30E6\u30CB\u30D0\u30FC\u30B5\u30EB\u30FB\u30B9\u30BF\u30B8\u30AA\u30FB\u30B8\u30E3\u30D1\u30F3\uFF08\u65E5\u672C\u74B0\u7403\u5F71\u57CE\uFF09",
    country: "JP",
    address: "\u5927\u962A\u5E9C\u5927\u962A\u5E02\u6B64\u82B1\u533A\u685C\u5CF62-1-33",
    aliases: ["\u74B0\u7403\u5F71\u57CE", "\u65E5\u672C\u74B0\u7403\u5F71\u57CE", "\u5927\u962A\u74B0\u7403\u5F71\u57CE", "usj", "universal studios japan", "\u30E6\u30CB\u30D0\u30FC\u30B5\u30EB\u30FB\u30B9\u30BF\u30B8\u30AA\u30FB\u30B8\u30E3\u30D1\u30F3"]
  },
  {
    name: "\u95A2\u897F\u56FD\u969B\u7A7A\u6E2F\uFF08\u95DC\u897F\u6A5F\u5834\uFF09",
    country: "JP",
    address: "\u5927\u962A\u5E9C\u6CC9\u4F50\u91CE\u5E02\u6CC9\u5DDE\u7A7A\u6E2F\u53171",
    aliases: ["\u95DC\u897F\u6A5F\u5834", "\u95A2\u897F\u7A7A\u6E2F", "\u95DC\u897F\u570B\u969B\u6A5F\u5834", "\u95A2\u897F\u56FD\u969B\u7A7A\u6E2F", "kix", "kansai airport"]
  },
  {
    name: "\u4EAC\u90FD\u99C5\uFF08\u4EAC\u90FD\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u4EAC\u90FD\u5E9C\u4EAC\u90FD\u5E02\u4E0B\u4EAC\u533A\u6771\u5869\u5C0F\u8DEF\u753A",
    aliases: ["\u4EAC\u90FD\u8ECA\u7AD9", "\u4EAC\u90FD\u99C5", "\u4EAC\u90FD\u7AD9", "kyoto station"]
  },
  {
    name: "\u6E05\u6C34\u5BFA",
    country: "JP",
    address: "\u4EAC\u90FD\u5E9C\u4EAC\u90FD\u5E02\u6771\u5C71\u533A\u6E05\u6C341-294",
    aliases: ["\u6E05\u6C34\u5BFA", "kiyomizu-dera", "kiyomizudera", "kiyomizu temple"]
  },
  {
    name: "\u4F0F\u898B\u7A32\u8377\u5927\u793E\uFF08\u4F0F\u898B\u7A3B\u8377\u5927\u793E\uFF09",
    country: "JP",
    address: "\u4EAC\u90FD\u5E9C\u4EAC\u90FD\u5E02\u4F0F\u898B\u533A\u6DF1\u8349\u85AE\u4E4B\u5185\u753A68",
    aliases: ["\u4F0F\u898B\u7A3B\u8377", "\u4F0F\u898B\u7A3B\u8377\u5927\u793E", "\u4F0F\u898B\u7A32\u8377\u5927\u793E", "fushimi inari", "fushimi inari taisha"]
  },
  {
    name: "\u672D\u5E4C\u99C5\uFF08\u672D\u5E4C\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u5317\u6D77\u9053\u672D\u5E4C\u5E02\u5317\u533A\u5317\u516D\u6761\u897F4",
    aliases: ["\u672D\u5E4C\u8ECA\u7AD9", "\u672D\u5E4C\u99C5", "\u672D\u5E4C\u7AD9", "sapporo station"]
  },
  {
    name: "\u65B0\u5343\u6B73\u7A7A\u6E2F\uFF08\u65B0\u5343\u6B72\u6A5F\u5834\uFF09",
    country: "JP",
    address: "\u5317\u6D77\u9053\u5343\u6B73\u5E02\u7F8E\u3005",
    aliases: ["\u65B0\u5343\u6B72\u6A5F\u5834", "\u65B0\u5343\u6B73\u7A7A\u6E2F", "cts", "new chitose airport"]
  },
  {
    name: "\u535A\u591A\u99C5\uFF08\u535A\u591A\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u798F\u5CA1\u770C\u798F\u5CA1\u5E02\u535A\u591A\u533A\u535A\u591A\u99C5\u4E2D\u592E\u88571-1",
    aliases: ["\u535A\u591A\u8ECA\u7AD9", "\u535A\u591A\u99C5", "\u535A\u591A\u7AD9", "hakata station"]
  },
  {
    name: "\u540D\u53E4\u5C4B\u99C5\uFF08\u540D\u53E4\u5C4B\u8ECA\u7AD9\uFF09",
    country: "JP",
    address: "\u611B\u77E5\u770C\u540D\u53E4\u5C4B\u5E02\u4E2D\u6751\u533A\u540D\u99C51-1-4",
    aliases: ["\u540D\u53E4\u5C4B\u8ECA\u7AD9", "\u540D\u53E4\u5C4B\u99C5", "\u540D\u53E4\u5C4B\u7AD9", "nagoya station"]
  },
  {
    name: "\u90A3\u8987\u7A7A\u6E2F\uFF08\u90A3\u9738\u6A5F\u5834\uFF09",
    country: "JP",
    address: "\u6C96\u7E04\u770C\u90A3\u8987\u5E02\u93E1\u6C34150",
    aliases: ["\u90A3\u9738\u6A5F\u5834", "\u90A3\u8987\u7A7A\u6E2F", "oka", "naha airport"]
  },
  {
    name: "\u56FD\u969B\u901A\u308A\uFF08\u570B\u969B\u901A\uFF09",
    country: "JP",
    address: "\u6C96\u7E04\u770C\u90A3\u8987\u5E02\u7267\u5FD71-2",
    aliases: ["\u570B\u969B\u901A", "\u56FD\u969B\u901A\u308A", "kokusai dori", "kokusai street"]
  }
];
function normalizeLandmarkKey(raw) {
  return raw.normalize("NFKC").trim().toLowerCase().replace(/臺/g, "\u53F0").replace(/\s+/g, " ");
}
var LANDMARK_INDEX = /* @__PURE__ */ new Map();
for (const entry of OFFLINE_LANDMARKS) {
  for (const alias of entry.aliases) {
    LANDMARK_INDEX.set(normalizeLandmarkKey(alias), entry);
  }
}
function lookupOfflineLandmark(rawInput) {
  const key = normalizeLandmarkKey(rawInput);
  if (!key) return null;
  return LANDMARK_INDEX.get(key) ?? null;
}

// src/core/tsv.ts
function decodePackedTsv(tsv) {
  const entries = [];
  let prevKey = "";
  const lines = tsv.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const firstTab = line.indexOf("	");
    if (firstTab === -1) continue;
    const secondTab = line.indexOf("	", firstTab + 1);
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

// src/core/reverseIndex.ts
var CITY_RE2 = /^(.+?[縣市])(.*)$/u;
function normalizeEnKey(text) {
  return text.toLowerCase().replace(/[’'`]/g, "").replace(/\bsec\b\.?/g, "sec").replace(/\bsection\b/g, "sec").replace(/\brd\b\.?/g, "rd").replace(/\broad\b/g, "rd").replace(/\bst\b\.?/g, "st").replace(/\bstreet\b/g, "st").replace(/\bblvd\b\.?/g, "blvd").replace(/\bboulevard\b/g, "blvd").replace(/\bave\b\.?/g, "ave").replace(/\bavenue\b/g, "ave").replace(/\bln\b\.?/g, "ln").replace(/\blane\b/g, "ln").replace(/\baly\b\.?/g, "aly").replace(/\balley\b/g, "aly").replace(/\bdist\b\.?/g, "dist").replace(/\bdistrict\b/g, "dist").replace(/\btwp\b\.?/g, "township").replace(/\bcounty\b/g, "county").replace(/\bcity\b/g, "city").replace(/\bnorth\b/g, "n").replace(/\bsouth\b/g, "s").replace(/\beast\b/g, "e").replace(/\bwest\b/g, "w").replace(/[^a-z0-9\s-]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
}
function addToMultiMap(map, key, value) {
  if (!key) return;
  const existing = map.get(key);
  if (existing) {
    if (!existing.includes(value)) existing.push(value);
  } else {
    map.set(key, [value]);
  }
}
function buildReverseIndex(districtTsv, roadTsv, mailboxTsv) {
  const enCityToZh = /* @__PURE__ */ new Map();
  const enDistrictToEntries = /* @__PURE__ */ new Map();
  const enRoadToZh = /* @__PURE__ */ new Map();
  const enMailboxToEntry = /* @__PURE__ */ new Map();
  const allDistricts = [];
  for (const [zhKey, enVal] of decodePackedTsv(districtTsv)) {
    const match = CITY_RE2.exec(zhKey);
    if (!match) continue;
    const [, zhCity, zhDistrict] = match;
    if (!zhDistrict) {
      const normCity2 = normalizeEnKey(enVal);
      enCityToZh.set(normCity2, zhCity);
      const bareCity = normCity2.replace(/\s+(city|county)$/, "");
      if (bareCity && !enCityToZh.has(bareCity)) {
        enCityToZh.set(bareCity, zhCity);
      }
      continue;
    }
    const parts = enVal.split(",").map((s) => s.trim());
    if (parts.length < 2) continue;
    const enDistrict = parts[0];
    const enCity = parts.slice(1).join(", ");
    const entry = { zhCity, zhDistrict, enDistrict, enCity };
    allDistricts.push(entry);
    const normDist = normalizeEnKey(enDistrict);
    addToMultiMap(enDistrictToEntries, normDist, entry);
    const bareDist = normDist.replace(/\s+(dist|township|city)$/, "");
    if (bareDist) {
      addToMultiMap(enDistrictToEntries, bareDist, entry);
    }
    const normCity = normalizeEnKey(enCity);
    if (!enCityToZh.has(normCity)) {
      enCityToZh.set(normCity, zhCity);
    }
  }
  for (const [zhRoad, enRoad] of decodePackedTsv(roadTsv)) {
    const norm = normalizeEnKey(enRoad);
    addToMultiMap(enRoadToZh, norm, zhRoad);
    const noSpace = norm.replace(/\s+/g, "");
    if (noSpace !== norm) {
      addToMultiMap(enRoadToZh, noSpace, zhRoad);
    }
  }
  for (const [zhOffice, rawVal] of decodePackedTsv(mailboxTsv)) {
    const fields = rawVal.split("");
    if (fields.length < 2) continue;
    const zipcode = fields[0].trim();
    const enOffice = fields.slice(1).join(" ").trim();
    const normOffice = normalizeEnKey(enOffice);
    if (normOffice && !enMailboxToEntry.has(normOffice)) {
      enMailboxToEntry.set(normOffice, { zhOffice, zipcode, enOffice });
    }
  }
  return {
    enCityToZh,
    enDistrictToEntries,
    enRoadToZh,
    enMailboxToEntry,
    allDistricts
  };
}
function formatSubNumber(raw) {
  const cleaned = raw.trim().replace(/\s+/g, "");
  const parts = cleaned.split(/[-–—]/);
  if (parts.length === 2 && parts[0] && parts[1]) {
    return `${parts[0]}\u4E4B${parts[1]}`;
  }
  return parts[0] ?? cleaned;
}
function parseAndReverseEnglishAddress(rawInput, index, knowsRoad) {
  const zhParts = {};
  let text = rawInput.trim();
  let inputZipcodeHint;
  text = text.replace(/,?\s*Taiwan\s*(\(R\.?O\.?C\.?\))?\s*$/i, "").trim();
  text = text.replace(/,?\s*R\.?O\.?C\.?\s*$/i, "").trim();
  const zipMatch = text.match(/(?:^|[\s,])(\d{6}|\d{5}|\d{3})\s*$/);
  if (zipMatch) {
    inputZipcodeHint = zipMatch[1];
    text = text.slice(0, zipMatch.index).replace(/,\s*$/, "").trim();
  }
  const poBoxMatch = text.match(/\bP\.?\s*O\.?\s*Box\s+(\d+)\b/i);
  if (poBoxMatch) {
    zhParts.poBox = `\u7B2C${poBoxMatch[1]}\u865F\u4FE1\u7BB1`;
    const rest = text.replace(poBoxMatch[0], "").replace(/^[\s,]+|[\s,]+$/g, "");
    const segments = rest.split(",").map((s) => s.trim()).filter(Boolean);
    const joined = normalizeEnKey(segments.join(" "));
    const exactOffice = index.enMailboxToEntry.get(joined);
    if (exactOffice) {
      zhParts.postOffice = exactOffice.zhOffice;
      return {
        chineseAddress: `${exactOffice.zhOffice}${zhParts.poBox}`,
        zhParts,
        candidates: [],
        inputZipcodeHint
      };
    }
    for (const [normKey, entry] of index.enMailboxToEntry.entries()) {
      if (joined && (normKey === joined || normKey.includes(joined) || joined.includes(normKey))) {
        zhParts.postOffice = entry.zhOffice;
        return {
          chineseAddress: `${entry.zhOffice}${zhParts.poBox}`,
          zhParts,
          candidates: [],
          inputZipcodeHint
        };
      }
    }
  }
  const rawSegments = text.split(",").map((s) => s.trim()).filter(Boolean);
  const remainingSegments = [];
  for (const seg of rawSegments) {
    const rmMatch = seg.match(/^(?:Rm\.?|Room)\s*([0-9A-Za-z-]+)$/i);
    if (rmMatch && !zhParts.room) {
      zhParts.room = `${rmMatch[1]}\u5BA4`;
      continue;
    }
    const flMatch = seg.match(/^(?:(B\d+)|(\d+)(?:st|nd|rd|th)?\s*(?:F\.?|Fl\.?|Floor)(?:\s*[-–—]\s*(\d+))?)$/i);
    if (flMatch && !zhParts.floor) {
      if (flMatch[1]) {
        zhParts.floor = `\u5730\u4E0B${flMatch[1].slice(1)}\u6A13`;
      } else {
        zhParts.floor = flMatch[3] ? `${flMatch[2]}\u6A13\u4E4B${flMatch[3]}` : `${flMatch[2]}\u6A13`;
      }
      continue;
    }
    const flNoMatch = seg.match(/^(\d+)(?:st|nd|rd|th)?\s*(?:F\.?|Fl\.?)(?:\s*[-–—]\s*(\d+))?\s+No\.?\s*(\d+(?:\s*[-–—]\s*\d+)?)$/i);
    if (flNoMatch) {
      zhParts.floor = flNoMatch[2] ? `${flNoMatch[1]}\u6A13\u4E4B${flNoMatch[2]}` : `${flNoMatch[1]}\u6A13`;
      zhParts.number = `${formatSubNumber(flNoMatch[3])}\u865F`;
      continue;
    }
    const noMatch = seg.match(/^No\.?\s*(\d+(?:\s*[-–—]\s*\d+)?)$/i);
    if (noMatch && !zhParts.number) {
      zhParts.number = `${formatSubNumber(noMatch[1])}\u865F`;
      continue;
    }
    const subAlleyMatch = seg.match(/^Sub-?alley\s+(\d+)$/i);
    if (subAlleyMatch && !zhParts.subAlley) {
      zhParts.subAlley = `${subAlleyMatch[1]}\u8856`;
      continue;
    }
    const alleyMatch = seg.match(/^(?:Aly\.?|Alley)\s+(\d+)$/i);
    if (alleyMatch && !zhParts.alley) {
      zhParts.alley = `${alleyMatch[1]}\u5F04`;
      continue;
    }
    const laneMatch = seg.match(/^(?:Ln\.?|Lane)\s+(\d+)$/i);
    if (laneMatch && !zhParts.lane) {
      zhParts.lane = `${laneMatch[1]}\u5DF7`;
      continue;
    }
    const secMatch = seg.match(/^(?:Sec\.?|Section)\s+(\d+)$/i);
    if (secMatch && !zhParts.section) {
      zhParts.section = `${secMatch[1]}\u6BB5`;
      continue;
    }
    remainingSegments.push(seg);
  }
  const unmatchedSegments = [];
  for (let i = remainingSegments.length - 1; i >= 0; i--) {
    const seg = remainingSegments[i];
    const norm = normalizeEnKey(seg);
    const inlineZip = seg.match(/\b(\d{6}|\d{5}|\d{3})\b/);
    const segWithoutZip = inlineZip ? seg.replace(inlineZip[0], "").trim() : seg;
    if (inlineZip && !inputZipcodeHint) {
      inputZipcodeHint = inlineZip[1];
    }
    const normNoZip = normalizeEnKey(segWithoutZip);
    if (!zhParts.city) {
      const cityHit = index.enCityToZh.get(normNoZip) ?? index.enCityToZh.get(norm);
      if (cityHit) {
        zhParts.city = cityHit;
        continue;
      }
    }
    if (!zhParts.district) {
      const distEntries = index.enDistrictToEntries.get(normNoZip) ?? index.enDistrictToEntries.get(norm);
      if (distEntries && distEntries.length > 0) {
        const picked = zhParts.city ? distEntries.find((e) => e.zhCity === zhParts.city) ?? distEntries[0] : distEntries[0];
        zhParts.district = picked.zhDistrict;
        if (!zhParts.city) {
          zhParts.city = picked.zhCity;
        }
        continue;
      }
    }
    unmatchedSegments.unshift(segWithoutZip);
  }
  let candidates = [];
  for (const seg of unmatchedSegments) {
    if (zhParts.road) break;
    let roadCandidate = seg;
    const embeddedSec = roadCandidate.match(/\b(?:Sec\.?|Section)\s+(\d+)\b/i);
    if (embeddedSec && !zhParts.section) {
      zhParts.section = `${embeddedSec[1]}\u6BB5`;
      roadCandidate = roadCandidate.replace(embeddedSec[0], "").trim();
    }
    const normRoad = normalizeEnKey(roadCandidate);
    const hits = index.enRoadToZh.get(normRoad) ?? index.enRoadToZh.get(normRoad.replace(/\s+/g, "")) ?? [];
    if (hits.length === 1) {
      zhParts.road = hits[0];
    } else if (hits.length > 1) {
      candidates = [...hits];
      if (knowsRoad && (zhParts.city || zhParts.district)) {
        const prefix = `${zhParts.city ?? ""}${zhParts.district ?? ""}`;
        const verified = hits.filter(
          (road) => knowsRoad(`${prefix}${road}${zhParts.section ?? ""}`)
        );
        if (verified.length > 0) {
          zhParts.road = verified[0];
          candidates = verified;
        } else {
          zhParts.road = hits[0];
        }
      } else {
        zhParts.road = hits[0];
      }
    }
  }
  const chineseAddress = [
    zhParts.city,
    zhParts.district,
    zhParts.road,
    zhParts.section,
    zhParts.lane,
    zhParts.alley,
    zhParts.subAlley,
    zhParts.number,
    zhParts.floor,
    zhParts.room
  ].filter(Boolean).join("");
  return {
    chineseAddress,
    zhParts,
    candidates: candidates.length > 1 ? candidates : [],
    inputZipcodeHint
  };
}

// src/core/engine.ts
var CJK_RE = /[\u4e00-\u9fff]/u;
var LATIN_RE = /[A-Za-z]/;
var PURE_ZIP_RE = /^\s*(\d{3}(?:\d{2,3})?)\s*$/;
var LEADING_PREFIX_RE = /^\s*(?:(\d{3}(?:\d{2,3})?)\s*)?(?:臺灣|台灣|中華民國|Taiwan)?\s*/u;
var CHINESE_ADDR_PARSE_RE = /^(?<city>.+?[縣市])?(?<district>[^路街段巷弄號樓室]+?[區鄉鎮市])?(?<rest>.*)$/u;
function detectInputLanguage(raw) {
  const trimmed = raw.trim();
  if (PURE_ZIP_RE.test(trimmed)) return "zip";
  const cjkCount = (trimmed.match(/[\u4e00-\u9fff]/gu) ?? []).length;
  const latinCount = (trimmed.match(/[A-Za-z]/g) ?? []).length;
  if (latinCount >= 6 && cjkCount <= 2) return "en";
  if (CJK_RE.test(trimmed)) return "zh";
  if (LATIN_RE.test(trimmed)) return "en";
  return "zh";
}
function buildZip3Map(districtTsv, zipcode) {
  const map = /* @__PURE__ */ new Map();
  for (const [zhKey, enVal] of decodePackedTsv(districtTsv)) {
    const m = /^(.+?[縣市])(.+)$/u.exec(zhKey);
    if (!m) continue;
    const [, zhCity, zhDistrict] = m;
    const found = zipcode.find(zhKey);
    if (found && found.length >= 3) {
      const zip3 = found.slice(0, 3);
      if (!map.has(zip3)) {
        const parts = enVal.split(",").map((s) => s.trim());
        map.set(zip3, {
          zhCity,
          zhDistrict,
          enDistrict: parts[0] ?? "",
          enCity: parts.slice(1).join(", ")
        });
      }
    }
  }
  return map;
}
function extractChineseParts(addr) {
  const parts = {};
  const normalized = normalize(addr);
  const m = CHINESE_ADDR_PARSE_RE.exec(normalized);
  if (m?.groups) {
    if (m.groups.city) parts.city = m.groups.city;
    if (m.groups.district) parts.district = m.groups.district;
    let rest = m.groups.rest ?? "";
    const roomM = rest.match(/(\d+[室房])$/u);
    if (roomM) {
      parts.room = roomM[1];
      rest = rest.slice(0, -roomM[0].length);
    }
    const floorM = rest.match(/((?:地下)?\d+樓(?:之\d+)?)$/u);
    if (floorM) {
      parts.floor = floorM[1];
      rest = rest.slice(0, -floorM[0].length);
    }
    const numM = rest.match(/(\d+(?:之\d+)?號)$/u);
    if (numM) {
      parts.number = numM[1];
      rest = rest.slice(0, -numM[0].length);
    }
    const subAlleyM = rest.match(/(\d+衖)$/u);
    if (subAlleyM) {
      parts.subAlley = subAlleyM[1];
      rest = rest.slice(0, -subAlleyM[0].length);
    }
    const alleyM = rest.match(/(\d+弄)$/u);
    if (alleyM) {
      parts.alley = alleyM[1];
      rest = rest.slice(0, -alleyM[0].length);
    }
    const laneM = rest.match(/(\d+巷)$/u);
    if (laneM) {
      parts.lane = laneM[1];
      rest = rest.slice(0, -laneM[0].length);
    }
    const secM = rest.match(/(\d+段)$/u);
    if (secM) {
      parts.section = secM[1];
      rest = rest.slice(0, -secM[0].length);
    }
    if (rest) {
      parts.road = rest;
    }
  }
  return parts;
}
var ZipcodeEngine = class {
  zipcode;
  translator;
  reverseIndex;
  zip3Map;
  japanEngine;
  constructor(data) {
    this.zipcode = new Zipcode({
      gradualTsv: data.gradualTsv,
      preciseTsv: data.preciseTsv,
      mailboxTsv: data.mailboxTsv
    });
    this.translator = new Translator({
      roadTsv: data.roadTsv,
      districtTsv: data.districtTsv,
      verify: (addr) => this.zipcode.directory.knowsRoad(addr),
      mailbox: this.zipcode.mailbox
    });
    this.reverseIndex = buildReverseIndex(data.districtTsv, data.roadTsv, data.mailboxTsv);
    this.zip3Map = buildZip3Map(data.districtTsv, this.zipcode);
    this.japanEngine = data.jpPostalTsv ? new JapanPostalEngine(data.jpPostalTsv) : null;
  }
  resolve(rawInput, options = {}) {
    const input = rawInput.trim();
    const country = options.country === void 0 ? "Taiwan (R.O.C.)" : options.country;
    if (!input) {
      return {
        country: "TW",
        input: "",
        detectedInputLang: "zh",
        zipcode: "",
        zipcode3: "",
        zipcode6: "",
        resolution: "none",
        source: "none",
        chineseAddress: "",
        chineseAddressWithZip: "",
        englishAddress: "",
        englishAddressNoCountry: "",
        englishComplete: false,
        untranslated: [],
        zhParts: {},
        enParts: {},
        googleMapsUrl: "",
        googleMapsEmbedUrl: ""
      };
    }
    const gmaps = parseGoogleMapsInput(input);
    if (gmaps.isGoogleMapsUrl) {
      if (!gmaps.extractedQuery) {
        const fallbackMapsQuery = gmaps.coordinates ? `${gmaps.coordinates.lat},${gmaps.coordinates.lng}` : "";
        const fallbackMapsUrl = fallbackMapsQuery ? buildGoogleMapsUrl(fallbackMapsQuery) : gmaps.sourceUrl ?? "";
        return {
          country: "TW",
          input,
          detectedInputLang: "gmaps",
          zipcode: "",
          zipcode3: "",
          zipcode6: "",
          resolution: "none",
          source: "none",
          chineseAddress: "",
          chineseAddressWithZip: "",
          englishAddress: "",
          englishAddressNoCountry: "",
          englishComplete: false,
          untranslated: [],
          zhParts: {},
          enParts: {},
          googleMapsUrl: fallbackMapsUrl,
          googleMapsEmbedUrl: fallbackMapsQuery ? buildGoogleMapsEmbedUrl(fallbackMapsQuery) : "",
          fromGoogleMapsUrl: true,
          googleMapsShortUrl: gmaps.isShortUrl ? gmaps.sourceUrl : void 0,
          googleMapsCoordinates: gmaps.coordinates
        };
      }
      const inner = this.resolve(gmaps.extractedQuery, options);
      return {
        ...inner,
        input,
        detectedInputLang: "gmaps",
        fromGoogleMapsUrl: true,
        googleMapsExtractedQuery: gmaps.extractedQuery,
        googleMapsCoordinates: gmaps.coordinates,
        googleMapsUrl: inner.googleMapsUrl || buildGoogleMapsUrl(gmaps.extractedQuery) || (gmaps.sourceUrl ?? ""),
        googleMapsEmbedUrl: inner.googleMapsEmbedUrl || buildGoogleMapsEmbedUrl(gmaps.extractedQuery)
      };
    }
    const landmark = lookupOfflineLandmark(input);
    if (landmark) {
      const inner = this.resolve(landmark.address, options);
      return {
        ...inner,
        input,
        detectedInputLang: "landmark",
        landmarkName: landmark.name
      };
    }
    if (this.japanEngine && looksLikeJapanInput(input)) {
      return this.japanEngine.resolve(input, options);
    }
    const detectedInputLang = detectInputLanguage(input);
    if (detectedInputLang === "zip") {
      const zip3 = input.slice(0, 3);
      const hit = this.zip3Map.get(zip3);
      if (hit) {
        const zhAddr = `${hit.zhCity}${hit.zhDistrict}`;
        const enNoCountry = `${hit.enDistrict}, ${hit.enCity} ${input}`;
        const enFull = country ? `${enNoCountry}, ${country}` : enNoCountry;
        return {
          country: "TW",
          input,
          detectedInputLang: "zip",
          zipcode: input,
          zipcode3: zip3,
          zipcode6: input.length === 6 ? input : "",
          resolution: input.length === 6 ? "six-digit" : "three-digit",
          source: "zip-table",
          chineseAddress: zhAddr,
          chineseAddressWithZip: `${input} ${zhAddr}`,
          englishAddress: enFull,
          englishAddressNoCountry: enNoCountry,
          englishComplete: true,
          untranslated: [],
          zhParts: { city: hit.zhCity, district: hit.zhDistrict },
          enParts: { city: hit.enCity, district: hit.enDistrict, zipcode: input },
          googleMapsUrl: buildGoogleMapsUrl(`${input} ${zhAddr}`),
          googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(`${input} ${zhAddr}`)
        };
      }
    }
    if (detectedInputLang === "en") {
      const reversed = parseAndReverseEnglishAddress(
        input,
        this.reverseIndex,
        (addr) => this.zipcode.directory.knowsRoad(addr)
      );
      const zhCandidate = reversed.chineseAddress;
      const lookupRes2 = zhCandidate ? this.zipcode.lookup(zhCandidate) : null;
      const resolvedZip = lookupRes2?.zipcode ?? "";
      const validZip = lookupRes2 && (lookupRes2.resolution === "six-digit" || lookupRes2.resolution === "three-digit") ? resolvedZip : "";
      const effectiveZip = validZip || reversed.inputZipcodeHint || "";
      const effectiveResolution = lookupRes2?.resolution ?? (reversed.inputZipcodeHint?.length === 6 ? "six-digit" : reversed.inputZipcodeHint?.length === 3 ? "three-digit" : "none");
      const effectiveSource = lookupRes2?.source ?? (reversed.inputZipcodeHint ? "zip-table" : "none");
      const translated2 = zhCandidate ? this.translator.translate(zhCandidate, { zipcode: effectiveZip || void 0, country }) : { english: "", parts: {}, untranslated: [], complete: false };
      const translatedNoCountry2 = zhCandidate ? this.translator.translate(zhCandidate, { zipcode: effectiveZip || void 0, country: null }) : { english: "", parts: {}, untranslated: [], complete: false };
      return {
        country: "TW",
        input,
        detectedInputLang: "en",
        zipcode: resolvedZip || effectiveZip,
        zipcode3: effectiveZip.length >= 3 ? effectiveZip.slice(0, 3) : "",
        zipcode6: effectiveZip.length === 6 ? effectiveZip : "",
        resolution: effectiveResolution,
        source: effectiveSource,
        chineseAddress: zhCandidate,
        chineseAddressWithZip: effectiveZip && zhCandidate ? `${effectiveZip} ${zhCandidate}` : zhCandidate,
        englishAddress: translated2.english,
        englishAddressNoCountry: translatedNoCountry2.english,
        englishComplete: translated2.complete,
        untranslated: translated2.untranslated,
        zhParts: reversed.zhParts,
        enParts: translated2.parts,
        reverseCandidates: reversed.candidates.length > 0 ? reversed.candidates : void 0,
        inputZipcodeHint: reversed.inputZipcodeHint,
        googleMapsUrl: buildGoogleMapsUrl(
          (effectiveZip && zhCandidate ? `${effectiveZip} ${zhCandidate}` : zhCandidate) || translated2.english || input
        ),
        googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(
          (effectiveZip && zhCandidate ? `${effectiveZip} ${zhCandidate}` : zhCandidate) || translated2.english || input
        )
      };
    }
    const prefixMatch = LEADING_PREFIX_RE.exec(input);
    const inputZipcodeHint = prefixMatch?.[1];
    const stripped = input.replace(LEADING_PREFIX_RE, "").trim();
    const lookupRes = this.zipcode.lookup(stripped);
    const rawZip = lookupRes?.zipcode ?? "";
    const resolution = lookupRes?.resolution ?? "none";
    const source = lookupRes?.source ?? "none";
    const usableZip = resolution === "six-digit" || resolution === "three-digit" ? rawZip : "";
    const zipcode3 = usableZip.length >= 3 ? usableZip.slice(0, 3) : "";
    const zipcode6 = resolution === "six-digit" ? usableZip : "";
    let normalizedZh = normalize(stripped);
    const parsedZhParts = extractChineseParts(normalizedZh);
    if (zipcode3 && (!parsedZhParts.city || !parsedZhParts.district)) {
      const area = this.zip3Map.get(zipcode3);
      if (area) {
        if (!parsedZhParts.city && !parsedZhParts.district && source !== "mailbox") {
          normalizedZh = `${area.zhCity}${area.zhDistrict}${normalizedZh}`;
          parsedZhParts.city = area.zhCity;
          parsedZhParts.district = area.zhDistrict;
        } else if (!parsedZhParts.city && parsedZhParts.district === area.zhDistrict) {
          normalizedZh = `${area.zhCity}${normalizedZh}`;
          parsedZhParts.city = area.zhCity;
        }
      }
    }
    const translated = this.translator.translate(normalizedZh, {
      zipcode: usableZip || void 0,
      country
    });
    const translatedNoCountry = this.translator.translate(normalizedZh, {
      zipcode: usableZip || void 0,
      country: null
    });
    return {
      country: "TW",
      input,
      detectedInputLang: "zh",
      zipcode: rawZip,
      zipcode3,
      zipcode6,
      resolution,
      source,
      chineseAddress: normalizedZh,
      chineseAddressWithZip: usableZip ? `${usableZip} ${normalizedZh}` : normalizedZh,
      englishAddress: translated.english,
      englishAddressNoCountry: translatedNoCountry.english,
      englishComplete: translated.complete,
      untranslated: translated.untranslated,
      zhParts: parsedZhParts,
      enParts: translated.parts,
      inputZipcodeHint,
      googleMapsUrl: buildGoogleMapsUrl(
        (usableZip ? `${usableZip} ${normalizedZh}` : normalizedZh) || translated.english || stripped
      ),
      googleMapsEmbedUrl: buildGoogleMapsEmbedUrl(
        (usableZip ? `${usableZip} ${normalizedZh}` : normalizedZh) || translated.english || stripped
      )
    };
  }
};

// src/core/browser.ts
var cachedPromise = null;
function loadBrowserEngine(options = {}) {
  if (!options.basePath && !options.signal && !options.fetch && cachedPromise) {
    return cachedPromise;
  }
  const base = (options.basePath ?? "./data").replace(/\/+$/, "");
  const fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);
  const loadText = async (file) => {
    const res = await fetchFn(`${base}/${file}`, { signal: options.signal });
    if (!res.ok) {
      throw new Error(`Failed to load ${file} (${res.status})`);
    }
    return res.text();
  };
  const loadOptionalText = async (file) => {
    try {
      const res = await fetchFn(`${base}/${file}`, { signal: options.signal });
      if (!res.ok) return void 0;
      return res.text();
    } catch {
      return void 0;
    }
  };
  const promise = Promise.all([
    loadText("gradual.tsv"),
    loadText("precise.tsv"),
    loadText("mailbox.tsv"),
    loadText("road_en.tsv"),
    loadText("district_en.tsv"),
    loadOptionalText("jp_postal.tsv")
  ]).then(([gradualTsv, preciseTsv, mailboxTsv, roadTsv, districtTsv, jpPostalTsv]) => {
    return new ZipcodeEngine({
      gradualTsv,
      preciseTsv,
      mailboxTsv,
      roadTsv,
      districtTsv,
      jpPostalTsv
    });
  });
  if (!options.basePath && !options.signal && !options.fetch) {
    cachedPromise = promise.catch((err) => {
      cachedPromise = null;
      throw err;
    });
    return cachedPromise;
  }
  return promise;
}
export {
  loadBrowserEngine
};
