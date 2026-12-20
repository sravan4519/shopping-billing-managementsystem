import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCheck,
  Eye,
  PackageX,
  ShoppingCart,
} from 'lucide-react';
import { markAllNotificationsRead, markNotificationRead } from '../lib/shopService';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AppLanguage,
  MainNavSection,
  NotificationDoc,
  ShopProductDoc,
} from '../types/shop';
import { ProductThumb } from './ProductThumb';

interface ShopAlertsViewProps {
  shopId: string;
  language: AppLanguage;
  notifications: NotificationDoc[];
  products: ShopProductDoc[];
  onNavigate: (section: MainNavSection) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type AlertFilter = 'all' | 'unread' | 'out_of_stock' | 'low_stock' | 'expiry';

export const ShopAlertsView: React.FC<ShopAlertsViewProps> = ({
  shopId,
  language,
  notifications,
  products,
  onNavigate,
  onNotify,
}) => {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<AlertFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const productMap = useMemo(() => {
    const map = new Map<string, ShopProductDoc>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const counts = useMemo(() => {
    let unread = 0;
    let outOfStock = 0;
    let lowStock = 0;
    let expiry = 0;
    for (const n of notifications) {
      if (!n.isRead) unread += 1;
      if (n.type === 'out_of_stock') outOfStock += 1;
      else if (n.type === 'low_stock') lowStock += 1;
      else expiry += 1;
    }
    return { total: notifications.length, unread, outOfStock, lowStock, expiry };
  }, [notifications]);

  const filtered = useMemo(() => {
    const priority = { out_of_stock: 0, expired: 1, low_stock: 2, expiring_soon: 3 };
    return notifications
      .filter((n) => {
        if (filter === 'unread') return !n.isRead;
        if (filter === 'out_of_stock') return n.type === 'out_of_stock';
        if (filter === 'low_stock') return n.type === 'low_stock';
        if (filter === 'expiry') return n.type === 'expired' || n.type === 'expiring_soon';
        return true;
      })
      .sort((a, b) => {
        if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
        return priority[a.type] - priority[b.type];
      });
  }, [notifications, filter]);

  const handleMarkRead = async (notifId: string) => {
    setBusyId(notifId);
    try {
      await markNotificationRead(shopId, notifId);
      onNotify(t.viewed, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update alert.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(shopId, notifications);
      onNotify(t.markAllViewed, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update alerts.', 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  const buildAlertMessage = (n: NotificationDoc, unit: string): string => {
    const qtyText = `${n.quantity}${unit ? ` ${unit}` : ''}`;
    if (n.type === 'out_of_stock') {
      if (language === 'te') {
        return `${n.productName} స్టాక్ పూర్తిగా అయిపోయింది (0 ${unit}). ${t.recommendedUrgent}`;
      }
      if (language === 'hi') {
        return `${n.productName} का स्टॉक पूरी तरह खत्म हो गया है (0 ${unit})। ${t.recommendedUrgent}`;
      }
      return `${n.productName} is out of stock (0 ${unit}). ${t.recommendedUrgent}`;
    }
    if (n.type === 'low_stock') {
      if (language === 'te') {
        return `${n.productName} తక్కువ స్టాక్‌లో ఉంది. ${t.availableLabel}: ${qtyText}. ${t.recommendedRestock}`;
      }
      if (language === 'hi') {
        return `${n.productName} कम स्टॉक में है। ${t.availableLabel}: ${qtyText}। ${t.recommendedRestock}`;
      }
      return `${n.productName} is running low. ${t.availableLabel}: ${qtyText}. ${t.recommendedRestock}`;
    }
    if (n.type === 'expired') {
      if (language === 'te') {
        return `${n.productName} గడువు ముగిసింది (${n.expiryDate}). వెంటనే షెల్ఫ్ నుండి తొలగించండి.`;
      }
      if (language === 'hi') {
        return `${n.productName} की एक्सपायरी निकल चुकी है (${n.expiryDate})। कृपया इसे तुरंत हटा दें।`;
      }
      return `${n.productName} has expired (${n.expiryDate}). Remove from shelf immediately.`;
    }
    if (language === 'te') {
      return `${n.productName} త్వరలో గడువు ముగుస్తుంది (${n.expiryDate}). ${t.availableLabel}: ${qtyText}.`;
    }
    if (language === 'hi') {
      return `${n.productName} जल्द एक्सपायर होने वाला है (${n.expiryDate})। ${t.availableLabel}: ${qtyText}।`;
    }
    return `${n.productName} is expiring soon (${n.expiryDate}). ${t.availableLabel}: ${qtyText}.`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.alertsTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.alertsSub}</p>
        </div>
        {counts.unread > 0 && (
          <button
            type="button"
            disabled={markingAll}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <CheckCheck className="w-4 h-4" />
            {t.markAllViewed} ({counts.unread})
          </button>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.outOfStockProducts}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
            {counts.outOfStock}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.lowStockProducts}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {counts.lowStock}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.navExpiry}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {counts.expiry}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Unread Alerts</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0E7490] dark:text-cyan-400">
            {counts.unread}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All (${counts.total})` },
            { id: 'unread', label: `Unread (${counts.unread})` },
            { id: 'out_of_stock', label: `${t.outOfStock} (${counts.outOfStock})` },
            { id: 'low_stock', label: `${t.lowStock} (${counts.lowStock})` },
            { id: 'expiry', label: `${t.navExpiry} (${counts.expiry})` },
          ] as { id: AlertFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filter === tab.id
                ? 'bg-[#0E7490] text-white border-[#0E7490]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Alert Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {t.noAlerts}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const product = productMap.get(n.productId);
            const unit = product?.unit || 'units';
            const isCritical = n.type === 'out_of_stock' || n.type === 'expired';
            const isExpiry = n.type === 'expired' || n.type === 'expiring_soon';

            return (
              <div
                key={n.id}
                className={`p-4 sm:p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                  n.isRead
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-75'
                    : isCritical
                    ? 'bg-red-50/90 dark:bg-red-950/35 border-red-200 dark:border-red-900'
                    : 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <ProductThumb name={n.productName} src={product?.imageUrl} size="md" />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                          isCritical
                            ? 'text-red-900 dark:text-red-200'
                            : 'text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        {n.type === 'out_of_stock' ? (
                          <PackageX className="w-4 h-4 shrink-0" />
                        ) : isExpiry ? (
                          <CalendarClock className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                        )}
                        {n.type === 'out_of_stock'
                          ? t.outOfStockAlertHeading
                          : n.type === 'low_stock'
                          ? t.lowStockAlertHeading
                          : n.type === 'expired'
                          ? t.expiredLabel
                          : t.expiringSoonLabel}
                      </span>
                      {n.isRead && (
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          · {t.viewed}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      {buildAlertMessage(n, unit)}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                      <span>
                        {t.availableLabel}: {n.quantity} {unit}
                      </span>
                      {!isExpiry && (
                        <span>
                          {t.minLabel}: {n.minStockLevel} {unit}
                        </span>
                      )}
                      {product?.supplierName && (
                        <span className="font-sans">Supplier: {product.supplierName}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:flex-col sm:items-end lg:flex-row lg:items-center">
                  <button
                    type="button"
                    onClick={() => onNavigate(isExpiry ? 'expiry' : 'purchases')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    {isExpiry ? t.navExpiry : t.recordPurchase}
                  </button>
                  {!n.isRead && (
                    <button
                      type="button"
                      disabled={busyId === n.id}
                      onClick={() => handleMarkRead(n.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {t.markViewed}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
