import React, { useMemo, useState } from 'react';
import { Download, Minus, Plus, Printer, Search, ShoppingCart, Trash2, X } from 'lucide-react';
import { formatINR } from '../data/initialData';
import { TRANSLATIONS } from '../i18n/translations';
import { fetchSaleItems, recordSaleAtomic } from '../lib/shopService';
import {
  AppLanguage,
  NotificationDoc,
  SaleDoc,
  SaleItemDoc,
  ShopDoc,
  ShopProductDoc,
} from '../types/shop';
import { ProductThumb } from './ProductThumb';

interface ShopSalesViewProps {
  shopId: string;
  language: AppLanguage;
  shop: ShopDoc;
  products: ShopProductDoc[];
  sales: SaleDoc[];
  notifications: NotificationDoc[];
  onNotify: (msg: string) => void;
  onGoToInventory: () => void;
}

export const ShopSalesView: React.FC<ShopSalesViewProps> = ({
  shopId,
  language,
  shop,
  products,
  sales,
  notifications,
  onNotify,
  onGoToInventory,
}) => {
  const t = TRANSLATIONS[language];
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<{ productId: string; quantity: number }[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card'>('Cash');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewingSale, setViewingSale] = useState<{ sale: SaleDoc; items: SaleItemDoc[] } | null>(null);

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
    let todayCard = 0;
    for (const s of sales) {
      const ts = s.createdAt?.toDate?.()?.getTime?.() ?? Date.now();
      if (ts >= startToday) {
        today += s.grandTotal;
        if (s.paymentMethod === 'Cash') todayCash += s.grandTotal;
        else if (s.paymentMethod === 'UPI') todayUpi += s.grandTotal;
        else todayCard += s.grandTotal;
      }
      if (ts >= weekAgo) week += s.grandTotal;
      if (ts >= monthAgo) month += s.grandTotal;
    }
    return { today, week, month, todayCash, todayUpi, todayCard };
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

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (cartLines.rows.length === 0) {
      setError('Add at least one product to record a sale.');
      return;
    }
    setSubmitting(true);
    try {
      const invoiceNo = `INV-${String(1001 + sales.length).padStart(4, '0')}`;
      await recordSaleAtomic({
        shopId,
        invoiceNo,
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim(),
        paymentMethod,
        discountPercent,
        items: cartLines.rows.map((r) => ({ product: r.product, quantity: r.quantity })),
        existingNotifications: notifications,
      });
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscountPercent(0);
      onNotify(`Sale ${invoiceNo} saved and inventory updated.`);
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
      onNotify(err instanceof Error ? err.message : 'Unable to load sale items.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.salesTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{t.salesSub}</p>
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
            <div className="text-xs font-semibold text-[#4B5563]">Card Payments</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#111827]">
              {formatINR(summary.todayCard)}
            </div>
          </div>
        </div>
      </section>

      {/* Sale Entry Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.search}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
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

          <div className="grid grid-cols-2 gap-3">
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
                className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                {t.paymentMode}
              </label>
              <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['Cash', 'UPI', 'Card'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMethod(mode)}
                    className={`py-1 text-xs font-medium rounded cursor-pointer ${
                      paymentMethod === mode
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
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

          {error && (
            <div className="p-2.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 rounded-lg border border-red-200 dark:border-red-900">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || cartLines.rows.length === 0}
            className="ds-btn w-full py-2.5 text-sm font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t.loading : t.completeSale}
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
                    <td className="py-2.5 pl-2 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => openSaleDetails(s)}
                        className="text-xs font-medium text-[#0E7490] hover:underline cursor-pointer"
                      >
                        View
                      </button>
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
          className="fixed inset-0 z-50 bg-slate-950/50 ds-modal-backdrop flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="ds-modal-panel print-receipt-root bg-white border border-[#D1D5DB] rounded-lg max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D1D5DB] flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#111827]">{shop.name}</h3>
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
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm font-mono text-[#111827]">
              <div className="text-xs font-sans text-[#4B5563] pb-2 border-b border-[#E5E7EB]">
                Customer: <strong className="text-[#111827]">{viewingSale.sale.customerName}</strong>
                {viewingSale.sale.customerPhone ? ` (${viewingSale.sale.customerPhone})` : ''} ·{' '}
                Mode: <strong>{viewingSale.sale.paymentMethod}</strong>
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
                  <span>{t.subtotal}</span>
                  <span className="tabular-nums">{formatINR(viewingSale.sale.subtotal)}</span>
                </div>
                {viewingSale.sale.discountAmount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>{t.discount} ({viewingSale.sale.discountPercent}%)</span>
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
                  <span>{t.grandTotal}</span>
                  <span className="tabular-nums">{formatINR(viewingSale.sale.grandTotal)}</span>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#D1D5DB] bg-[#F9FAFB] flex flex-wrap justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => {
                  const s = viewingSale.sale;
                  const lines = [
                    '================================================',
                    shop.name.toUpperCase(),
                    shop.address || '',
                    shop.phone ? `Phone: ${shop.phone}` : '',
                    shop.gstNumber ? `GSTIN: ${shop.gstNumber}` : '',
                    '------------------------------------------------',
                    `TAX INVOICE / BILL: ${s.invoiceNo}`,
                    `Customer: ${s.customerName}${s.customerPhone ? ` (${s.customerPhone})` : ''}`,
                    `Payment Mode: ${s.paymentMethod}`,
                    '------------------------------------------------',
                    ...viewingSale.items.map(
                      (i) =>
                        `${i.productName} | ${i.quantity} x ${i.unitPrice.toFixed(2)} | GST ${i.gstRate}% | Rs.${i.lineTotal.toFixed(2)}`
                    ),
                    '------------------------------------------------',
                    `Subtotal: Rs.${s.subtotal.toFixed(2)}`,
                    `Discount (${s.discountPercent}%): -Rs.${s.discountAmount.toFixed(2)}`,
                    `CGST: Rs.${(s.totalGst / 2).toFixed(2)}`,
                    `SGST: Rs.${(s.totalGst / 2).toFixed(2)}`,
                    `GRAND TOTAL: Rs.${s.grandTotal.toFixed(2)}`,
                    '================================================',
                    'Thank you for shopping with us!',
                  ]
                    .filter(Boolean)
                    .join('\n');
                  const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${s.invoiceNo}_${shop.name.replace(/\s+/g, '_')}_receipt.txt`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#111827] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Receipt
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#111827] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {t.print}
              </button>
              <button
                type="button"
                onClick={() => setViewingSale(null)}
                className="px-4 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
