import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, Package } from 'lucide-react';
import { getExpiryStatus } from '../lib/shopService';
import { formatINR } from '../data/initialData';
import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage, MainNavSection, ShopProductDoc } from '../types/shop';
import { ProductThumb } from './ProductThumb';

interface ShopExpiryViewProps {
  language: AppLanguage;
  products: ShopProductDoc[];
  onNavigate: (section: MainNavSection) => void;
}

type ExpiryTab = 'expired' | 'expiring_soon' | 'safe' | 'all';

function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(`${dateStr}T00:00:00`);
  return Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export const ShopExpiryView: React.FC<ShopExpiryViewProps> = ({
  language,
  products,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const [tab, setTab] = useState<ExpiryTab>('expired');

  const tracked = useMemo(() => {
    const expired: Array<{ product: ShopProductDoc; days: number }> = [];
    const expiringSoon: Array<{ product: ShopProductDoc; days: number }> = [];
    const safe: Array<{ product: ShopProductDoc; days: number }> = [];

    for (const p of products) {
      const status = getExpiryStatus(p.expiryDate);
      if (status === 'none') continue;
      const days = getDaysUntil(p.expiryDate);
      if (status === 'expired') expired.push({ product: p, days });
      else if (status === 'expiring_soon') expiringSoon.push({ product: p, days });
      else safe.push({ product: p, days });
    }

    expired.sort((a, b) => a.days - b.days);
    expiringSoon.sort((a, b) => a.days - b.days);
    safe.sort((a, b) => a.days - b.days);

    return {
      expired,
      expiringSoon,
      safe,
      all: [...expired, ...expiringSoon, ...safe],
    };
  }, [products]);

  const rows =
    tab === 'expired'
      ? tracked.expired
      : tab === 'expiring_soon'
      ? tracked.expiringSoon
      : tab === 'safe'
      ? tracked.safe
      : tracked.all;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.expiryTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.expirySub}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Package className="w-4 h-4" />
          {t.navInventory}
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setTab('expired')}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            tab === 'expired'
              ? 'bg-red-50 dark:bg-red-950/40 border-red-400 dark:border-red-700'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>{t.expiredTab}</span>
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
            {tracked.expired.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab('expiring_soon')}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            tab === 'expiring_soon'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>{t.expiringSoonTab}</span>
            <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {tracked.expiringSoon.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab('safe')}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            tab === 'safe'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>{t.safeTab}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {tracked.safe.length}
          </div>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'expired', label: `${t.expiredTab} (${tracked.expired.length})` },
            { id: 'expiring_soon', label: `${t.expiringSoonTab} (${tracked.expiringSoon.length})` },
            { id: 'safe', label: `${t.safeTab} (${tracked.safe.length})` },
            { id: 'all', label: `${t.allWithExpiryTab} (${tracked.all.length})` },
          ] as { id: ExpiryTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'bg-[#0E7490] text-white border-[#0E7490]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Table / Empty */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.noExpiryItems}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">{t.productName}</th>
                  <th className="px-4 py-3">{t.category}</th>
                  <th className="px-4 py-3 text-right">{t.availableQty}</th>
                  <th className="px-4 py-3 text-right">{t.totalInventoryValue}</th>
                  <th className="px-4 py-3">Expiry Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map(({ product, days }) => {
                  const status = getExpiryStatus(product.expiryDate);
                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductThumb name={product.name} src={product.imageUrl} size="sm" />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-white truncate">
                              {product.name}
                            </div>
                            <div className="text-xs font-mono text-slate-500">{product.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {product.category}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {product.quantity} {product.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatINR(product.quantity * product.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                        {product.expiryDate}
                      </td>
                      <td className="px-4 py-3">
                        {status === 'expired' ? (
                          <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                            {t.expiredLabel} ({Math.abs(days)}d ago)
                          </span>
                        ) : status === 'expiring_soon' ? (
                          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                            {t.expiringSoonLabel} ({days === 0 ? 'today' : `${days}d left`})
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {t.safeTab} ({days}d left)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
