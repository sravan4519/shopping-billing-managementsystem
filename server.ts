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

app.use(express.json({ limit: '1mb' }));

type AppLanguage = 'en' | 'te' | 'hi';

interface ProductSnapshot {
  sku: string;
  name: string;
  category: string;
  unit: string;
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
    fallbackMessage = message;
    fallbackLang = language;
    fallbackCtx = shopContext;
    const history: ChatHistoryTurn[] = Array.isArray(body.history)
      ? body.history.slice(-8).filter((t) => t && typeof t.text === 'string')
      : [];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      const reply = buildRuleBasedReply(message, language, shopContext);
      res.json({ reply, mode: 'fallback' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction = `You are "Smart Shop Assistant", a friendly, practical assistant for an Indian small shop owner running "${shopContext.shopName || 'their shop'}" (${shopContext.shopType || 'retail'} shop).
STRICT RULES:
1. Respond ONLY in ${LANG_NAMES[language]}. Use very simple, everyday words easy for a non-technical shopkeeper to understand.
2. Answer strictly using the REAL shop data provided below. NEVER invent product names, stock quantities, prices, expiry dates, or sales numbers.
3. If the inventory is empty (0 products), tell the user clearly and guide them to click "+ Add Your First Product".
4. You cannot directly edit or delete products. Never claim you modified or deleted anything; instead guide the shop owner clearly and ask for confirmation when describing any change.
5. Keep answers concise, warm, and well-formatted with short bullet points and ₹ (INR) amounts where helpful.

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
  productsCatalogSample: (shopContext.products ?? []).slice(0, 50),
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
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply =
      interaction.output_text?.trim() ||
      buildRuleBasedReply(message, language, shopContext);

    res.json({ reply, mode: 'ai' });
  } catch (err: unknown) {
    console.error('Assistant API Error (falling back to live inventory reply):', err);
    if (fallbackMessage) {
      const reply = buildRuleBasedReply(fallbackMessage, fallbackLang, fallbackCtx);
      res.json({ reply, mode: 'fallback' });
      return;
    }
    const errMsg = err instanceof Error ? err.message : 'Unable to reach AI assistant.';
    res.status(502).json({ error: errMsg });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') });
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
