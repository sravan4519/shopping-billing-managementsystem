import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  ImagePlus,
  Minus,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  ScanBarcode,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatINR } from '../data/initialData';
import { getShopTypeDef } from '../data/shopTypes';
import { TRANSLATIONS } from '../i18n/translations';
import { compressImageFile, isValidImageInput, sanitizeImageUrl } from '../lib/imageUtils';
import {
  adjustProductStock,
  createProductRecord,
  deleteProductRecord,
  updateProductRecord,
} from '../lib/shopService';
import {
  AppLanguage,
  CategoryDoc,
  NotificationDoc,
  ShopDoc,
  ShopProductDoc,
  SupplierDoc,
} from '../types/shop';
import { ConfirmDialog } from './ConfirmDialog';
import { ProductThumb } from './ProductThumb';

interface ShopInventoryViewProps {
  shopId: string;
  language: AppLanguage;
  shop: ShopDoc;
  products: ShopProductDoc[];
  categories: CategoryDoc[];
  suppliers: SupplierDoc[];
  notifications: NotificationDoc[];
  autoOpenAdd?: boolean;
  onAutoOpenConsumed?: () => void;
  onNotify: (msg: string) => void;
}

interface ProductFormState {
  sku: string;
  name: string;
  category: string;
  unit: string;
  barcode: string;
  imageUrl: string;
  purchasePrice: string;
  sellingPrice: string;
  gstRate: 0 | 5 | 12 | 18;
  quantity: string;
  minStockLevel: string;
  supplierName: string;
  expiryDate: string;
}

export const ShopInventoryView: React.FC<ShopInventoryViewProps> = ({
  shopId,
  language,
  shop,
  products,
  categories,
  suppliers,
  notifications,
  autoOpenAdd = false,
  onAutoOpenConsumed,
  onNotify,
}) => {
  const t = TRANSLATIONS[language];
  const shopDef = getShopTypeDef(shop.shopType);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  const imgLabels =
    language === 'te'
      ? {
          photoLabel: 'ఉత్పత్తి ఫోటో (ఐచ్ఛికం)',
          uploadPhoto: 'ఫోటో అప్‌లోడ్',
          uploading: 'ప్రాసెస్ అవుతోంది...',
          removePhoto: 'తీసివేయి',
          pasteUrl: 'లేదా చిత్రం URL పేస్ట్ చేయండి (https://...)',
          hint: 'ఫోన్ లేదా కంప్యూటర్ నుండి ఫోటో ఎంచుకోండి — ఆటోమేటిక్‌గా చిన్నదిగా సేవ్ అవుతుంది.',
          invalidUrl: 'దయచేసి సరైన https:// లేదా http:// చిత్రం URL ఇవ్వండి.',
        }
      : language === 'hi'
      ? {
          photoLabel: 'उत्पाद फोटो (वैकल्पिक)',
          uploadPhoto: 'फोटो अपलोड करें',
          uploading: 'सेव हो रही है...',
          removePhoto: 'हटाएं',
          pasteUrl: 'या इमेज URL पेस्ट करें (https://...)',
          hint: 'फ़ोन या कंप्यूटर से फोटो चुनें — अपने आप छोटे साइज़ में सेव होगी।',
          invalidUrl: 'कृपया सही https:// या http:// इमेज URL दर्ज करें।',
        }
      : {
          photoLabel: 'Item Photo (optional)',
          uploadPhoto: 'Upload Photo',
          uploading: 'Optimizing...',
          removePhoto: 'Remove',
          pasteUrl: 'Or paste image URL (https://...)',
          hint: 'Auto-resized to save quickly and keep your shop fast.',
          invalidUrl: 'Please enter a valid https:// or http:// image URL.',
        };

  const categoryNames = useMemo(() => {
    const names = new Set<string>(categories.map((c) => c.name));
    for (const p of products) names.add(p.category);
    if (names.size === 0) shopDef.categories.forEach((c) => names.add(c));
    return Array.from(names);
  }, [categories, products, shopDef]);

  const emptyForm = (cat?: string): ProductFormState => ({
    sku: '',
    name: '',
    category: cat || categoryNames[0] || 'General',
    unit: shopDef.defaultUnit,
    barcode: '',
    imageUrl: '',
    purchasePrice: '',
    sellingPrice: '',
    gstRate: 0,
    quantity: '',
    minStockLevel: String(shop.defaultLowStockThreshold || shopDef.defaultThreshold),
    supplierName: '',
    expiryDate: '',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [modalOpen, setModalOpen] = useState(autoOpenAdd);
  const [editingProduct, setEditingProduct] = useState<ShopProductDoc | null>(null);
  const [form, setForm] = useState<ProductFormState>(() => emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ShopProductDoc | null>(null);
  const [qtyEditProduct, setQtyEditProduct] = useState<ShopProductDoc | null>(null);
  const [qtyEditValue, setQtyEditValue] = useState('');
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (autoOpenAdd) {
      setEditingProduct(null);
      setForm(emptyForm());
      setModalOpen(true);
      onAutoOpenConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenAdd]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (stockFilter === 'out' && p.quantity > 0) return false;
      if (stockFilter === 'low' && (p.quantity <= 0 || p.quantity > p.minStockLevel)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory, stockFilter]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(emptyForm(selectedCategory !== 'ALL' ? selectedCategory : undefined));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: ShopProductDoc) => {
    setEditingProduct(product);
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      barcode: product.barcode,
      imageUrl: product.imageUrl,
      purchasePrice: String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
      gstRate: product.gstRate,
      quantity: String(product.quantity),
      minStockLevel: String(product.minStockLevel),
      supplierName: product.supplierName,
      expiryDate: product.expiryDate,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    const purchasePrice = Number(form.purchasePrice || 0);
    const sellingPrice = Number(form.sellingPrice || 0);
    const quantity = Number(form.quantity || 0);
    const minStockLevel = Number(form.minStockLevel || 0);

    if (Number.isNaN(purchasePrice) || purchasePrice < 0 || Number.isNaN(sellingPrice) || sellingPrice < 0) {
      setFormError('Prices must be valid non-negative numbers.');
      return;
    }
    if (Number.isNaN(quantity) || quantity < 0 || Number.isNaN(minStockLevel) || minStockLevel < 0) {
      setFormError('Quantities must be valid non-negative numbers.');
      return;
    }
    if (form.imageUrl.trim() && !isValidImageInput(form.imageUrl)) {
      setFormError(imgLabels.invalidUrl);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        sku: form.sku.trim().toUpperCase() || `SKU-${Date.now().toString().slice(-5)}`,
        name: form.name.trim(),
        category: form.category || 'General',
        unit: form.unit.trim() || 'pcs',
        barcode: form.barcode.trim(),
        imageUrl: sanitizeImageUrl(form.imageUrl),
        purchasePrice,
        sellingPrice,
        gstRate: form.gstRate,
        quantity,
        minStockLevel,
        supplierName: form.supplierName.trim(),
        expiryDate: form.expiryDate.trim(),
      };

      if (editingProduct) {
        await updateProductRecord(shopId, editingProduct, payload, notifications);
        onNotify(`Updated ${payload.name}.`);
      } else {
        await createProductRecord(shopId, payload, notifications, 'initial');
        onNotify(`Added ${payload.name} to inventory.`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjust = async (product: ShopProductDoc, delta: number) => {
    try {
      await adjustProductStock(
        shopId,
        product,
        delta,
        'delta',
        delta > 0 ? 'Quick restock (+)' : 'Quick reduction (-)',
        notifications
      );
      onNotify(`${product.name}: ${product.quantity} → ${Math.max(0, product.quantity + delta)}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to adjust stock.');
    }
  };

  const handleSetQty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qtyEditProduct) return;
    const val = Number(qtyEditValue);
    if (Number.isNaN(val) || val < 0) return;
    try {
      await adjustProductStock(shopId, qtyEditProduct, val, 'set', 'Direct stock update', notifications);
      onNotify(`Updated quantity for ${qtyEditProduct.name} to ${val}.`);
      setQtyEditProduct(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update quantity.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProductRecord(shopId, deleteTarget.id, notifications);
      onNotify(`Deleted ${deleteTarget.name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete product.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleBarcodeLookup = async () => {
    setScanMessage(null);
    if ('BarcodeDetector' in window) {
      setScanMessage('Camera BarcodeDetector is available on this device. You can also scan directly into the barcode box with a USB scanner.');
    } else {
      setScanMessage('Tip: Connect a USB barcode scanner and scan directly into the Barcode field, or type the code manually.');
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setProcessingImage(true);
    try {
      const compressed = await compressImageFile(file);
      setForm((f) => ({ ...f, imageUrl: compressed }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setProcessingImage(false);
      e.target.value = '';
    }
  };

  const handleExportCsv = () => {
    const header = 'sku,name,category,unit,barcode,purchasePrice,sellingPrice,gstRate,quantity,minStockLevel,supplierName,expiryDate';
    const rows = products.map((p) =>
      [
        `"${p.sku.replace(/"/g, '""')}"`,
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.category.replace(/"/g, '""')}"`,
        `"${p.unit.replace(/"/g, '""')}"`,
        `"${p.barcode.replace(/"/g, '""')}"`,
        p.purchasePrice,
        p.sellingPrice,
        p.gstRate,
        p.quantity,
        p.minStockLevel,
        `"${p.supplierName.replace(/"/g, '""')}"`,
        p.expiryDate,
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${shop.name.replace(/\s+/g, '_').toLowerCase()}_inventory.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Inventory exported to CSV.');
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        onNotify('CSV file must include a header row and at least one product.');
        return;
      }
      const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase());
      let imported = 0;
      for (let i = 1; i < Math.min(lines.length, 51); i += 1) {
        const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) ?? lines[i].split(',');
        const clean = (idx: number) => (cols[idx] ?? '').trim().replace(/^"|"$/g, '');
        const get = (key: string) => {
          const idx = headers.indexOf(key.toLowerCase());
          return idx >= 0 ? clean(idx) : '';
        };
        const name = get('name') || get('productname');
        if (!name) continue;
        await createProductRecord(
          shopId,
          {
            sku: get('sku') || `IMP-${Date.now().toString().slice(-4)}${i}`,
            name,
            category: get('category') || categoryNames[0] || 'General',
            unit: get('unit') || shopDef.defaultUnit,
            barcode: get('barcode'),
            imageUrl: '',
            purchasePrice: Number(get('purchaseprice') || 0),
            sellingPrice: Number(get('sellingprice') || 0),
            gstRate: ([0, 5, 12, 18].includes(Number(get('gstrate'))) ? Number(get('gstrate')) : 0) as 0 | 5 | 12 | 18,
            quantity: Number(get('quantity') || 0),
            minStockLevel: Number(get('minstocklevel') || shop.defaultLowStockThreshold),
            supplierName: get('suppliername'),
            expiryDate: get('expirydate'),
          },
          notifications,
          'import'
        );
        imported += 1;
      }
      onNotify(`Imported ${imported} products from CSV.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to import CSV.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.inventoryTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{t.inventorySub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportCsv}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="ds-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {t.importCsv}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={products.length === 0}
            className="ds-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t.exportCsv}
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="ds-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            {t.addProduct}
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.search}
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
            />
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'low', label: t.lowStock },
                { id: 'out', label: t.outOfStock },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStockFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  stockFilter === opt.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 dark:bg-cyan-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.allCategories}
          </button>
          {categoryNames.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 dark:bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Table / Empty State */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {products.length === 0 ? t.emptyInventoryTitle : t.noProductsMatch}
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer"
            >
              {products.length === 0 ? t.addFirstProduct : t.addProduct}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-4 pr-2">{t.productName}</th>
                  <th className="py-3 px-2">{t.category}</th>
                  <th className="py-3 px-2 text-right">{t.purchasePrice}</th>
                  <th className="py-3 px-2 text-right">{t.sellingPrice}</th>
                  <th className="py-3 px-2 text-right">{t.availableQty}</th>
                  <th className="py-3 px-2">{t.expiryOptional}</th>
                  <th className="py-3 pl-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredProducts.map((p) => {
                  const isOut = p.quantity <= 0;
                  const isLow = !isOut && p.quantity <= p.minStockLevel;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pl-4 pr-2">
                        <div className="flex items-center gap-3">
                          <ProductThumb name={p.name} src={p.imageUrl} size="md" />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-white truncate max-w-[200px]">
                              {p.name}
                            </div>
                            <div className="text-xs text-slate-500 font-mono">
                              {p.sku} · {p.unit}
                              {p.barcode ? ` · ${p.barcode}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-xs text-slate-600 dark:text-slate-300">
                        <div>{p.category}</div>
                        {p.supplierName && (
                          <div className="text-slate-400 truncate max-w-[140px]">
                            {p.supplierName}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatINR(p.purchasePrice)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                        {formatINR(p.sellingPrice)}
                        <div className="font-normal text-slate-400">GST {p.gstRate}%</div>
                      </td>
                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleAdjust(p, -1)}
                            disabled={p.quantity <= 0}
                            aria-label={t.decreaseStock}
                            className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQtyEditProduct(p);
                              setQtyEditValue(String(p.quantity));
                            }}
                            title={t.updateQty}
                            className={`px-2 py-0.5 text-xs font-mono font-semibold tabular-nums rounded cursor-pointer ${
                              isOut
                                ? 'text-red-700 dark:text-red-400'
                                : isLow
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {p.quantity}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(p, 1)}
                            aria-label={t.increaseStock}
                            className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            isOut
                              ? 'text-red-600 dark:text-red-400'
                              : isLow
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {isOut ? t.outOfStock : isLow ? `${t.lowStock} (≤${p.minStockLevel})` : t.inStock}
                        </div>
                      </td>
                      <td className="py-3 px-2 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {p.expiryDate || '—'}
                      </td>
                      <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            aria-label={t.edit}
                            className="p-1.5 text-slate-500 hover:text-[#0E7490] hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={t.delete}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 ds-modal-backdrop flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveProduct}
            className="ds-modal-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingProduct ? `${t.edit}: ${editingProduct.name}` : t.addProduct}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Name + Live Photo Preview / Upload side-by-side */}
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.productName} *
                  </label>
                  <div className="flex items-center gap-2.5">
                    <ProductThumb name={form.name || 'P'} src={form.imageUrl} size="lg" />
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder={t.productName}
                      className="flex-1 min-w-0 px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {imgLabels.photoLabel}
                  </label>
                  <input
                    ref={imageFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={processingImage}
                      onClick={() => imageFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {processingImage ? imgLabels.uploading : imgLabels.uploadPhoto}
                    </button>
                    {form.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, imageUrl: '' }))}
                        className="px-2.5 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 border border-[#FCA5A5] rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {imgLabels.removePhoto}
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{imgLabels.hint}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.category}
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
                >
                  {categoryNames.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.sku}
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                    placeholder="Auto"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.unit}
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="kg / pcs / L"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.purchasePrice}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.purchasePrice}
                  onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.sellingPrice}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.sellingPrice}
                    onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.gstRate}
                  </label>
                  <select
                    value={form.gstRate}
                    onChange={(e) => setForm((f) => ({ ...f, gstRate: Number(e.target.value) as 0 | 5 | 12 | 18 }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value={0}>0%</option>
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18%</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.availableQty}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.minStockLevel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={form.minStockLevel}
                  onChange={(e) => setForm((f) => ({ ...f, minStockLevel: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.barcode}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                    placeholder="8901234567890"
                    className="flex-1 px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleBarcodeLookup}
                    title={t.scanBarcode}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                  >
                    <ScanBarcode className="w-4 h-4" />
                  </button>
                </div>
                {scanMessage && (
                  <p className="mt-1 text-[11px] text-slate-500">{scanMessage}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.expiryOptional}
                </label>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.supplierOptional}
                </label>
                <input
                  type="text"
                  list="supplier-options"
                  value={form.supplierName}
                  onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <datalist id="supplier-options">
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {imgLabels.pasteUrl}
                </label>
                <input
                  type="url"
                  value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder={form.imageUrl.startsWith('data:') ? 'Uploaded photo saved' : 'https://...'}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            {formError && (
              <div className="mx-5 mb-3 p-2.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg">
                {formError}
              </div>
            )}

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {saving ? t.loading : t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Update Qty Modal */}
      {qtyEditProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 ds-modal-backdrop flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSetQty}
            className="ds-modal-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xs w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center gap-3">
              <ProductThumb name={qtyEditProduct.name} src={qtyEditProduct.imageUrl} size="md" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 truncate">
                {t.updateQty}: {qtyEditProduct.name}
              </h3>
            </div>
            <input
              type="number"
              min="0"
              step="any"
              required
              autoFocus
              value={qtyEditValue}
              onChange={(e) => setQtyEditValue(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQtyEditProduct(null)}
                className="px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0E7490] rounded-lg cursor-pointer"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.confirmDeleteTitle}
        body={`${t.confirmDeleteBody} (${deleteTarget?.name ?? ''})`}
        confirmLabel={t.confirmBtn}
        cancelLabel={t.cancel}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
