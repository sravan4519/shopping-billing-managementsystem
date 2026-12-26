import { CUSTOMER_I18N } from '../i18n/customerTranslations';
import { AppLanguage, CustomerDoc, SaleDoc, UdhaarDoc } from '../types/shop';
import { downloadUtf8Csv } from './commerceUtils';

/**
 * Normalizes a phone number into a deduplication key:
 * - "+91 98765-43210", "09876543210", "9876543210" -> "9876543210"
 * - Returns "" if no valid digit sequence (>= 7 digits).
 */
export function normalizePhoneKey(raw: string | undefined | null): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits.length < 7) return '';
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(-10);
  return digits.slice(0, 20);
}

/**
 * Builds a deterministic Firestore document ID for a phone-identified customer
 * so concurrent creates/updates for the same phone never duplicate.
 */
export function makeCustomerIdFromPhone(phoneKey: string): string {
  return `cust_p_${phoneKey.replace(/[^a-zA-Z0-9]/g, '')}`.slice(0, 100);
}

export function normalizeIndianPhoneForLinks(
  raw: string | undefined | null
): { display: string; tel: string; wa: string } | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;

  if (digits.length === 10 && !hasPlus) {
    return { display: trimmed, tel: `+91${digits}`, wa: `91${digits}` };
  }
  if (digits.length === 11 && digits.startsWith('0') && !hasPlus) {
    const mobile = digits.slice(1);
    return { display: trimmed, tel: `+91${mobile}`, wa: `91${mobile}` };
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return { display: trimmed, tel: `+${digits}`, wa: digits };
  }
  if (hasPlus) {
    return { display: trimmed, tel: `+${digits}`, wa: digits };
  }
  return { display: trimmed, tel: digits, wa: digits };
}

export function isWalkInName(raw: string | undefined | null): boolean {
  const q = (raw ?? '').trim().toLowerCase();
  return !q || q === 'walk-in customer' || q === 'walk in customer' || q === 'walk-in';
}

export interface UnifiedCustomer {
  key: string;
  customerDoc?: CustomerDoc;
  name: string;
  phone: string;
  normalizedPhone: string;
  address: string;
  notes: string;
  photoUrl: string;
  sales: SaleDoc[];
  udhaarEntries: UdhaarDoc[];
  visitCount: number;
  totalSpend: number;
  totalPaid: number;
  pendingUdhaar: number;
  paidUdhaar: number;
  lastActivityMs: number;
}

function getDocMillis(ts?: { toDate?: () => Date; toMillis?: () => number }): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.toDate === 'function') return ts.toDate().getTime();
  return 0;
}

/**
 * Merges saved Firestore customer profiles, historical sales invoices, and Udhaar entries
 * into one deduplicated directory (keyed by normalized phone, falling back to lowercase name
 * when no phone number exists). Totals are always live and never drift or double-count.
 */
export function buildUnifiedCustomers(params: {
  customers: CustomerDoc[];
  sales: SaleDoc[];
  udhaarEntries: UdhaarDoc[];
}): UnifiedCustomer[] {
  const map = new Map<string, UnifiedCustomer>();
  const nameToKey = new Map<string, string>();

  const ensureBucket = (key: string, name: string, phone: string, normPhone: string) => {
    let bucket = map.get(key);
    if (!bucket) {
      bucket = {
        key,
        name: name.trim() || phone.trim() || 'Customer',
        phone: phone.trim(),
        normalizedPhone: normPhone,
        address: '',
        notes: '',
        photoUrl: '',
        sales: [],
        udhaarEntries: [],
        visitCount: 0,
        totalSpend: 0,
        totalPaid: 0,
        pendingUdhaar: 0,
        paidUdhaar: 0,
        lastActivityMs: 0,
      };
      map.set(key, bucket);
    }
    return bucket;
  };

  // 1) Explicit saved CustomerDoc records take priority for name/address/notes/photo
  for (const doc of params.customers) {
    const normPhone = doc.normalizedPhone || normalizePhoneKey(doc.phone);
    const key = normPhone ? `p:${normPhone}` : `c:${doc.id}`;
    const bucket = ensureBucket(key, doc.name, doc.phone, normPhone);
    bucket.customerDoc = doc;
    bucket.name = doc.name || bucket.name;
    bucket.phone = doc.phone || bucket.phone;
    bucket.normalizedPhone = normPhone || bucket.normalizedPhone;
    bucket.address = doc.address || bucket.address;
    bucket.notes = doc.notes || bucket.notes;
    if (doc.photoUrl) bucket.photoUrl = doc.photoUrl;
    bucket.lastActivityMs = Math.max(
      bucket.lastActivityMs,
      getDocMillis(doc.updatedAt) || getDocMillis(doc.createdAt)
    );
    const lowerName = doc.name.trim().toLowerCase();
    if (lowerName && !nameToKey.has(lowerName)) {
      nameToKey.set(lowerName, key);
    }
  }

  const resolveKey = (rawName: string, rawPhone: string): string | null => {
    const normPhone = normalizePhoneKey(rawPhone);
    if (normPhone) {
      return `p:${normPhone}`;
    }
    if (isWalkInName(rawName)) {
      return null;
    }
    const lowerName = rawName.trim().toLowerCase();
    const mapped = nameToKey.get(lowerName);
    if (mapped) return mapped;
    return `n:${lowerName}`;
  };

  // 2) Link all sales invoices automatically
  for (const sale of params.sales) {
    const key = resolveKey(sale.customerName, sale.customerPhone);
    if (!key) continue;
    const normPhone = normalizePhoneKey(sale.customerPhone);
    const bucket = ensureBucket(key, sale.customerName, sale.customerPhone, normPhone);
    bucket.sales.push(sale);
    bucket.visitCount += 1;
    bucket.totalSpend = Number((bucket.totalSpend + (sale.grandTotal || 0)).toFixed(2));
    if (sale.paymentMethod !== 'Udhaar') {
      bucket.totalPaid = Number((bucket.totalPaid + (sale.grandTotal || 0)).toFixed(2));
    }
    if (!bucket.phone && sale.customerPhone) bucket.phone = sale.customerPhone;
    if (isWalkInName(bucket.name) && !isWalkInName(sale.customerName)) {
      bucket.name = sale.customerName;
    }
    bucket.lastActivityMs = Math.max(bucket.lastActivityMs, getDocMillis(sale.createdAt));
  }

  // 3) Link all Udhaar entries (pending + paid) without duplicating customer records
  for (const entry of params.udhaarEntries) {
    const key = resolveKey(entry.customerName, entry.phone);
    if (!key) continue;
    const normPhone = normalizePhoneKey(entry.phone);
    const bucket = ensureBucket(key, entry.customerName, entry.phone, normPhone);
    bucket.udhaarEntries.push(entry);
    if (entry.status === 'pending') {
      bucket.pendingUdhaar = Number((bucket.pendingUdhaar + (entry.amount || 0)).toFixed(2));
    } else {
      bucket.paidUdhaar = Number((bucket.paidUdhaar + (entry.amount || 0)).toFixed(2));
      bucket.totalPaid = Number((bucket.totalPaid + (entry.amount || 0)).toFixed(2));
    }
    if (!bucket.photoUrl && entry.photoUrl) {
      bucket.photoUrl = entry.photoUrl;
    }
    if (!bucket.phone && entry.phone) bucket.phone = entry.phone;
    if (isWalkInName(bucket.name) && !isWalkInName(entry.customerName)) {
      bucket.name = entry.customerName;
    }
    // Include standalone Udhaar credit entries (not auto-generated from an invoice) in total spend awareness?
    // Keep totalSpend strictly equal to bills total + standalone Udhaar entries so totals always reconcile cleanly!
    const isLinkedInvoice = /^invoice\s+inv-/i.test((entry.note ?? '').trim());
    if (!isLinkedInvoice) {
      bucket.totalSpend = Number((bucket.totalSpend + (entry.amount || 0)).toFixed(2));
    }
    bucket.lastActivityMs = Math.max(
      bucket.lastActivityMs,
      getDocMillis(entry.updatedAt) || getDocMillis(entry.createdAt)
    );
  }

  // Sort sales & udhaar entries newest-first inside each customer
  const list = Array.from(map.values()).map((c) => {
    c.sales.sort((a, b) => getDocMillis(b.createdAt) - getDocMillis(a.createdAt));
    c.udhaarEntries.sort((a, b) => getDocMillis(b.createdAt) - getDocMillis(a.createdAt));
    return c;
  });

  list.sort((a, b) => b.lastActivityMs - a.lastActivityMs || a.name.localeCompare(b.name));
  return list;
}

export function exportCustomersCsvFile(
  customers: UnifiedCustomer[],
  language: AppLanguage
): boolean {
  if (customers.length === 0) return false;
  const c = CUSTOMER_I18N[language];
  const rows = customers.map((cust) => [
    cust.name,
    cust.phone || '',
    cust.address || '',
    cust.visitCount,
    cust.totalSpend.toFixed(2),
    cust.totalPaid.toFixed(2),
    cust.pendingUdhaar.toFixed(2),
    cust.notes || '',
  ]);
  const today = new Date().toISOString().slice(0, 10);
  downloadUtf8Csv(`DukanSmart_Customers_${today}.csv`, c.csvHeaders, rows);
  return true;
}
