import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronDown,
  Download,
  Loader2,
  Minus,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  ScanBarcode,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatINR } from '../data/initialData';
import { getShopTypeDef } from '../data/shopTypes';
import { TRANSLATIONS } from '../i18n/translations';
import {
  compressImageFile,
  compressLabelPhotoForScan,
  isValidImageInput,
  sanitizeImageUrl,
} from '../lib/imageUtils';
import {
  adjustProductStock,
  createProductRecord,
  deleteProductRecord,
  findProductByBarcode,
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
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { SCANNER_I18N } from '../i18n/scannerTranslations';
import { COMMERCE_I18N } from '../i18n/commerceTranslations';
import { exportInventoryCsvFile } from '../lib/commerceUtils';
import {
  CameraAccessResult,
  isRetailBarcode,
  lookupOpenFoodFacts,
  LookupStatus,
  normalizeCode,
  parseQrPayload,
  requestCameraStream,
  stopMediaStream,
} from '../lib/barcodeLookup';

export interface ProductAddPrefill {
  barcode?: string;
  name?: string;
  imageUrl?: string;
}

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
  initialAddPrefill?: ProductAddPrefill | null;
  onInitialPrefillConsumed?: () => void;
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
  mfgDate: string;
  expiryDate: string;
}

interface ScanDetailsMeta {
  source: string;
  brand?: string;
  categoryHint?: string;
  netWeight?: string;
  batchNumber?: string;
  bestBeforeMonths?: number;
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function matchShopCategory(hint: string | undefined | null, available: string[]): string | undefined {
  const raw = (hint ?? '').trim().toLowerCase();
  if (!raw || available.length === 0) return undefined;
  const exact = available.find((c) => c.toLowerCase() === raw);
  if (exact) return exact;
  const partial = available.find(
    (c) => c.toLowerCase().includes(raw) || raw.includes(c.toLowerCase())
  );
  if (partial) return partial;
  const tokens = raw.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  for (const tok of tokens) {
    const match = available.find((c) => c.toLowerCase().includes(tok));
    if (match) return match;
  }
  return undefined;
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
  initialAddPrefill = null,
  onInitialPrefillConsumed,
  onNotify,
}) => {
  const t = TRANSLATIONS[language];
  const s = SCANNER_I18N[language];
  const shopDef = getShopTypeDef(shop.shopType);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const labelFileInputRef = useRef<HTMLInputElement>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const lastQueriedBarcodeRef = useRef<string>('');
  const autoFilledBarcodeRef = useRef<string>('');
  const labelScanAbortRef = useRef<AbortController | null>(null);

  const imgLabels =
    language === 'te'
      ? {
          pasteUrl: 'లేదా చిత్రం URL పేస్ట్ చేయండి (https://...)',
          invalidUrl: 'దయచేసి సరైన https:// లేదా http:// చిత్రం URL ఇవ్వండి.',
        }
      : language === 'hi'
      ? {
          pasteUrl: 'या इमेज URL पेस्ट करें (https://...)',
          invalidUrl: 'कृपया सही https:// या http:// इमेज URL दर्ज करें।',
        }
      : {
          pasteUrl: 'Or paste image URL (https://...)',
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
    mfgDate: '',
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
  const [deleteTarget, setDeleteTarget] = useState<ShopProductDoc | null>(null);
  const [qtyEditProduct, setQtyEditProduct] = useState<ShopProductDoc | null>(null);
  const [qtyEditValue, setQtyEditValue] = useState('');
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraResult, setCameraResult] = useState<CameraAccessResult | null>(null);
  const [lookupState, setLookupState] = useState<'idle' | 'loading' | LookupStatus>('idle');
  const [checkingStore, setCheckingStore] = useState(false);
  const [foundName, setFoundName] = useState<string>('');
  const [existingMatch, setExistingMatch] = useState<ShopProductDoc | null>(null);
  const [quickAddDelta, setQuickAddDelta] = useState('1');
  const [addingStockBusy, setAddingStockBusy] = useState(false);
  const [scannedNewBarcode, setScannedNewBarcode] = useState(false);
  const [moreDetailsOpen, setMoreDetailsOpen] = useState(false);
  const [scanMeta, setScanMeta] = useState<ScanDetailsMeta | null>(null);
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
  const [scanningLabel, setScanningLabel] = useState(false);
  const [labelStatus, setLabelStatus] = useState<{
    type: 'success' | 'error';
    message: string;
    skippedSummary?: string;
    pendingOverwrite?: Partial<Pick<ProductFormState, 'name' | 'sellingPrice' | 'mfgDate' | 'expiryDate'>>;
    pendingImageUrl?: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: boolean;
    purchasePrice?: boolean;
    sellingPrice?: boolean;
    quantity?: boolean;
    imageUrl?: boolean;
  }>({});
  const mfgIsAutoDefaultRef = useRef(false);
  const formRef = useRef<ProductFormState>(form);
  formRef.current = form;

  const resetLabelScanState = () => {
    if (labelScanAbortRef.current) {
      labelScanAbortRef.current.abort();
      labelScanAbortRef.current = null;
    }
    setScanningLabel(false);
    setLabelStatus(null);
  };

  const processLabelFile = async (file: File, preCompressedThumb?: string) => {
    if (labelScanAbortRef.current) {
      labelScanAbortRef.current.abort();
    }
    const controller = new AbortController();
    labelScanAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 24_000);

    setScanningLabel(true);
    setLabelStatus(null);

    // Immediately compress a clean thumbnail so the item gets its photo even if OCR is partial
    const thumbPromise = preCompressedThumb
      ? Promise.resolve(preCompressedThumb)
      : compressImageFile(file).catch(() => '');

    try {
      const [compressed, itemThumb] = await Promise.all([
        compressLabelPhotoForScan(file),
        thumbPromise,
      ]);
      if (controller.signal.aborted) return;

      // Save captured photo as the item image right away if no image is set yet
      let savedNewPhoto = false;
      if (itemThumb && !formRef.current.imageUrl.trim()) {
        setForm((f) => (f.imageUrl.trim() ? f : { ...f, imageUrl: itemThumb }));
        savedNewPhoto = true;
      }

      const res = await fetch('/api/inventory/scan-label', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: compressed.base64Data,
          mimeType: compressed.mimeType,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`Label scan HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        mrp?: number | null;
        mfgDate?: string | null;
        expiryDate?: string | null;
        bestBeforeMonths?: number | null;
        productName?: string | null;
        brand?: string | null;
        category?: string | null;
        netWeight?: string | null;
        unit?: string | null;
        barcode?: string | null;
        batchNumber?: string | null;
      };

      const mrpVal =
        typeof data.mrp === 'number' && Number.isFinite(data.mrp) && data.mrp > 0
          ? String(data.mrp)
          : null;
      const mfgVal = typeof data.mfgDate === 'string' && data.mfgDate.trim() ? data.mfgDate.trim() : null;
      const expVal =
        typeof data.expiryDate === 'string' && data.expiryDate.trim() ? data.expiryDate.trim() : null;
      const nameVal =
        typeof data.productName === 'string' && data.productName.trim()
          ? data.productName.trim()
          : null;
      const brandVal = typeof data.brand === 'string' && data.brand.trim() ? data.brand.trim() : null;
      const catVal = typeof data.category === 'string' && data.category.trim() ? data.category.trim() : null;
      const netWeightVal =
        typeof data.netWeight === 'string' && data.netWeight.trim() ? data.netWeight.trim() : null;
      const unitVal = typeof data.unit === 'string' && data.unit.trim() ? data.unit.trim() : null;
      const barcodeVal =
        typeof data.barcode === 'string' && data.barcode.trim() ? data.barcode.trim() : null;
      const batchVal =
        typeof data.batchNumber === 'string' && data.batchNumber.trim()
          ? data.batchNumber.trim()
          : null;
      const bbMonths =
        typeof data.bestBeforeMonths === 'number' && Number.isFinite(data.bestBeforeMonths)
          ? data.bestBeforeMonths
          : undefined;

      if (!mrpVal && !mfgVal && !expVal && !nameVal && !brandVal && !barcodeVal && !batchVal) {
        setLabelStatus({
          type: 'error',
          message: savedNewPhoto
            ? `${s.labelReadError} (Photo saved to item.)`
            : s.labelReadError,
          pendingImageUrl: !savedNewPhoto && itemThumb ? itemThumb : undefined,
        });
        return;
      }

      // Compare against the latest live form state so we never overwrite manually typed fields
      // (but DO allow real scanned Mfg Date to replace the auto-filled today default!)
      const latest = formRef.current;
      const nextPatch: Partial<ProductFormState> = {};
      const pendingOverwrite: Partial<
        Pick<ProductFormState, 'name' | 'sellingPrice' | 'mfgDate' | 'expiryDate'>
      > = {};
      const filledParts: string[] = [];
      const skippedParts: string[] = [];

      if (mrpVal) {
        if (!latest.sellingPrice.trim()) {
          nextPatch.sellingPrice = mrpVal;
          filledParts.push(`${s.labelFieldMrp} ₹${mrpVal}`);
        } else if (Number(latest.sellingPrice) !== Number(mrpVal)) {
          pendingOverwrite.sellingPrice = mrpVal;
          skippedParts.push(`${s.labelFieldMrp} ₹${mrpVal}`);
        } else {
          filledParts.push(`${s.labelFieldMrp} ₹${mrpVal}`);
        }
      }
      if (mfgVal) {
        if (!latest.mfgDate.trim() || mfgIsAutoDefaultRef.current) {
          nextPatch.mfgDate = mfgVal;
          mfgIsAutoDefaultRef.current = false;
          filledParts.push(`${s.labelFieldMfg} ${mfgVal}`);
        } else if (latest.mfgDate.trim() !== mfgVal) {
          pendingOverwrite.mfgDate = mfgVal;
          skippedParts.push(`${s.labelFieldMfg} ${mfgVal}`);
        } else {
          filledParts.push(`${s.labelFieldMfg} ${mfgVal}`);
        }
      }
      if (expVal) {
        if (!latest.expiryDate.trim()) {
          nextPatch.expiryDate = expVal;
          filledParts.push(`${s.labelFieldExpiry} ${expVal}`);
        } else if (latest.expiryDate.trim() !== expVal) {
          pendingOverwrite.expiryDate = expVal;
          skippedParts.push(`${s.labelFieldExpiry} ${expVal}`);
        } else {
          filledParts.push(`${s.labelFieldExpiry} ${expVal}`);
        }
      }
      if (nameVal) {
        if (!latest.name.trim()) {
          nextPatch.name = nameVal;
          filledParts.push(`${s.labelFieldName} "${nameVal}"`);
        } else if (latest.name.trim().toLowerCase() !== nameVal.toLowerCase()) {
          pendingOverwrite.name = nameVal;
          skippedParts.push(`${s.labelFieldName} "${nameVal}"`);
        } else {
          filledParts.push(`${s.labelFieldName} "${nameVal}"`);
        }
      }

      // Populate More Details fields automatically when empty
      if (brandVal && !latest.supplierName.trim()) {
        nextPatch.supplierName = brandVal;
        filledParts.push(brandVal);
      }
      if (barcodeVal && !latest.barcode.trim()) {
        nextPatch.barcode = barcodeVal;
        lastQueriedBarcodeRef.current = barcodeVal;
      }
      if (batchVal && !latest.sku.trim()) {
        nextPatch.sku = batchVal.toUpperCase();
      }
      if (unitVal && (!latest.unit.trim() || latest.unit === shopDef.defaultUnit)) {
        nextPatch.unit = unitVal;
      }
      const matchedCat = matchShopCategory(catVal, categoryNames);
      if (matchedCat) {
        nextPatch.category = matchedCat;
      }
      if (savedNewPhoto) {
        filledParts.push('Photo saved');
      }

      if (brandVal || catVal || netWeightVal || batchVal || bbMonths) {
        setScanMeta((prev) => ({
          source: 'AI Label Scan',
          brand: brandVal || prev?.brand,
          categoryHint: catVal || prev?.categoryHint,
          netWeight: netWeightVal || prev?.netWeight,
          batchNumber: batchVal || prev?.batchNumber,
          bestBeforeMonths: bbMonths ?? prev?.bestBeforeMonths,
        }));
      }

      if (Object.keys(nextPatch).length > 0) {
        setForm((f) => ({ ...f, ...nextPatch }));
        setFieldErrors((fe) => ({
          ...fe,
          name: nextPatch.name ? false : fe.name,
          sellingPrice: nextPatch.sellingPrice ? false : fe.sellingPrice,
        }));
      }

      const hasPending = Object.keys(pendingOverwrite).length > 0;
      const summaryParts = filledParts.length > 0 ? filledParts : skippedParts;
      setLabelStatus({
        type: 'success',
        message: s.labelDetectedSummary(summaryParts.join(', ')),
        skippedSummary: hasPending ? s.labelKeptExisting(skippedParts.join(', ')) : undefined,
        pendingOverwrite: hasPending ? pendingOverwrite : undefined,
        pendingImageUrl: !savedNewPhoto && itemThumb && itemThumb !== latest.imageUrl ? itemThumb : undefined,
      });
    } catch {
      if (controller.signal.aborted && labelScanAbortRef.current !== controller) return;
      setLabelStatus({ type: 'error', message: s.labelReadError });
    } finally {
      window.clearTimeout(timeoutId);
      if (labelScanAbortRef.current === controller) {
        labelScanAbortRef.current = null;
        setScanningLabel(false);
      }
    }
  };

  const handleLabelFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processLabelFile(file);
  };

  const handleReplaceProductPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setForm((f) => ({ ...f, imageUrl: compressed }));
      setFieldErrors((fe) => ({ ...fe, imageUrl: false }));
      onNotify('Product photo updated.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process photo.');
    }
  };

  const applyPendingLabelOverwrite = () => {
    const patch = labelStatus?.pendingOverwrite;
    if (!patch) return;
    if (patch.mfgDate) {
      mfgIsAutoDefaultRef.current = false;
    }
    setForm((f) => ({ ...f, ...patch }));
    setFieldErrors((fe) => ({
      ...fe,
      name: patch.name ? false : fe.name,
      sellingPrice: patch.sellingPrice ? false : fe.sellingPrice,
    }));
    setLabelStatus((prev) =>
      prev
        ? {
            type: 'success',
            message: prev.message,
            pendingImageUrl: prev.pendingImageUrl,
          }
        : null
    );
  };

  const openCameraScanner = async () => {
    setScanMessage(null);
    const res = await requestCameraStream();
    setCameraResult(res);
    setScannerOpen(true);
  };

  const closeCameraScanner = () => {
    setScannerOpen(false);
    stopMediaStream(cameraResult?.stream);
    setCameraResult(null);
  };

  const runBarcodeLookup = async (
    rawCode: string,
    opts?: { force?: boolean; focusNameOnMiss?: boolean; isScan?: boolean; imageDataUrl?: string }
  ) => {
    const qr = parseQrPayload(rawCode);
    const fallbackCode = normalizeCode(rawCode);
    const lookupBarcode = qr?.barcode || fallbackCode;
    if (!lookupBarcode) return;
    const lower = lookupBarcode.toLowerCase();

    if (!opts?.force && lastQueriedBarcodeRef.current === lookupBarcode) {
      return;
    }

    const barcodeChanged =
      Boolean(autoFilledBarcodeRef.current) && autoFilledBarcodeRef.current !== lookupBarcode;
    lastQueriedBarcodeRef.current = lookupBarcode;

    setExistingMatch(null);
    setScannedNewBarcode(false);
    setQuickAddDelta('1');
    setScanMessage(null);
    setFoundName('');
    setFormError(null);

    // Step A — Check our Firestore products collection first (instant live cache + direct query)
    let matched =
      products.find(
        (p) =>
          p.id !== editingProduct?.id &&
          ((p.barcode && p.barcode.trim().toLowerCase() === lower) ||
            (p.sku && p.sku.trim().toLowerCase() === lower))
      ) || null;

    if (!matched) {
      setCheckingStore(true);
      try {
        const dbMatch = await findProductByBarcode(shopId, lookupBarcode);
        if (lastQueriedBarcodeRef.current !== lookupBarcode) return;
        if (dbMatch && dbMatch.id !== editingProduct?.id) {
          matched = dbMatch;
        }
      } finally {
        if (lastQueriedBarcodeRef.current === lookupBarcode) {
          setCheckingStore(false);
        }
      }
    }

    if (matched) {
      setCheckingStore(false);
      setLookupState('idle');
      setScannedNewBarcode(false);
      setExistingMatch(matched);
      setForm((f) => ({ ...f, barcode: matched.barcode || lookupBarcode }));
      return;
    }

    // Step B — Not in Firestore (new item): populate ALL parsed QR fields immediately.
    // Note: do NOT put raw cropped barcode-scan photos into form.imageUrl before querying
    // official product databases (Open Food Facts, Open Beauty Facts, Open Products Facts).
    const defaultMfgDate = todayIsoDate();
    const matchedQrCat = matchShopCategory(qr?.category, categoryNames);
    const hasRealQrMfg = Boolean(qr?.mfgDate);

    if (hasRealQrMfg) {
      mfgIsAutoDefaultRef.current = false;
    } else if (!formRef.current.mfgDate.trim()) {
      mfgIsAutoDefaultRef.current = true;
    }

    setScannedNewBarcode(true);
    setForm((f) => ({
      ...f,
      barcode: lookupBarcode,
      name: qr?.name ? qr.name : barcodeChanged || opts?.isScan ? '' : f.name,
      // Prefer official QR image if provided; clear stale auto-filled image when switching barcodes
      imageUrl: qr?.imageUrl || (barcodeChanged ? '' : f.imageUrl),
      sku: qr?.sku || qr?.batchNumber?.toUpperCase() || f.sku,
      unit: qr?.unit || f.unit,
      category: matchedQrCat || f.category,
      supplierName: qr?.supplierName || qr?.brand || f.supplierName,
      sellingPrice: qr?.price !== undefined ? String(qr.price) : f.sellingPrice,
      purchasePrice: qr?.purchasePrice !== undefined ? String(qr.purchasePrice) : f.purchasePrice,
      quantity: qr?.quantity !== undefined ? String(qr.quantity) : f.quantity,
      gstRate: qr?.gstRate !== undefined ? qr.gstRate : f.gstRate,
      mfgDate: qr?.mfgDate || f.mfgDate || defaultMfgDate,
      expiryDate: qr?.expiryDate || f.expiryDate,
    }));

    if (qr) {
      setScanMeta({
        source: 'QR Code',
        brand: qr.brand || qr.supplierName,
        categoryHint: qr.category,
        netWeight: qr.netWeight,
        batchNumber: qr.batchNumber,
      });
    }

    if (qr?.name) {
      autoFilledBarcodeRef.current = lookupBarcode;
      setFoundName(qr.name);
      setLookupState('found');
      setFieldErrors((fe) => ({ ...fe, name: false }));
      if (qr.imageUrl || !isRetailBarcode(lookupBarcode)) {
        return;
      }
    }

    // Query Open Food Facts, Open Beauty Facts & Open Products Facts in parallel
    if (isRetailBarcode(lookupBarcode)) {
      if (!qr?.name) setLookupState('loading');
      const res = await lookupOpenFoodFacts(lookupBarcode);
      // Ignore stale response if user already changed the barcode field
      if (lastQueriedBarcodeRef.current !== lookupBarcode) return;
      if (res.status === 'found') {
        autoFilledBarcodeRef.current = lookupBarcode;
        const dbLabel = res.source || 'Open Facts';
        const matchedOffCat = matchShopCategory(res.category, categoryNames);
        if (!qr?.name) {
          setFoundName(res.name || lookupBarcode);
          setLookupState('found');
          setFieldErrors((fe) => ({ ...fe, name: false }));
        }
        setScanMeta((prev) => ({
          source: qr ? `QR Code + ${dbLabel}` : dbLabel,
          brand: prev?.brand || res.brand,
          categoryHint: prev?.categoryHint || res.category,
          netWeight: prev?.netWeight || res.netWeight,
          batchNumber: prev?.batchNumber,
        }));
        setForm((f) => ({
          ...f,
          barcode: lookupBarcode,
          name: qr?.name || f.name || res.name || '',
          // Always prefer official product photo returned by the catalog
          imageUrl: res.imageUrl || qr?.imageUrl || f.imageUrl,
          supplierName: f.supplierName || res.brand || '',
          category: matchedOffCat && !matchedQrCat ? matchedOffCat : f.category,
          unit: qr?.unit || (res.unit && (!f.unit || f.unit === shopDef.defaultUnit) ? res.unit : f.unit),
          expiryDate: f.expiryDate || res.expiryDate || '',
          mfgDate: f.mfgDate || defaultMfgDate,
        }));
      } else if (!qr?.name) {
        // Not found online: keep barcode saved cleanly and do not overwrite name/image with junk
        setLookupState(res.status);
        setScanMessage(
          res.status === 'not_found'
            ? `Barcode ${lookupBarcode} saved. Not listed online — tap "Scan Label" or type the product name above.`
            : null
        );
        if (opts?.focusNameOnMiss) {
          nameInputRef.current?.focus();
        }
      }
    } else if (!qr?.name) {
      setLookupState('not_found');
      setScanMessage(`Barcode ${lookupBarcode} saved. Tap "Scan Label" or type the product name above.`);
      if (opts?.focusNameOnMiss) {
        nameInputRef.current?.focus();
      }
    }
  };

  React.useEffect(() => {
    if (autoOpenAdd || initialAddPrefill) {
      setEditingProduct(null);
      const base = emptyForm();
      if (initialAddPrefill) {
        base.barcode = initialAddPrefill.barcode || '';
        base.name = initialAddPrefill.name || '';
        base.imageUrl = initialAddPrefill.imageUrl || '';
        base.mfgDate = todayIsoDate();
        lastQueriedBarcodeRef.current = base.barcode;
        autoFilledBarcodeRef.current = base.name ? base.barcode : '';
        setFoundName(base.name || '');
        setLookupState(initialAddPrefill.name ? 'found' : 'idle');
        setScannedNewBarcode(Boolean(base.barcode));
        onInitialPrefillConsumed?.();
      } else {
        lastQueriedBarcodeRef.current = '';
        autoFilledBarcodeRef.current = '';
        setFoundName('');
        setLookupState('idle');
        setScannedNewBarcode(false);
      }
      setCheckingStore(false);
      setFieldErrors({});
      setExistingMatch(null);
      setQuickAddDelta('1');
      setMoreDetailsOpen(false);
      setScanMeta(null);
      mfgIsAutoDefaultRef.current = Boolean(initialAddPrefill);
      setFormError(null);
      resetLabelScanState();
      setForm(base);
      setModalOpen(true);
      if (autoOpenAdd) onAutoOpenConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenAdd, initialAddPrefill]);

  React.useEffect(() => {
    const anyModalOpen = modalOpen || Boolean(qtyEditProduct) || imagePreviewOpen;
    document.body.style.overflow = anyModalOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [modalOpen, qtyEditProduct, imagePreviewOpen]);

  // Auto-fetch after a brief pause when a valid 8–13 digit barcode is typed
  React.useEffect(() => {
    if (!modalOpen) return;
    const trimmed = form.barcode.trim();
    if (!isRetailBarcode(trimmed)) return;
    if (editingProduct && editingProduct.barcode.trim() === trimmed) return;
    if (lastQueriedBarcodeRef.current === trimmed) return;

    const timer = window.setTimeout(() => {
      void runBarcodeLookup(trimmed);
    }, 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, form.barcode, editingProduct]);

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
    setFieldErrors({});
    setScanMessage(null);
    setFoundName('');
    lastQueriedBarcodeRef.current = '';
    autoFilledBarcodeRef.current = '';
    mfgIsAutoDefaultRef.current = false;
    setLookupState('idle');
    setCheckingStore(false);
    setScannedNewBarcode(false);
    setExistingMatch(null);
    setQuickAddDelta('1');
    setMoreDetailsOpen(false);
    setScanMeta(null);
    resetLabelScanState();
    setModalOpen(true);
  };

  const openEditModal = (product: ShopProductDoc) => {
    setEditingProduct(product);
    lastQueriedBarcodeRef.current = product.barcode || '';
    autoFilledBarcodeRef.current = '';
    mfgIsAutoDefaultRef.current = false;
    setFoundName('');
    setLookupState('idle');
    setCheckingStore(false);
    setScannedNewBarcode(false);
    setExistingMatch(null);
    setQuickAddDelta('1');
    setScanMessage(null);
    setFieldErrors({});
    setMoreDetailsOpen(false);
    setScanMeta(null);
    resetLabelScanState();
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
      mfgDate: product.mfgDate || '',
      expiryDate: product.expiryDate,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleQuickAddStock = async () => {
    if (!existingMatch || addingStockBusy) return;
    const delta = Number(quickAddDelta);
    if (!Number.isFinite(delta) || delta <= 0) return;
    setAddingStockBusy(true);
    try {
      const target = existingMatch;
      const nextQty = Number((target.quantity + delta).toFixed(2));
      await adjustProductStock(
        shopId,
        target,
        delta,
        'delta',
        'Quick restock from barcode scan (+)',
        notifications
      );
      setExistingMatch({ ...target, quantity: nextQty });
      onNotify(s.stockAddedToast(target.name, delta, nextQty));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add stock.');
    } finally {
      setAddingStockBusy(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextFieldErrors: typeof fieldErrors = {};
    const missingLabels: string[] = [];

    if (!form.name.trim()) {
      nextFieldErrors.name = true;
      missingLabels.push(t.productName);
    }

    const rawPurchase = form.purchasePrice.trim();
    const purchasePrice = rawPurchase === '' ? NaN : Number(rawPurchase);
    if (rawPurchase === '' || Number.isNaN(purchasePrice) || purchasePrice < 0) {
      nextFieldErrors.purchasePrice = true;
      missingLabels.push(t.purchasePrice);
    }

    const rawSelling = form.sellingPrice.trim();
    const sellingPrice = rawSelling === '' ? NaN : Number(rawSelling);
    if (rawSelling === '' || Number.isNaN(sellingPrice) || sellingPrice < 0) {
      nextFieldErrors.sellingPrice = true;
      missingLabels.push(t.sellingPrice);
    }

    const rawQty = form.quantity.trim();
    const quantity = rawQty === '' ? NaN : Number(rawQty);
    if (rawQty === '' || Number.isNaN(quantity) || quantity < 0) {
      nextFieldErrors.quantity = true;
      missingLabels.push(t.availableQty);
    }

    if (form.imageUrl.trim() && !isValidImageInput(form.imageUrl)) {
      nextFieldErrors.imageUrl = true;
    }

    setFieldErrors(nextFieldErrors);

    if (missingLabels.length > 0) {
      setFormError(`Please enter valid values for: ${missingLabels.join(', ')}.`);
      return;
    }
    if (nextFieldErrors.imageUrl) {
      setMoreDetailsOpen(true);
      setFormError(imgLabels.invalidUrl);
      return;
    }

    const minStockLevel = Number(form.minStockLevel || 0);
    if (Number.isNaN(minStockLevel) || minStockLevel < 0) {
      setFormError('Minimum stock level must be a valid non-negative number.');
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
        mfgDate: form.mfgDate.trim(),
        expiryDate: form.expiryDate.trim(),
      };

      if (editingProduct) {
        await updateProductRecord(shopId, editingProduct, payload, notifications);
        onNotify(`Updated ${payload.name}.`);
      } else {
        await createProductRecord(shopId, payload, notifications, 'initial');
        onNotify(`${s.itemAddedToast} (${payload.name})`);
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

  const handleManualFetchDetails = () => {
    const code = form.barcode.trim();
    if (!code) {
      setScanMessage('Enter a barcode number first, or tap Scan Barcode / QR.');
      return;
    }
    void runBarcodeLookup(code, { force: true, focusNameOnMiss: true });
  };

  const handleExportCsv = () => {
    const c = COMMERCE_I18N[language];
    const ok = exportInventoryCsvFile(products, language);
    onNotify(ok ? c.exportSuccessInventory : c.exportEmptyInventory);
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

      {/* Add / Edit Product Modal (rendered in document.body portal to avoid any transform/overflow trap) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 overflow-y-auto overscroll-contain ds-touch-scroll flex items-start sm:items-center justify-center p-3 sm:p-6 bg-black/45 ds-modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                resetLabelScanState();
                setModalOpen(false);
              }
            }}
          >
            <form
              noValidate
              onSubmit={handleSaveProduct}
              className="ds-modal-panel w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden bg-white dark:bg-slate-900 rounded-2xl shadow-xl"
            >
              {/* Hidden file input for replacing product photo from thumbnail lightbox */}
              <input
                ref={replacePhotoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleReplaceProductPhoto(e)}
                className="hidden"
              />
              {/* Pinned Header */}
              <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#111827] dark:text-white truncate">
                {editingProduct ? `${t.edit}: ${editingProduct.name}` : t.addProduct}
              </h2>
              <button
                type="button"
                aria-label={t.cancel}
                onClick={() => {
                  resetLabelScanState();
                  setModalOpen(false);
                }}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain ds-touch-scroll p-4 space-y-4">
              {/* Two clear primary action buttons at the top */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => void openCameraScanner()}
                  className="w-full min-h-[48px] px-4 py-3 inline-flex items-center justify-center gap-2.5 text-base font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] rounded-xl cursor-pointer transition-colors"
                >
                  <ScanBarcode className="w-5 h-5 shrink-0" />
                  <span>{s.scanButton}</span>
                </button>

                <input
                  ref={labelFileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleLabelFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={scanningLabel}
                  onClick={() => labelFileInputRef.current?.click()}
                  className="w-full min-h-[48px] px-4 py-3 inline-flex items-center justify-center gap-2.5 text-base font-semibold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] active:bg-[#99F6E4]/60 border border-[#0F766E]/40 rounded-xl cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {scanningLabel ? (
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  ) : (
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Camera className="w-4 h-4" />
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span>{scanningLabel ? s.scanningLabel : s.scanLabelBtn}</span>
                </button>

                {labelStatus && (
                  <div
                    className={`p-3 rounded-lg border text-xs ${
                      labelStatus.type === 'success'
                        ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#111827]'
                        : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                    }`}
                  >
                    <p className="inline-flex items-start gap-1.5 font-medium leading-snug">
                      {labelStatus.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#0F766E]" />
                      ) : (
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#DC2626]" />
                      )}
                      <span>{labelStatus.message}</span>
                    </p>
                    {(labelStatus.skippedSummary && labelStatus.pendingOverwrite) ||
                    labelStatus.pendingImageUrl ? (
                      <div className="mt-2 pt-2 border-t border-[#CCFBF1] flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-[#374151]">
                          {labelStatus.skippedSummary || 'Captured photo is ready to attach.'}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {labelStatus.pendingOverwrite && (
                            <button
                              type="button"
                              onClick={applyPendingLabelOverwrite}
                              className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer whitespace-nowrap"
                            >
                              {s.labelApplyOverwrite}
                            </button>
                          )}
                          {labelStatus.pendingImageUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                const url = labelStatus.pendingImageUrl;
                                if (!url) return;
                                setForm((f) => ({ ...f, imageUrl: url }));
                                setLabelStatus((prev) =>
                                  prev ? { ...prev, pendingImageUrl: undefined } : null
                                );
                              }}
                              className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-white border border-[#0F766E] hover:bg-[#F0FDFA] rounded-md cursor-pointer whitespace-nowrap"
                            >
                              Use photo
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setLabelStatus((prev) =>
                                prev ? { type: prev.type, message: prev.message } : null
                              )
                            }
                            className="min-h-[36px] px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer whitespace-nowrap"
                          >
                            {s.labelKeepMine}
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Product Name * */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-[#111827] dark:text-slate-200">
                  {t.productName} *
                </label>
                <div className="flex items-center gap-2.5">
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (sanitizeImageUrl(form.imageUrl)) {
                          setImagePreviewOpen(true);
                        } else {
                          replacePhotoInputRef.current?.click();
                        }
                      }}
                      title={
                        sanitizeImageUrl(form.imageUrl)
                          ? 'Tap to view, replace, or remove photo'
                          : 'Tap to add product photo'
                      }
                      aria-label={
                        sanitizeImageUrl(form.imageUrl)
                          ? 'View or edit product photo'
                          : 'Add product photo'
                      }
                      className="group relative block rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E] cursor-pointer"
                    >
                      <ProductThumb
                        name={form.name || 'P'}
                        src={form.imageUrl}
                        size="xl"
                        fit="contain"
                        className="bg-white border border-slate-300"
                      />
                      {sanitizeImageUrl(form.imageUrl) ? (
                        <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded bg-black/55 text-white flex items-center justify-center opacity-85 group-hover:opacity-100">
                          <ZoomIn className="w-2.5 h-2.5" />
                        </span>
                      ) : (
                        <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded bg-[#0F766E] text-white flex items-center justify-center">
                          <Camera className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                    {form.imageUrl && (
                      <button
                        type="button"
                        aria-label="Clear image"
                        onClick={() => setForm((f) => ({ ...f, imageUrl: '' }))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-slate-300 text-slate-600 hover:text-[#DC2626] hover:border-[#DC2626] flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={form.name}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, name: e.target.value }));
                      if (fieldErrors.name) setFieldErrors((fe) => ({ ...fe, name: false }));
                    }}
                    placeholder={t.productName}
                    className={`flex-1 min-w-0 min-h-[44px] px-3.5 py-2.5 text-base rounded-lg focus:outline-none border ${
                      fieldErrors.name
                        ? 'bg-red-50 border-[#DC2626] text-[#111827] focus:border-[#DC2626]'
                        : 'bg-[#F4F6F8] dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:bg-white focus:border-[#0F766E]'
                    }`}
                  />
                </div>
                {fieldErrors.name && (
                  <p className="text-xs font-medium text-[#DC2626]">
                    {t.productName} is required.
                  </p>
                )}
              </div>

              {/* Step A — Existing Firestore Match Card (Price, Qty & Dates + one-tap Add Stock / Edit) */}
              {existingMatch && (
                <div className="p-3.5 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/40 space-y-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <ProductThumb name={existingMatch.name} src={existingMatch.imageUrl} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{s.alreadyExistsTitle}</span>
                      </div>
                      <div className="text-base font-bold text-[#111827] truncate mt-0.5">
                        {existingMatch.name}
                      </div>
                      <div className="text-xs font-mono text-[#4B5563]">
                        {existingMatch.barcode || existingMatch.sku}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-white border border-[#CCFBF1]">
                      <div className="text-[#6B7280]">{s.sellingLabelShort}</div>
                      <div className="font-mono font-bold text-[#111827] text-sm tabular-nums">
                        {formatINR(existingMatch.sellingPrice)}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#CCFBF1]">
                      <div className="text-[#6B7280]">{s.purchaseLabelShort}</div>
                      <div className="font-mono font-semibold text-[#111827] text-sm tabular-nums">
                        {formatINR(existingMatch.purchasePrice)}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#CCFBF1]">
                      <div className="text-[#6B7280]">{s.qtyLabelShort}</div>
                      <div className="font-mono font-bold text-[#0F766E] text-sm tabular-nums">
                        {existingMatch.quantity} {existingMatch.unit}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#CCFBF1]">
                      <div className="text-[#6B7280]">{s.mfgLabelShort}</div>
                      <div className="font-mono font-semibold text-[#111827] tabular-nums">
                        {existingMatch.mfgDate || '—'}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#CCFBF1] col-span-1 sm:col-span-2">
                      <div className="text-[#6B7280]">{s.expiryLabelShort}</div>
                      <div className="font-mono font-semibold text-[#111827] tabular-nums">
                        {existingMatch.expiryDate || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="1"
                        step="any"
                        aria-label="Add stock quantity"
                        value={quickAddDelta}
                        onChange={(e) => setQuickAddDelta(e.target.value)}
                        className="w-20 min-h-[44px] px-2.5 py-2 text-base font-mono text-center bg-white border border-[#99F6E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
                      />
                      <button
                        type="button"
                        disabled={addingStockBusy}
                        onClick={() => void handleQuickAddStock()}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {addingStockBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                        <span>{s.addStockPlusBtn}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const target = existingMatch;
                          setExistingMatch(null);
                          openEditModal(target);
                        }}
                        className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 text-sm font-semibold text-[#0F766E] bg-white border border-[#0F766E] hover:bg-[#CCFBF1] rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {t.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExistingMatch(null)}
                        className="min-h-[44px] px-3 py-2 text-xs font-medium text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        {s.dismiss}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Step B — New scanned barcode notice + Quick highlight cue */}
              {scannedNewBarcode && !existingMatch && !editingProduct && (
                <div className="p-3 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] flex flex-col gap-1 text-xs text-[#115E59]">
                  <div className="font-semibold leading-snug">{s.newBarcodeReadyHint}</div>
                  <div className="text-[11px] text-[#374151]">{s.addedDateAutoNote}</div>
                </div>
              )}

              {/* 4. Selling Price (₹) * and Purchase Price (₹) * */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    {t.sellingPrice} *
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={form.sellingPrice}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, sellingPrice: e.target.value }));
                      if (fieldErrors.sellingPrice) setFieldErrors((fe) => ({ ...fe, sellingPrice: false }));
                    }}
                    placeholder="0.00"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono rounded-lg border focus:outline-none ${
                      fieldErrors.sellingPrice
                        ? 'bg-red-50 border-[#DC2626] text-[#111827] focus:border-[#DC2626]'
                        : scannedNewBarcode
                        ? 'bg-[#F0FDFA]/50 border-[#0F766E]/60 text-[#111827] focus:bg-white focus:border-[#0F766E]'
                        : 'bg-[#F4F6F8] dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:bg-white focus:border-[#0F766E]'
                    }`}
                  />
                  {fieldErrors.sellingPrice && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">Required</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    {t.purchasePrice} *
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={form.purchasePrice}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, purchasePrice: e.target.value }));
                      if (fieldErrors.purchasePrice) setFieldErrors((fe) => ({ ...fe, purchasePrice: false }));
                    }}
                    placeholder="0.00"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono rounded-lg border focus:outline-none ${
                      fieldErrors.purchasePrice
                        ? 'bg-red-50 border-[#DC2626] text-[#111827] focus:border-[#DC2626]'
                        : scannedNewBarcode
                        ? 'bg-[#F0FDFA]/50 border-[#0F766E]/60 text-[#111827] focus:bg-white focus:border-[#0F766E]'
                        : 'bg-[#F4F6F8] dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:bg-white focus:border-[#0F766E]'
                    }`}
                  />
                  {fieldErrors.purchasePrice && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">Required</p>
                  )}
                </div>
              </div>

              {/* 5. Available Qty * and Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    {t.availableQty} *
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={form.quantity}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, quantity: e.target.value }));
                      if (fieldErrors.quantity) setFieldErrors((fe) => ({ ...fe, quantity: false }));
                    }}
                    placeholder="0"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono rounded-lg border focus:outline-none ${
                      fieldErrors.quantity
                        ? 'bg-red-50 border-[#DC2626] text-[#111827] focus:border-[#DC2626]'
                        : scannedNewBarcode
                        ? 'bg-[#F0FDFA]/50 border-[#0F766E]/60 text-[#111827] focus:bg-white focus:border-[#0F766E]'
                        : 'bg-[#F4F6F8] dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:bg-white focus:border-[#0F766E]'
                    }`}
                  />
                  {fieldErrors.quantity && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">Required</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    {t.unit}
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="kg / pcs / L"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-base bg-[#F4F6F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                  />
                </div>
              </div>

              {/* 6. Mfg Date & Expiry Date — always visible & highlighted after a barcode scan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    {s.mfgDateOptional}
                  </label>
                  <input
                    type="date"
                    value={form.mfgDate}
                    onChange={(e) => setForm((f) => ({ ...f, mfgDate: e.target.value }))}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono bg-[#F4F6F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    {t.expiryOptional}
                  </label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono rounded-lg border focus:outline-none ${
                      scannedNewBarcode
                        ? 'bg-[#F0FDFA]/50 border-[#0F766E]/60 text-[#111827] focus:bg-white focus:border-[#0F766E]'
                        : 'bg-[#F4F6F8] dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:bg-white focus:border-[#0F766E]'
                    }`}
                  />
                </div>
              </div>

              {/* One-tap Quick Add & Save to Store button after scanning a new barcode */}
              {scannedNewBarcode && !existingMatch && !editingProduct && (
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full min-h-[48px] px-4 py-3 inline-flex items-center justify-center gap-2 text-base font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {saving ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                  <span>{saving ? s.quickSavingBtn : s.quickAddSaveBtn}</span>
                </button>
              )}

              {/* Fallback: Enter Barcode Manually tucked cleanly below main entry fields */}
              <div className="p-3 rounded-xl bg-[#F4F6F8] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="block text-xs font-semibold text-[#4B5563] dark:text-slate-300">
                  {s.enterBarcodeManually}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.barcode}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((f) => ({ ...f, barcode: val }));
                      if (val.trim() !== lastQueriedBarcodeRef.current) {
                        setLookupState('idle');
                        setScannedNewBarcode(false);
                      }
                      setScanMessage(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleManualFetchDetails();
                      }
                    }}
                    placeholder="8901234567890"
                    className="w-full sm:flex-1 min-h-[44px] px-3.5 py-2 text-base font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0F766E]"
                  />
                  <button
                    type="button"
                    disabled={lookupState === 'loading' || checkingStore}
                    onClick={handleManualFetchDetails}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#0F766E] bg-white hover:bg-[#F0FDFA] border border-[#0F766E]/50 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {(lookupState === 'loading' || checkingStore) && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{s.fetchDetailsBtn}</span>
                  </button>
                </div>
                {checkingStore && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {s.checkingStore}
                  </p>
                )}
                {!checkingStore && lookupState === 'loading' && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {s.lookingUp}
                  </p>
                )}
                {lookupState === 'found' && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {s.foundWithName(foundName || form.name || form.barcode)}
                  </p>
                )}
                {lookupState === 'not_found' && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#4B5563]">
                    <AlertCircle className="w-4 h-4 shrink-0 text-[#6B7280]" />
                    {s.notFoundOnline}
                  </p>
                )}
                {lookupState === 'network_error' && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {s.networkError}
                  </p>
                )}
                {scanMessage && (
                  <p className="text-xs text-[#4B5563]">{scanMessage}</p>
                )}
              </div>

              {/* Collapsible More Details (Optional) */}
              <div className="pt-1">
                {(() => {
                  const filledCount = [
                    form.category,
                    form.sku,
                    form.supplierName,
                    form.imageUrl,
                    form.gstRate > 0 ? 'gst' : '',
                  ].filter(Boolean).length;
                  return (
                    <button
                      type="button"
                      aria-expanded={moreDetailsOpen}
                      onClick={() => setMoreDetailsOpen((v) => !v)}
                      className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between gap-2 text-sm font-semibold text-[#111827] dark:text-slate-100 bg-[#F4F6F8] hover:bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="truncate">{s.moreDetailsOptional}</span>
                        {filledCount > 0 && (
                          <span className="text-[11px] font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 rounded-md whitespace-nowrap">
                            {filledCount} filled
                          </span>
                        )}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-500 transition-transform duration-200 shrink-0 ${
                          moreDetailsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  );
                })()}

                {moreDetailsOpen && (
                  <div className="mt-4 space-y-4">
                    {scanMeta && (
                      <div className="p-3 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] text-xs space-y-1">
                        <div className="font-semibold text-[#0F766E]">
                          Detected from {scanMeta.source}
                        </div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[#374151]">
                          {scanMeta.brand && (
                            <div>
                              <span className="text-[#6B7280]">Brand:</span> {scanMeta.brand}
                            </div>
                          )}
                          {scanMeta.netWeight && (
                            <div>
                              <span className="text-[#6B7280]">Pack:</span> {scanMeta.netWeight}
                            </div>
                          )}
                          {scanMeta.categoryHint && (
                            <div>
                              <span className="text-[#6B7280]">Type:</span> {scanMeta.categoryHint}
                            </div>
                          )}
                          {scanMeta.batchNumber && (
                            <div>
                              <span className="text-[#6B7280]">Batch:</span>{' '}
                              <span className="font-mono">{scanMeta.batchNumber}</span>
                            </div>
                          )}
                          {scanMeta.bestBeforeMonths && (
                            <div>
                              <span className="text-[#6B7280]">Shelf life:</span>{' '}
                              {scanMeta.bestBeforeMonths} months
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {t.category}
                        </label>
                        <select
                          value={form.category}
                          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                          className="w-full min-h-[44px] px-3.5 py-2.5 text-base bg-[#F4F6F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                        >
                          {categoryNames.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {t.sku}
                        </label>
                        <input
                          type="text"
                          value={form.sku}
                          onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                          placeholder="Auto"
                          className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono bg-[#F4F6F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {t.gstRate}
                        </label>
                        <select
                          value={form.gstRate}
                          onChange={(e) => setForm((f) => ({ ...f, gstRate: Number(e.target.value) as 0 | 5 | 12 | 18 }))}
                          className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono bg-[#F4F6F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                        >
                          <option value={0}>0%</option>
                          <option value={5}>5%</option>
                          <option value={12}>12%</option>
                          <option value={18}>18%</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {t.minStockLevel}
                        </label>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          required
                          value={form.minStockLevel}
                          onChange={(e) => setForm((f) => ({ ...f, minStockLevel: e.target.value }))}
                          className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono bg-[#F4F6F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {t.supplierOptional}
                        </label>
                        <input
                          type="text"
                          list="supplier-options"
                          value={form.supplierName}
                          onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))}
                          placeholder="Brand / Supplier"
                          className="w-full min-h-[44px] px-3.5 py-2.5 text-base bg-[#F4F6F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                        />
                        <datalist id="supplier-options">
                          {suppliers.map((sup) => (
                            <option key={sup.id} value={sup.name} />
                          ))}
                        </datalist>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {imgLabels.pasteUrl}
                        </label>
                        <div className="flex items-center gap-2">
                          {form.imageUrl && (
                            <ProductThumb name={form.name || 'P'} src={form.imageUrl} size="md" />
                          )}
                          <input
                            type="url"
                            value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
                            onChange={(e) => {
                              setForm((f) => ({ ...f, imageUrl: e.target.value }));
                              if (fieldErrors.imageUrl) setFieldErrors((fe) => ({ ...fe, imageUrl: false }));
                            }}
                            placeholder={form.imageUrl.startsWith('data:') ? 'Captured photo saved' : 'https://...'}
                            className={`flex-1 min-w-0 min-h-[44px] px-3.5 py-2.5 text-base rounded-lg border focus:outline-none ${
                              fieldErrors.imageUrl
                                ? 'bg-red-50 border-[#DC2626] text-[#111827] focus:border-[#DC2626]'
                                : 'bg-[#F4F6F8] dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:bg-white focus:border-[#0F766E]'
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {formError && (
              <div className="shrink-0 mx-4 mb-2 p-3 text-sm font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg">
                {formError}
              </div>
            )}

            {/* Pinned Footer */}
            <div className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  resetLabelScanState();
                  setModalOpen(false);
                }}
                className="min-h-[44px] flex-1 px-4 py-2.5 text-base font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] flex-1 px-5 py-2.5 text-base font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {saving ? t.loading : t.save}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Tappable Product Image Lightbox (View / Replace / Remove) */}
      {imagePreviewOpen &&
        sanitizeImageUrl(form.imageUrl) &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-black/70 ds-modal-backdrop flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setImagePreviewOpen(false);
            }}
          >
            <div className="ds-modal-panel bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl flex flex-col">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#111827] truncate">
                  {form.name || 'Product Photo'}
                </h3>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setImagePreviewOpen(false)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="bg-white p-4 flex items-center justify-center min-h-[220px] max-h-[60dvh]">
                <img
                  src={sanitizeImageUrl(form.imageUrl)}
                  alt={form.name || 'Product preview'}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setImagePreviewOpen(false);
                    setForm((f) => ({ ...f, imageUrl: '' }));
                    onNotify('Image could not be loaded.');
                  }}
                  className="max-w-full max-h-[52dvh] object-contain rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div className="px-4 py-3 border-t border-slate-200 bg-[#F9FAFB] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setImagePreviewOpen(false);
                    replacePhotoInputRef.current?.click();
                  }}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Replace Photo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm((f) => ({ ...f, imageUrl: '' }));
                    setImagePreviewOpen(false);
                  }}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#DC2626] bg-white border border-[#FCA5A5] hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Quick Update Qty Modal */}
      {qtyEditProduct &&
        createPortal(
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-black/45 ds-modal-backdrop flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setQtyEditProduct(null);
            }}
          >
            <form
              onSubmit={handleSetQty}
              className="ds-modal-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xs w-full p-5 space-y-4 shadow-xl"
            >
              <div className="flex items-center gap-3">
                <ProductThumb name={qtyEditProduct.name} src={qtyEditProduct.imageUrl} size="md" fit="contain" />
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
                className="w-full min-h-[44px] px-3 py-2 text-base font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQtyEditProduct(null)}
                  className="min-h-[44px] px-4 py-2 text-sm font-semibold bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>,
          document.body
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

      <BarcodeScannerModal
        open={scannerOpen}
        language={language}
        mode="single"
        initialCameraResult={cameraResult}
        onClose={closeCameraScanner}
        onScanSingle={(raw, meta) => {
          void runBarcodeLookup(raw, {
            force: true,
            focusNameOnMiss: true,
            isScan: true,
            imageDataUrl: meta?.imageDataUrl,
          });
        }}
        onFallbackPhoto={(file, imageDataUrl) => {
          void processLabelFile(file, imageDataUrl);
        }}
      />
    </div>
  );
};
