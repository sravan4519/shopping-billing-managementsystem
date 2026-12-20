import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeImageUrl } from './imageUtils';
import {
  AlertType,
  AppLanguage,
  NotificationDoc,
  PurchaseDoc,
  SaleDoc,
  SaleItemDoc,
  ShopDoc,
  ShopProductDoc,
  ShopTypeId,
  StockMovementType,
  SupplierDoc,
  ThemeMode,
  UserProfileDoc,
} from '../types/shop';
import { getShopTypeDef } from '../data/shopTypes';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function clampNum(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Number(value.toFixed(2))));
}

export function getExpiryStatus(expiryDate: string): 'none' | 'expired' | 'expiring_soon' | 'safe' {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return 'none';
  const [y, m, d] = expiryDate.split('-').map(Number);
  const exp = new Date(y, m - 1, d);
  if (
    Number.isNaN(exp.getTime()) ||
    exp.getFullYear() !== y ||
    exp.getMonth() !== m - 1 ||
    exp.getDate() !== d
  ) {
    return 'none';
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  exp.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'expired';
  if (diffDays <= 30) return 'expiring_soon';
  return 'safe';
}

export async function ensureUserAndShop(
  uid: string,
  displayName: string,
  email: string,
  preferredLanguage: AppLanguage,
  theme: ThemeMode
): Promise<{ profile: UserProfileDoc | null; shop: ShopDoc | null }> {
  const userRef = doc(db, 'users', uid);
  const shopRef = doc(db, 'shops', uid);
  try {
    const [userSnap, shopSnap] = await Promise.all([getDoc(userRef), getDoc(shopRef)]);
    if (userSnap.exists() && shopSnap.exists()) {
      return {
        profile: userSnap.data() as UserProfileDoc,
        shop: shopSnap.data() as ShopDoc,
      };
    }
    return {
      profile: userSnap.exists() ? (userSnap.data() as UserProfileDoc) : null,
      shop: shopSnap.exists() ? (shopSnap.data() as ShopDoc) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function completeShopOnboarding(params: {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  language: AppLanguage;
  theme: ThemeMode;
  shopType: ShopTypeId;
  shopName: string;
}): Promise<void> {
  const { uid, language, theme, shopType } = params;
  const shopDef = getShopTypeDef(shopType);
  const safeName = clampStr(params.displayName, 120) || 'Shop Owner';
  const safeShopName = clampStr(params.shopName, 140) || shopDef.label[language];
  const safeEmail = clampStr(params.email, 180);
  const safePhone = clampStr(params.phone, 32);

  try {
    const userRef = doc(db, 'users', uid);
    const contactRef = doc(db, 'users', uid, 'private', 'contact');
    const shopRef = doc(db, 'shops', uid);

    const [userSnap, contactSnap, shopSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(contactRef),
      getDoc(shopRef),
    ]);

    // Step 1: Ensure user profile, private contact, and parent shop doc exist FIRST
    // so Firestore security rules' isExistingShopOwner(shopId) (exists + get) succeeds
    // when creating subcollection documents like categories.
    const setupBatch = writeBatch(db);
    const now = serverTimestamp();
    let hasSetupWrites = false;

    if (!userSnap.exists()) {
      setupBatch.set(userRef, {
        ownerId: uid,
        displayName: safeName,
        preferredLanguage: language,
        theme,
        shopId: uid,
        onboardingComplete: true,
        createdAt: now,
        updatedAt: now,
      });
      hasSetupWrites = true;
    } else if (!userSnap.data()?.onboardingComplete) {
      setupBatch.update(userRef, {
        displayName: safeName,
        preferredLanguage: language,
        theme,
        onboardingComplete: true,
        updatedAt: now,
      });
      hasSetupWrites = true;
    }

    if (!contactSnap.exists()) {
      setupBatch.set(contactRef, {
        ownerId: uid,
        email: safeEmail,
        phone: safePhone,
        updatedAt: now,
      });
      hasSetupWrites = true;
    } else {
      setupBatch.update(contactRef, {
        email: safeEmail,
        phone: safePhone,
        updatedAt: now,
      });
      hasSetupWrites = true;
    }

    if (!shopSnap.exists()) {
      setupBatch.set(shopRef, {
        ownerId: uid,
        name: safeShopName,
        shopType,
        language,
        address: '',
        phone: safePhone,
        gstNumber: '',
        defaultLowStockThreshold: shopDef.defaultThreshold,
        currency: 'INR',
        createdAt: now,
        updatedAt: now,
      });
      hasSetupWrites = true;
    }

    if (hasSetupWrites) {
      await setupBatch.commit();
    }

    // Step 2: Seed tailored categories ONLY (zero fake products!) after parent shop exists.
    const existingCatsSnap = await getDocs(
      query(collection(db, 'shops', uid, 'categories'), where('ownerId', '==', uid), limit(100))
    );
    const existingCatIds = new Set(existingCatsSnap.docs.map((d) => d.id));
    const existingCatNames = new Set(
      existingCatsSnap.docs.map((d) => String(d.data()?.name ?? '').toLowerCase())
    );

    const catBatch = writeBatch(db);
    let hasCatWrites = false;
    const catNow = serverTimestamp();

    shopDef.categories.forEach((catName, idx) => {
      const cleanName = clampStr(catName, 80);
      const catId = `cat_${shopType}_${idx + 1}`;
      if (cleanName && !existingCatIds.has(catId) && !existingCatNames.has(cleanName.toLowerCase())) {
        catBatch.set(doc(db, 'shops', uid, 'categories', catId), {
          ownerId: uid,
          shopId: uid,
          name: cleanName,
          createdAt: catNow,
        });
        hasCatWrites = true;
      }
    });

    if (hasCatWrites) {
      await catBatch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${uid}`);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: { preferredLanguage?: AppLanguage; theme?: ThemeMode; displayName?: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...(updates.preferredLanguage ? { preferredLanguage: updates.preferredLanguage } : {}),
      ...(updates.theme ? { theme: updates.theme } : {}),
      ...(updates.displayName ? { displayName: clampStr(updates.displayName, 120) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateShopProfile(
  shopId: string,
  updates: Partial<
    Pick<
      ShopDoc,
      'name' | 'shopType' | 'language' | 'address' | 'phone' | 'gstNumber' | 'defaultLowStockThreshold'
    >
  >
): Promise<void> {
  const path = `shops/${shopId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = clampStr(updates.name, 140) || 'My Shop';
    if (updates.shopType !== undefined) payload.shopType = updates.shopType;
    if (updates.language !== undefined) payload.language = updates.language;
    if (updates.address !== undefined) payload.address = clampStr(updates.address, 300);
    if (updates.phone !== undefined) payload.phone = clampStr(updates.phone, 32);
    if (updates.gstNumber !== undefined) payload.gstNumber = clampStr(updates.gstNumber, 32);
    if (updates.defaultLowStockThreshold !== undefined) {
      payload.defaultLowStockThreshold = clampNum(updates.defaultLowStockThreshold, 0, 100000);
    }
    await updateDoc(doc(db, 'shops', shopId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function syncProductAlertsInBatch(
  batch: ReturnType<typeof writeBatch>,
  shopId: string,
  productId: string,
  productName: string,
  quantity: number,
  minStockLevel: number,
  expiryDate: string,
  existingNotifications: NotificationDoc[]
): Promise<void> {
  const desiredTypes = new Set<AlertType>();
  if (quantity <= 0) {
    desiredTypes.add('out_of_stock');
  } else if (quantity <= minStockLevel) {
    desiredTypes.add('low_stock');
  }
  const expStatus = getExpiryStatus(expiryDate);
  if (expStatus === 'expired') desiredTypes.add('expired');
  if (expStatus === 'expiring_soon') desiredTypes.add('expiring_soon');

  const allTypes: AlertType[] = ['out_of_stock', 'low_stock', 'expired', 'expiring_soon'];
  const now = serverTimestamp();

  for (const type of allTypes) {
    const notifId = `notif_${productId}_${type}`;
    const ref = doc(db, 'shops', shopId, 'notifications', notifId);
    const existing = existingNotifications.find((n) => n.id === notifId);

    if (desiredTypes.has(type)) {
      if (existing) {
        const changedQty = existing.quantity !== quantity || existing.expiryDate !== expiryDate;
        batch.update(ref, {
          productName: clampStr(productName, 140),
          type,
          quantity: clampNum(quantity, 0, 10000000),
          minStockLevel: clampNum(minStockLevel, 0, 1000000),
          expiryDate: clampStr(expiryDate, 20),
          isRead: changedQty ? false : existing.isRead,
          updatedAt: now,
        });
      } else {
        batch.set(ref, {
          ownerId: shopId,
          shopId,
          productId,
          productName: clampStr(productName, 140),
          type,
          quantity: clampNum(quantity, 0, 10000000),
          minStockLevel: clampNum(minStockLevel, 0, 1000000),
          expiryDate: clampStr(expiryDate, 20),
          isRead: false,
          createdAt: now,
          updatedAt: now,
        });
      }
    } else if (existing) {
      batch.delete(ref);
    }
  }
}

export async function createProductRecord(
  shopId: string,
  input: Omit<ShopProductDoc, 'id' | 'ownerId' | 'shopId' | 'createdAt' | 'updatedAt'>,
  existingNotifications: NotificationDoc[],
  movementType: StockMovementType = 'initial'
): Promise<string> {
  const productId = makeSafeId('prod');
  const movementId = makeSafeId('mov');
  const now = serverTimestamp();
  const safeName = clampStr(input.name, 140);
  const safeQty = clampNum(input.quantity, 0, 10000000);
  const safeMin = clampNum(input.minStockLevel, 0, 1000000);
  const safeExpiry = clampStr(input.expiryDate, 20);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shopId, 'products', productId), {
      ownerId: shopId,
      shopId,
      sku: clampStr(input.sku, 40) || productId.slice(-6).toUpperCase(),
      name: safeName,
      category: clampStr(input.category, 80) || 'General',
      unit: clampStr(input.unit, 32) || 'pcs',
      barcode: clampStr(input.barcode, 64),
      imageUrl: sanitizeImageUrl(input.imageUrl),
      purchasePrice: clampNum(input.purchasePrice, 0, 10000000),
      sellingPrice: clampNum(input.sellingPrice, 0, 10000000),
      gstRate: ([0, 5, 12, 18].includes(input.gstRate) ? input.gstRate : 0) as 0 | 5 | 12 | 18,
      quantity: safeQty,
      minStockLevel: safeMin,
      supplierName: clampStr(input.supplierName, 120),
      expiryDate: safeExpiry,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'shops', shopId, 'stockMovements', movementId), {
      ownerId: shopId,
      shopId,
      productId,
      productName: safeName,
      type: movementType,
      quantityChange: safeQty,
      previousQty: 0,
      newQty: safeQty,
      note: movementType === 'import' ? 'Imported from CSV' : 'Initial stock added',
      createdAt: now,
    });

    await syncProductAlertsInBatch(
      batch,
      shopId,
      productId,
      safeName,
      safeQty,
      safeMin,
      safeExpiry,
      existingNotifications
    );

    await batch.commit();
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shops/${shopId}/products/${productId}`);
  }
}

export async function updateProductRecord(
  shopId: string,
  product: ShopProductDoc,
  updates: Omit<ShopProductDoc, 'id' | 'ownerId' | 'shopId' | 'createdAt' | 'updatedAt'>,
  existingNotifications: NotificationDoc[]
): Promise<void> {
  const now = serverTimestamp();
  const safeName = clampStr(updates.name, 140);
  const safeQty = clampNum(updates.quantity, 0, 10000000);
  const safeMin = clampNum(updates.minStockLevel, 0, 1000000);
  const safeExpiry = clampStr(updates.expiryDate, 20);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'shops', shopId, 'products', product.id), {
      sku: clampStr(updates.sku, 40),
      name: safeName,
      category: clampStr(updates.category, 80) || 'General',
      unit: clampStr(updates.unit, 32) || 'pcs',
      barcode: clampStr(updates.barcode, 64),
      imageUrl: sanitizeImageUrl(updates.imageUrl),
      purchasePrice: clampNum(updates.purchasePrice, 0, 10000000),
      sellingPrice: clampNum(updates.sellingPrice, 0, 10000000),
      gstRate: ([0, 5, 12, 18].includes(updates.gstRate) ? updates.gstRate : 0) as 0 | 5 | 12 | 18,
      quantity: safeQty,
      minStockLevel: safeMin,
      supplierName: clampStr(updates.supplierName, 120),
      expiryDate: safeExpiry,
      updatedAt: now,
    });

    if (safeQty !== product.quantity) {
      const movId = makeSafeId('mov');
      batch.set(doc(db, 'shops', shopId, 'stockMovements', movId), {
        ownerId: shopId,
        shopId,
        productId: product.id,
        productName: safeName,
        type: 'adjustment',
        quantityChange: Number((safeQty - product.quantity).toFixed(2)),
        previousQty: product.quantity,
        newQty: safeQty,
        note: 'Manual quantity edit',
        createdAt: now,
      });
    }

    await syncProductAlertsInBatch(
      batch,
      shopId,
      product.id,
      safeName,
      safeQty,
      safeMin,
      safeExpiry,
      existingNotifications
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/products/${product.id}`);
  }
}

export async function adjustProductStock(
  shopId: string,
  product: ShopProductDoc,
  deltaOrNewQty: number,
  mode: 'delta' | 'set',
  note: string,
  existingNotifications: NotificationDoc[]
): Promise<void> {
  const nextQty = clampNum(
    mode === 'delta' ? product.quantity + deltaOrNewQty : deltaOrNewQty,
    0,
    10000000
  );
  const diff = Number((nextQty - product.quantity).toFixed(2));
  if (diff === 0) return;

  const movementType: StockMovementType =
    mode === 'set' ? 'adjustment' : diff > 0 ? 'increase' : 'decrease';
  const now = serverTimestamp();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'shops', shopId, 'products', product.id), {
      quantity: nextQty,
      updatedAt: now,
    });

    const movId = makeSafeId('mov');
    batch.set(doc(db, 'shops', shopId, 'stockMovements', movId), {
      ownerId: shopId,
      shopId,
      productId: product.id,
      productName: product.name,
      type: movementType,
      quantityChange: diff,
      previousQty: product.quantity,
      newQty: nextQty,
      note: clampStr(note, 250) || (diff > 0 ? 'Stock increased' : 'Stock decreased'),
      createdAt: now,
    });

    await syncProductAlertsInBatch(
      batch,
      shopId,
      product.id,
      product.name,
      nextQty,
      product.minStockLevel,
      product.expiryDate,
      existingNotifications
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/products/${product.id}`);
  }
}

export async function deleteProductRecord(
  shopId: string,
  productId: string,
  existingNotifications: NotificationDoc[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'shops', shopId, 'products', productId));
    for (const notif of existingNotifications) {
      if (notif.productId === productId) {
        batch.delete(doc(db, 'shops', shopId, 'notifications', notif.id));
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/products/${productId}`);
  }
}

export async function recordSaleAtomic(params: {
  shopId: string;
  invoiceNo: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: 'Cash' | 'UPI' | 'Card';
  discountPercent: number;
  items: { product: ShopProductDoc; quantity: number }[];
  existingNotifications: NotificationDoc[];
}): Promise<SaleDoc> {
  const {
    shopId,
    invoiceNo,
    customerName,
    customerPhone,
    paymentMethod,
    discountPercent,
    items,
    existingNotifications,
  } = params;

  const saleId = makeSafeId('sale');
  const now = serverTimestamp();

  if (items.length === 0) {
    throw new Error('Cannot record a sale with zero items.');
  }

  // Merge duplicate product rows defensively so stock updates never overwrite each other
  const mergedMap = new Map<string, { product: ShopProductDoc; quantity: number }>();
  for (const entry of items) {
    const safeQty = clampNum(entry.quantity, 0, 1000000);
    if (safeQty <= 0) continue;
    const existing = mergedMap.get(entry.product.id);
    if (existing) {
      existing.quantity = clampNum(existing.quantity + safeQty, 0, 1000000);
    } else {
      mergedMap.set(entry.product.id, { product: entry.product, quantity: safeQty });
    }
  }
  const mergedItems = Array.from(mergedMap.values());
  if (mergedItems.length === 0) {
    throw new Error('Cannot record a sale with zero quantity.');
  }

  let subtotal = 0;
  let itemCount = 0;
  const computedLines = mergedItems.map(({ product, quantity }) => {
    if (quantity > product.quantity) {
      throw new Error(`Insufficient stock for ${product.name} (available: ${product.quantity}).`);
    }
    const lineSub = Number((product.sellingPrice * quantity).toFixed(2));
    subtotal = Number((subtotal + lineSub).toFixed(2));
    itemCount = Number((itemCount + quantity).toFixed(2));
    return { product, quantity, lineSub };
  });

  if (itemCount < 1) {
    throw new Error('Total sale item quantity must be at least 1.');
  }

  const safeDiscPct = clampNum(discountPercent, 0, 100);
  const discountAmount = Number(((subtotal * safeDiscPct) / 100).toFixed(2));
  const factor = subtotal > 0 ? (subtotal - discountAmount) / subtotal : 1;

  let totalGst = 0;
  const finalLines: Array<{
    product: ShopProductDoc;
    quantity: number;
    lineSubtotal: number;
    lineGst: number;
    lineTotal: number;
  }> = [];

  for (const row of computedLines) {
    const discountedBase = row.lineSub * factor;
    const lineGst = Number(((discountedBase * row.product.gstRate) / 100).toFixed(2));
    const lineTotal = Number((discountedBase + lineGst).toFixed(2));
    totalGst = Number((totalGst + lineGst).toFixed(2));
    finalLines.push({
      product: row.product,
      quantity: row.quantity,
      lineSubtotal: row.lineSub,
      lineGst,
      lineTotal,
    });
  }

  const grandTotal = Number((subtotal - discountAmount + totalGst).toFixed(2));

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'shops', shopId, 'sales', saleId), {
      ownerId: shopId,
      shopId,
      invoiceNo: clampStr(invoiceNo, 40),
      customerName: clampStr(customerName, 120) || 'Walk-in Customer',
      customerPhone: clampStr(customerPhone, 32),
      paymentMethod,
      subtotal,
      discountPercent: safeDiscPct,
      discountAmount,
      totalGst,
      grandTotal,
      itemCount,
      createdAt: now,
    });

    for (const line of finalLines) {
      const itemId = makeSafeId('si');
      batch.set(doc(db, 'shops', shopId, 'sales', saleId, 'items', itemId), {
        ownerId: shopId,
        shopId,
        saleId,
        productId: line.product.id,
        productName: clampStr(line.product.name, 140),
        unit: clampStr(line.product.unit, 32),
        quantity: line.quantity,
        unitPrice: line.product.sellingPrice,
        gstRate: line.product.gstRate,
        lineSubtotal: line.lineSubtotal,
        lineGst: line.lineGst,
        lineTotal: line.lineTotal,
        createdAt: now,
      });

      const nextQty = clampNum(line.product.quantity - line.quantity, 0, 10000000);
      batch.update(doc(db, 'shops', shopId, 'products', line.product.id), {
        quantity: nextQty,
        updatedAt: now,
      });

      const movId = makeSafeId('mov');
      batch.set(doc(db, 'shops', shopId, 'stockMovements', movId), {
        ownerId: shopId,
        shopId,
        productId: line.product.id,
        productName: clampStr(line.product.name, 140),
        type: 'sale',
        quantityChange: Number((-line.quantity).toFixed(2)),
        previousQty: line.product.quantity,
        newQty: nextQty,
        note: `Sale ${invoiceNo}`,
        createdAt: now,
      });

      await syncProductAlertsInBatch(
        batch,
        shopId,
        line.product.id,
        line.product.name,
        nextQty,
        line.product.minStockLevel,
        line.product.expiryDate,
        existingNotifications
      );
    }

    await batch.commit();

    return {
      id: saleId,
      ownerId: shopId,
      shopId,
      invoiceNo,
      customerName: clampStr(customerName, 120) || 'Walk-in Customer',
      customerPhone: clampStr(customerPhone, 32),
      paymentMethod,
      subtotal,
      discountPercent: safeDiscPct,
      discountAmount,
      totalGst,
      grandTotal,
      itemCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/sales/${saleId}`);
  }
}

export async function recordPurchaseAtomic(params: {
  shopId: string;
  product: ShopProductDoc;
  supplierName: string;
  quantity: number;
  unitCost: number;
  expiryDate: string;
  notes: string;
  existingNotifications: NotificationDoc[];
}): Promise<PurchaseDoc> {
  const { shopId, product, supplierName, quantity, unitCost, expiryDate, notes, existingNotifications } = params;
  const purchaseId = makeSafeId('pur');
  const referenceNo = `PO-${Date.now().toString().slice(-6)}`;
  const safeQty = clampNum(quantity, 0.01, 1000000);
  const safeCost = clampNum(unitCost, 0, 10000000);
  const totalCost = Number((safeQty * safeCost).toFixed(2));
  const safeExpiry = clampStr(expiryDate, 20) || product.expiryDate;
  const nextQty = clampNum(product.quantity + safeQty, 0, 10000000);
  const now = serverTimestamp();

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shopId, 'purchases', purchaseId), {
      ownerId: shopId,
      shopId,
      referenceNo,
      productId: product.id,
      productName: clampStr(product.name, 140),
      supplierName: clampStr(supplierName, 120),
      quantity: safeQty,
      unitCost: safeCost,
      totalCost,
      expiryDate: safeExpiry,
      notes: clampStr(notes, 300),
      createdAt: now,
    });

    batch.update(doc(db, 'shops', shopId, 'products', product.id), {
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      barcode: product.barcode,
      imageUrl: sanitizeImageUrl(product.imageUrl),
      purchasePrice: safeCost > 0 ? safeCost : product.purchasePrice,
      sellingPrice: product.sellingPrice,
      gstRate: product.gstRate,
      quantity: nextQty,
      minStockLevel: product.minStockLevel,
      supplierName: clampStr(supplierName, 120) || product.supplierName,
      expiryDate: safeExpiry,
      updatedAt: now,
    });

    const movId = makeSafeId('mov');
    batch.set(doc(db, 'shops', shopId, 'stockMovements', movId), {
      ownerId: shopId,
      shopId,
      productId: product.id,
      productName: clampStr(product.name, 140),
      type: 'purchase',
      quantityChange: safeQty,
      previousQty: product.quantity,
      newQty: nextQty,
      note: `Purchase ${referenceNo}${supplierName ? ` from ${supplierName}` : ''}`,
      createdAt: now,
    });

    await syncProductAlertsInBatch(
      batch,
      shopId,
      product.id,
      product.name,
      nextQty,
      product.minStockLevel,
      safeExpiry,
      existingNotifications
    );

    await batch.commit();

    return {
      id: purchaseId,
      ownerId: shopId,
      shopId,
      referenceNo,
      productId: product.id,
      productName: product.name,
      supplierName: clampStr(supplierName, 120),
      quantity: safeQty,
      unitCost: safeCost,
      totalCost,
      expiryDate: safeExpiry,
      notes: clampStr(notes, 300),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/purchases/${purchaseId}`);
  }
}

export async function markNotificationRead(shopId: string, notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'shops', shopId, 'notifications', notificationId), {
      isRead: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(shopId: string, notifications: NotificationDoc[]): Promise<void> {
  const unread = notifications.filter((n) => !n.isRead);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const n of unread) {
      batch.update(doc(db, 'shops', shopId, 'notifications', n.id), {
        isRead: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/notifications`);
  }
}

export async function addCategoryRecord(shopId: string, name: string): Promise<void> {
  const id = makeSafeId('cat');
  try {
    await setDoc(doc(db, 'shops', shopId, 'categories', id), {
      ownerId: shopId,
      shopId,
      name: clampStr(name, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shops/${shopId}/categories/${id}`);
  }
}

export async function deleteCategoryRecord(shopId: string, categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/categories/${categoryId}`);
  }
}

export async function saveSupplierRecord(
  shopId: string,
  input: Omit<SupplierDoc, 'id' | 'ownerId' | 'shopId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const id = existingId || makeSafeId('sup');
  const now = serverTimestamp();
  try {
    if (existingId) {
      await updateDoc(doc(db, 'shops', shopId, 'suppliers', id), {
        name: clampStr(input.name, 120),
        phone: clampStr(input.phone, 32),
        email: clampStr(input.email, 160),
        address: clampStr(input.address, 250),
        notes: clampStr(input.notes, 400),
        updatedAt: now,
      });
    } else {
      await setDoc(doc(db, 'shops', shopId, 'suppliers', id), {
        ownerId: shopId,
        shopId,
        name: clampStr(input.name, 120),
        phone: clampStr(input.phone, 32),
        email: clampStr(input.email, 160),
        address: clampStr(input.address, 250),
        notes: clampStr(input.notes, 400),
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/suppliers/${id}`);
  }
}

export async function deleteSupplierRecord(shopId: string, supplierId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'suppliers', supplierId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/suppliers/${supplierId}`);
  }
}

export async function fetchSaleItems(shopId: string, saleId: string): Promise<SaleItemDoc[]> {
  const path = `shops/${shopId}/sales/${saleId}/items`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', shopId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SaleItemDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSaleItemsForReport(
  shopId: string,
  sales: SaleDoc[]
): Promise<{ name: string; quantity: number; revenue: number }[]> {
  const agg = new Map<string, { name: string; quantity: number; revenue: number }>();
  const slice = sales.slice(0, 40);
  const results = await Promise.allSettled(slice.map((sale) => fetchSaleItems(shopId, sale.id)));
  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value) {
      const cur = agg.get(item.productName) ?? { name: item.productName, quantity: 0, revenue: 0 };
      cur.quantity = Number((cur.quantity + item.quantity).toFixed(2));
      cur.revenue = Number((cur.revenue + item.lineTotal).toFixed(2));
      agg.set(item.productName, cur);
    }
  }
  return Array.from(agg.values()).sort((a, b) => b.quantity - a.quantity);
}

export async function saveMonthlyExpense(
  shopId: string,
  month: string,
  values: { rent: number; electricity: number; staffSalary: number; transport: number }
): Promise<void> {
  const path = `shops/${shopId}/monthlyExpenses/${month}`;
  try {
    const ref = doc(db, path);
    const snap = await getDoc(ref);
    const payload = {
      rent: clampNum(values.rent, 0, 10000000),
      electricity: clampNum(values.electricity, 0, 10000000),
      staffSalary: clampNum(values.staffSalary, 0, 10000000),
      transport: clampNum(values.transport, 0, 10000000),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ownerId: shopId,
        shopId,
        month,
        ...payload,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addExtraExpense(
  shopId: string,
  month: string,
  label: string,
  amount: number
): Promise<void> {
  const id = makeSafeId('exp');
  const path = `shops/${shopId}/extraExpenses/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: shopId,
      shopId,
      month,
      label: clampStr(label, 120),
      amount: clampNum(amount, 0.01, 10000000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteExtraExpense(shopId: string, expenseId: string): Promise<void> {
  const path = `shops/${shopId}/extraExpenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addUdhaarEntry(
  shopId: string,
  input: { customerName: string; phone: string; amount: number; note: string }
): Promise<void> {
  const id = makeSafeId('udh');
  const path = `shops/${shopId}/udhaar/${id}`;
  const now = serverTimestamp();
  try {
    await setDoc(doc(db, path), {
      ownerId: shopId,
      shopId,
      customerName: clampStr(input.customerName, 120),
      phone: clampStr(input.phone, 32),
      amount: clampNum(input.amount, 0.01, 10000000),
      note: clampStr(input.note, 240),
      status: 'pending',
      paidDate: '',
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markUdhaarPaid(shopId: string, entryId: string): Promise<void> {
  const path = `shops/${shopId}/udhaar/${entryId}`;
  const paidDate = new Date().toISOString().slice(0, 10);
  try {
    await updateDoc(doc(db, path), {
      status: 'paid',
      paidDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUdhaarEntry(shopId: string, entryId: string): Promise<void> {
  const path = `shops/${shopId}/udhaar/${entryId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
