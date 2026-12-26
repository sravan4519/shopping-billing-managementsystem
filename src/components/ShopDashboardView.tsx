import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  IndianRupee,
  Package,
  PackagePlus,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '../data/initialData';
import { getShopTypeDef, getShopTypeDisplayLabel } from '../data/shopTypes';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AppLanguage,
  MainNavSection,
  NotificationDoc,
  SaleDoc,
  ShopDoc,
  ShopProductDoc,
  StockMovementDoc,
} from '../types/shop';
import { ShopIcon } from './ShopIcon';
import { ProductThumb } from './ProductThumb';

interface ShopDashboardViewProps {
  language: AppLanguage;
  shop: ShopDoc;
  products: ShopProductDoc[];
  sales: SaleDoc[];
  movements: StockMovementDoc[];
  notifications: NotificationDoc[];
  onNavigate: (section: MainNavSection) => void;
  onQuickAddProduct: () => void;
}

export const ShopDashboardView: React.FC<ShopDashboardViewProps> = ({
  language,
  shop,
  products,
  sales,
  movements,
  notifications,
  onNavigate,
  onQuickAddProduct,
}) => {
  const t = TRANSLATIONS[language];
  const shopDef = getShopTypeDef(shop.shopType);
  const shopTypeLabel = getShopTypeDisplayLabel(shop.shopType, language, shop.customShopType);

  const productMap = useMemo(() => {
    const map = new Map<string, ShopProductDoc>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const stats = useMemo(() => {
    let totalStockQty = 0;
    let inventoryValue = 0;
    let lowCount = 0;
    let outCount = 0;
    let healthyCount = 0;

    for (const p of products) {
      totalStockQty += p.quantity;
      inventoryValue += p.quantity * p.purchasePrice;
      if (p.quantity <= 0) {
        outCount += 1;
      } else if (p.quantity <= p.minStockLevel) {
        lowCount += 1;
      } else {
        healthyCount += 1;
      }
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todaySales = sales.reduce((sum, s) => {
      const dt = s.createdAt?.toDate?.();
      if (!dt || dt >= startOfToday) return sum + s.grandTotal;
      return sum;
    }, 0);

    return {
      totalProducts: products.length,
      totalStockQty: Number(totalStockQty.toFixed(2)),
      inventoryValue: Number(inventoryValue.toFixed(2)),
      lowCount,
      outCount,
      healthyCount,
      todaySales: Number(todaySales.toFixed(2)),
    };
  }, [products, sales]);

  const stockChartData = [
    { name: t.inStock, count: stats.healthyCount, fill: '#15803D' },
    { name: t.lowStock, count: stats.lowCount, fill: '#DC2626' },
    { name: t.outOfStock, count: stats.outCount, fill: '#991B1B' },
  ];

  const activeAlerts = notifications.filter((n) => !n.isRead).slice(0, 4);
  const totalAlertCount = stats.lowCount + stats.outCount;

  const formatMovementType = (type: string) => {
    switch (type) {
      case 'initial':
        return 'Opening stock';
      case 'purchase':
        return 'Stock bought';
      case 'sale':
        return 'Sale';
      case 'increase':
        return 'Added';
      case 'decrease':
        return 'Removed';
      case 'import':
        return 'Imported';
      default:
        return 'Updated';
    }
  };

  return (
    <div className="space-y-6 pb-4">
      {/* Shop Title Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#D1D5DB] dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#F0FDFA] dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300 border border-[#99F6E4] dark:border-teal-800 flex items-center justify-center shrink-0">
            <ShopIcon type={shop.shopType} className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111827] dark:text-white leading-tight">
              {shop.name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {shopTypeLabel}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Daily Actions — Big, Easy-to-Tap Buttons */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={onQuickAddProduct}
          className="ds-btn h-14 px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <PackagePlus className="w-5 h-5 shrink-0" />
          <span className="truncate">{t.addProduct}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sales')}
          className="ds-btn h-14 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShoppingCart className="w-5 h-5 shrink-0" />
          <span className="truncate">{t.recordSale}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('purchases')}
          className="ds-btn h-14 px-4 rounded-lg bg-white dark:bg-slate-900 hover:bg-[#F4F6F8] dark:hover:bg-slate-800 text-[#111827] dark:text-white border border-[#D1D5DB] dark:border-slate-700 text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShoppingBag className="w-5 h-5 shrink-0 text-[#0F766E] dark:text-teal-300" />
          <span className="truncate">{t.recordPurchase}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className={`ds-btn h-14 px-4 rounded-lg border text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer ${
            totalAlertCount > 0
              ? 'bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/60 text-[#DC2626] dark:text-red-300 border-[#DC2626] dark:border-red-700'
              : 'bg-white dark:bg-slate-900 hover:bg-[#F4F6F8] dark:hover:bg-slate-800 text-[#111827] dark:text-white border-[#D1D5DB] dark:border-slate-700'
          }`}
        >
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span className="truncate">
            {t.lowStock}
            {totalAlertCount > 0 ? ` (${totalAlertCount})` : ''}
          </span>
        </button>
      </section>

      {/* Big Readable KPI Numbers */}
      <section className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="ds-fade-up ds-delay-1 ds-interactive-card text-left bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 hover:border-[#0F766E] rounded-lg p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-400">
            <span>{t.totalProducts}</span>
            <Package className="w-5 h-5 text-[#0F766E] dark:text-teal-400" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#111827] dark:text-white">
            {stats.totalProducts}
          </div>
        </button>

        <div className="ds-fade-up ds-delay-1 bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 rounded-lg p-5">
          <div className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-400">
            <span>{t.totalStockQty}</span>
            <ShoppingBag className="w-5 h-5 text-slate-500" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#111827] dark:text-white">
            {stats.totalStockQty}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('sales')}
          className="ds-fade-up ds-delay-2 ds-interactive-card text-left bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 hover:border-[#15803D] rounded-lg p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-400">
            <span>{t.todaySalesLabel}</span>
            <TrendingUp className="w-5 h-5 text-[#15803D] dark:text-green-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#15803D] dark:text-green-400 truncate">
            {formatINR(stats.todaySales)}
          </div>
        </button>

        <div className="ds-fade-up ds-delay-2 bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 rounded-lg p-5">
          <div className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-400">
            <span>{t.totalInventoryValue}</span>
            <IndianRupee className="w-5 h-5 text-slate-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#111827] dark:text-white truncate">
            {formatINR(stats.inventoryValue)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className={`ds-fade-up ds-delay-3 ds-interactive-card text-left bg-white dark:bg-slate-900 border rounded-lg p-5 cursor-pointer ${
            stats.lowCount > 0
              ? 'border-[#DC2626] dark:border-red-700'
              : 'border-[#D1D5DB] dark:border-slate-700 hover:border-[#DC2626]'
          }`}
        >
          <div className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-400">
            <span>{t.lowStockProducts}</span>
            <AlertTriangle
              className={`w-5 h-5 ${
                stats.lowCount > 0 ? 'text-[#DC2626] dark:text-red-400' : 'text-slate-400'
              }`}
            />
          </div>
          <div
            className={`mt-2 text-3xl font-bold font-mono tabular-nums ${
              stats.lowCount > 0
                ? 'text-[#DC2626] dark:text-red-400'
                : 'text-[#111827] dark:text-white'
            }`}
          >
            {stats.lowCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className={`ds-fade-up ds-delay-3 ds-interactive-card text-left bg-white dark:bg-slate-900 border rounded-lg p-5 cursor-pointer ${
            stats.outCount > 0
              ? 'border-[#DC2626] dark:border-red-700'
              : 'border-[#D1D5DB] dark:border-slate-700 hover:border-[#DC2626]'
          }`}
        >
          <div className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-400">
            <span>{t.outOfStockProducts}</span>
            <AlertTriangle
              className={`w-5 h-5 ${
                stats.outCount > 0 ? 'text-[#DC2626] dark:text-red-400' : 'text-slate-400'
              }`}
            />
          </div>
          <div
            className={`mt-2 text-3xl font-bold font-mono tabular-nums ${
              stats.outCount > 0
                ? 'text-[#DC2626] dark:text-red-400'
                : 'text-[#111827] dark:text-white'
            }`}
          >
            {stats.outCount}
          </div>
        </button>
      </section>

      {/* Empty Inventory State OR Active Alerts + Recent Updates */}
      {products.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 rounded-lg p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-lg bg-[#F0FDFA] dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300 border border-[#99F6E4] dark:border-teal-800 flex items-center justify-center">
            <PackagePlus className="w-7 h-7" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <h2 className="text-xl font-bold text-[#111827] dark:text-white">
              {t.emptyInventoryTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {t.emptyInventorySub}
            </p>
          </div>
          <button
            type="button"
            onClick={onQuickAddProduct}
            className="px-7 py-3.5 text-base font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer"
          >
            {t.addFirstProduct}
          </button>

          <div className="pt-5 border-t border-[#E5E7EB] dark:border-slate-800 max-w-2xl mx-auto">
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              {t.suggestionsTitle} ({shopTypeLabel})
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
              {shopDef.suggestions[language].map((item, idx) => (
                <React.Fragment key={item}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                      ·
                    </span>
                  )}
                  <span>{item}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Active Low / Out-of-Stock Alerts */}
          {activeAlerts.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111827] dark:text-white">
                  {t.alertsTitle} ({activeAlerts.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('alerts')}
                  className="text-sm font-semibold text-[#0F766E] dark:text-teal-300 hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeAlerts.map((n) => {
                  const prod = productMap.get(n.productId);
                  return (
                    <div
                      key={n.id}
                      className="p-4 rounded-lg border border-[#DC2626] dark:border-red-800 bg-red-50 dark:bg-red-950/35 text-[#111827] dark:text-red-100 flex items-start gap-3"
                    >
                      <ProductThumb name={n.productName} src={prod?.imageUrl} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#DC2626] dark:text-red-300 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>
                            {n.type === 'out_of_stock'
                              ? t.outOfStockAlertHeading
                              : n.type === 'expired'
                              ? t.expiredLabel
                              : n.type === 'expiring_soon'
                              ? t.expiringSoonLabel
                              : t.lowStockAlertHeading}
                          </span>
                        </div>
                        <div className="mt-1 text-sm leading-relaxed truncate">
                          <strong>{n.productName}</strong> — {t.availableLabel}:{' '}
                          <span className="font-mono font-bold tabular-nums">{n.quantity}</span>
                          {n.expiryDate ? ` · Expiry: ${n.expiryDate}` : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recent Stock Updates — Clean, Spacious, Easy to Scan */}
          <section className="bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D1D5DB] dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111827] dark:text-white">
                {t.recentStockUpdates}
              </h2>
              <span className="text-sm font-semibold text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                {movements.length}
              </span>
            </div>
            {movements.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                No stock updates yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {movements.slice(0, 8).map((m, idx) => {
                  const positive = m.quantityChange >= 0;
                  const prod = productMap.get(m.productId);
                  return (
                    <div
                      key={m.id}
                      className={`ds-fade-up ${
                        idx === 0 ? 'ds-delay-1' : idx === 1 ? 'ds-delay-2' : idx === 2 ? 'ds-delay-3' : ''
                      } px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#F9FAFB] dark:hover:bg-slate-800/40 transition-colors`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ProductThumb name={m.productName} src={prod?.imageUrl} size="md" />
                        <div className="min-w-0">
                          <div className="text-base font-semibold text-[#111827] dark:text-white truncate">
                            {m.productName}
                          </div>
                          <div className="text-sm text-slate-600 dark:text-slate-400 truncate flex items-center gap-1">
                            {positive ? (
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                            ) : (
                              <ArrowDownRight className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                            )}
                            <span className="truncate">
                              {formatMovementType(m.type)}
                              {m.note ? ` · ${m.note}` : ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right font-mono tabular-nums shrink-0 pl-4">
                        <div
                          className={`text-lg font-bold leading-tight ${
                            positive
                              ? 'text-[#15803D] dark:text-green-400'
                              : 'text-[#DC2626] dark:text-red-400'
                          }`}
                        >
                          {positive ? `+${m.quantityChange}` : m.quantityChange}
                        </div>
                        <div className="text-sm font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                          {m.previousQty} → {m.newQty}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Simple Stock Summary Chart */}
          <section className="bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 rounded-lg p-5">
            <h2 className="text-base font-bold text-[#111827] dark:text-white mb-4">
              {t.stockHealthChart}
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 13, fill: '#374151', fontWeight: 600 }}
                    axisLine={{ stroke: '#D1D5DB' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 13, fill: '#374151' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111827',
                      border: '1px solid #374151',
                      borderRadius: '6px',
                      color: '#FFFFFF',
                      fontSize: '13px',
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={72}>
                    {stockChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
