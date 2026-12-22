import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '4mb' }));

type AppLanguage = 'en' | 'te' | 'hi';

interface ProductSnapshot {
  id?: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  barcode?: string;
  quantity: number;
  minStockLevel: number;
  purchasePrice: number;
  sellingPrice: number;
  expiryDate: string;
  supplierName: string;
}

interface ShopContextPayload {
  shopName?: string;
  shopType?: string;
  totalProducts?: number;
  totalStockQty?: number;
  inventoryValue?: number;
  retailValue?: number;
  lowStockProducts?: ProductSnapshot[];
  outOfStockProducts?: ProductSnapshot[];
  expiringSoonProducts?: ProductSnapshot[];
  expiredProducts?: ProductSnapshot[];
  products?: ProductSnapshot[];
  todaySales?: number;
  weekSales?: number;
  monthSales?: number;
  totalSalesCount?: number;
  totalUnitsSold?: number;
  topSoldProducts?: { name: string; quantity: number; revenue: number }[];
  totalPurchases?: number;
}

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

const LANG_NAMES: Record<AppLanguage, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिंदी)',
};

function formatRs(num: number): string {
  const safe = Number(num);
  return `₹${(Number.isFinite(safe) ? safe : 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildRuleBasedReply(
  message: string,
  lang: AppLanguage,
  ctx: ShopContextPayload
): string {
  const q = message.toLowerCase();
  const low = ctx.lowStockProducts ?? [];
  const out = ctx.outOfStockProducts ?? [];
  const expiring = ctx.expiringSoonProducts ?? [];
  const expired = ctx.expiredProducts ?? [];
  const totalProducts = ctx.totalProducts ?? 0;
  const totalStockQty = ctx.totalStockQty ?? 0;
  const inventoryValue = ctx.inventoryValue ?? 0;
  const monthSales = ctx.monthSales ?? 0;
  const todaySales = ctx.todaySales ?? 0;
  const totalUnitsSold = ctx.totalUnitsSold ?? 0;

  if (
    q.includes('out of stock') ||
    q.includes('out-of-stock') ||
    q.includes('empty') ||
    q.includes('finished') ||
    q.includes('అయిపోయాయి') ||
    q.includes('ఖాళీ') ||
    q.includes('खत्म')
  ) {
    if (out.length === 0) {
      return lang === 'te'
        ? 'ప్రస్తుతం ఏ ఉత్పత్తి కూడా స్టాక్ అయిపోలేదు.'
        : lang === 'hi'
        ? 'अभी कोई भी सामान आउट ऑफ स्टॉक (खत्म) नहीं है।'
        : 'Good news — you currently have no out-of-stock products.';
    }
    const list = out.map((p) => `• ${p.name} (SKU: ${p.sku})`).join('\n');
    return lang === 'te'
      ? `స్టాక్ అయిపోయిన ఉత్పత్తులు (${out.length}):\n${list}\nవెంటనే వీటిని కొనుగోలు (Purchases) చేసి రీస్టాక్ చేయండి.`
      : lang === 'hi'
      ? `खत्म हो चुके सामान (${out.length}):\n${list}\nकृपया इन्हें जल्दी Purchases में जाकर फिर से मंगाएं।`
      : `Out-of-stock products (${out.length}):\n${list}\nRecommended action: Restock these items from the Purchases section.`;
  }

  if (
    q.includes('low') ||
    q.includes('reorder') ||
    q.includes('restock') ||
    q.includes('తక్కువ') ||
    q.includes('ఆర్డర్') ||
    q.includes('कम') ||
    q.includes('रीऑर्डर')
  ) {
    const combined = [...out, ...low];
    if (combined.length === 0) {
      return lang === 'te'
        ? totalProducts === 0
          ? 'మీ ఇన్వెంటరీ ఇంకా ఖాళీగా ఉంది. ముందుగా "+ Add Your First Product" తో ఉత్పత్తులను జోడించండి.'
          : 'ప్రస్తుతం తక్కువ స్టాక్‌లో ఉన్న ఉత్పత్తులు ఏవీ లేవు. అన్నీ సరిపడా ఉన్నాయి.'
        : lang === 'hi'
        ? totalProducts === 0
          ? 'आपकी इन्वेंटरी अभी खाली है। पहले "+ Add Your First Product" से सामान जोड़ें।'
          : 'अभी कोई भी सामान कम स्टॉक में नहीं है। सभी उत्पाद पर्याप्त हैं।'
        : totalProducts === 0
        ? 'Your inventory is empty right now. Add your first product to start tracking low stock.'
        : 'All your products are currently above their minimum stock level.';
    }
    const lines = combined
      .slice(0, 12)
      .map(
        (p) =>
          `• ${p.name}: ${p.quantity} ${p.unit} left (Min: ${p.minStockLevel})${
            p.supplierName ? ` · Supplier: ${p.supplierName}` : ''
          }`
      )
      .join('\n');
    return lang === 'te'
      ? `రీస్టాక్ చేయాల్సిన ఉత్పత్తులు (${combined.length}):\n${lines}`
      : lang === 'hi'
      ? `दोबारा ऑर्डर करने वाले सामान (${combined.length}):\n${lines}`
      : `Products you should reorder (${combined.length}):\n${lines}`;
  }

  if (
    q.includes('expir') ||
    q.includes('గడువు') ||
    q.includes('ఎక్స్పైర్') ||
    q.includes('एक्सपायरी') ||
    q.includes('खराब')
  ) {
    if (expired.length === 0 && expiring.length === 0) {
      return lang === 'te'
        ? 'ప్రస్తుతం గడువు ముగిసిన లేదా త్వరలో ముగిసే ఉత్పత్తులు ఏవీ లేవు.'
        : lang === 'hi'
        ? 'अभी कोई भी सामान एक्सपायर नहीं हुआ है और न ही जल्द एक्सपायर होने वाला है।'
        : 'No expired or near-expiry products found in your inventory.';
    }
    const expLines = expired.map((p) => `• [EXPIRED] ${p.name} — ${p.expiryDate} (${p.quantity} ${p.unit})`);
    const nearLines = expiring.map((p) => `• [SOON] ${p.name} — ${p.expiryDate} (${p.quantity} ${p.unit})`);
    const all = [...expLines, ...nearLines].join('\n');
    return lang === 'te'
      ? `గడువు తేదీ వివరాలు:\n${all}`
      : lang === 'hi'
      ? `एक्सपायरी की जानकारी:\n${all}`
      : `Expiry alerts:\n${all}`;
  }

  if (
    q.includes('value') ||
    q.includes('worth') ||
    q.includes('విలువ') ||
    q.includes('మొత్తం డబ్బు') ||
    q.includes('कीमत') ||
    q.includes('मूल्य')
  ) {
    return lang === 'te'
      ? `మీ ప్రస్తుత ఇన్వెంటరీ విలువ (కొనుగోలు ధర ప్రకారం): ${formatRs(inventoryValue)}.\nమొత్తం ఉత్పత్తులు: ${totalProducts}, మొత్తం స్టాక్ పరిమాణం: ${totalStockQty}.`
      : lang === 'hi'
      ? `आपकी वर्तमान इन्वेंटरी का मूल्य (खरीद कीमत पर): ${formatRs(inventoryValue)}।\nकुल उत्पाद: ${totalProducts}, कुल स्टॉक मात्रा: ${totalStockQty}।`
      : `Your current inventory value (at purchase price) is ${formatRs(inventoryValue)}.\nRetail value: ${formatRs(ctx.retailValue ?? 0)} across ${totalProducts} products (${totalStockQty} total units).`;
  }

  if (
    q.includes('sell') ||
    q.includes('sold') ||
    q.includes('sale') ||
    q.includes('అమ్మకం') ||
    q.includes('అమ్మాను') ||
    q.includes('बिक्री') ||
    q.includes('बेचा')
  ) {
    return lang === 'te'
      ? `ఈ రోజు అమ్మకాలు: ${formatRs(todaySales)}\nఈ వారం అమ్మకాలు: ${formatRs(ctx.weekSales ?? 0)}\nఈ నెల అమ్మకాలు: ${formatRs(monthSales)}\nమొత్తం అమ్మిన యూనిట్లు: ${totalUnitsSold}`
      : lang === 'hi'
      ? `आज की बिक्री: ${formatRs(todaySales)}\nइस सप्ताह की बिक्री: ${formatRs(ctx.weekSales ?? 0)}\nइस महीने की बिक्री: ${formatRs(monthSales)}\nकुल बेची गई इकाइयाँ: ${totalUnitsSold}`
      : `Sales Summary:\n• Today: ${formatRs(todaySales)}\n• This week: ${formatRs(ctx.weekSales ?? 0)}\n• This month: ${formatRs(monthSales)}\n• Total units sold: ${totalUnitsSold} across ${ctx.totalSalesCount ?? 0} bills.`;
  }

  if (
    q.includes('add') && (q.includes('product') || q.includes('item'))
  ) {
    return lang === 'te'
      ? 'కొత్త ఉత్పత్తిని జోడించడానికి ఎడమ మెనూలోని "Inventory" కి వెళ్లి "+ Add Product" నొక్కండి. ఉత్పత్తి పేరు, వర్గం, కొనుగోలు/అమ్మకపు ధర, పరిమాణం, కనీస స్టాక్ స్థాయి మరియు గడువు తేదీ (అవసరమైతే) నమోదు చేయండి.'
      : lang === 'hi'
      ? 'नया सामान जोड़ने के लिए "Inventory" मेनू में जाएं और "+ Add Product" पर क्लिक करें। वहां नाम, श्रेणी, खरीद/बिक्री कीमत, मात्रा, न्यूनतम स्टॉक और एक्सपायरी तारीख (वैकल्पिक) भरें।'
      : 'To add a new product: open the Inventory page and click "+ Add Product". Enter the product name, category, purchase price, selling price, quantity, minimum stock level, and optional barcode/supplier/expiry date. I never modify your stock without your confirmation.';
  }

  return lang === 'te'
    ? `మీ ${ctx.shopName || 'షాప్'} సారాంశం:\n• మొత్తం ఉత్పత్తులు: ${totalProducts}\n• మొత్తం స్టాక్ యూనిట్లు: ${totalStockQty}\n• తక్కువ స్టాక్: ${low.length}\n• స్టాక్ అయిపోయినవి: ${out.length}\n• గడువు ముగిసేవి / ముగిసినవి: ${expiring.length + expired.length}\n• ఇన్వెంటరీ విలువ: ${formatRs(inventoryValue)}\n• ఈ నెల అమ్మకాలు: ${formatRs(monthSales)}`
    : lang === 'hi'
    ? `आपकी ${ctx.shopName || 'दुकान'} का सारांश:\n• कुल उत्पाद: ${totalProducts}\n• कुल स्टॉक इकाइयाँ: ${totalStockQty}\n• कम स्टॉक: ${low.length}\n• आउट ऑफ स्टॉक: ${out.length}\n• एक्सपायरी अलर्ट: ${expiring.length + expired.length}\n• इन्वेंटरी मूल्य: ${formatRs(inventoryValue)}\n• इस महीने की बिक्री: ${formatRs(monthSales)}`
    : `Summary for ${ctx.shopName || 'your shop'}:\n• Total products: ${totalProducts}\n• Total stock quantity: ${totalStockQty}\n• Low stock: ${low.length} · Out of stock: ${out.length}\n• Expiry alerts: ${expired.length} expired, ${expiring.length} expiring soon\n• Inventory value: ${formatRs(inventoryValue)}\n• Monthly sales: ${formatRs(monthSales)} (${totalUnitsSold} units sold)\n\nAsk me about low stock, out-of-stock items, expiry dates, sales, or how to add a product.`;
}

type AssistantActionPayload =
  | {
      type: 'add_product';
      name: string;
      sellingPrice: number;
      purchasePrice: number;
      quantity: number;
      unit: string;
      category: string;
      barcode: string;
      expiryDate: string;
    }
  | {
      type: 'update_product';
      productId: string;
      productName: string;
      quantityMode: 'set' | 'delta';
      quantity: number | null;
      sellingPrice: number | null;
      purchasePrice: number | null;
    }
  | {
      type: 'delete_product';
      productId: string;
      productName: string;
    };

function toSafeNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[₹,\s]/g, '');
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function toOptionalPositiveOrZeroNum(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Number(value.toFixed(2)));
  if (typeof value === 'string') {
    const cleaned = value.replace(/[₹,\s]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (Number.isFinite(n)) return Math.max(0, Number(n.toFixed(2)));
  }
  return null;
}

function toOptionalSignedNum(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return Number(value.toFixed(2));
  if (typeof value === 'string') {
    const cleaned = value.replace(/[₹,\s]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (Number.isFinite(n)) return Number(n.toFixed(2));
  }
  return null;
}

function matchProductFromContext(
  products: ProductSnapshot[],
  productIdRaw: unknown,
  productNameRaw: unknown
): ProductSnapshot | undefined {
  const id = typeof productIdRaw === 'string' ? productIdRaw.trim() : '';
  if (id) {
    const byId = products.find((p) => p.id && p.id === id);
    if (byId) return byId;
  }
  const name = typeof productNameRaw === 'string' ? productNameRaw.trim().toLowerCase() : '';
  if (name) {
    const exact = products.find((p) => p.name.trim().toLowerCase() === name);
    if (exact) return exact;
    const partial = products.find((p) => p.name.trim().toLowerCase().includes(name));
    if (partial) return partial;
  }
  return undefined;
}

function sanitizeAssistantAction(
  rawAction: unknown,
  products: ProductSnapshot[]
): AssistantActionPayload | null {
  if (!rawAction || typeof rawAction !== 'object' || Array.isArray(rawAction)) return null;
  const obj = rawAction as Record<string, unknown>;
  const type = typeof obj.type === 'string' ? obj.type.trim().toLowerCase() : '';

  if (type === 'add_product') {
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 140) : '';
    if (!name) return null;
    const sellingPrice = Math.max(0, Number(toSafeNum(obj.sellingPrice, 0).toFixed(2)));
    const rawPurchase = toOptionalPositiveOrZeroNum(obj.purchasePrice);
    const purchasePrice = rawPurchase !== null ? rawPurchase : sellingPrice;
    const quantity = Math.max(0, Number(toSafeNum(obj.quantity, 0).toFixed(2)));
    const unit = typeof obj.unit === 'string' && obj.unit.trim() ? obj.unit.trim().slice(0, 32) : 'pcs';
    const category =
      typeof obj.category === 'string' && obj.category.trim()
        ? obj.category.trim().slice(0, 80)
        : 'General';
    const barcode = typeof obj.barcode === 'string' ? obj.barcode.trim().slice(0, 64) : '';
    const expiryDate =
      typeof obj.expiryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.expiryDate.trim())
        ? obj.expiryDate.trim()
        : '';
    return {
      type: 'add_product',
      name,
      sellingPrice,
      purchasePrice,
      quantity,
      unit,
      category,
      barcode,
      expiryDate,
    };
  }

  if (type === 'update_product') {
    const matched = matchProductFromContext(products, obj.productId, obj.productName);
    if (!matched || !matched.id) return null;
    const quantityMode = obj.quantityMode === 'delta' ? 'delta' : 'set';
    const quantity =
      quantityMode === 'delta'
        ? toOptionalSignedNum(obj.quantity)
        : toOptionalPositiveOrZeroNum(obj.quantity);
    const sellingPrice = toOptionalPositiveOrZeroNum(obj.sellingPrice);
    const purchasePrice = toOptionalPositiveOrZeroNum(obj.purchasePrice);
    if (quantity === null && sellingPrice === null && purchasePrice === null) return null;
    return {
      type: 'update_product',
      productId: matched.id,
      productName: matched.name,
      quantityMode,
      quantity,
      sellingPrice,
      purchasePrice,
    };
  }

  if (type === 'delete_product') {
    const matched = matchProductFromContext(products, obj.productId, obj.productName);
    if (!matched || !matched.id) return null;
    return {
      type: 'delete_product',
      productId: matched.id,
      productName: matched.name,
    };
  }

  return null;
}

function parseAssistantJsonResponse(
  rawText: string,
  products: ProductSnapshot[]
): { reply: string; action: AssistantActionPayload | null } | null {
  if (!rawText) return null;
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: Record<string, unknown> | null = null;
  try {
    const candidate = JSON.parse(stripped);
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      parsed = candidate as Record<string, unknown>;
    }
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const candidate = JSON.parse(stripped.slice(start, end + 1));
        if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
          parsed = candidate as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }

  if (!parsed) return null;
  const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
  const action = sanitizeAssistantAction(parsed.action, products);
  if (!reply && !action) return null;
  return { reply, action };
}

app.post('/api/assistant/chat', async (req: Request, res: Response) => {
  let fallbackMessage = '';
  let fallbackLang: AppLanguage = 'en';
  let fallbackCtx: ShopContextPayload = {};
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      message?: string;
      language?: AppLanguage;
      shopContext?: ShopContextPayload;
      history?: ChatHistoryTurn[];
    };

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a valid question (1–2000 characters).' });
      return;
    }

    const language: AppLanguage =
      body.language === 'te' || body.language === 'hi' ? body.language : 'en';
    const shopContext: ShopContextPayload =
      body.shopContext && typeof body.shopContext === 'object' ? body.shopContext : {};
    const catalogProducts = Array.isArray(shopContext.products) ? shopContext.products : [];
    fallbackMessage = message;
    fallbackLang = language;
    fallbackCtx = shopContext;
    const history: ChatHistoryTurn[] = Array.isArray(body.history)
      ? body.history.slice(-8).filter((t) => t && typeof t.text === 'string')
      : [];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      const reply = buildRuleBasedReply(message, language, shopContext);
      res.json({ reply, action: null, mode: 'fallback' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction = `You are "Smart Shop Assistant", a fast, practical AI operator for an Indian retail shop owner running "${shopContext.shopName || 'their shop'}" (${shopContext.shopType || 'retail'} shop).

YOU CAN EXECUTE REAL STORE ACTIONS directly through your structured JSON response!
NEVER say "I cannot add products directly" or "I cannot edit or delete products".

Return ONLY a valid JSON object matching this exact structure:
{
  "reply": string,
  "action": null | { ... }
}

Supported "action" objects:
1. Add a new item (when user clearly asks to add/create an item):
{
  "type": "add_product",
  "name": string,
  "sellingPrice": number,
  "purchasePrice": number,
  "quantity": number,
  "unit": string,
  "category": string,
  "barcode": string,
  "expiryDate": string
}
- Default purchasePrice to sellingPrice if omitted; unit to "pcs"; category to "General"; barcode to ""; expiryDate to "" (YYYY-MM-DD only if given).
- If the item already exists in productsCatalogSample, use update_product instead to avoid duplicates.

2. Update an existing item's stock or price:
{
  "type": "update_product",
  "productId": string,
  "productName": string,
  "quantityMode": "set" | "delta",
  "quantity": number | null,
  "sellingPrice": number | null,
  "purchasePrice": number | null
}
- MUST use the exact "id" from productsCatalogSample below.
- Use "delta" for phrases like "add 5 more", "reduce by 2", "restock 10". Use "set" for "set stock to 20".
- Pass null for fields not being changed.

3. Delete an existing item (triggers an inline Confirm Delete safety card for the owner):
{
  "type": "delete_product",
  "productId": string,
  "productName": string
}
- MUST use the exact "id" from productsCatalogSample below.
- In "reply", politely ask the shop owner to tap "Confirm Delete" below to remove it.

4. For analytics, questions, greetings, or unclear requests (missing product name when adding, or unknown item name when updating/deleting), set "action": null.

STRICT RULES:
1. Write "reply" ONLY in ${LANG_NAMES[language]}. Use simple everyday words easy for a shopkeeper.
2. Answer questions strictly from the REAL live shop data below. NEVER invent products, stock counts, prices, or sales.
3. Keep replies concise and clear with ₹ (INR) amounts where helpful.

LIVE SHOP DATA SNAPSHOT (JSON):
${JSON.stringify({
  shopName: shopContext.shopName,
  shopType: shopContext.shopType,
  totalProducts: shopContext.totalProducts ?? 0,
  totalStockQty: shopContext.totalStockQty ?? 0,
  inventoryValueINR: shopContext.inventoryValue ?? 0,
  retailValueINR: shopContext.retailValue ?? 0,
  todaySalesINR: shopContext.todaySales ?? 0,
  weekSalesINR: shopContext.weekSales ?? 0,
  monthSalesINR: shopContext.monthSales ?? 0,
  totalSalesCount: shopContext.totalSalesCount ?? 0,
  totalUnitsSold: shopContext.totalUnitsSold ?? 0,
  totalPurchasesINR: shopContext.totalPurchases ?? 0,
  lowStockProducts: (shopContext.lowStockProducts ?? []).slice(0, 25),
  outOfStockProducts: (shopContext.outOfStockProducts ?? []).slice(0, 25),
  expiredProducts: (shopContext.expiredProducts ?? []).slice(0, 25),
  expiringSoonProducts: (shopContext.expiringSoonProducts ?? []).slice(0, 25),
  topSoldProducts: (shopContext.topSoldProducts ?? []).slice(0, 10),
  productsCatalogSample: catalogProducts.slice(0, 80),
})}`;

    const historyText = history
      .map((t) => `${t.role === 'user' ? 'Shop Owner' : 'Assistant'}: ${t.text}`)
      .join('\n');

    const promptInput = historyText
      ? `Recent conversation:\n${historyText}\n\nShop Owner: ${message}`
      : message;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      response_format: { type: 'text', mime_type: 'application/json' },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const rawOut = interaction.output_text?.trim() || '';
    const parsed = parseAssistantJsonResponse(rawOut, catalogProducts);

    if (parsed) {
      res.json({
        reply: parsed.reply || buildRuleBasedReply(message, language, shopContext),
        action: parsed.action,
        mode: 'ai',
      });
      return;
    }

    res.json({
      reply: rawOut || buildRuleBasedReply(message, language, shopContext),
      action: null,
      mode: 'ai',
    });
  } catch (err: unknown) {
    console.error('Assistant API Error (falling back to live inventory reply):', err);
    if (fallbackMessage) {
      const reply = buildRuleBasedReply(fallbackMessage, fallbackLang, fallbackCtx);
      res.json({ reply, action: null, mode: 'fallback' });
      return;
    }
    const errMsg = err instanceof Error ? err.message : 'Unable to reach AI assistant.';
    res.status(502).json({ error: errMsg });
  }
});

interface LabelScanResult {
  mrp: number | null;
  mfgDate: string | null;
  expiryDate: string | null;
  productName: string | null;
}

const ALLOWED_LABEL_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_LABEL_BASE64_LENGTH = 3_500_000;
const LABEL_SCAN_TIMEOUT_MS = 20_000;

function isValidIsoDate(raw: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2000 || year > 2050 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function parseOptionalMrp(value: unknown): number | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) return null;
    return Math.round(value * 100) / 100;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[₹,\s]/g, '').replace(/^(rs\.?|inr)/i, '');
    if (!cleaned) return null;
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num <= 0 || num > 1_000_000) return null;
    return Math.round(num * 100) / 100;
  }
  return null;
}

const INDIAN_MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function formatValidIso(year: number, month: number, day: number): string | null {
  const fullYear = year < 100 ? (year >= 70 ? 1900 + year : 2000 + year) : year;
  if (fullYear < 2000 || fullYear > 2050 || month < 1 || month > 12) return null;
  const maxDay = new Date(Date.UTC(fullYear, month, 0)).getUTCDate();
  const safeDay = day === 0 ? maxDay : day;
  if (safeDay < 1 || safeDay > maxDay) return null;
  return `${fullYear}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

function addMonthsToIso(iso: string, months: number): string | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m || !Number.isFinite(months) || months <= 0 || months > 240) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1 + Math.round(months), d));
  if (Number.isNaN(dt.getTime())) return null;
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function parseOptionalIsoDate(value: unknown, isExpiry = false): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (isValidIsoDate(trimmed)) return trimmed;

  // YYYY/MM/DD or YYYY.MM.DD
  let m = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (m) return formatValidIso(Number(m[1]), Number(m[2]), Number(m[3]));

  // YYYY-MM
  m = trimmed.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (m) return formatValidIso(Number(m[1]), Number(m[2]), isExpiry ? 0 : 1);

  // DD/MM/YYYY, DD-MM-YY, DD.MM.YY (Indian format default)
  m = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const y = Number(m[3]);
    const day = b > 12 && a <= 12 ? b : a;
    const month = b > 12 && a <= 12 ? a : b;
    return formatValidIso(y, month, day);
  }

  // MM/YYYY or MM/YY
  m = trimmed.match(/^(\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (m) return formatValidIso(Number(m[2]), Number(m[1]), isExpiry ? 0 : 1);

  // DD MMM YYYY / DD-MMM-YY
  m = trimmed.match(/^(\d{1,2})[\s\-/.]*([A-Za-z]{3,9})[\s\-/.]*(\d{2}|\d{4})$/);
  if (m) {
    const mo = INDIAN_MONTHS[m[2].toLowerCase()];
    if (mo) return formatValidIso(Number(m[3]), mo, Number(m[1]));
  }

  // MMM YYYY / MMM YY
  m = trimmed.match(/^([A-Za-z]{3,9})[\s\-/.]*(\d{2}|\d{4})$/);
  if (m) {
    const mo = INDIAN_MONTHS[m[1].toLowerCase()];
    if (mo) return formatValidIso(Number(m[2]), mo, isExpiry ? 0 : 1);
  }

  return null;
}

function parseOptionalShortStr(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/\s+/g, ' ').trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

function parseOptionalProductName(value: unknown): string | null {
  return parseOptionalShortStr(value, 140);
}

function parseOptionalMonths(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 240) {
    return Math.round(value);
  }
  if (typeof value === 'string') {
    const m = value.match(/(\d+)/);
    if (m) {
      const n = Number(m[1]);
      if (n > 0 && n <= 240) return n;
    }
  }
  return null;
}

interface ExtendedLabelScanResult extends LabelScanResult {
  brand: string | null;
  category: string | null;
  netWeight: string | null;
  unit: string | null;
  barcode: string | null;
  batchNumber: string | null;
  bestBeforeMonths: number | null;
}

function normalizeLabelScanOutput(rawText: string): ExtendedLabelScanResult {
  const empty: ExtendedLabelScanResult = {
    mrp: null,
    mfgDate: null,
    expiryDate: null,
    productName: null,
    brand: null,
    category: null,
    netWeight: null,
    unit: null,
    barcode: null,
    batchNumber: null,
    bestBeforeMonths: null,
  };
  if (!rawText) return empty;

  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: Record<string, unknown> | null = null;
  try {
    const candidate = JSON.parse(stripped);
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      parsed = candidate as Record<string, unknown>;
    }
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const candidate = JSON.parse(stripped.slice(start, end + 1));
        if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
          parsed = candidate as Record<string, unknown>;
        }
      } catch {
        return empty;
      }
    }
  }

  if (!parsed) return empty;

  let mfgDate = parseOptionalIsoDate(parsed.mfgDate, false);
  let expiryDate = parseOptionalIsoDate(parsed.expiryDate, true);
  const bestBeforeMonths = parseOptionalMonths(parsed.bestBeforeMonths);

  // Deterministically compute expiryDate when "Best Before X months from PKD/MFG" is present
  if (!expiryDate && mfgDate && bestBeforeMonths) {
    expiryDate = addMonthsToIso(mfgDate, bestBeforeMonths);
  }

  // If both dates exist and appear swapped (mfgDate strictly after expiryDate), correct them
  if (mfgDate && expiryDate && mfgDate > expiryDate) {
    const tmp = mfgDate;
    mfgDate = expiryDate;
    expiryDate = tmp;
  }

  const rawBarcode = parseOptionalShortStr(parsed.barcode, 32);
  const cleanBarcode = rawBarcode ? rawBarcode.replace(/\s+/g, '') : null;

  return {
    mrp: parseOptionalMrp(parsed.mrp),
    mfgDate,
    expiryDate,
    productName: parseOptionalProductName(parsed.productName),
    brand: parseOptionalShortStr(parsed.brand, 100),
    category: parseOptionalShortStr(parsed.category, 80),
    netWeight: parseOptionalShortStr(parsed.netWeight, 40),
    unit: parseOptionalShortStr(parsed.unit, 20),
    barcode: cleanBarcode && /^\d{8,14}$/.test(cleanBarcode) ? cleanBarcode : null,
    batchNumber: parseOptionalShortStr(parsed.batchNumber, 40),
    bestBeforeMonths,
  };
}

app.post('/api/inventory/scan-label', async (req: Request, res: Response) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
    imageBase64?: unknown;
    mimeType?: unknown;
  };

  const mimeType =
    typeof body.mimeType === 'string' && ALLOWED_LABEL_MIME_TYPES.has(body.mimeType)
      ? body.mimeType
      : '';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';

  if (!mimeType || !imageBase64) {
    res.status(400).json({ error: 'Valid image data and MIME type are required.' });
    return;
  }
  if (imageBase64.length > MAX_LABEL_BASE64_LENGTH) {
    res.status(413).json({ error: 'Image is too large. Please try a closer photo.' });
    return;
  }
  if (!/^[A-Za-z0-9+/=]+$/.test(imageBase64)) {
    res.status(400).json({ error: 'Invalid base64 image payload.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({ error: 'Label scanning service is not configured.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const prompt = `Inspect this Indian retail product packaging/label photo and extract every printed detail you can clearly read.
Return ONLY a valid JSON object matching this exact schema:
{
  "mrp": number | null,
  "mfgDate": "YYYY-MM-DD" | null,
  "expiryDate": "YYYY-MM-DD" | null,
  "bestBeforeMonths": number | null,
  "productName": string | null,
  "brand": string | null,
  "category": string | null,
  "netWeight": string | null,
  "unit": string | null,
  "barcode": string | null,
  "batchNumber": string | null
}

Strict reading rules:
1. Carefully read smudged, curved, embossed, dot-matrix inkjet, or laser-printed stamps common on Indian packaging (biscuits, dairy/milk, oil, snacks, medicine, soaps, beverages, groceries).
2. Recognize ALL Indian date labels and formats:
   - Manufacturing/Packing date labels: "PKD", "PKD ON", "PKD DT", "MFD", "MFG", "MFG DT", "DATE OF MFG", "PACKED ON", "DOM".
   - Expiry labels: "EXP", "EXP DT", "EXPIRY", "USE BY", "BEST BEFORE", "BB", "BBD".
   - Formats: "DD/MM/YY", "DD/MM/YYYY", "DD.MM.YY", "DD-MM-YYYY", "MM/YY", "MM/YYYY", "MAR 2027", "03/27", "15 AUG 26".
   - Note: In India, slash dates like "05/08/26" are ALWAYS DD/MM/YY (5 August 2026), never MM/DD/YY.
3. For 2-digit years like "26" or "27", interpret as 2026 or 2027.
4. If only month & year are printed (no day):
   - Use the FIRST day of that month for "mfgDate" (e.g. "03/2026" -> "2026-03-01").
   - Use the LAST day of that month for "expiryDate" (e.g. "MAR 2027" -> "2027-03-31", "FEB 2028" -> "2028-02-29").
5. If a "BEST BEFORE X MONTHS FROM PKD/MFG" statement is printed, extract X into "bestBeforeMonths" (e.g. "6 months" -> 6, "1 year" -> 12). Also compute "expiryDate" if "mfgDate" is visible.
6. Keep "mfgDate" and "expiryDate" strictly separate: the earlier date is almost always manufacturing (PKD/MFG) and the later date is expiry (EXP/USE BY).
7. For "mrp", return only the numeric MRP amount in INR (no ₹ symbol or "/-").
8. For "barcode", return the 8-14 numeric digits under a barcode if clearly readable.
9. For "netWeight", return e.g. "500 g", "1 L", "200 ml", "10 pcs". For "unit", return the short unit ("g", "kg", "ml", "L", "pcs", "pack").
10. For "batchNumber", return the batch/lot code (after "BATCH NO", "B.NO", "LOT").
11. For "brand" and "category", fill only if clearly identifiable from the pack (e.g. brand "Amul", category "Dairy").
12. NEVER guess or hallucinate. If any field is blurry, cut off, or not printed, return null for that key.`;

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error('LABEL_SCAN_TIMEOUT'));
      }, LABEL_SCAN_TIMEOUT_MS);
    });

    const interaction = await Promise.race([
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              mrp: { type: ['number', 'null'] },
              mfgDate: { type: ['string', 'null'] },
              expiryDate: { type: ['string', 'null'] },
              bestBeforeMonths: { type: ['number', 'null'] },
              productName: { type: ['string', 'null'] },
              brand: { type: ['string', 'null'] },
              category: { type: ['string', 'null'] },
              netWeight: { type: ['string', 'null'] },
              unit: { type: ['string', 'null'] },
              barcode: { type: ['string', 'null'] },
              batchNumber: { type: ['string', 'null'] },
            },
            required: [
              'mrp',
              'mfgDate',
              'expiryDate',
              'bestBeforeMonths',
              'productName',
              'brand',
              'category',
              'netWeight',
              'unit',
              'barcode',
              'batchNumber',
            ],
          },
        },
        store: false,
      }),
      timeoutPromise,
    ]);

    const result = normalizeLabelScanOutput(interaction.output_text ?? '');
    res.json(result);
  } catch (err: unknown) {
    console.error('Label scan API error:', err);
    if (err instanceof Error && err.message === 'LABEL_SCAN_TIMEOUT') {
      res.status(504).json({ error: 'Label reading timed out. Please try again.' });
      return;
    }
    const errMsg = err instanceof Error ? err.message : 'Unable to read product label.';
    res.status(502).json({ error: errMsg });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
});

interface HumanVerifyResult {
  isHuman: boolean;
  faceCount: number;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
}

const MAX_HUMAN_CHECK_BASE64_LENGTH = 1_500_000;
const HUMAN_CHECK_TIMEOUT_MS = 15_000;

function normalizeHumanVerifyOutput(rawText: string): HumanVerifyResult {
  const fallback: HumanVerifyResult = {
    isHuman: false,
    faceCount: 0,
    confidence: 'low',
    reason: 'No clear human face detected.',
  };
  if (!rawText) return fallback;

  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: Record<string, unknown> | null = null;
  try {
    const candidate = JSON.parse(stripped);
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      parsed = candidate as Record<string, unknown>;
    }
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const candidate = JSON.parse(stripped.slice(start, end + 1));
        if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
          parsed = candidate as Record<string, unknown>;
        }
      } catch {
        return fallback;
      }
    }
  }

  if (!parsed) return fallback;

  const rawFaceCount =
    typeof parsed.faceCount === 'number' && Number.isFinite(parsed.faceCount)
      ? Math.max(0, Math.min(50, Math.floor(parsed.faceCount)))
      : 0;
  const confidence: 'high' | 'medium' | 'low' =
    parsed.confidence === 'high' || parsed.confidence === 'medium' ? parsed.confidence : 'low';
  const rawIsHuman = parsed.isHuman === true;
  // Require both isHuman === true AND at least 1 visible face AND not low confidence
  const isHuman = rawIsHuman && rawFaceCount >= 1 && confidence !== 'low';
  const reason =
    typeof parsed.reason === 'string' && parsed.reason.trim()
      ? parsed.reason.trim().slice(0, 160)
      : isHuman
      ? 'Real human face detected.'
      : 'No clear human face detected.';

  return {
    isHuman,
    faceCount: rawFaceCount,
    confidence,
    reason,
  };
}

app.post('/api/udhaar/verify-human', async (req: Request, res: Response) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
    imageBase64?: unknown;
    mimeType?: unknown;
    language?: unknown;
  };

  const mimeType =
    typeof body.mimeType === 'string' && ALLOWED_LABEL_MIME_TYPES.has(body.mimeType)
      ? body.mimeType
      : '';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const language: AppLanguage =
    body.language === 'te' || body.language === 'hi' ? body.language : 'en';

  if (!mimeType || !imageBase64) {
    res.status(400).json({ error: 'Valid image data and MIME type are required.' });
    return;
  }
  if (imageBase64.length > MAX_HUMAN_CHECK_BASE64_LENGTH) {
    res.status(413).json({ error: 'Image is too large. Please try a smaller photo.' });
    return;
  }
  if (!/^[A-Za-z0-9+/=]+$/.test(imageBase64)) {
    res.status(400).json({ error: 'Invalid base64 image payload.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({ error: 'Human photo verification service is not configured.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const prompt = `Determine strictly whether this image is a REAL photograph clearly showing a REAL HUMAN person's face suitable as a customer profile photo.

Return ONLY a valid JSON object matching this exact schema:
{
  "isHuman": boolean,
  "faceCount": number,
  "confidence": "high" | "medium" | "low",
  "reason": string
}

Strict classification rules:
1. Return "isHuman": true with "faceCount" >= 1 and "confidence": "high" (or "medium" if slightly dim/angled but unmistakably a real human face) ONLY when a real living human face is clearly visible.
2. Return "isHuman": false for ALL non-human or invalid images, including:
   - Retail products, grocery packets, boxes, bottles, QR codes, barcodes, bills, or receipts
   - Animals, pets, birds, insects
   - Objects, furniture, walls, floors, ceilings, cars, bikes, food, plants, scenery
   - Cartoons, anime, drawings, sketches, paintings, stickers, memes, icons, logos, emojis
   - Toys, dolls, action figures, mannequins, statues, masks
   - Blank, pitch-black, solid-color, overly blurry, or unrecognizable photos
   - Screenshots of text, apps, or websites (unless clearly a real human portrait photo — still prefer false for app screenshots)
   - Only a hand, foot, back of head, or torso with NO visible human face
3. Write "reason" as ONE short, polite, plain sentence (max 15 words) in ${LANG_NAMES[language]} explaining what was seen (e.g., "Clear photo of a real person.", "This shows a product package, not a human face.", "No human face detected in this photo.").`;

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error('HUMAN_CHECK_TIMEOUT'));
      }, HUMAN_CHECK_TIMEOUT_MS);
    });

    const interaction = await Promise.race([
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isHuman: { type: 'boolean' },
              faceCount: { type: 'integer' },
              confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
              reason: { type: 'string' },
            },
            required: ['isHuman', 'faceCount', 'confidence', 'reason'],
          },
        },
        store: false,
      }),
      timeoutPromise,
    ]);

    const result = normalizeHumanVerifyOutput(interaction.output_text ?? '');
    res.json(result);
  } catch (err: unknown) {
    console.error('Human verification API error:', err);
    if (err instanceof Error && err.message === 'HUMAN_CHECK_TIMEOUT') {
      res.status(504).json({ error: 'Photo verification timed out. Please try again.' });
      return;
    }
    const errMsg = err instanceof Error ? err.message : 'Unable to verify customer photo.';
    res.status(502).json({ error: errMsg });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
});

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildWelcomeEmailPayload(params: {
  displayName: string;
  shopName: string;
  language: AppLanguage;
}): { subject: string; text: string; html: string } {
  const safeName = params.displayName.trim().slice(0, 120) || 'Partner';
  const safeShop = params.shopName.trim().slice(0, 140) || 'your shop';
  const htmlName = escapeHtml(safeName);
  const htmlShop = escapeHtml(safeShop);
  const supportEmail = process.env.SUPPORT_EMAIL || 'support@dukansmart.in';

  const subject =
    params.language === 'te'
      ? `DukanSmart కు స్వాగతం! మాతో భాగస్వామ్యం అయినందుకు ధన్యవాదాలు, ${safeName}`
      : params.language === 'hi'
      ? `DukanSmart में आपका स्वागत है! हमारे साथ जुड़ने के लिए धन्यवाद, ${safeName}`
      : `Welcome & Thanks for Partnering with DukanSmart, ${safeName}!`;

  const intro =
    params.language === 'te'
      ? `${safeShop} కోసం DukanSmart ను ఎంచుకున్నందుకు హృదయపూర్వక ధన్యవాదాలు. మీ షాప్ స్టాక్, బిల్లింగ్ మరియు ఉధార్ ఖాతాలను సులభంగా నిర్వహించడానికి మేము ఎప్పుడూ మీతో ఉంటాము.`
      : params.language === 'hi'
      ? `${safeShop} के लिए DukanSmart चुनने के लिए दिल से धन्यवाद। आपकी दुकान का स्टॉक, बिलिंग और उधार खाता आसान बनाने के लिए हम हमेशा आपके साथ हैं।`
      : `Thank you for partnering with DukanSmart to manage ${safeShop}. Your private cloud shop workspace is now active and ready for daily business.`;

  const features = [
    'Live Barcode & QR Scanner + Label Scan for MRP, Mfg & Expiry dates',
    'Smart Inventory with Low Stock & Expiry Alerts',
    'Fast Sales Billing & GST Reports (English, తెలుగు, हिंदी)',
    'Digital Udhaar Ledger with Customer Photos, Call & WhatsApp Reminders',
    'Daily Profit, Purchases & Monthly Expense Tracking',
  ];

  const text = [
    `Hello ${safeName},`,
    '',
    intro,
    '',
    'Key features ready in your shop account:',
    ...features.map((f) => `- ${f}`),
    '',
    `Need help? Reply or contact us anytime at ${supportEmail}.`,
    '',
    'Warm regards,',
    'Team DukanSmart',
  ].join('\n');

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#F4F6F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #D1D5DB;border-radius:12px;overflow:hidden;">
      <div style="background:#0F766E;color:#FFFFFF;padding:24px 28px;">
        <h1 style="margin:0;font-size:20px;font-weight:700;">DukanSmart</h1>
        <p style="margin:6px 0 0;font-size:13px;opacity:0.9;">Welcome &amp; Partnership Confirmation</p>
      </div>
      <div style="padding:24px 28px;font-size:14px;line-height:1.6;">
        <p style="margin:0 0 12px;">Hello <strong>${htmlName}</strong>,</p>
        <p style="margin:0 0 16px;color:#374151;">${escapeHtml(intro)}</p>
        <div style="background:#F0FDFA;border:1px solid #99F6E4;border-radius:8px;padding:14px 16px;margin-bottom:16px;">
          <p style="margin:0 0 8px;font-weight:700;color:#0F766E;font-size:13px;">Ready in ${htmlShop}:</p>
          <ul style="margin:0;padding-left:18px;color:#1F2937;font-size:13px;">
            ${features.map((f) => `<li style="margin:4px 0;">${escapeHtml(f)}</li>`).join('')}
          </ul>
        </div>
        <p style="margin:0 0 12px;color:#4B5563;font-size:13px;">
          Need help getting started? Reach our support team anytime at
          <a href="mailto:${escapeHtml(supportEmail)}" style="color:#0F766E;font-weight:600;">${escapeHtml(supportEmail)}</a>.
        </p>
        <p style="margin:18px 0 0;font-size:13px;color:#111827;">
          Warm regards,<br /><strong>Team DukanSmart</strong>
        </p>
      </div>
    </div>
  </body>
</html>`;

  return { subject, text, html };
}

app.post('/api/auth/welcome-email', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      email?: unknown;
      displayName?: unknown;
      shopName?: unknown;
      language?: unknown;
    };

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ sent: false, error: 'Valid email address is required.' });
      return;
    }

    const displayName =
      typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 120) : 'Shop Owner';
    const shopName =
      typeof body.shopName === 'string' ? body.shopName.trim().slice(0, 140) : 'Your Shop';
    const language: AppLanguage =
      body.language === 'te' || body.language === 'hi' ? body.language : 'en';

    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey || resendKey === 'MY_RESEND_API_KEY') {
      res.json({ sent: false, queued: true, provider: 'firestore-mail' });
      return;
    }

    const fromAddress = process.env.WELCOME_EMAIL_FROM || 'DukanSmart <onboarding@resend.dev>';
    const mail = buildWelcomeEmailPayload({ displayName, shopName, language });

    const apiRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [email],
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
    });

    if (!apiRes.ok) {
      const errText = await apiRes.text().catch(() => '');
      console.error('Welcome email provider error:', apiRes.status, errText);
      res.status(202).json({ sent: false, queued: true, provider: 'firestore-mail' });
      return;
    }

    res.json({ sent: true, provider: 'resend' });
  } catch (err) {
    console.error('Welcome email route error:', err);
    res.status(202).json({ sent: false, queued: true, provider: 'firestore-mail' });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 'MY_RESEND_API_KEY'),
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shop Management Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
