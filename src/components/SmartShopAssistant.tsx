import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { getExpiryStatus } from '../lib/shopService';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AppLanguage,
  ChatMessage,
  PurchaseDoc,
  SaleDoc,
  ShopDoc,
  ShopProductDoc,
} from '../types/shop';

interface SmartShopAssistantProps {
  variant: 'floating' | 'page';
  language: AppLanguage;
  shop: ShopDoc;
  products: ShopProductDoc[];
  sales: SaleDoc[];
  purchases: PurchaseDoc[];
}

const QUICK_PROMPTS: Record<AppLanguage, string[]> = {
  en: [
    'Which products are running low?',
    'Show my out-of-stock products.',
    'Show my inventory value.',
    'Which products expire soon?',
    'How much did I sell this month?',
    'Help me add a new product.',
  ],
  te: [
    'ఏ ఉత్పత్తులు తక్కువ స్టాక్‌లో ఉన్నాయి?',
    'స్టాక్ అయిపోయిన ఉత్పత్తులు చూపించు.',
    'నా ఇన్వెంటరీ విలువ ఎంత?',
    'త్వరలో గడువు ముగిసే వస్తువులు ఏవి?',
    'ఈ నెల ఎంత అమ్మకాలు జరిగాయి?',
    'కొత్త ఉత్పత్తిని ఎలా జోడించాలి?',
  ],
  hi: [
    'कौन से सामान कम स्टॉक में हैं?',
    'मेरे आउट-ऑफ-स्टॉक उत्पाद दिखाओ।',
    'मेरी इन्वेंटरी का मूल्य क्या है?',
    'कौन से उत्पाद जल्द एक्सपायर होंगे?',
    'इस महीने कितनी बिक्री हुई?',
    'नया उत्पाद कैसे जोड़ें?',
  ],
};

export const SmartShopAssistant: React.FC<SmartShopAssistantProps> = ({
  variant,
  language,
  shop,
  products,
  sales,
  purchases,
}) => {
  const t = TRANSLATIONS[language];
  const [open, setOpen] = useState(variant === 'page');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<'ai' | 'fallback' | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: TRANSLATIONS[language].assistantWelcome,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Keep welcome message aligned with language when no user turns have occurred
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ ...prev[0], text: TRANSLATIONS[language].assistantWelcome }]
        : prev
    );
  }, [language]);

  useEffect(() => {
    if (open || variant === 'page') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, variant]);

  const shopContext = useMemo(() => {
    const mapSnap = (p: ShopProductDoc) => ({
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      quantity: p.quantity,
      minStockLevel: p.minStockLevel,
      purchasePrice: p.purchasePrice,
      sellingPrice: p.sellingPrice,
      expiryDate: p.expiryDate,
      supplierName: p.supplierName,
    });

    const lowStockProducts = products
      .filter((p) => p.quantity > 0 && p.quantity <= p.minStockLevel)
      .map(mapSnap);
    const outOfStockProducts = products.filter((p) => p.quantity <= 0).map(mapSnap);
    const expiredProducts = products
      .filter((p) => getExpiryStatus(p.expiryDate) === 'expired')
      .map(mapSnap);
    const expiringSoonProducts = products
      .filter((p) => getExpiryStatus(p.expiryDate) === 'expiring_soon')
      .map(mapSnap);

    const totalStockQty = products.reduce((sum, p) => sum + p.quantity, 0);
    const inventoryValue = Number(
      products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0).toFixed(2)
    );
    const retailValue = Number(
      products.reduce((sum, p) => sum + p.quantity * p.sellingPrice, 0).toFixed(2)
    );

    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    let todaySales = 0;
    let weekSales = 0;
    let monthSales = 0;
    let totalUnitsSold = 0;

    for (const s of sales) {
      const dt = s.createdAt?.toDate?.() ?? now;
      if (dt >= startToday) todaySales += s.grandTotal;
      if (dt >= startWeek) weekSales += s.grandTotal;
      if (dt >= startMonth) monthSales += s.grandTotal;
      totalUnitsSold += s.itemCount;
    }

    const totalPurchases = Number(
      purchases.reduce((sum, p) => sum + p.totalCost, 0).toFixed(2)
    );

    return {
      shopName: shop.name,
      shopType: shop.shopType,
      totalProducts: products.length,
      totalStockQty: Number(totalStockQty.toFixed(2)),
      inventoryValue,
      retailValue,
      lowStockProducts,
      outOfStockProducts,
      expiredProducts,
      expiringSoonProducts,
      products: products.slice(0, 50).map(mapSnap),
      todaySales: Number(todaySales.toFixed(2)),
      weekSales: Number(weekSales.toFixed(2)),
      monthSales: Number(monthSales.toFixed(2)),
      totalSalesCount: sales.length,
      totalUnitsSold,
      totalPurchases,
    };
  }, [shop, products, sales, purchases]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const resp = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language,
          shopContext,
          history: nextHistory,
        }),
      });
      const data = (await resp.json()) as {
        reply?: string;
        mode?: 'ai' | 'fallback';
        error?: string;
      };

      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Unable to get a response from Smart Shop Assistant.');
      }

      setMode(data.mode ?? 'fallback');
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          mode: data.mode ?? 'fallback',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Smart Shop Assistant.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: msg,
          mode: 'error',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const chatBody = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0E7490] text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {t.assistantName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {mode === 'ai'
                ? t.assistantModeAi
                : mode === 'fallback'
                ? t.assistantModeFallback
                : t.assistantSub}
            </div>
          </div>
        </div>
        {variant === 'floating' && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Suggestions */}
      <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex gap-1.5 overflow-x-auto shrink-0">
        {QUICK_PROMPTS[language].slice(0, variant === 'page' ? 6 : 4).map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(prompt)}
            className="px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#0E7490] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC] dark:bg-[#0B1120]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[#0E7490] text-white'
                  : m.mode === 'error'
                  ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>{m.text}</div>
              <div
                className={`mt-1 text-[10px] ${
                  m.role === 'user' ? 'text-cyan-100' : 'text-slate-400'
                }`}
              >
                {m.timestamp}
                {m.mode === 'ai' ? ' · AI' : m.mode === 'fallback' ? ' · Live Inventory' : ''}
              </div>
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#0E7490]" />
              <span>Checking your shop data...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.assistantPlaceholder}
          disabled={sending}
          className="flex-1 px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.send}</span>
        </button>
      </form>
    </div>
  );

  if (variant === 'page') {
    return (
      <div className="space-y-4">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.assistantName}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.assistantSub}</p>
        </div>
        <div className="h-[calc(100vh-14rem)] min-h-[460px] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
          {chatBody}
        </div>
      </div>
    );
  }

  // Floating widget on every page
  return (
    <div className="fixed bottom-4 right-4 z-40 print:hidden">
      {open ? (
        <div className="w-[calc(100vw-2rem)] sm:w-96 h-[500px] max-h-[75vh] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden bg-white dark:bg-slate-900">
          {chatBody}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#0E7490] hover:bg-[#155E75] text-white text-xs sm:text-sm font-semibold shadow-lg cursor-pointer transition-transform hover:scale-[1.02]"
          aria-label={t.assistantName}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.assistantName}</span>
        </button>
      )}
    </div>
  );
};
