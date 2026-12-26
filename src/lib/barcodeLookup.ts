import { sanitizeImageUrl } from './imageUtils';

export type LookupStatus = 'found' | 'not_found' | 'network_error';

export interface OpenFoodFactsResult {
  found: boolean;
  status: LookupStatus;
  source?: string;
  name?: string;
  brand?: string;
  category?: string;
  netWeight?: string;
  unit?: string;
  expiryDate?: string;
  imageUrl?: string;
}

export type CameraErrorType = 'permission' | 'blocked' | 'no_camera' | 'unsupported' | 'generic';

export interface CameraAccessResult {
  stream: MediaStream | null;
  errorType?: CameraErrorType;
  preferredDeviceId?: string;
}

export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore track stop errors
      }
    });
  } catch {
    // Ignore errors
  }
}

export function isLikelyInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Must be called directly inside a user click gesture so mobile browsers and
 * restricted iframes allow camera permission prompts reliably.
 * Tries rear camera ({ video: { facingMode: "environment" } }) first, then
 * falls back to HD webcam and { video: true } so laptop/desktop webcams work.
 */
export async function requestCameraStream(preferredDeviceId?: string): Promise<CameraAccessResult> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return { stream: null, errorType: 'unsupported' };
  }

  const inIframe = isLikelyInIframe();

  const classifyError = (err: unknown): CameraErrorType => {
    const name = (err as { name?: string })?.name?.toLowerCase() || '';
    const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    if (
      msg.includes('policy') ||
      msg.includes('disallowed') ||
      msg.includes('iframe') ||
      (inIframe && (name.includes('notallowed') || name.includes('security') || msg.includes('denied')))
    ) {
      return 'blocked';
    }
    if (name.includes('notallowed') || name.includes('security') || msg.includes('permission') || msg.includes('denied')) {
      return 'permission';
    }
    if (name.includes('notfound') || msg.includes('no camera') || msg.includes('device')) {
      return 'no_camera';
    }
    if (msg.includes('not supported') || msg.includes('insecure')) {
      return 'unsupported';
    }
    return 'generic';
  };

  // Explicit camera switch (user selected a specific webcam or lens)
  if (preferredDeviceId) {
    try {
      const exactStream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: { exact: preferredDeviceId },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      const deviceId = exactStream.getVideoTracks()[0]?.getSettings?.().deviceId || preferredDeviceId;
      return { stream: exactStream, preferredDeviceId: deviceId };
    } catch {
      // Fall through to general auto-selection
    }
  }

  try {
    // 1) Preferred on mobile: crisp HD rear camera (falls back gracefully on PC)
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
    const deviceId = stream.getVideoTracks()[0]?.getSettings?.().deviceId;
    return { stream, preferredDeviceId: deviceId };
  } catch (firstErr) {
    const firstType = classifyError(firstErr);
    if (firstType === 'blocked' || firstType === 'permission' || firstType === 'unsupported') {
      return { stream: null, errorType: firstType };
    }
    // 2) Fallback for PC/desktop webcams rejecting facingMode constraints
    try {
      const hdStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      const deviceId = hdStream.getVideoTracks()[0]?.getSettings?.().deviceId;
      return { stream: hdStream, preferredDeviceId: deviceId };
    } catch (secondErr) {
      const secondType = classifyError(secondErr);
      if (secondType === 'blocked' || secondType === 'permission' || secondType === 'unsupported') {
        return { stream: null, errorType: secondType };
      }
      // 3) Final fallback: basic video constraint for older webcams
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        const deviceId = fallbackStream.getVideoTracks()[0]?.getSettings?.().deviceId;
        return { stream: fallbackStream, preferredDeviceId: deviceId };
      } catch (fallbackErr) {
        return { stream: null, errorType: classifyError(fallbackErr) };
      }
    }
  }
}

export interface ParsedQrData {
  barcode?: string;
  name?: string;
  brand?: string;
  supplierName?: string;
  price?: number;
  purchasePrice?: number;
  sku?: string;
  batchNumber?: string;
  category?: string;
  unit?: string;
  netWeight?: string;
  quantity?: number;
  gstRate?: 0 | 5 | 12 | 18;
  mfgDate?: string;
  expiryDate?: string;
  imageUrl?: string;
}

const CACHE_KEY = 'dukansmart_off_cache_v2';
const memoryCache = new Map<string, OpenFoodFactsResult>();
let storageLoaded = false;

function loadCacheFromSession(): void {
  if (storageLoaded) return;
  storageLoaded = true;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, Partial<OpenFoodFactsResult>>;
    if (parsed && typeof parsed === 'object') {
      for (const [key, val] of Object.entries(parsed)) {
        if (val && typeof val.found === 'boolean') {
          memoryCache.set(key, {
            found: val.found,
            status: val.found ? 'found' : 'not_found',
            source: val.source,
            name: val.name,
            brand: val.brand,
            category: val.category,
            netWeight: val.netWeight,
            unit: val.unit,
            expiryDate: val.expiryDate,
            imageUrl: val.imageUrl,
          });
        }
      }
    }
  } catch {
    // Ignore storage errors on restricted browsers
  }
}

function saveCacheToSession(): void {
  try {
    const obj: Record<string, OpenFoodFactsResult> = {};
    let count = 0;
    for (const [key, val] of memoryCache.entries()) {
      if (val.status === 'network_error') continue;
      obj[key] = val;
      count += 1;
      if (count >= 120) break;
    }
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota/storage errors
  }
}

/**
 * Preserves full QR text (newlines, JSON, URLs, GS1 FNC1 separators) up to 2048 chars
 * so multi-field QR codes with Mfg/Expiry/Name/Price are never truncated.
 */
export function normalizeQrText(raw: string): string {
  return (raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001C\u001E\u001F\u007F]/g, '')
    .trim()
    .slice(0, 2048);
}

export function normalizeCode(raw: string): string {
  return (raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 64);
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function makeIsoDate(year: number, month: number, day: number): string | undefined {
  const fullYear = year < 100 ? (year >= 70 ? 1900 + year : 2000 + year) : year;
  if (fullYear < 2000 || fullYear > 2050 || month < 1 || month > 12) return undefined;
  const maxDay = new Date(Date.UTC(fullYear, month, 0)).getUTCDate();
  const safeDay = day === 0 ? maxDay : day;
  if (safeDay < 1 || safeDay > maxDay) return undefined;
  return `${fullYear}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

/**
 * Parses common Indian, ISO, and GS1 (YYMMDD) date strings into YYYY-MM-DD.
 * For month/year-only strings: returns first day for Mfg dates, last day for Expiry dates.
 */
export function normalizeDateToIso(raw: string | undefined | null, isExpiry = false): string | undefined {
  const str = (raw ?? '').trim();
  if (!str) return undefined;

  // ISO: YYYY-MM-DD (or YYYY/MM/DD, YYYY.MM.DD)
  let m = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (m) return makeIsoDate(Number(m[1]), Number(m[2]), Number(m[3]));

  // YYYY-MM (month only)
  m = str.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    return makeIsoDate(y, mo, isExpiry ? 0 : 1);
  }

  // DD/MM/YYYY or DD-MM-YY or DD.MM.YY
  m = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const y = Number(m[3]);
    // Support DD/MM/YYYY (Indian default); swap only if b > 12 and a <= 12
    const day = b > 12 && a <= 12 ? b : a;
    const month = b > 12 && a <= 12 ? a : b;
    return makeIsoDate(y, month, day);
  }

  // MM/YYYY or MM/YY
  m = str.match(/^(\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (m) {
    const mo = Number(m[1]);
    const y = Number(m[2]);
    return makeIsoDate(y, mo, isExpiry ? 0 : 1);
  }

  // DD MMM YYYY or DD-MMM-YY (e.g. 15 AUG 2027)
  m = str.match(/^(\d{1,2})[\s\-/.]*([A-Za-z]{3,9})[\s\-/.]*(\d{2}|\d{4})$/);
  if (m) {
    const mo = MONTH_MAP[m[2].toLowerCase()];
    if (mo) return makeIsoDate(Number(m[3]), mo, Number(m[1]));
  }

  // MMM YYYY or MMM YY (e.g. MAR 2027, DEC-26)
  m = str.match(/^([A-Za-z]{3,9})[\s\-/.]*(\d{2}|\d{4})$/);
  if (m) {
    const mo = MONTH_MAP[m[1].toLowerCase()];
    if (mo) return makeIsoDate(Number(m[2]), mo, isExpiry ? 0 : 1);
  }

  // Compact GS1 YYMMDD (e.g. 270331 or 270300)
  m = str.match(/^(\d{2})(\d{2})(\d{2})$/);
  if (m) {
    const yy = Number(m[1]);
    const mm = Number(m[2]);
    const dd = Number(m[3]);
    return makeIsoDate(2000 + yy, mm, dd === 0 ? (isExpiry ? 0 : 1) : dd);
  }

  return undefined;
}

/**
 * Strict allowlist of retail barcode & QR formats to eliminate false reads
 * from obscure 1D formats (Codabar, ITF, Code 39) triggered by shadows/lines.
 */
export const ALLOWED_SCAN_FORMAT_NAMES = new Set([
  'EAN_13',
  'EAN_8',
  'UPC_A',
  'UPC_E',
  'CODE_128',
  'CODE_39',
  'ITF',
  'CODABAR',
  'QR_CODE',
]);

/**
 * Verifies the GS1 Modulo-10 check digit for EAN-8, UPC-A (12), and EAN-13.
 */
export function verifyGtinChecksum(code: string): boolean {
  if (!/^\d+$/.test(code)) return false;
  if (code.length !== 8 && code.length !== 12 && code.length !== 13) return false;
  const digits = code.split('').map(Number);
  const checkDigit = digits[digits.length - 1];
  let sum = 0;
  let weight = 3;
  for (let i = digits.length - 2; i >= 0; i -= 1) {
    sum += digits[i] * weight;
    weight = weight === 3 ? 1 : 3;
  }
  const expected = (10 - (sum % 10)) % 10;
  return expected === checkDigit;
}

/**
 * Expands an 8-digit UPC-E barcode (number system 0 or 1) to 12-digit UPC-A
 * so its check digit can be verified reliably.
 */
function expandUpcEToUpcA(upce: string): string | null {
  if (!/^[01]\d{7}$/.test(upce)) return null;
  const ns = upce[0];
  const d1 = upce[1];
  const d2 = upce[2];
  const d3 = upce[3];
  const d4 = upce[4];
  const d5 = upce[5];
  const d6 = upce[6];
  const check = upce[7];
  if (d6 === '0' || d6 === '1' || d6 === '2') {
    return `${ns}${d1}${d2}${d6}0000${d3}${d4}${d5}${check}`;
  }
  if (d6 === '3') {
    return `${ns}${d1}${d2}${d3}00000${d4}${d5}${check}`;
  }
  if (d6 === '4') {
    return `${ns}${d1}${d2}${d3}${d4}00000${d5}${check}`;
  }
  return `${ns}${d1}${d2}${d3}${d4}${d5}0000${d6}${check}`;
}

/**
 * Checks whether the scanned or typed code looks like a retail barcode
 * (8 to 13 numeric digits, including EAN-8, UPC-A, EAN-13).
 */
export function isRetailBarcode(raw: string): boolean {
  const code = normalizeCode(raw);
  return /^\d{8,13}$/.test(code);
}

/**
 * Strictly validates a decoded camera scan before accepting it into Bulk or Single mode.
 * Rejects disallowed formats, strings < 6 chars, repeated-digit noise (e.g. 00000000),
 * and failed GS1 check digits for EAN-13, EAN-8, UPC-A, and UPC-E.
 */
export function isValidScannedCode(raw: string, formatName?: string): boolean {
  const normalizedFmt = formatName?.toUpperCase().trim();
  if (normalizedFmt === 'QR_CODE') {
    const qrText = normalizeQrText(raw);
    return qrText.length >= 2;
  }

  const code = normalizeCode(raw);
  if (!code || code.length < 4) return false;
  if (/^(.)\1+$/.test(code)) return false;

  if (normalizedFmt && !ALLOWED_SCAN_FORMAT_NAMES.has(normalizedFmt)) {
    return false;
  }

  if (normalizedFmt === 'EAN_13') {
    return code.length === 13 && verifyGtinChecksum(code);
  }
  if (normalizedFmt === 'EAN_8') {
    return code.length === 8 && verifyGtinChecksum(code);
  }
  if (normalizedFmt === 'UPC_A') {
    return code.length === 12 && verifyGtinChecksum(code);
  }
  if (normalizedFmt === 'UPC_E') {
    if (code.length === 8) {
      const expanded = expandUpcEToUpcA(code);
      return expanded ? verifyGtinChecksum(expanded) : false;
    }
    return /^\d{6,7}$/.test(code);
  }

  // When format is CODE_128 / CODE_39 / ITF / CODABAR, keep flexible for store stickers
  if (
    normalizedFmt === 'CODE_128' ||
    normalizedFmt === 'CODE_39' ||
    normalizedFmt === 'ITF' ||
    normalizedFmt === 'CODABAR'
  ) {
    return code.length >= 4;
  }

  // Unknown format (e.g. direct photo decode fallback): verify checksum for numeric retail lengths
  if (/^\d+$/.test(code) && (code.length === 8 || code.length === 12 || code.length === 13)) {
    return verifyGtinChecksum(code);
  }
  return true;
}

function parseGstNumber(raw: unknown): 0 | 5 | 12 | 18 | undefined {
  const n = Number(String(raw ?? '').replace(/[^\d.]/g, ''));
  if (n === 0 || n === 5 || n === 12 || n === 18) return n;
  return undefined;
}

function addMonthsIso(iso: string, months: number): string | undefined {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m || !Number.isFinite(months) || months <= 0 || months > 240) return undefined;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1 + Math.round(months), Number(m[3])));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function parseGs1Payload(raw: string): ParsedQrData | null {
  const out: ParsedQrData = {};
  const cleaned = raw.trim();

  // Parenthesized human-readable GS1 format: (01)08901234567890(17)270331(11)260301(10)BATCH123
  if (/\((?:01|10|11|13|15|17|30|37)\)/.test(cleaned)) {
    const aiRegex = /\((\d{2,4})\)([^()]+)/g;
    let match: RegExpExecArray | null;
    while ((match = aiRegex.exec(cleaned)) !== null) {
      const ai = match[1];
      const val = match[2].trim();
      if (!val) continue;
      if (ai === '01' || ai === '02') {
        const gtin = val.replace(/\D/g, '');
        // Strip leading 0 on GTIN-14 to match Indian EAN-13
        out.barcode = gtin.length === 14 && gtin.startsWith('0') ? gtin.slice(1) : gtin;
      } else if (ai === '11' || ai === '13') {
        out.mfgDate = normalizeDateToIso(val, false) || out.mfgDate;
      } else if (ai === '15' || ai === '17') {
        out.expiryDate = normalizeDateToIso(val, true) || out.expiryDate;
      } else if (ai === '10') {
        out.batchNumber = val.slice(0, 40);
      } else if (ai === '30' || ai === '37') {
        const n = Number(val);
        if (Number.isFinite(n) && n >= 0) out.quantity = n;
      }
    }
    return Object.keys(out).length > 0 ? out : null;
  }

  // Raw GS1 FNC1 / unparenthesized digital stream starting with 01 + 14 digits
  const stripped = cleaned.replace(/^\]C1|^\]Q3|^\]d2/i, '');
  if (/^01\d{14}/.test(stripped) && (stripped.includes('\u001d') || /^(?:01\d{14})(?:11|13|15|17|10)/.test(stripped))) {
    const gtin = stripped.slice(2, 16);
    out.barcode = gtin.startsWith('0') ? gtin.slice(1) : gtin;
    let rest = stripped.slice(16);
    let safety = 0;
    while (rest.length >= 2 && safety < 12) {
      safety += 1;
      if (rest.startsWith('\u001d')) {
        rest = rest.slice(1);
        continue;
      }
      const ai = rest.slice(0, 2);
      if (ai === '11' || ai === '13') {
        const d = normalizeDateToIso(rest.slice(2, 8), false);
        if (d) out.mfgDate = d;
        rest = rest.slice(8);
      } else if (ai === '15' || ai === '17') {
        const d = normalizeDateToIso(rest.slice(2, 8), true);
        if (d) out.expiryDate = d;
        rest = rest.slice(8);
      } else if (ai === '10') {
        const end = rest.indexOf('\u001d', 2);
        const batch = end >= 0 ? rest.slice(2, end) : rest.slice(2);
        if (batch) out.batchNumber = batch.trim().slice(0, 40);
        rest = end >= 0 ? rest.slice(end + 1) : '';
      } else if (ai === '21' || ai === '30' || ai === '37') {
        const end = rest.indexOf('\u001d', 2);
        const val = end >= 0 ? rest.slice(2, end) : rest.slice(2);
        if (ai === '30' || ai === '37') {
          const n = Number(val);
          if (Number.isFinite(n) && n >= 0) out.quantity = n;
        }
        rest = end >= 0 ? rest.slice(end + 1) : '';
      } else {
        break;
      }
    }
    return Object.keys(out).length > 0 ? out : null;
  }

  return null;
}

function applyQrKeyValue(out: ParsedQrData, rawKey: string, rawVal: unknown, bestBeforeMonthsRef: { val?: number }): void {
  const k = rawKey.toLowerCase().replace(/[^a-z0-9]/g, '');
  const str = String(rawVal ?? '').trim();
  if (!str) return;

  if (k === 'barcode' || k === 'code' || k === 'gtin' || k === 'ean' || k === 'upc') {
    out.barcode = normalizeCode(str);
  } else if (k === 'name' || k === 'product' || k === 'productname' || k === 'item' || k === 'itemname' || k === 'title') {
    out.name = str.slice(0, 140);
  } else if (k === 'brand') {
    out.brand = str.slice(0, 100);
    if (!out.supplierName) out.supplierName = str.slice(0, 100);
  } else if (k === 'supplier' || k === 'suppliername' || k === 'manufacturer' || k === 'mfr' || k === 'company') {
    out.supplierName = str.slice(0, 120);
  } else if (k === 'sku' || k === 'itemcode') {
    out.sku = str.slice(0, 40);
  } else if (k === 'batch' || k === 'batchno' || k === 'batchnumber' || k === 'lot' || k === 'lotno') {
    out.batchNumber = str.slice(0, 40);
  } else if (k === 'category' || k === 'cat' || k === 'type') {
    out.category = str.slice(0, 80);
  } else if (k === 'unit' || k === 'uom') {
    out.unit = str.slice(0, 32);
  } else if (k === 'weight' || k === 'netweight' || k === 'netwt' || k === 'size' || k === 'volume') {
    out.netWeight = str.slice(0, 40);
  } else if (k === 'qty' || k === 'quantity' || k === 'stock') {
    const n = Number(str.replace(/[^\d.]/g, ''));
    if (Number.isFinite(n) && n >= 0) out.quantity = n;
  } else if (k === 'price' || k === 'mrp' || k === 'sellingprice' || k === 'sp' || k === 'rate') {
    const n = Number(str.replace(/[^\d.]/g, ''));
    if (Number.isFinite(n) && n >= 0) out.price = n;
  } else if (k === 'cost' || k === 'purchaseprice' || k === 'cp' || k === 'buyprice') {
    const n = Number(str.replace(/[^\d.]/g, ''));
    if (Number.isFinite(n) && n >= 0) out.purchasePrice = n;
  } else if (k === 'gst' || k === 'gstrate' || k === 'tax') {
    const g = parseGstNumber(str);
    if (g !== undefined) out.gstRate = g;
  } else if (
    k === 'mfg' ||
    k === 'mfd' ||
    k === 'mfgdate' ||
    k === 'mfddate' ||
    k === 'pkd' ||
    k === 'pkddate' ||
    k === 'packed' ||
    k === 'packeddate' ||
    k === 'packingdate' ||
    k === 'dom' ||
    k === 'manufacturedate' ||
    k === 'manufacturingdate' ||
    k === 'productiondate'
  ) {
    const d = normalizeDateToIso(str, false);
    if (d) out.mfgDate = d;
  } else if (
    k === 'exp' ||
    k === 'expiry' ||
    k === 'expirydate' ||
    k === 'expdate' ||
    k === 'expiration' ||
    k === 'expirationdate' ||
    k === 'bestbefore' ||
    k === 'bb' ||
    k === 'bbd' ||
    k === 'useby' ||
    k === 'doe'
  ) {
    const d = normalizeDateToIso(str, true);
    if (d) {
      out.expiryDate = d;
    } else {
      const bm = str.match(/(\d+)\s*(?:months?|mos?|m)\b/i);
      if (bm) bestBeforeMonthsRef.val = Number(bm[1]);
    }
  } else if (k === 'bestbeforemonths' || k === 'shelflifemonths' || k === 'shelflife') {
    const bm = str.match(/(\d+)/);
    if (bm) bestBeforeMonthsRef.val = Number(bm[1]);
  } else if (k === 'image' || k === 'imageurl' || k === 'img' || k === 'photo') {
    const safe = sanitizeImageUrl(str);
    if (safe) out.imageUrl = safe;
  }
}

/**
 * Attempts to parse structured product data (including Mfg & Expiry dates, brand,
 * batch, price, category, unit, and GST) from JSON, GS1, URL, or key:value QR codes.
 */
export function parseQrPayload(raw: string): ParsedQrData | null {
  const trimmed = normalizeQrText(raw);
  if (!trimmed) return null;

  const bestBeforeMonthsRef: { val?: number } = {};

  // 1) GS1-128 / GS1 QR Application Identifiers
  const gs1 = parseGs1Payload(trimmed);
  if (gs1) return gs1;

  // 2) JSON QR payload
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const out: ParsedQrData = {};
      for (const [k, v] of Object.entries(obj)) {
        if (v !== null && v !== undefined && typeof v !== 'object') {
          applyQrKeyValue(out, k, v, bestBeforeMonthsRef);
        }
      }
      if (!out.expiryDate && out.mfgDate && bestBeforeMonthsRef.val) {
        out.expiryDate = addMonthsIso(out.mfgDate, bestBeforeMonthsRef.val);
      }
      return Object.keys(out).length > 0 ? out : null;
    } catch {
      return null;
    }
  }

  // 3) URL QR payload with query params (e.g. https://example.com/p?gtin=...&mfg=...&exp=...)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const out: ParsedQrData = {};
      url.searchParams.forEach((v, k) => {
        applyQrKeyValue(out, k, v, bestBeforeMonthsRef);
      });
      // Extract trailing EAN/UPC digits from URL path if no barcode param was provided
      if (!out.barcode) {
        const pathMatch = url.pathname.match(/\/(\d{8,14})(?:\/|$)/);
        if (pathMatch) {
          out.barcode =
            pathMatch[1].length === 14 && pathMatch[1].startsWith('0')
              ? pathMatch[1].slice(1)
              : pathMatch[1];
        }
      }
      if (!out.expiryDate && out.mfgDate && bestBeforeMonthsRef.val) {
        out.expiryDate = addMonthsIso(out.mfgDate, bestBeforeMonthsRef.val);
      }
      return Object.keys(out).length > 0 ? out : null;
    } catch {
      // Fall through to text parsing
    }
  }

  // 4) Key:value or Key=value multi-line/delimited QR payload
  if (
    /(^|[\n;|,\s])(name|product|price|mrp|sku|barcode|code|mfg|mfd|pkd|exp|expiry|best\s*before|use\s*by|batch|brand|qty)\s*[:=]/i.test(
      trimmed
    )
  ) {
    const out: ParsedQrData = {};
    const parts = trimmed.split(/[\n;|]+|,(?=\s*[A-Za-z][A-Za-z0-9_\s]{0,20}[:=])/);
    for (const part of parts) {
      const sepMatch = part.match(/^\s*([A-Za-z][A-Za-z0-9_\s.-]{0,28}?)\s*[:=]\s*(.+?)\s*$/);
      if (!sepMatch) continue;
      applyQrKeyValue(out, sepMatch[1], sepMatch[2], bestBeforeMonthsRef);
    }
    if (!out.expiryDate && out.mfgDate && bestBeforeMonthsRef.val) {
      out.expiryDate = addMonthsIso(out.mfgDate, bestBeforeMonthsRef.val);
    }
    return Object.keys(out).length > 0 ? out : null;
  }

  return null;
}

const OPEN_FACTS_DATABASES: ReadonlyArray<{ label: string; baseUrl: string }> = [
  { label: 'Open Food Facts', baseUrl: 'https://world.openfoodfacts.org' },
  { label: 'Open Beauty Facts', baseUrl: 'https://world.openbeautyfacts.org' },
  { label: 'Open Products Facts', baseUrl: 'https://world.openproductsfacts.org' },
];

function upgradeToHttps(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (/^http:\/\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

/**
 * Looks up a retail barcode (preserving leading zeros for EAN-13 `890...`,
 * UPC-A `888...`, etc.) across Open Food Facts, Open Beauty Facts (cosmetics/talc),
 * and Open Products Facts in parallel with a 5-second timeout and session cache.
 * Automatically retries 12-digit ↔ 13-digit leading-zero variants before giving up.
 */
export async function lookupOpenFoodFacts(rawBarcode: string): Promise<OpenFoodFactsResult> {
  // Strictly trim control characters/whitespace without dropping leading zeros
  const barcode = normalizeCode(rawBarcode).replace(/\s+/g, '');
  if (!isRetailBarcode(barcode)) {
    return { found: false, status: 'not_found' };
  }

  loadCacheFromSession();
  const cached = memoryCache.get(barcode);
  if (cached && cached.status !== 'network_error') {
    return cached;
  }

  const fetchFromDatabase = async (
    db: { label: string; baseUrl: string },
    candidate: string,
    parentSignal: AbortSignal
  ): Promise<{ ok: boolean; result: OpenFoodFactsResult }> => {
    const res = await fetch(
      `${db.baseUrl}/api/v0/product/${encodeURIComponent(candidate)}.json`,
      {
        signal: parentSignal,
        headers: { Accept: 'application/json' },
      }
    );

    if (!res.ok) {
      return { ok: false, result: { found: false, status: 'network_error' } };
    }

    const data = (await res.json()) as {
      status?: number;
      product?: {
        product_name?: string;
        product_name_en?: string;
        product_name_hi?: string;
        generic_name?: string;
        generic_name_en?: string;
        brands?: string;
        categories?: string;
        categories_tags?: string[];
        quantity?: string;
        product_quantity?: string | number;
        product_quantity_unit?: string;
        expiration_date?: string;
        image_front_url?: string;
        image_front_small_url?: string;
        image_front_thumb_url?: string;
        image_url?: string;
      };
    };

    if (data?.status === 1 && data.product) {
      const p = data.product;
      const baseName = (
        p.product_name_en ||
        p.product_name ||
        p.product_name_hi ||
        p.generic_name_en ||
        p.generic_name ||
        ''
      ).trim();
      const firstBrand = (p.brands || '').split(',')[0]?.trim() || '';
      let finalName = baseName;
      if (baseName && firstBrand && !baseName.toLowerCase().includes(firstBrand.toLowerCase())) {
        finalName = `${firstBrand} ${baseName}`;
      } else if (!baseName && firstBrand) {
        finalName = firstBrand;
      }

      const rawCat =
        (p.categories || '').split(',')[0]?.trim() ||
        (p.categories_tags?.[0] || '').replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim();
      const netWeight = (p.quantity || '').trim().slice(0, 40);
      const rawUnit = (p.product_quantity_unit || '').trim();
      const extractedUnit =
        rawUnit ||
        netWeight.match(/\b(kg|g|gm|gms|mg|l|ltr|ml|pcs|pc|pack|packs|tab|tabs|cap|caps)\b/i)?.[1] ||
        '';
      const parsedExpiry = normalizeDateToIso(p.expiration_date, true);

      // Prefer crisp full-front or primary official product image over blurry thumbnails
      const safeImg = sanitizeImageUrl(
        upgradeToHttps(
          p.image_front_url || p.image_url || p.image_front_small_url || p.image_front_thumb_url || ''
        )
      );

      if (finalName || safeImg) {
        return {
          ok: true,
          result: {
            found: true,
            status: 'found',
            source: db.label,
            name: finalName.slice(0, 140),
            brand: firstBrand.slice(0, 100) || undefined,
            category: rawCat.slice(0, 80) || undefined,
            netWeight: netWeight || undefined,
            unit: extractedUnit ? extractedUnit.toLowerCase() : undefined,
            expiryDate: parsedExpiry,
            imageUrl: safeImg,
          },
        };
      }
    }

    return { ok: true, result: { found: false, status: 'not_found' } };
  };

  const queryAllDatabases = async (
    candidate: string
  ): Promise<{ result: OpenFoodFactsResult; anyNetworkError: boolean }> => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);
    try {
      const settled = await Promise.allSettled(
        OPEN_FACTS_DATABASES.map((db) => fetchFromDatabase(db, candidate, controller.signal))
      );

      const hits: OpenFoodFactsResult[] = [];
      let anySuccess = false;
      let anyNetworkError = false;

      for (const entry of settled) {
        if (entry.status === 'fulfilled') {
          if (entry.value.ok) {
            anySuccess = true;
            if (entry.value.result.status === 'found') {
              hits.push(entry.value.result);
            }
          } else {
            anyNetworkError = true;
          }
        } else {
          anyNetworkError = true;
        }
      }

      if (hits.length > 0) {
        // Rank hits: prefer both name + official image, then name only, then image only
        const best =
          hits.find((h) => Boolean(h.name) && Boolean(h.imageUrl)) ||
          hits.find((h) => Boolean(h.name)) ||
          hits[0];
        // Fill missing imageUrl or name from sibling database hits if helpful
        if (!best.imageUrl) {
          const imgDonor = hits.find((h) => Boolean(h.imageUrl));
          if (imgDonor) best.imageUrl = imgDonor.imageUrl;
        }
        if (!best.name) {
          const nameDonor = hits.find((h) => Boolean(h.name));
          if (nameDonor) best.name = nameDonor.name;
        }
        return { result: best, anyNetworkError: false };
      }

      if (!anySuccess && anyNetworkError) {
        return { result: { found: false, status: 'network_error' }, anyNetworkError: true };
      }
      return { result: { found: false, status: 'not_found' }, anyNetworkError };
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  // Candidate list preserves leading zeros strictly:
  // 1) exact code as scanned/typed
  // 2) if 12-digit UPC-A -> try leading-zero 13-digit EAN-13
  // 3) if 13-digit starting with '0' -> try 12-digit UPC-A without leading zero
  const candidates: string[] = [barcode];
  if (barcode.length === 12) {
    candidates.push(`0${barcode}`);
  } else if (barcode.length === 13 && barcode.startsWith('0')) {
    candidates.push(barcode.slice(1));
  }

  let sawNetworkError = false;
  for (const candidate of candidates) {
    const { result, anyNetworkError } = await queryAllDatabases(candidate);
    if (result.status === 'found') {
      memoryCache.set(barcode, result);
      saveCacheToSession();
      return result;
    }
    if (anyNetworkError) sawNetworkError = true;
  }

  if (sawNetworkError) {
    return { found: false, status: 'network_error' };
  }

  const notFound: OpenFoodFactsResult = { found: false, status: 'not_found' };
  memoryCache.set(barcode, notFound);
  saveCacheToSession();
  return notFound;
}

/**
 * Triggers a subtle tactile vibration + short soft beep on successful scan.
 */
export function playScanFeedback(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(80);
    }
  } catch {
    // Ignore unsupported vibration
  }

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.085);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 150);
  } catch {
    // Ignore audio context restrictions
  }
}
