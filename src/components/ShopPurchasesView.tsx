import React, { useMemo, useState } from 'react';
import { PackagePlus, ScanBarcode } from 'lucide-react';
import { formatINR } from '../data/initialData';
import { TRANSLATIONS } from '../i18n/translations';
import { SCANNER_I18N } from '../i18n/scannerTranslations';
import { sanitizeImageUrl } from '../lib/imageUtils';
import {
  CameraAccessResult,
  requestCameraStream,
  stopMediaStream,
} from '../lib/barcodeLookup';
import { createProductRecord, recordPurchaseAtomic } from '../lib/shopService';
import {
  AppLanguage,
  NotificationDoc,
  PurchaseDoc,
  ShopProductDoc,
  SupplierDoc,
} from '../types/shop';
import { ProductThumb } from './ProductThumb';
import { BarcodeScannerModal, BulkScannedItem } from './BarcodeScannerModal';

interface ShopPurchasesViewProps {
  shopId: string;
  language: AppLanguage;
  products: ShopProductDoc[];
  suppliers: SupplierDoc[];
  purchases: PurchaseDoc[];
  notifications: NotificationDoc[];
  onNotify: (msg: string) => void;
  onGoToInventory: () => void;
}

export const ShopPurchasesView: React.FC<ShopPurchasesViewProps> = ({
  shopId,
  language,
  products,
  suppliers,
  purchases,
  notifications,
  onNotify,
  onGoToInventory,
}) => {
  const t = TRANSLATIONS[language];
  const s = SCANNER_I18N[language];
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [supplierName, setSupplierName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [cameraResult, setCameraResult] = useState<CameraAccessResult | null>(null);

  const openBulkScanner = async () => {
    const res = await requestCameraStream();
    setCameraResult(res);
    setBulkOpen(true);
  };

  const closeBulkScanner = () => {
    setBulkOpen(false);
    stopMediaStream(cameraResult?.stream);
    setCameraResult(null);
  };

  const productMap = useMemo(() => {
    const map = new Map<string, ShopProductDoc>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const selectedProduct = products.find((p) => p.id === productId) ?? products[0] ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedProduct) {
      setError('Add a product in Inventory first.');
      return;
    }
    const qty = Number(quantity);
    const cost = Number(unitCost || selectedProduct.purchasePrice);
    if (Number.isNaN(qty) || qty <= 0) {
      setError('Enter a positive purchase quantity.');
      return;
    }
    if (Number.isNaN(cost) || cost < 0) {
      setError('Enter a valid unit cost.');
      return;
    }
    setSaving(true);
    try {
      const record = await recordPurchaseAtomic({
        shopId,
        product: selectedProduct,
        supplierName: supplierName.trim() || selectedProduct.supplierName,
        quantity: qty,
        unitCost: cost,
        expiryDate: expiryDate.trim(),
        notes: notes.trim(),
        existingNotifications: notifications,
      });
      setQuantity('');
      setUnitCost('');
      setExpiryDate('');
      setNotes('');
      onNotify(`Purchase ${record.referenceNo} saved. Stock increased by ${qty}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save purchase.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkSave = async (items: BulkScannedItem[]) => {
    let totalUnits = 0;
    for (const item of items) {
      const qty = Math.max(1, Math.round(item.qty));
      totalUnits += qty;
      const parsedCost = Number(item.purchasePrice || 0);
      const safeCost = Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0;

      if (item.existingProduct) {
        await recordPurchaseAtomic({
          shopId,
          product: item.existingProduct,
          supplierName: item.existingProduct.supplierName,
          quantity: qty,
          unitCost: safeCost > 0 ? safeCost : item.existingProduct.purchasePrice,
          expiryDate: item.existingProduct.expiryDate,
          notes: 'Bulk scan stock-in',
          existingNotifications: notifications,
        });
      } else {
        const cleanName = item.name.trim() || item.barcode;
        const cleanImg = sanitizeImageUrl(item.imageUrl);
        const createdId = await createProductRecord(
          shopId,
          {
            sku: `SCN-${item.barcode.slice(-6).toUpperCase()}`,
            name: cleanName,
            category: 'General',
            unit: 'pcs',
            barcode: item.barcode,
            imageUrl: cleanImg,
            purchasePrice: safeCost,
            sellingPrice: safeCost,
            gstRate: 0,
            quantity: 0,
            minStockLevel: 5,
            supplierName: '',
            expiryDate: '',
          },
          notifications,
          'initial'
        );
        await recordPurchaseAtomic({
          shopId,
          product: {
            id: createdId,
            ownerId: shopId,
            shopId,
            sku: `SCN-${item.barcode.slice(-6).toUpperCase()}`,
            name: cleanName,
            category: 'General',
            unit: 'pcs',
            barcode: item.barcode,
            imageUrl: cleanImg,
            purchasePrice: safeCost,
            sellingPrice: safeCost,
            gstRate: 0,
            quantity: 0,
            minStockLevel: 5,
            supplierName: '',
            expiryDate: '',
          },
          supplierName: '',
          quantity: qty,
          unitCost: safeCost,
          expiryDate: '',
          notes: 'Bulk scan new item stock-in',
          existingNotifications: notifications,
        });
      }
    }
    onNotify(s.bulkSavedToast(items.length, totalUnits));
  };

  const totalSpend = purchases.reduce((sSum, p) => sSum + p.totalCost, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4 gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.purchasesTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{t.purchasesSub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-xs font-mono text-slate-500">
            {t.totalCost}: <strong className="text-slate-900 dark:text-white">{formatINR(totalSpend)}</strong>
          </div>
          <button
            type="button"
            onClick={() => void openBulkScanner()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <ScanBarcode className="w-4 h-4" />
            {s.bulkScanButton}
          </button>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {t.emptyInventoryTitle}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onGoToInventory}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0E7490] rounded-lg cursor-pointer"
            >
              {t.addFirstProduct}
            </button>
            <button
              type="button"
              onClick={() => void openBulkScanner()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0F766E] bg-white border border-[#0F766E] hover:bg-[#F0FDFA] rounded-lg cursor-pointer"
            >
              <ScanBarcode className="w-4 h-4" />
              {s.bulkScanButton}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2 font-semibold text-sm">
            <PackagePlus className="w-4 h-4 text-[#0E7490]" />
            <span>{t.recordPurchase}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.productName}
              </label>
              <div className="flex items-center gap-2.5">
                {selectedProduct && (
                  <ProductThumb
                    name={selectedProduct.name}
                    src={selectedProduct.imageUrl}
                    size="md"
                  />
                )}
                <select
                  value={selectedProduct?.id ?? ''}
                  onChange={(e) => setProductId(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock: {p.quantity} {p.unit})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.availableQty} (+)
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 20"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.unitCost}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder={selectedProduct ? String(selectedProduct.purchasePrice) : '0.00'}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.supplierOptional}
              </label>
              <input
                type="text"
                list="purchase-suppliers"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder={selectedProduct?.supplierName || ''}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <datalist id="purchase-suppliers">
                {suppliers.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.expiryOptional}
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.notes}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>

          {error && (
            <div className="p-2.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 rounded-lg border border-red-200 dark:border-red-900">
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {saving ? t.loading : t.recordPurchase}
            </button>
          </div>
        </form>
      )}

      {/* Purchase History Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold">{t.purchaseHistory} ({purchases.length})</h2>
        </div>
        {purchases.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No purchases recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
                  <th className="py-2.5 pl-4 pr-2 font-mono">Ref</th>
                  <th className="py-2.5 px-2">{t.productName}</th>
                  <th className="py-2.5 px-2">{t.supplierOptional}</th>
                  <th className="py-2.5 px-2 text-right">Qty</th>
                  <th className="py-2.5 px-2 text-right">{t.unitCost}</th>
                  <th className="py-2.5 pl-2 pr-4 text-right">{t.totalCost}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {purchases.map((pur) => (
                  <tr key={pur.id}>
                    <td className="py-2.5 pl-4 pr-2 font-mono text-xs text-[#0E7490] dark:text-cyan-400">
                      {pur.referenceNo}
                    </td>
                    <td className="py-2.5 px-2 font-medium">
                      <div className="flex items-center gap-2.5">
                        <ProductThumb
                          name={pur.productName}
                          src={productMap.get(pur.productId)?.imageUrl}
                          size="sm"
                        />
                        <span className="truncate">{pur.productName}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-xs text-slate-500">{pur.supplierName || '—'}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs">+{pur.quantity}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs">{formatINR(pur.unitCost)}</td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-mono text-xs font-semibold">
                      {formatINR(pur.totalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <BarcodeScannerModal
        open={bulkOpen}
        language={language}
        mode="bulk"
        initialCameraResult={cameraResult}
        products={products}
        onClose={closeBulkScanner}
        onBulkSave={handleBulkSave}
      />
    </div>
  );
};
