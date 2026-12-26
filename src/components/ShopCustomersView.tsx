import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  ShoppingCart,
  StickyNote,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatINR } from '../data/initialData';
import { COMMERCE_I18N } from '../i18n/commerceTranslations';
import { CUSTOMER_I18N } from '../i18n/customerTranslations';
import {
  buildWhatsAppBillUrl,
  downloadInvoicePdf,
  formatInvoiceDateTime,
} from '../lib/commerceUtils';
import {
  buildUnifiedCustomers,
  exportCustomersCsvFile,
  normalizeIndianPhoneForLinks,
  UnifiedCustomer,
} from '../lib/customerUtils';
import { sanitizeImageUrl } from '../lib/imageUtils';
import {
  deleteCustomerRecord,
  fetchSaleItems,
  markUdhaarPaid,
  upsertCustomerRecord,
} from '../lib/shopService';
import {
  AppLanguage,
  CustomerDoc,
  SaleDoc,
  SaleItemDoc,
  ShopDoc,
  UdhaarDoc,
} from '../types/shop';
import { ConfirmDialog } from './ConfirmDialog';
import { CustomerPhotoSnapModal } from './CustomerPhotoSnapModal';

type CustomerFilter = 'all' | 'pending' | 'clear' | 'top';

function getInitials(name: string): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return '?';
  return cleaned.charAt(0).toUpperCase();
}

const AvatarCircle: React.FC<{
  name: string;
  src?: string;
  sizeClass?: string;
  textClass?: string;
}> = ({ name, src, sizeClass = 'w-11 h-11', textClass = 'text-base' }) => {
  const [failed, setFailed] = useState(false);
  const safe = sanitizeImageUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [safe]);

  if (safe && !failed) {
    return (
      <img
        src={safe}
        alt={name || 'Customer'}
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-[#D1D5DB] bg-[#F4F6F8] shrink-0`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] font-bold ${textClass} flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
};

interface HistoryEvent {
  id: string;
  kind: 'sale' | 'udhaar';
  ts: number;
  dateLabel: string;
  sale?: SaleDoc;
  udhaar?: UdhaarDoc;
}

function getTsMillis(ts?: { toDate?: () => Date; toMillis?: () => number }): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.toDate === 'function') return ts.toDate().getTime();
  return 0;
}

function formatDateShort(ts?: { toDate?: () => Date }, fallback?: string): string {
  const dt = ts?.toDate?.();
  if (dt) {
    return dt.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }
  return fallback || '';
}

interface ShopCustomersViewProps {
  shopId: string;
  language: AppLanguage;
  shop: ShopDoc;
  customers: CustomerDoc[];
  sales: SaleDoc[];
  udhaarEntries: UdhaarDoc[];
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onNewBillForCustomer: (customer: { name: string; phone: string }) => void;
}

export const ShopCustomersView: React.FC<ShopCustomersViewProps> = ({
  shopId,
  language,
  shop,
  customers,
  sales,
  udhaarEntries,
  onNotify,
  onNewBillForCustomer,
}) => {
  const c = CUSTOMER_I18N[language];
  const cm = COMMERCE_I18N[language];

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CustomerFilter>('all');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Add / Edit Customer Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<UnifiedCustomer | null>(null);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [formClearPhoto, setFormClearPhoto] = useState(false);
  const [formSaving, setFormSaving] = useState(false);
  const [photoSnapOpen, setPhotoSnapOpen] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<CustomerDoc | null>(null);

  // Record Payment modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [busyUdhaarId, setBusyUdhaarId] = useState<string | null>(null);
  const [payingAll, setPayingAll] = useState(false);

  // Invoice preview / PDF / WhatsApp modal
  const [viewingSale, setViewingSale] = useState<{
    sale: SaleDoc;
    items: SaleItemDoc[];
  } | null>(null);
  const [busySaleId, setBusySaleId] = useState<string | null>(null);

  useEffect(() => {
    if (!formOpen && !paymentModalOpen && !viewingSale) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [formOpen, paymentModalOpen, viewingSale]);

  const unified = useMemo(
    () => buildUnifiedCustomers({ customers, sales, udhaarEntries }),
    [customers, sales, udhaarEntries]
  );

  const selectedCustomer = useMemo(
    () => (selectedKey ? unified.find((u) => u.key === selectedKey) ?? null : null),
    [selectedKey, unified]
  );

  const summary = useMemo(() => {
    let totalSpend = 0;
    let totalPending = 0;
    for (const u of unified) {
      totalSpend += u.totalSpend;
      totalPending += u.pendingUdhaar;
    }
    return {
      count: unified.length,
      totalSpend: Number(totalSpend.toFixed(2)),
      totalPending: Number(totalPending.toFixed(2)),
    };
  }, [unified]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = search.replace(/\D/g, '');
    const list = unified.filter((cust) => {
      if (filter === 'pending' && cust.pendingUdhaar <= 0) return false;
      if (filter === 'clear' && cust.pendingUdhaar > 0) return false;
      if (!q) return true;
      const nameMatch = cust.name.toLowerCase().includes(q);
      const phoneMatch =
        cust.phone.toLowerCase().includes(q) ||
        (qDigits.length >= 2 && cust.phone.replace(/\D/g, '').includes(qDigits));
      return nameMatch || phoneMatch;
    });

    if (filter === 'top') {
      return [...list].sort((a, b) => b.totalSpend - a.totalSpend || b.visitCount - a.visitCount);
    }
    return list;
  }, [unified, search, filter]);

  const historyEvents = useMemo<HistoryEvent[]>(() => {
    if (!selectedCustomer) return [];
    const events: HistoryEvent[] = [];
    for (const sale of selectedCustomer.sales) {
      events.push({
        id: `sale_${sale.id}`,
        kind: 'sale',
        ts: getTsMillis(sale.createdAt),
        dateLabel: formatInvoiceDateTime(sale),
        sale,
      });
    }
    for (const udhaar of selectedCustomer.udhaarEntries) {
      events.push({
        id: `udh_${udhaar.id}`,
        kind: 'udhaar',
        ts: getTsMillis(udhaar.createdAt),
        dateLabel: formatDateShort(udhaar.createdAt, udhaar.paidDate),
        udhaar,
      });
    }
    events.sort((a, b) => b.ts - a.ts);
    return events;
  }, [selectedCustomer]);

  const handleCopyPhone = async (key: string, rawPhone: string) => {
    const norm = normalizeIndianPhoneForLinks(rawPhone);
    const text = norm?.tel || rawPhone.replace(/[\s\-()]/g, '').trim();
    if (!text) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedKey(key);
      onNotify(c.copiedToast, 'success');
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    }
  };

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormAddress('');
    setFormNotes('');
    setFormPhotoUrl('');
    setFormClearPhoto(false);
    setFormOpen(true);
  };

  const openEditModal = (cust: UnifiedCustomer) => {
    setEditingCustomer(cust);
    setFormName(cust.name);
    setFormPhone(cust.phone);
    setFormAddress(cust.address);
    setFormNotes(cust.notes);
    setFormPhotoUrl(cust.photoUrl);
    setFormClearPhoto(false);
    setFormOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setFormSaving(true);
    try {
      await upsertCustomerRecord(shopId, {
        id: editingCustomer?.customerDoc?.id,
        name: formName.trim(),
        phone: formPhone.trim(),
        address: formAddress.trim(),
        notes: formNotes.trim(),
        photoUrl: formPhotoUrl,
        clearPhoto: formClearPhoto,
      });
      setFormOpen(false);
      onNotify(c.savedToast, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save customer.', 'error');
    } finally {
      setFormSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCustomerRecord(shopId, deleteTarget.id);
      setDeleteTarget(null);
      setSelectedKey(null);
      onNotify(c.deletedToast, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete customer.', 'error');
      setDeleteTarget(null);
    }
  };

  const handleOpenInvoice = async (sale: SaleDoc) => {
    setBusySaleId(sale.id);
    try {
      const items = await fetchSaleItems(shopId, sale.id);
      setViewingSale({ sale, items });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load invoice items.', 'error');
    } finally {
      setBusySaleId(null);
    }
  };

  const handleMarkSinglePaid = async (entryId: string) => {
    setBusyUdhaarId(entryId);
    try {
      await markUdhaarPaid(shopId, entryId);
      onNotify(c.paymentRecordedToast, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to record payment.', 'error');
    } finally {
      setBusyUdhaarId(null);
    }
  };

  const handleMarkAllPaid = async () => {
    if (!selectedCustomer) return;
    const pending = selectedCustomer.udhaarEntries.filter((u) => u.status === 'pending');
    if (pending.length === 0) return;
    setPayingAll(true);
    try {
      for (const entry of pending) {
        await markUdhaarPaid(shopId, entry.id);
      }
      setPaymentModalOpen(false);
      onNotify(c.paymentRecordedToast, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to record payment.', 'error');
    } finally {
      setPayingAll(false);
    }
  };

  const handleExportCsv = () => {
    const ok = exportCustomersCsvFile(filteredList.length > 0 ? filteredList : unified, language);
    if (ok) {
      onNotify(c.exportSuccess, 'success');
    } else {
      onNotify(c.exportEmpty, 'info');
    }
  };

  const buildCustomerWhatsAppGreeting = (cust: UnifiedCustomer) => {
    const shopLabel = shop.name || 'DukanSmart';
    if (cust.pendingUdhaar > 0) {
      if (language === 'te') {
        return `నమస్కారం ${cust.name} గారు, ${shopLabel} వద్ద మీ పెండింగ్ ఉధార్ బాకీ ${formatINR(cust.pendingUdhaar)} ఉంది. వీలున్నప్పుడు చెల్లించమని కోరుతున్నాము. ధన్యవాదాలు!`;
      }
      if (language === 'hi') {
        return `नमस्ते ${cust.name} जी, ${shopLabel} पर आपका बाकी उधार ${formatINR(cust.pendingUdhaar)} है। कृपया सुविधा अनुसार भुगतान करें। धन्यवाद!`;
      }
      return `Namaste ${cust.name}, this is a gentle reminder from ${shopLabel} that your pending Udhaar balance is ${formatINR(cust.pendingUdhaar)}. Thank you!`;
    }
    return `Namaste ${cust.name}, thank you for shopping with ${shopLabel}!`;
  };

  // ---------------- DETAIL VIEW ----------------
  if (selectedCustomer) {
    const norm = normalizeIndianPhoneForLinks(selectedCustomer.phone);
    const pendingEntries = selectedCustomer.udhaarEntries.filter((u) => u.status === 'pending');
    const isCopied = copiedKey === selectedCustomer.key;

    return (
      <div className="space-y-5 pb-6">
        <button
          type="button"
          onClick={() => setSelectedKey(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{c.backToCustomers}</span>
        </button>

        {/* Profile Header Card */}
        <section className="bg-white border border-[#D1D5DB] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <AvatarCircle
                name={selectedCustomer.name}
                src={selectedCustomer.photoUrl}
                sizeClass="w-16 h-16"
                textClass="text-xl"
              />
              <div className="min-w-0 space-y-1">
                <h1 className="text-xl font-bold text-[#111827] leading-tight break-words">
                  {selectedCustomer.name}
                </h1>
                {selectedCustomer.phone && (
                  <div className="text-sm font-mono text-[#374151]">{selectedCustomer.phone}</div>
                )}
                {selectedCustomer.address && (
                  <div className="inline-flex items-start gap-1 text-xs text-[#6B7280]">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0F766E]" />
                    <span>{selectedCustomer.address}</span>
                  </div>
                )}
                {selectedCustomer.notes && (
                  <div className="inline-flex items-start gap-1 text-xs text-[#6B7280]">
                    <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0F766E]" />
                    <span>{selectedCustomer.notes}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEditModal(selectedCustomer)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#111827] bg-[#F4F6F8] hover:bg-[#E5E7EB] border border-[#D1D5DB] rounded-lg cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{c.editCustomerBtn}</span>
              </button>
              {selectedCustomer.customerDoc && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selectedCustomer.customerDoc!)}
                  aria-label={c.deleteCustomerBtn}
                  className="min-h-[38px] p-2 text-[#6B7280] hover:text-[#DC2626] hover:bg-red-50 border border-[#D1D5DB] rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* One-tap contact actions (only when phone number exists) */}
          {norm && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5E7EB]">
              <a
                href={`tel:${norm.tel}`}
                target="_top"
                rel="noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-lg whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{c.callBtn}</span>
              </a>
              <a
                href={`https://wa.me/${norm.wa}?text=${encodeURIComponent(
                  buildCustomerWhatsAppGreeting(selectedCustomer)
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#86EFAC] rounded-lg whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{c.whatsAppBtn}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyPhone(selectedCustomer.key, selectedCustomer.phone)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border rounded-lg cursor-pointer whitespace-nowrap ${
                  isCopied
                    ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                    : 'bg-white border-[#D1D5DB] text-[#374151] hover:bg-[#F4F6F8]'
                }`}
              >
                {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{isCopied ? c.copiedToast : c.copyBtn}</span>
              </button>
            </div>
          )}

          {/* Quick Primary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() =>
                onNewBillForCustomer({
                  name: selectedCustomer.name,
                  phone: selectedCustomer.phone,
                })
              }
              className="ds-btn min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{c.newBillBtn}</span>
            </button>
            <button
              type="button"
              disabled={pendingEntries.length === 0}
              onClick={() => setPaymentModalOpen(true)}
              className="ds-btn min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#86EFAC] rounded-xl cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Wallet className="w-4 h-4" />
              <span>{c.recordPaymentBtn}</span>
            </button>
          </div>
        </section>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-[#D1D5DB] rounded-xl p-4">
            <div className="text-xs font-semibold text-[#6B7280]">{c.totalPurchasesLabel}</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111827]">
              {formatINR(selectedCustomer.totalSpend)}
            </div>
            <div className="text-[11px] text-[#6B7280] mt-0.5">
              {selectedCustomer.visitCount}{' '}
              {selectedCustomer.visitCount === 1 ? c.visitSingle : c.visitPlural}
            </div>
          </div>

          <div className="bg-white border border-[#D1D5DB] rounded-xl p-4">
            <div className="text-xs font-semibold text-[#15803D]">{c.totalPaidLabel}</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#15803D]">
              {formatINR(selectedCustomer.totalPaid)}
            </div>
          </div>

          <div
            className={`bg-white border rounded-xl p-4 ${
              selectedCustomer.pendingUdhaar > 0 ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
            }`}
          >
            <div
              className={`text-xs font-semibold ${
                selectedCustomer.pendingUdhaar > 0 ? 'text-[#DC2626]' : 'text-[#6B7280]'
              }`}
            >
              {c.pendingUdhaarLabel}
            </div>
            <div
              className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                selectedCustomer.pendingUdhaar > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'
              }`}
            >
              {formatINR(selectedCustomer.pendingUdhaar)}
            </div>
          </div>
        </div>

        {/* Chronological Purchase & Payment History */}
        <section className="bg-white border border-[#D1D5DB] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D1D5DB] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#111827]">
              {c.historyTitle} ({historyEvents.length})
            </h2>
          </div>

          {historyEvents.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B7280]">{c.historyEmpty}</div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {historyEvents.map((ev) => {
                if (ev.kind === 'sale' && ev.sale) {
                  const sale = ev.sale;
                  return (
                    <div
                      key={ev.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-[#F9FAFB]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]">
                            {c.invoiceBadge} {sale.invoiceNo}
                          </span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F4F6F8] text-[#374151] border border-[#D1D5DB]">
                            {sale.paymentMethod}
                          </span>
                        </div>
                        <div className="text-xs text-[#6B7280]">
                          {ev.dateLabel} · {c.itemsSummary(sale.itemCount)}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
                        <span className="text-base font-bold font-mono tabular-nums text-[#111827]">
                          {formatINR(sale.grandTotal)}
                        </span>
                        <button
                          type="button"
                          disabled={busySaleId === sale.id}
                          onClick={() => void handleOpenInvoice(sale)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-white hover:bg-[#F0FDFA] border border-[#0F766E]/40 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          {busySaleId === sale.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                          <span>{c.viewPdfBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                }

                if (ev.kind === 'udhaar' && ev.udhaar) {
                  const u = ev.udhaar;
                  const isPaid = u.status === 'paid';
                  return (
                    <div
                      key={ev.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-[#F9FAFB]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-[#F4F6F8] text-[#374151] border border-[#D1D5DB]">
                            {c.udhaarEntryBadge}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-bold rounded border ${
                              isPaid
                                ? 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]'
                                : 'bg-red-50 text-[#DC2626] border-[#FCA5A5]'
                            }`}
                          >
                            {isPaid ? c.udhaarPaidBadge : c.udhaarPendingBadge}
                          </span>
                        </div>
                        <div className="text-xs text-[#4B5563]">
                          {ev.dateLabel}
                          {u.note ? ` · ${u.note}` : ''}
                          {isPaid && u.paidDate ? ` · ${c.paidOnLabel} ${u.paidDate}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                        <span
                          className={`text-base font-bold font-mono tabular-nums ${
                            isPaid ? 'text-[#15803D]' : 'text-[#DC2626]'
                          }`}
                        >
                          {formatINR(u.amount)}
                        </span>
                        {!isPaid && (
                          <button
                            type="button"
                            disabled={busyUdhaarId === u.id}
                            onClick={() => void handleMarkSinglePaid(u.id)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{c.markPaidBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }
                return null;
              })}
            </div>
          )}
        </section>

        {/* Record Payment Modal */}
        {paymentModalOpen &&
          createPortal(
            <div
              className="fixed inset-0 z-[70] flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-6 bg-black/45 ds-modal-backdrop"
              role="dialog"
              aria-modal="true"
            >
              <div className="ds-modal-panel w-full max-w-md max-h-[90dvh] flex flex-col bg-white border border-[#D1D5DB] rounded-2xl overflow-hidden shadow-2xl my-auto">
                <div className="px-4 py-3 border-b border-[#D1D5DB] flex items-center justify-between shrink-0">
                  <div>
                    <h3 className="text-base font-bold text-[#111827]">{c.recordPaymentTitle}</h3>
                    <p className="text-xs text-[#6B7280]">{c.recordPaymentSub}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(false)}
                    className="p-2 rounded-lg text-[#4B5563] hover:bg-[#F4F6F8] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {pendingEntries.length === 0 ? (
                    <p className="text-sm text-center text-[#6B7280] py-6">{c.noPendingEntries}</p>
                  ) : (
                    pendingEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 bg-[#F9FAFB] border border-[#D1D5DB] rounded-xl flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold font-mono text-[#DC2626]">
                            {formatINR(entry.amount)}
                          </div>
                          <div className="text-xs text-[#6B7280] truncate">
                            {entry.note || formatDateShort(entry.createdAt)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyUdhaarId === entry.id || payingAll}
                          onClick={() => void handleMarkSinglePaid(entry.id)}
                          className="min-h-[38px] px-3 py-1.5 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          {c.markPaidBtn}
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <div className="px-4 py-3 border-t border-[#D1D5DB] flex items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(false)}
                    className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#374151] bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg cursor-pointer"
                  >
                    {c.cancelBtn}
                  </button>
                  {pendingEntries.length > 0 && (
                    <button
                      type="button"
                      disabled={payingAll}
                      onClick={() => void handleMarkAllPaid()}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      {payingAll && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>
                        {c.markAllPaidBtn} ({formatINR(selectedCustomer.pendingUdhaar)})
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Invoice View / PDF / WhatsApp Modal */}
        {viewingSale &&
          createPortal(
            <div
              className="fixed inset-0 z-[70] flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-6 bg-black/45 ds-modal-backdrop"
              role="dialog"
              aria-modal="true"
            >
              <div className="ds-modal-panel w-full max-w-lg max-h-[90dvh] flex flex-col bg-white border border-[#D1D5DB] rounded-2xl overflow-hidden shadow-2xl my-auto">
                <div className="px-4 py-3 border-b border-[#D1D5DB] flex items-center justify-between shrink-0">
                  <div>
                    <h3 className="text-base font-bold text-[#111827]">
                      {c.invoiceBadge} {viewingSale.sale.invoiceNo}
                    </h3>
                    <p className="text-xs text-[#6B7280]">
                      {formatInvoiceDateTime(viewingSale.sale)} · {viewingSale.sale.paymentMethod}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingSale(null)}
                    className="p-2 rounded-lg text-[#4B5563] hover:bg-[#F4F6F8] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <div className="border border-[#E5E7EB] rounded-xl overflow-hidden divide-y divide-[#E5E7EB]">
                    {viewingSale.items.map((item) => (
                      <div key={item.id} className="px-3 py-2.5 flex items-center justify-between text-xs gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#111827] truncate">{item.productName}</div>
                          <div className="text-[#6B7280] font-mono">
                            {item.quantity} × {formatINR(item.unitPrice)}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-[#111827] shrink-0">
                          {formatINR(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 text-xs pt-1">
                    <div className="flex justify-between text-[#4B5563]">
                      <span>{cm.subtotalLabel}</span>
                      <span className="font-mono">{formatINR(viewingSale.sale.subtotal)}</span>
                    </div>
                    {viewingSale.sale.discountAmount > 0 && (
                      <div className="flex justify-between text-[#15803D]">
                        <span>{cm.discountLabel}</span>
                        <span className="font-mono">−{formatINR(viewingSale.sale.discountAmount)}</span>
                      </div>
                    )}
                    {viewingSale.sale.totalGst > 0 && (
                      <div className="flex justify-between text-[#4B5563]">
                        <span>{cm.taxLabel}</span>
                        <span className="font-mono">{formatINR(viewingSale.sale.totalGst)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold text-[#0F766E] pt-2 border-t border-[#D1D5DB]">
                      <span>{cm.grandTotalLabel}</span>
                      <span className="font-mono">{formatINR(viewingSale.sale.grandTotal)}</span>
                    </div>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-[#D1D5DB] flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        downloadInvoicePdf({
                          sale: viewingSale.sale,
                          items: viewingSale.items,
                          shop,
                          language,
                        });
                        onNotify(cm.pdfGenerated, 'success');
                      } catch {
                        onNotify(cm.pdfError, 'error');
                      }
                    }}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-lg cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{cm.downloadPdf}</span>
                  </button>
                  <a
                    href={buildWhatsAppBillUrl({
                      sale: viewingSale.sale,
                      items: viewingSale.items,
                      shop,
                      language,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{cm.shareWhatsApp}</span>
                  </a>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Shared Add/Edit & Delete modals */}
        {renderAddEditModal()}
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title={c.deleteConfirmTitle}
          body={c.deleteConfirmBody(deleteTarget?.name ?? '')}
          confirmLabel={c.confirmDeleteBtn}
          cancelLabel={c.cancelBtn}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    );
  }

  function renderAddEditModal() {
    if (!formOpen || typeof document === 'undefined') return null;
    return createPortal(
      <div
        className="fixed inset-0 z-[70] flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-6 bg-black/45 ds-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label={editingCustomer ? c.modalEditTitle : c.modalAddTitle}
      >
        <form
          onSubmit={(e) => void handleSaveCustomer(e)}
          className="ds-modal-panel w-full max-w-md max-h-[90dvh] flex flex-col bg-white border border-[#D1D5DB] rounded-2xl overflow-hidden shadow-2xl my-auto"
        >
          <div className="px-4 py-3 border-b border-[#D1D5DB] flex items-center justify-between shrink-0">
            <h2 className="text-base font-bold text-[#111827]">
              {editingCustomer ? c.modalEditTitle : c.modalAddTitle}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-2 rounded-lg text-[#4B5563] hover:bg-[#F4F6F8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5">
            {/* Optional Live Photo Snap with human verification */}
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <AvatarCircle
                  name={formName}
                  src={formPhotoUrl}
                  sizeClass="w-14 h-14"
                  textClass="text-lg"
                />
                {formPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormPhotoUrl('');
                      setFormClearPhoto(true);
                    }}
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white border border-[#D1D5DB] text-[#4B5563] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="space-y-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setPhotoSnapOpen(true)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-lg cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{formPhotoUrl ? c.editCustomerBtn : c.photoOptional.split('(')[0].trim()}</span>
                </button>
                <p className="text-[11px] text-[#6B7280] leading-snug">{c.photoOptional}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                {c.nameLabel} *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder={c.namePlaceholder}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                {c.phoneLabel}
              </label>
              <input
                type="tel"
                maxLength={32}
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder={c.phonePlaceholder}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                {c.addressLabel}
              </label>
              <input
                type="text"
                maxLength={240}
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                placeholder={c.addressPlaceholder}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                {c.notesLabel}
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder={c.notesPlaceholder}
                className="w-full px-3 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div className="px-4 py-3 border-t border-[#D1D5DB] bg-white flex justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#374151] bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg cursor-pointer"
            >
              {c.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={formSaving || !formName.trim()}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer disabled:opacity-55"
            >
              {formSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{formSaving ? c.savingBtn : c.saveCustomerBtn}</span>
            </button>
          </div>
        </form>

        <CustomerPhotoSnapModal
          open={photoSnapOpen}
          language={language}
          onClose={() => setPhotoSnapOpen(false)}
          onVerified={(avatarDataUrl) => {
            setFormPhotoUrl(avatarDataUrl);
            setFormClearPhoto(false);
          }}
          onNotify={onNotify}
        />
      </div>,
      document.body
    );
  }

  // ---------------- DIRECTORY LIST VIEW ----------------
  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-[#D1D5DB] pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{c.pageTitle}</h1>
          <p className="text-sm text-[#4B5563] mt-1">{c.pageSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111827] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{c.exportCsvBtn}</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="ds-btn min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{c.addCustomerBtn.replace(/^\+\s*/, '')}</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#D1D5DB] rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#6B7280]">{c.totalCustomers}</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111827]">
              {summary.count}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-[#D1D5DB] rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#6B7280]">{c.totalSpendLabel}</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0F766E]">
              {formatINR(summary.totalSpend)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div
          className={`bg-white border rounded-xl p-4 flex items-center justify-between gap-3 ${
            summary.totalPending > 0 ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
          }`}
        >
          <div>
            <div
              className={`text-xs font-semibold ${
                summary.totalPending > 0 ? 'text-[#DC2626]' : 'text-[#6B7280]'
              }`}
            >
              {c.pendingUdhaarLabel}
            </div>
            <div
              className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                summary.totalPending > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'
              }`}
            >
              {formatINR(summary.totalPending)}
            </div>
          </div>
          <div
            className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
              summary.totalPending > 0
                ? 'bg-red-50 text-[#DC2626] border-[#FCA5A5]'
                : 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]'
            }`}
          >
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Instant Search + Filter Pills */}
      <div className="bg-white border border-[#D1D5DB] rounded-xl p-3.5 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={c.searchPlaceholder}
            aria-label={c.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-10 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg text-[#111827] focus:outline-none focus:border-[#0F766E]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: c.filterAll },
              { id: 'pending', label: c.filterPending },
              { id: 'clear', label: c.filterClear },
              { id: 'top', label: c.filterTop },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap ${
                filter === pill.id
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F4F6F8]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Directory List */}
      <section className="bg-white border border-[#D1D5DB] rounded-xl overflow-hidden">
        {unified.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Users className="w-9 h-9 text-[#9CA3AF] mx-auto" />
            <p className="text-sm text-[#6B7280] max-w-md mx-auto">{c.emptyDirectory}</p>
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{c.addCustomerBtn.replace(/^\+\s*/, '')}</span>
            </button>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B7280]">{c.noSearchResults}</div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {filteredList.map((cust) => {
              const hasDue = cust.pendingUdhaar > 0;
              return (
                <button
                  key={cust.key}
                  type="button"
                  onClick={() => setSelectedKey(cust.key)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <AvatarCircle name={cust.name} src={cust.photoUrl} sizeClass="w-11 h-11" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-sm sm:text-base font-bold text-[#111827] truncate">
                        {cust.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#6B7280]">
                        {cust.phone && <span className="font-mono text-[#374151]">{cust.phone}</span>}
                        <span>
                          {cust.visitCount} {cust.visitCount === 1 ? c.visitSingle : c.visitPlural}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right space-y-0.5">
                      <div className="text-sm font-bold font-mono tabular-nums text-[#111827]">
                        {formatINR(cust.totalSpend)}
                      </div>
                      {hasDue ? (
                        <div className="text-[11px] font-bold font-mono tabular-nums text-[#DC2626]">
                          {c.dueBadge} {formatINR(cust.pendingUdhaar)}
                        </div>
                      ) : (
                        <div className="text-[11px] font-semibold text-[#15803D]">
                          {c.clearBadge}
                        </div>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {renderAddEditModal()}
    </div>
  );
};
