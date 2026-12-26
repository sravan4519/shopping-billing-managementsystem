import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  ScanBarcode,
  Search,
  ShoppingCart,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { formatINR } from '../data/initialData';
import { TRANSLATIONS } from '../i18n/translations';
import { SCANNER_I18N } from '../i18n/scannerTranslations';
import { COMMERCE_I18N } from '../i18n/commerceTranslations';
import { CUSTOMER_I18N } from '../i18n/customerTranslations';
import {
  CameraAccessResult,
  isRetailBarcode,
  lookupOpenFoodFacts,
  normalizeCode,
  parseQrPayload,
  requestCameraStream,
  stopMediaStream,
} from '../lib/barcodeLookup';
import {
  buildWhatsAppBillUrl,
  downloadInvoicePdf,
  exportSalesCsvFile,
  formatInvoiceDateTime,
} from '../lib/commerceUtils';
import { buildUnifiedCustomers, isWalkInName } from '../lib/customerUtils';
import {
  addUdhaarEntry,
  fetchSaleItems,
  findProductByBarcode,
  recordSaleAtomic,
  upsertCustomerRecord,
} from '../lib/shopService';
import {
  AppLanguage,
  CustomerDoc,
  NotificationDoc,
  SaleDoc,
  SaleItemDoc,
  ShopDoc,
  ShopProductDoc,
  UdhaarDoc,
} from '../types/shop';
import { ProductThumb } from './ProductThumb';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { UpiQrCard } from './UpiQrCard';

interface ShopSalesViewProps {
  shopId: string;
  language: AppLanguage;
  shop: ShopDoc;
  products: ShopProductDoc[];
  sales: SaleDoc[];
  notifications: NotificationDoc[];
  customers?: CustomerDoc[];
  udhaarEntries?: UdhaarDoc[];
  prefillCustomer?: { name: string; phone: string } | null;
  onPrefillCustomerConsumed?: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onGoToInventory: () => void;
  onGoToSettings?: () => void;
  onAddMissingProduct?: (prefill: { barcode: string; name?: string; imageUrl?: string }) => void;
}

export const ShopSalesView: React.FC<ShopSalesViewProps> = ({
  shopId,
  language,
  shop,
  products,
  sales,
  notifications,
  customers = [],
  udhaarEntries = [],
  prefillCustomer = null,
  onPrefillCustomerConsumed,
  onNotify,
  onGoToInventory,
  onGoToSettings,
  onAddMissingProduct,
}) => {
  const t = TRANSLATIONS[language];
  const s = SCANNER_I18N[language];
  const c = COMMERCE_I18N[language];
  const cu = CUSTOMER_I18N[language];
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<{ productId: string; quantity: number }[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');
  const customerPickerRef = useRef<HTMLDivElement>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card' | 'Udhaar'>('Cash');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewingSale, setViewingSale] = useState<{
    sale: SaleDoc;
    items: SaleItemDoc[];
    justSaved?: boolean;
  } | null>(null);
  const [busySaleActionId, setBusySaleActionId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraResult, setCameraResult] = useState<CameraAccessResult | null>(null);
  const [missingScan, setMissingScan] = useState<{
    barcode: string;
    name?: string;
    imageUrl?: string;
    loading: boolean;
  } | null>(null);

  useEffect(() => {
    if (!prefillCustomer) return;
    setCustomerName(prefillCustomer.name || '');
    setCustomerPhone(prefillCustomer.phone || '');
    setCustomerPickerOpen(false);
    setCustomerQuery('');
    onPrefillCustomerConsumed?.();
  }, [prefillCustomer, onPrefillCustomerConsumed]);

  useEffect(() => {
    if (!customerPickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (customerPickerRef.current && !customerPickerRef.current.contains(e.target as Node)) {
        setCustomerPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [customerPickerOpen]);

  const unifiedCustomers = useMemo(
    () => buildUnifiedCustomers({ customers, sales, udhaarEntries }),
    [customers, sales, udhaarEntries]
  );

  const matchingCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return unifiedCustomers
      .filter((cust) => {
        if (!q) return true;
        const nameMatch = cust.name.toLowerCase().includes(q);
        const phoneMatch = cust.phone.toLowerCase().includes(q);
        const normMatch = Boolean(digits && cust.normalizedPhone.includes(digits));
        return nameMatch || phoneMatch || normMatch;
      })
      .slice(0, 8);
  }, [unifiedCustomers, customerQuery]);

  const openCameraScanner = async () => {
    const res = await requestCameraStream();
    setCameraResult(res);
    setScannerOpen(true);
  };

  const closeCameraScanner = () => {
    setScannerOpen(false);
    stopMediaStream(cameraResult?.stream);
    setCameraResult(null);
  };

  useEffect(() => {
    document.body.style.overflow = viewingSale ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [viewingSale]);

  const productMap = useMemo(() => {
    const map = new Map<string, ShopProductDoc>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
    );
  }, [products, search]);

  const summary = useMemo(() => {
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = startToday - 6 * 86400000;
    const monthAgo = startToday - 29 * 86400000;
    let today = 0;
    let week = 0;
    let month = 0;
    let todayCash = 0;
    let todayUpi = 0;
    let todayOther = 0;
    for (const s of sales) {
      const ts = s.createdAt?.toDate?.()?.getTime?.() ?? Date.now();
      if (ts >= startToday) {
        today += s.grandTotal;
        if (s.paymentMethod === 'Cash') todayCash += s.grandTotal;
        else if (s.paymentMethod === 'UPI') todayUpi += s.grandTotal;
        else todayOther += s.grandTotal;
      }
      if (ts >= weekAgo) week += s.grandTotal;
      if (ts >= monthAgo) month += s.grandTotal;
    }
    return { today, week, month, todayCash, todayUpi, todayCard: todayOther };
  }, [sales]);

  const cartLines = useMemo(() => {
    let subtotal = 0;
    const rows = cart
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product) return null;
        const lineSub = Number((product.sellingPrice * entry.quantity).toFixed(2));
        subtotal += lineSub;
        return { product, quantity: entry.quantity, lineSub };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    const discAmt = Number(((subtotal * Math.max(0, Math.min(100, discountPercent))) / 100).toFixed(2));
    const factor = subtotal > 0 ? (subtotal - discAmt) / subtotal : 1;
    let gst = 0;
    for (const r of rows) {
      gst += Number(((r.lineSub * factor * r.product.gstRate) / 100).toFixed(2));
    }
    const grandTotal = Number((subtotal - discAmt + gst).toFixed(2));
    return { rows, subtotal, discAmt, gst, grandTotal };
  }, [cart, products, discountPercent]);

  const addToCart = (product: ShopProductDoc) => {
    setError(null);
    if (product.quantity <= 0) {
      setError(`${product.name} is out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          setError(`Only ${product.quantity} ${product.unit} available.`);
          return prev;
        }
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { productId: product.id, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (!existing) return prev;
      const next = existing.quantity + delta;
      if (next <= 0) return prev.filter((i) => i.productId !== productId);
      if (next > product.quantity) {
        setError(`Only ${product.quantity} available.`);
        return prev;
      }
      return prev.map((i) => (i.productId === productId ? { ...i, quantity: next } : i));
    });
  };

  const nextInvoiceNo = useMemo(
    () => `INV-${String(1001 + sales.length).padStart(4, '0')}`,
    [sales.length]
  );

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (cartLines.rows.length === 0) {
      setError('Add at least one product to record a sale.');
      return;
    }
    setSubmitting(true);
    try {
      const invoiceNo = nextInvoiceNo;
      const safeCustomer = customerName.trim() || 'Walk-in Customer';
      const safePhone = customerPhone.trim();
      const savedSale = await recordSaleAtomic({
        shopId,
        invoiceNo,
        customerName: safeCustomer,
        customerPhone: safePhone,
        paymentMethod,
        discountPercent,
        items: cartLines.rows.map((r) => ({ product: r.product, quantity: r.quantity })),
        existingNotifications: notifications,
      });

      // Automatically build SaleItemDoc snapshot so WhatsApp & PDF are ready instantaneously (works offline too!)
      const savedItems: SaleItemDoc[] = cartLines.rows.map((r, idx) => {
        const factor =
          cartLines.subtotal > 0 ? (cartLines.subtotal - cartLines.discAmt) / cartLines.subtotal : 1;
        const discountedBase = r.lineSub * factor;
        const lineGst = Number(((discountedBase * r.product.gstRate) / 100).toFixed(2));
        const lineTotal = Number((discountedBase + lineGst).toFixed(2));
        return {
          id: `local_${savedSale.id}_${idx}`,
          ownerId: shopId,
          shopId,
          saleId: savedSale.id,
          productId: r.product.id,
          productName: r.product.name,
          unit: r.product.unit,
          quantity: r.quantity,
          unitPrice: r.product.sellingPrice,
          gstRate: r.product.gstRate,
          lineSubtotal: r.lineSub,
          lineGst,
          lineTotal,
        };
      });

      // If Udhaar was chosen at checkout, auto-log it into the pending Udhaar ledger
      // (addUdhaarEntry also auto-upserts the customer record in Firestore)
      if (paymentMethod === 'Udhaar' && savedSale.grandTotal > 0) {
        try {
          await addUdhaarEntry(shopId, {
            customerName: safeCustomer,
            phone: safePhone,
            amount: savedSale.grandTotal,
            note: `Invoice ${invoiceNo}`,
          });
          onNotify(`${c.billSavedReady} ${c.udhaarAutoLoggedToast}`, 'success');
        } catch {
          onNotify(`Sale ${invoiceNo} saved. Please verify Udhaar entry manually.`, 'info');
        }
      } else {
        // Automatically save/link non-walk-in customers to Firestore directory
        if (!isWalkInName(safeCustomer) || safePhone) {
          void upsertCustomerRecord(shopId, {
            name: safeCustomer,
            phone: safePhone,
            preserveExisting: true,
          }).catch(() => {
            // Best-effort sync; bill is already persisted
          });
        }
        onNotify(c.billSavedReady, 'success');
      }

      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerPickerOpen(false);
      setCustomerQuery('');
      setDiscountPercent(0);
      setViewingSale({ sale: savedSale, items: savedItems, justSaved: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete sale.');
    } finally {
      setSubmitting(false);
    }
  };

  const openSaleDetails = async (sale: SaleDoc) => {
    try {
      const items = await fetchSaleItems(shopId, sale.id);
      setViewingSale({ sale, items });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load sale items.', 'error');
    }
  };

  const handleDownloadPdfForSale = (sale: SaleDoc, items: SaleItemDoc[]) => {
    try {
      downloadInvoicePdf({ sale, items, shop, language });
      onNotify(c.pdfGenerated, 'success');
    } catch (err) {
      console.error('PDF error:', err);
      onNotify(c.pdfError, 'error');
    }
  };

  const handleQuickRowPdf = async (sale: SaleDoc) => {
    setBusySaleActionId(sale.id);
    try {
      const items = await fetchSaleItems(shopId, sale.id);
      handleDownloadPdfForSale(sale, items);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : c.pdfError, 'error');
    } finally {
      setBusySaleActionId(null);
    }
  };

  const handleQuickRowWhatsApp = async (sale: SaleDoc) => {
    setBusySaleActionId(sale.id);
    try {
      const items = await fetchSaleItems(shopId, sale.id);
      setViewingSale({ sale, items });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load sale items.', 'error');
    } finally {
      setBusySaleActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.salesTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{t.salesSub}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            const ok = exportSalesCsvFile(sales, language);
            onNotify(ok ? c.exportSuccessSales : c.exportEmptySales, ok ? 'success' : 'info');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111827] bg-white hover:bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5 text-[#0F766E]" />
          <span>{c.exportSalesCsv}</span>
        </button>
      </div>

      {/* Daily / Weekly / Monthly Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#D1D5DB] rounded-lg p-5">
          <div className="text-sm font-medium text-[#4B5563]">{t.dailySales}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#15803D]">
            {formatINR(summary.today)}
          </div>
        </div>
        <div className="bg-white border border-[#D1D5DB] rounded-lg p-5">
          <div className="text-sm font-medium text-[#4B5563]">{t.weeklySales}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#111827]">
            {formatINR(summary.week)}
          </div>
        </div>
        <div className="bg-white border border-[#D1D5DB] rounded-lg p-5">
          <div className="text-sm font-medium text-[#4B5563]">{t.monthlySales}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#111827]">
            {formatINR(summary.month)}
          </div>
        </div>
      </div>

      {/* Daily Cash Closing Summary */}
      <section className="bg-white border border-[#D1D5DB] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
          <h2 className="text-base font-bold text-[#111827]">Daily Cash Closing Summary (Today)</h2>
          <span className="text-sm font-semibold text-[#4B5563]">
            Match your cash drawer at night
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 pt-4">
          <div className="p-3 rounded-lg bg-[#F4F6F8] border border-[#D1D5DB]">
            <div className="text-xs font-semibold text-[#4B5563]">Cash in Drawer</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#15803D]">
              {formatINR(summary.todayCash)}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F4F6F8] border border-[#D1D5DB]">
            <div className="text-xs font-semibold text-[#4B5563]">UPI Payments</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#0F766E]">
              {formatINR(summary.todayUpi)}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F4F6F8] border border-[#D1D5DB]">
            <div className="text-xs font-semibold text-[#4B5563]">Card / Udhaar</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#111827]">
              {formatINR(summary.todayCard)}
            </div>
          </div>
        </div>
      </section>

      {/* Sale Entry Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.search}
                  className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <button
                type="button"
                onClick={() => void openCameraScanner()}
                aria-label={s.scanButton}
                title={s.scanButton}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F766E] bg-white hover:bg-[#F0FDFA] border border-[#0F766E] rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ScanBarcode className="w-4 h-4" />
                <span>{s.scanShort}</span>
              </button>
            </div>

            {missingScan && (
              <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div className="min-w-0 text-[#92400E]">
                  <div className="font-bold">{s.saleNotFoundTitle}</div>
                  <div className="truncate">
                    {s.saleNotFoundBody} <span className="font-mono font-semibold">{missingScan.barcode}</span>
                    {missingScan.loading ? ` · ${s.lookingUp}` : missingScan.name ? ` · ${missingScan.name}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const prefill = {
                        barcode: missingScan.barcode,
                        name: missingScan.name,
                        imageUrl: missingScan.imageUrl,
                      };
                      setMissingScan(null);
                      if (onAddMissingProduct) onAddMissingProduct(prefill);
                      else onGoToInventory();
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer whitespace-nowrap"
                  >
                    {s.addToInventoryBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMissingScan(null)}
                    aria-label={s.dismiss}
                    className="p-1 text-[#92400E] hover:text-[#111827] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {products.length === 0 ? t.emptyInventoryTitle : t.noProductsMatch}
              </p>
              {products.length === 0 && (
                <button
                  type="button"
                  onClick={onGoToInventory}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0E7490] rounded-lg cursor-pointer"
                >
                  {t.addFirstProduct}
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
              {filteredProducts.map((p) => {
                const inCart = cart.find((c) => c.productId === p.id)?.quantity ?? 0;
                return (
                  <div
                    key={p.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductThumb name={p.name} src={p.imageUrl} size="md" />
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-white truncate">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          {formatINR(p.sellingPrice)} / {p.unit} · GST {p.gstRate}% · Avail: {p.quantity}
                        </div>
                      </div>
                    </div>
                    {inCart > 0 ? (
                      <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(p.id, -1)}
                          className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-mono font-semibold">{inCart}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(p.id, 1)}
                          disabled={inCart >= p.quantity}
                          className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(p)}
                        disabled={p.quantity <= 0}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0E7490] dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-900 rounded-lg disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <form
          onSubmit={handleCompleteSale}
          className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <ShoppingCart className="w-4 h-4 text-[#0E7490]" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">{t.recordSale}</h2>
          </div>

          <div className="space-y-2.5" ref={customerPickerRef}>
            <div className="relative">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                {cu.checkoutSelectLabel}
              </label>
              <button
                type="button"
                onClick={() => setCustomerPickerOpen((o) => !o)}
                className="w-full min-h-[38px] px-3 py-2 text-xs font-medium text-left bg-[#F4F6F8] hover:bg-slate-100 border border-[#D1D5DB] rounded-lg flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  {customerName.trim() || customerPhone.trim() ? (
                    <UserCheck className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                  ) : (
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate text-[#111827]">
                    {customerName.trim() || customerPhone.trim()
                      ? `${cu.checkoutSelectedPrefix}: ${customerName.trim() || customerPhone.trim()}`
                      : cu.checkoutWalkIn}
                  </span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {(customerName.trim() || customerPhone.trim()) && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setCustomerName('');
                        setCustomerPhone('');
                        setCustomerQuery('');
                      }}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter' || ev.key === ' ') {
                          ev.stopPropagation();
                          ev.preventDefault();
                          setCustomerName('');
                          setCustomerPhone('');
                          setCustomerQuery('');
                        }
                      }}
                      className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-red-600 rounded"
                    >
                      {cu.checkoutClearBtn}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                      customerPickerOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {customerPickerOpen && (
                <div className="absolute left-0 right-0 mt-1 z-30 bg-white border border-[#D1D5DB] rounded-lg overflow-hidden shadow-lg">
                  <div className="p-2 border-b border-slate-100">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        autoFocus
                        value={customerQuery}
                        onChange={(e) => setCustomerQuery(e.target.value)}
                        placeholder={cu.checkoutSearchPlaceholder}
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-[#D1D5DB] rounded-md"
                      />
                    </div>
                  </div>
                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                    {matchingCustomers.length === 0 ? (
                      <div className="p-3 text-center space-y-2">
                        <p className="text-xs text-slate-500">{cu.checkoutNoMatches}</p>
                        {customerQuery.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              const raw = customerQuery.trim();
                              const isMostlyDigits = /^\+?\d[\d\s-]{6,}$/.test(raw);
                              if (isMostlyDigits) {
                                setCustomerPhone(raw);
                              } else {
                                setCustomerName(raw);
                              }
                              setCustomerPickerOpen(false);
                              setCustomerQuery('');
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer"
                          >
                            {cu.checkoutUseAsNew}
                          </button>
                        )}
                      </div>
                    ) : (
                      matchingCustomers.map((cust) => (
                        <button
                          key={cust.key}
                          type="button"
                          onClick={() => {
                            setCustomerName(cust.name);
                            setCustomerPhone(cust.phone);
                            setCustomerPickerOpen(false);
                            setCustomerQuery('');
                          }}
                          className="w-full px-3 py-2 text-left hover:bg-[#F0FDFA] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold flex items-center justify-center shrink-0">
                              {(cust.name || '?').trim().charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#111827] truncate">
                                {cust.name}
                              </div>
                              {cust.phone && (
                                <div className="text-[11px] font-mono text-slate-500 truncate">
                                  {cust.phone}
                                </div>
                              )}
                            </div>
                          </div>
                          {cust.pendingUdhaar > 0 && (
                            <span className="text-[10px] font-mono font-bold text-[#DC2626] bg-red-50 border border-red-200 px-1.5 py-0.5 rounded shrink-0">
                              {cu.dueBadge}: {formatINR(cust.pendingUdhaar)}
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={t.customerName}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder={t.customerPhone}
                className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>

          <div className="border-y border-slate-200 dark:border-slate-800 py-3 max-h-48 overflow-y-auto space-y-2">
            {cartLines.rows.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">Cart is empty.</p>
            ) : (
              cartLines.rows.map((r) => (
                <div key={r.product.id} className="flex items-center justify-between text-xs gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb name={r.product.name} src={r.product.imageUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{r.product.name}</div>
                      <div className="text-slate-500 font-mono">
                        {r.quantity} × {formatINR(r.product.sellingPrice)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold">{formatINR(r.lineSub)}</span>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((c) => c.productId !== r.product.id))}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                {t.discount} (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-[#D1D5DB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                {t.paymentMode}
              </label>
              <div className="grid grid-cols-4 gap-1 p-0.5 bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg">
                {(['Cash', 'UPI', 'Card', 'Udhaar'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMethod(mode)}
                    className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      paymentMethod === mode
                        ? 'bg-[#0F766E] text-white'
                        : 'text-[#374151] hover:bg-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1 text-xs pt-1">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>{t.subtotal}</span>
              <span className="font-mono">{formatINR(cartLines.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>{t.discount}</span>
              <span className="font-mono text-emerald-600">− {formatINR(cartLines.discAmt)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>{t.gst}</span>
              <span className="font-mono">{formatINR(cartLines.gst)}</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>{t.grandTotal}</span>
              <span className="font-mono tabular-nums">{formatINR(cartLines.grandTotal)}</span>
            </div>
          </div>

          {paymentMethod === 'UPI' && cartLines.grandTotal > 0 && (
            <UpiQrCard
              upiId={shop.upiId}
              upiPayeeName={shop.upiPayeeName}
              shopName={shop.name}
              amount={cartLines.grandTotal}
              invoiceNote={`${nextInvoiceNo} - ${shop.name}`}
              language={language}
              onGoToSettings={() => onGoToSettings?.()}
              onCopied={(msg) => onNotify(msg, 'success')}
            />
          )}

          {error && (
            <div className="p-2.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 rounded-lg border border-red-200 dark:border-red-900">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || cartLines.rows.length === 0}
            className="ds-btn w-full min-h-[44px] py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {paymentMethod === 'UPI' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>
              {submitting
                ? t.loading
                : paymentMethod === 'UPI'
                ? c.markPaymentReceivedBtn
                : t.completeSale}
            </span>
          </button>
        </form>
      </div>

      {/* Recent Transactions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.recentTransactions} ({sales.length})
          </h2>
        </div>
        {sales.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No sales recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
                  <th className="py-2.5 pl-4 pr-2 font-mono">Invoice</th>
                  <th className="py-2.5 px-2">{t.customerName}</th>
                  <th className="py-2.5 px-2">{t.paymentMode}</th>
                  <th className="py-2.5 px-2 text-right">Items</th>
                  <th className="py-2.5 px-2 text-right">{t.grandTotal}</th>
                  <th className="py-2.5 pl-2 pr-4 text-right">Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pl-4 pr-2 font-mono text-xs font-semibold text-[#0E7490] dark:text-cyan-400">
                      {s.invoiceNo}
                    </td>
                    <td className="py-2.5 px-2">{s.customerName}</td>
                    <td className="py-2.5 px-2 text-xs text-slate-500">{s.paymentMethod}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs">{s.itemCount}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs font-semibold">
                      {formatINR(s.grandTotal)}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busySaleActionId === s.id}
                          onClick={() => void handleQuickRowWhatsApp(s)}
                          title={c.shareWhatsApp}
                          aria-label={c.shareWhatsApp}
                          className="p-1.5 rounded-md text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#86EFAC] cursor-pointer disabled:opacity-50"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busySaleActionId === s.id}
                          onClick={() => void handleQuickRowPdf(s)}
                          title={c.downloadPdf}
                          aria-label={c.downloadPdf}
                          className="p-1.5 rounded-md text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] cursor-pointer disabled:opacity-50"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openSaleDetails(s)}
                          className="px-2 py-1 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                        >
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Sale GST Receipt Modal (Print / One-Click Download) */}
      {viewingSale && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/40 ds-modal-backdrop"
          role="dialog"
          aria-modal="true"
        >
          <div className="ds-modal-panel print-receipt-root w-full h-full sm:h-auto sm:max-w-md sm:max-h-[90dvh] flex flex-col bg-white sm:border border-[#D1D5DB] sm:rounded-xl overflow-hidden">
            <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#D1D5DB] flex items-start justify-between gap-2 bg-white">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#111827] truncate">{shop.name}</h3>
                <p className="text-xs text-[#4B5563]">
                  GST Bill · {viewingSale.sale.invoiceNo}
                  {shop.gstNumber ? ` · GSTIN: ${shop.gstNumber}` : ''}
                </p>
                {shop.phone && (
                  <p className="text-xs text-[#6B7280] font-mono">{shop.phone}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewingSale(null)}
                aria-label={t.close}
                className="shrink-0 w-10 h-10 -mr-1 -mt-1 flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F4F6F8] cursor-pointer print:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain ds-touch-scroll p-4 sm:p-5 space-y-3 text-sm font-mono text-[#111827]">
              {viewingSale.justSaved && (
                <div className="font-sans p-2.5 rounded-lg bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] text-xs font-semibold flex items-center gap-2 print:hidden">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{c.billSavedReady}</span>
                </div>
              )}
              <div className="text-xs font-sans text-[#4B5563] pb-2 border-b border-[#E5E7EB] space-y-0.5">
                <div>
                  {c.dateLabel}: <strong className="text-[#111827]">{formatInvoiceDateTime(viewingSale.sale)}</strong>
                </div>
                <div>
                  {c.customerLabel}: <strong className="text-[#111827]">{viewingSale.sale.customerName}</strong>
                  {viewingSale.sale.customerPhone ? ` (${viewingSale.sale.customerPhone})` : ''} ·{' '}
                  {c.paymentModeLabel}: <strong>{viewingSale.sale.paymentMethod}</strong>
                </div>
                {shop.address && <div className="text-[11px] text-[#6B7280]">{shop.address}</div>}
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {viewingSale.items.map((item) => (
                  <div key={item.id} className="py-2 flex items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <ProductThumb
                        name={item.productName}
                        src={productMap.get(item.productId)?.imageUrl}
                        size="sm"
                        className="print:hidden"
                      />
                      <span className="truncate">
                        {item.productName} ({item.quantity} × {formatINR(item.unitPrice)})
                        {item.gstRate > 0 ? ` · GST ${item.gstRate}%` : ''}
                      </span>
                    </div>
                    <span className="font-semibold tabular-nums shrink-0">{formatINR(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-[#D1D5DB] space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>{c.subtotalLabel}</span>
                  <span className="tabular-nums">{formatINR(viewingSale.sale.subtotal)}</span>
                </div>
                {viewingSale.sale.discountAmount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>{c.discountLabel} ({viewingSale.sale.discountPercent}%)</span>
                    <span className="tabular-nums">− {formatINR(viewingSale.sale.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>CGST (50%)</span>
                  <span className="tabular-nums">{formatINR(viewingSale.sale.totalGst / 2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST (50%)</span>
                  <span className="tabular-nums">{formatINR(viewingSale.sale.totalGst / 2)}</span>
                </div>
                <div className="flex justify-between text-base font-bold pt-2 border-t border-[#D1D5DB]">
                  <span>{c.grandTotalLabel}</span>
                  <span className="tabular-nums">{formatINR(viewingSale.sale.grandTotal)}</span>
                </div>
              </div>
            </div>
            <div className="shrink-0 px-4 sm:px-5 py-3.5 border-t border-[#D1D5DB] bg-white flex flex-wrap justify-end gap-2 print:hidden">
              <a
                href={buildWhatsAppBillUrl({
                  sale: viewingSale.sale,
                  items: viewingSale.items,
                  shop,
                  language,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{c.shareWhatsApp}</span>
              </a>
              <button
                type="button"
                onClick={() => handleDownloadPdfForSale(viewingSale.sale, viewingSale.items)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-lg cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>{c.downloadPdf}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#111827] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.print}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingSale(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
      <BarcodeScannerModal
        open={scannerOpen}
        language={language}
        mode="single"
        initialCameraResult={cameraResult}
        onClose={closeCameraScanner}
        onScanSingle={(raw) => {
          void (async () => {
            setError(null);
            setMissingScan(null);
            const qr = parseQrPayload(raw);
            const code = normalizeCode(qr?.barcode || raw);
            if (!code) return;
            const lower = code.toLowerCase();

            let matched =
              products.find(
                (p) =>
                  (p.barcode && p.barcode.trim().toLowerCase() === lower) ||
                  (p.sku && p.sku.trim().toLowerCase() === lower)
              ) || null;

            // Step A: confirm directly against Firestore products collection if missing in local state
            if (!matched) {
              matched = await findProductByBarcode(shopId, code);
            }

            if (matched) {
              if (matched.quantity <= 0) {
                setError(`${matched.name} ${s.saleOutOfStock}`);
                return;
              }
              const existing = cart.find((c) => c.productId === matched.id);
              if (existing && existing.quantity >= matched.quantity) {
                setError(`${s.saleLimitReached} ${matched.name} (${matched.quantity} ${matched.unit})`);
                return;
              }
              addToCart(matched);
              onNotify(`${s.saleAddedToast} ${matched.name}`);
              return;
            }

            // Step B: not in Firestore — try Open Food Facts (4s timeout) and offer one-tap Add Item
            const shouldLookup = !qr?.name && isRetailBarcode(code);
            setMissingScan({
              barcode: code,
              name: qr?.name,
              loading: shouldLookup,
            });
            if (shouldLookup) {
              const res = await lookupOpenFoodFacts(code);
              setMissingScan((prev) => {
                if (!prev || prev.barcode !== code) return prev;
                return {
                  ...prev,
                  name: res.found ? res.name : undefined,
                  imageUrl: res.found ? res.imageUrl : undefined,
                  loading: false,
                };
              });
            }
          })();
        }}
      />
    </div>
  );
};
