import React, { useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  Download,
  FileSpreadsheet,
  LogOut,
  Plus,
  QrCode,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { COMMERCE_I18N } from '../i18n/commerceTranslations';
import {
  exportInventoryCsvFile,
  exportSalesCsvFile,
  exportUdhaarCsvFile,
  isValidUpiId,
} from '../lib/commerceUtils';
import { auth } from '../lib/firebase';
import {
  addCategoryRecord,
  createProductRecord,
  deleteCategoryRecord,
  deleteSupplierRecord,
  saveSupplierRecord,
  updateShopProfile,
} from '../lib/shopService';
import { SHOP_TYPES } from '../data/shopTypes';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AppLanguage,
  CategoryDoc,
  NotificationDoc,
  PurchaseDoc,
  SaleDoc,
  ShopDoc,
  ShopProductDoc,
  ShopTypeId,
  SupplierDoc,
  UdhaarDoc,
} from '../types/shop';
import { ConfirmDialog } from './ConfirmDialog';

interface ShopSettingsViewProps {
  shopId: string;
  language: AppLanguage;
  shop: ShopDoc;
  categories: CategoryDoc[];
  suppliers: SupplierDoc[];
  products: ShopProductDoc[];
  sales: SaleDoc[];
  purchases: PurchaseDoc[];
  udhaarEntries?: UdhaarDoc[];
  notifications: NotificationDoc[];
  onChangeLanguage: (lang: AppLanguage) => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const ShopSettingsView: React.FC<ShopSettingsViewProps> = ({
  shopId,
  language,
  shop,
  categories,
  suppliers,
  products,
  sales,
  purchases,
  udhaarEntries = [],
  notifications,
  onChangeLanguage,
  onNotify,
}) => {
  const t = TRANSLATIONS[language];
  const c = COMMERCE_I18N[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Profile form state
  const [name, setName] = useState(shop.name);
  const [shopType, setShopType] = useState<ShopTypeId>(shop.shopType);
  const [phone, setPhone] = useState(shop.phone || '');
  const [address, setAddress] = useState(shop.address || '');
  const [gstNumber, setGstNumber] = useState(shop.gstNumber || '');
  const [upiId, setUpiId] = useState(shop.upiId || '');
  const [upiPayeeName, setUpiPayeeName] = useState(shop.upiPayeeName || '');
  const [upiError, setUpiError] = useState<string | null>(null);
  const [defaultThreshold, setDefaultThreshold] = useState(
    String(shop.defaultLowStockThreshold ?? 10)
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Category state
  const [newCategory, setNewCategory] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  // Supplier state
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supAddress, setSupAddress] = useState('');
  const [savingSup, setSavingSup] = useState(false);

  // Restore state
  const [restoring, setRestoring] = useState(false);

  // Confirmation modal
  const [confirmTarget, setConfirmTarget] = useState<{
    type: 'category' | 'supplier';
    id: string;
    label: string;
  } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpiError(null);
    const trimmedUpi = upiId.trim();
    if (trimmedUpi && !isValidUpiId(trimmedUpi)) {
      setUpiError(c.upiInvalidError);
      onNotify(c.upiInvalidError, 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateShopProfile(shopId, {
        name,
        shopType,
        phone,
        address,
        gstNumber,
        upiId: trimmedUpi,
        upiPayeeName: upiPayeeName.trim(),
        defaultLowStockThreshold: Number(defaultThreshold) || 0,
      });
      onNotify('Shop profile saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      onNotify('Category already exists.', 'info');
      return;
    }
    setAddingCat(true);
    try {
      await addCategoryRecord(shopId, trimmed);
      setNewCategory('');
      onNotify('Category added.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to add category.', 'error');
    } finally {
      setAddingCat(false);
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    setSavingSup(true);
    try {
      await saveSupplierRecord(shopId, {
        name: supName.trim(),
        phone: supPhone.trim(),
        email: supEmail.trim(),
        address: supAddress.trim(),
        notes: '',
      });
      setSupName('');
      setSupPhone('');
      setSupEmail('');
      setSupAddress('');
      onNotify('Supplier saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save supplier.', 'error');
    } finally {
      setSavingSup(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    try {
      if (confirmTarget.type === 'category') {
        await deleteCategoryRecord(shopId, confirmTarget.id);
      } else {
        await deleteSupplierRecord(shopId, confirmTarget.id);
      }
      onNotify('Deleted successfully.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete item.', 'error');
    } finally {
      setConfirmTarget(null);
    }
  };

  const handleDownloadBackup = () => {
    const payload = {
      app: 'DukanSmart AI',
      exportedAt: new Date().toISOString(),
      shop: {
        name: shop.name,
        shopType: shop.shopType,
        language: shop.language,
        phone: shop.phone,
        address: shop.address,
        gstNumber: shop.gstNumber,
        defaultLowStockThreshold: shop.defaultLowStockThreshold,
      },
      categories: categories.map((c) => ({ name: c.name })),
      suppliers: suppliers.map((s) => ({
        name: s.name,
        phone: s.phone,
        email: s.email,
        address: s.address,
        notes: s.notes,
      })),
      products: products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        unit: p.unit,
        barcode: p.barcode,
        imageUrl: p.imageUrl,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        gstRate: p.gstRate,
        quantity: p.quantity,
        minStockLevel: p.minStockLevel,
        supplierName: p.supplierName,
        expiryDate: p.expiryDate,
      })),
      salesCount: sales.length,
      purchasesCount: purchases.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${shop.name.replace(/\s+/g, '_')}_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('JSON backup downloaded.', 'success');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        categories?: { name?: string }[];
        suppliers?: Partial<SupplierDoc>[];
        products?: Partial<ShopProductDoc>[];
      };
      let addedCats = 0;
      let addedSups = 0;
      let addedProds = 0;

      const existingCatSet = new Set(categories.map((c) => c.name.toLowerCase()));
      for (const c of parsed.categories ?? []) {
        const nm = c.name?.trim();
        if (nm && !existingCatSet.has(nm.toLowerCase())) {
          await addCategoryRecord(shopId, nm);
          existingCatSet.add(nm.toLowerCase());
          addedCats += 1;
        }
      }

      const existingSupSet = new Set(suppliers.map((s) => s.name.toLowerCase()));
      for (const s of parsed.suppliers ?? []) {
        const nm = s.name?.trim();
        if (nm && !existingSupSet.has(nm.toLowerCase())) {
          await saveSupplierRecord(shopId, {
            name: nm,
            phone: s.phone ?? '',
            email: s.email ?? '',
            address: s.address ?? '',
            notes: s.notes ?? '',
          });
          existingSupSet.add(nm.toLowerCase());
          addedSups += 1;
        }
      }

      const existingSkuSet = new Set(products.map((p) => p.sku.toLowerCase()));
      for (const p of parsed.products ?? []) {
        const nm = p.name?.trim();
        const sku = (p.sku ?? '').trim();
        if (!nm) continue;
        if (sku && existingSkuSet.has(sku.toLowerCase())) continue;
        await createProductRecord(
          shopId,
          {
            sku,
            name: nm,
            category: p.category || 'General',
            unit: p.unit || 'pcs',
            barcode: p.barcode || '',
            imageUrl: p.imageUrl || '',
            purchasePrice: Number(p.purchasePrice) || 0,
            sellingPrice: Number(p.sellingPrice) || 0,
            gstRate: ([0, 5, 12, 18].includes(Number(p.gstRate))
              ? Number(p.gstRate)
              : 0) as 0 | 5 | 12 | 18,
            quantity: Number(p.quantity) || 0,
            minStockLevel: Number(p.minStockLevel) || shop.defaultLowStockThreshold || 5,
            supplierName: p.supplierName || '',
            expiryDate: p.expiryDate || '',
          },
          notifications,
          'import'
        );
        if (sku) existingSkuSet.add(sku.toLowerCase());
        addedProds += 1;
      }

      onNotify(
        `Restored ${addedProds} products, ${addedCats} categories, and ${addedSups} suppliers.`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Invalid backup file.', 'error');
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.settingsTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.settingsSub}</p>
        </div>
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 hover:bg-red-100 dark:hover:bg-red-950/70 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t.logout}
        </button>
      </div>

      {/* Language */}
      <section className="bg-white border border-[#D1D5DB] rounded-lg p-5 space-y-3">
        <h2 className="text-base font-bold text-[#111827]">
          {t.languageSetting}
        </h2>
        <div className="grid grid-cols-3 gap-2.5 max-w-md">
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'te', label: 'తెలుగు' },
              { code: 'hi', label: 'हिंदी' },
            ] as { code: AppLanguage; label: string }[]
          ).map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => onChangeLanguage(opt.code)}
              className={`py-2.5 px-3 text-sm font-bold rounded-lg border cursor-pointer transition-colors ${
                language === opt.code
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-[#F4F6F8] text-[#111827] border-[#D1D5DB] hover:bg-[#E5E7EB]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Shop Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.shopProfile}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.enterShopName}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.changeShopType}
            </label>
            <select
              value={shopType}
              onChange={(e) => setShopType(e.target.value as ShopTypeId)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
            >
              {SHOP_TYPES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label[language]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.phone}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.gstNumber}
            </label>
            <input
              type="text"
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.address}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.defaultThreshold}
            </label>
            <input
              type="number"
              min={0}
              max={10000}
              value={defaultThreshold}
              onChange={(e) => setDefaultThreshold(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
            />
          </div>
        </div>

        {/* Saved UPI ID Settings */}
        <div className="pt-4 border-t border-[#E5E7EB] space-y-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#0F766E] shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#111827]">{c.upiSectionTitle}</h3>
              <p className="text-xs text-[#4B5563]">{c.upiSectionSub}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                {c.upiIdLabel}
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  if (upiError) setUpiError(null);
                }}
                placeholder={c.upiIdPlaceholder}
                className={`w-full px-3 py-2 text-sm font-mono bg-[#F9FAFB] border rounded-lg focus:outline-none ${
                  upiError ? 'border-[#DC2626]' : 'border-[#D1D5DB] focus:border-[#0F766E]'
                }`}
              />
              {upiError && <p className="mt-1 text-xs font-medium text-[#DC2626]">{upiError}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                {c.upiPayeeNameLabel}
              </label>
              <input
                type="text"
                value={upiPayeeName}
                onChange={(e) => setUpiPayeeName(e.target.value)}
                placeholder={c.upiPayeeNamePlaceholder}
                className="w-full px-3 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          {savingProfile ? t.loading : t.save}
        </button>
      </form>

      {/* Categories CRUD */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {t.categoriesTitle} ({categories.length})
        </h2>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New category name"
            className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
          />
          <button
            type="submit"
            disabled={addingCat || !newCategory.trim()}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addCategory}
          </button>
        </form>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
          {categories.map((cat) => (
            <div key={cat.id} className="py-2 flex items-center justify-between text-sm">
              <span className="text-slate-800 dark:text-slate-200">{cat.name}</span>
              <button
                type="button"
                onClick={() => setConfirmTarget({ type: 'category', id: cat.id, label: cat.name })}
                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                aria-label={`Delete ${cat.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Suppliers CRUD */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {t.suppliersTitle} ({suppliers.length})
        </h2>
        <form onSubmit={handleAddSupplier} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <input
            type="text"
            required
            placeholder="Supplier name"
            value={supName}
            onChange={(e) => setSupName(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
          />
          <input
            type="tel"
            placeholder="Phone"
            value={supPhone}
            onChange={(e) => setSupPhone(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={supEmail}
            onChange={(e) => setSupEmail(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
          />
          <input
            type="text"
            placeholder="Address"
            value={supAddress}
            onChange={(e) => setSupAddress(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
          />
          <button
            type="submit"
            disabled={savingSup}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addSupplier}
          </button>
        </form>
        {suppliers.length === 0 ? (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            No suppliers added yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {suppliers.map((sup) => (
              <div key={sup.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 dark:text-white">{sup.name}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {[sup.phone, sup.email, sup.address].filter(Boolean).join(' · ') || '—'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmTarget({ type: 'supplier', id: sup.id, label: sup.name })}
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                  aria-label={`Delete ${sup.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Backup & Export Data (UTF-8 BOM CSV for Excel) */}
      <section className="bg-white border border-[#D1D5DB] rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-[#0F766E] shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-[#111827]">{c.backupExportTitle}</h2>
            <p className="text-xs text-[#4B5563]">{c.backupExportSub}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              const ok = exportSalesCsvFile(sales, language);
              onNotify(ok ? c.exportSuccessSales : c.exportEmptySales, ok ? 'success' : 'info');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111827] bg-white hover:bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{c.exportSalesCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const ok = exportInventoryCsvFile(products, language);
              onNotify(
                ok ? c.exportSuccessInventory : c.exportEmptyInventory,
                ok ? 'success' : 'info'
              );
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111827] bg-white hover:bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{c.exportInventoryCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const ok = exportUdhaarCsvFile(udhaarEntries, language);
              onNotify(ok ? c.exportSuccessUdhaar : c.exportEmptyUdhaar, ok ? 'success' : 'info');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111827] bg-white hover:bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{c.exportUdhaarCsv}</span>
          </button>
        </div>
      </section>

      {/* JSON Backup & Restore */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {t.backupRestoreTitle}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Download a local JSON snapshot of your shop profile, categories, suppliers, and inventory. Restore safely adds missing items without deleting existing records.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t.downloadBackup}
          </button>
          <button
            type="button"
            disabled={restoring}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5" />
            {restoring ? t.loading : t.restoreBackup}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={t.confirmDeleteTitle}
        body={`${t.confirmDeleteBody} (${confirmTarget?.label ?? ''})`}
        confirmLabel={t.confirmBtn}
        cancelLabel={t.cancel}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
};
