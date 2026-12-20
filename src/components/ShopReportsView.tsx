import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '../data/initialData';
import { fetchAllSaleItemsForReport } from '../lib/shopService';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AppLanguage,
  PurchaseDoc,
  SaleDoc,
  ShopDoc,
  ShopProductDoc,
} from '../types/shop';

interface ShopReportsViewProps {
  shopId: string;
  language: AppLanguage;
  shop: ShopDoc;
  products: ShopProductDoc[];
  sales: SaleDoc[];
  purchases: PurchaseDoc[];
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const ShopReportsView: React.FC<ShopReportsViewProps> = ({
  shopId,
  language,
  shop,
  products,
  sales,
  purchases,
}) => {
  const t = TRANSLATIONS[language];
  const [topSold, setTopSold] = useState<{ name: string; quantity: number; revenue: number }[]>([]);
  const [loadingTop, setLoadingTop] = useState(false);

  useEffect(() => {
    let active = true;
    if (sales.length === 0) {
      setTopSold([]);
      return;
    }
    setLoadingTop(true);
    fetchAllSaleItemsForReport(shopId, sales)
      .then((rows) => {
        if (active) setTopSold(rows.slice(0, 8));
      })
      .catch(() => {
        if (active) setTopSold([]);
      })
      .finally(() => {
        if (active) setLoadingTop(false);
      });
    return () => {
      active = false;
    };
  }, [shopId, sales]);

  const metrics = useMemo(() => {
    const inventoryValue = products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0);
    const retailValue = products.reduce((sum, p) => sum + p.quantity * p.sellingPrice, 0);
    const lowStockList = products.filter((p) => p.quantity > 0 && p.quantity <= p.minStockLevel);
    const outOfStockList = products.filter((p) => p.quantity <= 0);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfMonth = new Date();
    startOfMonth.setDate(startOfMonth.getDate() - 30);

    let todaySales = 0;
    let monthlySales = 0;
    for (const s of sales) {
      const dt = s.createdAt?.toDate?.() ?? new Date();
      if (dt >= startOfToday) todaySales += s.grandTotal;
      if (dt >= startOfMonth) monthlySales += s.grandTotal;
    }

    const totalPurchases = purchases.reduce((sum, p) => sum + p.totalCost, 0);

    // 14-day sales chart
    const dailyMap = new Map<string, number>();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getDate()}/${d.getMonth() + 1}`;
      dailyMap.set(key, 0);
    }
    for (const s of sales) {
      const dt = s.createdAt?.toDate?.();
      if (!dt) continue;
      const key = `${dt.getDate()}/${dt.getMonth() + 1}`;
      if (dailyMap.has(key)) {
        dailyMap.set(key, Number(((dailyMap.get(key) ?? 0) + s.grandTotal).toFixed(2)));
      }
    }
    const dailyTrend = Array.from(dailyMap.entries()).map(([date, amount]) => ({ date, amount }));

    return {
      inventoryValue,
      retailValue,
      lowStockList,
      outOfStockList,
      todaySales,
      monthlySales,
      totalPurchases,
      dailyTrend,
    };
  }, [products, sales, purchases]);

  const exportInventoryCsv = () => {
    const header = 'SKU,Name,Category,Unit,Quantity,MinStock,PurchasePrice,SellingPrice,GST,Supplier,ExpiryDate';
    const rows = products.map((p) =>
      [
        p.sku,
        p.name,
        p.category,
        p.unit,
        p.quantity,
        p.minStockLevel,
        p.purchasePrice,
        p.sellingPrice,
        p.gstRate,
        p.supplierName,
        p.expiryDate,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    downloadCsv(`${shop.name.replace(/\s+/g, '_')}_inventory.csv`, [header, ...rows].join('\n'));
  };

  const exportSalesCsv = () => {
    const header = 'InvoiceNo,Date,Customer,Phone,PaymentMethod,Items,Subtotal,Discount,GST,GrandTotal';
    const rows = sales.map((s) =>
      [
        s.invoiceNo,
        s.createdAt?.toDate?.().toISOString().slice(0, 10) ?? '',
        s.customerName,
        s.customerPhone,
        s.paymentMethod,
        s.itemCount,
        s.subtotal,
        s.discountAmount,
        s.totalGst,
        s.grandTotal,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    downloadCsv(`${shop.name.replace(/\s+/g, '_')}_sales.csv`, [header, ...rows].join('\n'));
  };

  const exportPurchasesCsv = () => {
    const header = 'ReferenceNo,Date,Product,Supplier,Quantity,UnitCost,TotalCost,ExpiryDate,Notes';
    const rows = purchases.map((p) =>
      [
        p.referenceNo,
        p.createdAt?.toDate?.().toISOString().slice(0, 10) ?? '',
        p.productName,
        p.supplierName,
        p.quantity,
        p.unitCost,
        p.totalCost,
        p.expiryDate,
        p.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    downloadCsv(`${shop.name.replace(/\s+/g, '_')}_purchases.csv`, [header, ...rows].join('\n'));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4 print:border-b-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.reportsTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {shop.name} · {t.reportsSub}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={exportInventoryCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Inventory CSV
          </button>
          <button
            type="button"
            onClick={exportSalesCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Sales CSV
          </button>
          <button
            type="button"
            onClick={exportPurchasesCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Purchases CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {t.exportPdf}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.totalInventoryValue}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatINR(metrics.inventoryValue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            Retail: {formatINR(metrics.retailValue)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.dailySales}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatINR(metrics.todaySales)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.monthlySales}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-[#0E7490] dark:text-cyan-400">
            {formatINR(metrics.monthlySales)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.purchaseHistory}</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatINR(metrics.totalPurchases)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Low / Out Stock</div>
          <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {metrics.lowStockList.length}{' '}
            <span className="text-slate-400 font-normal">/</span>{' '}
            <span className="text-red-600 dark:text-red-400">{metrics.outOfStockList.length}</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            Daily Sales (Last 14 Days)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.35} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip
                  formatter={(value: unknown) => [formatINR(Number(value ?? 0)), 'Sales']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" fill="#0E7490" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            {t.mostSoldProducts}
          </h2>
          {loadingTop ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500">
              {t.loading}
            </div>
          ) : topSold.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              No sales recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topSold} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.35} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fontSize: 11 }}
                    stroke="#64748b"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="quantity" fill="#059669" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Low & Out-of-Stock Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.lowStockProducts} &amp; {t.outOfStockProducts} (
            {metrics.outOfStockList.length + metrics.lowStockList.length})
          </h2>
        </div>
        {metrics.outOfStockList.length + metrics.lowStockList.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.noAlerts}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2.5">{t.productName}</th>
                  <th className="px-4 py-2.5">{t.category}</th>
                  <th className="px-4 py-2.5 text-right">{t.availableQty}</th>
                  <th className="px-4 py-2.5 text-right">{t.minStockLevel}</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {[...metrics.outOfStockList, ...metrics.lowStockList].map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">
                      {p.name}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{p.category}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {p.quantity} {p.unit}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500">
                      {p.minStockLevel} {p.unit}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold">
                      {p.quantity <= 0 ? (
                        <span className="text-red-600 dark:text-red-400">{t.outOfStock}</span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400">{t.lowStock}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Purchase History Summary */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.purchaseHistory} ({purchases.length})
          </h2>
        </div>
        {purchases.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No purchases recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2.5">Ref</th>
                  <th className="px-4 py-2.5">{t.productName}</th>
                  <th className="px-4 py-2.5">Supplier</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5 text-right">{t.totalCost}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {purchases.slice(0, 20).map((pur) => (
                  <tr key={pur.id}>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                      {pur.referenceNo}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">
                      {pur.productName}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {pur.supplierName || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {pur.quantity}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium">
                      {formatINR(pur.totalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
