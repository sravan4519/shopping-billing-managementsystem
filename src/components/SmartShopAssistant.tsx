import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  adjustProductStock,
  createProductRecord,
  deleteProductRecord,
  getExpiryStatus,
  updateProductRecord,
} from '../lib/shopService';
import { TRANSLATIONS } from '../i18n/translations';
import { SCANNER_I18N } from '../i18n/scannerTranslations';
import {
  AppLanguage,
  AssistantAction,
  ChatMessage,
  NotificationDoc,
  PendingDeleteState,
  PurchaseDoc,
  SaleDoc,
  ShopDoc,
  ShopProductDoc,
} from '../types/shop';

interface SmartShopAssistantProps {
  variant: 'floating' | 'page';
  shopId: string;
  language: AppLanguage;
  shop: ShopDoc;
  products: ShopProductDoc[];
  sales: SaleDoc[];
  purchases: PurchaseDoc[];
  notifications: NotificationDoc[];
  onNotify?: (msg: string, tone?: 'success' | 'info' | 'error' | 'alert') => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SPEECH_LANG_MAP: Record<AppLanguage, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

const QUICK_PROMPTS: Record<AppLanguage, string[]> = {
  en: [
    'Which products are running low?',
    'Add 10 kg Sugar at ₹45',
    'Show my out-of-stock products.',
    'Show my inventory value.',
    'Which products expire soon?',
    'How much did I sell this month?',
  ],
  te: [
    'ఏ ఉత్పత్తులు తక్కువ స్టాక్‌లో ఉన్నాయి?',
    'చక్కెర 10 kg ధర ₹45 జోడించు',
    'స్టాక్ అయిపోయిన ఉత్పత్తులు చూపించు.',
    'నా ఇన్వెంటరీ విలువ ఎంత?',
    'త్వరలో గడువు ముగిసే వస్తువులు ఏవి?',
    'ఈ నెల ఎంత అమ్మకాలు జరిగాయి?',
  ],
  hi: [
    'कौन से सामान कम स्टॉक में हैं?',
    'चीनी 10 kg कीमत ₹45 जोड़ो',
    'मेरे आउट-ऑफ-स्टॉक उत्पाद दिखाओ।',
    'मेरी इन्वेंटरी का मूल्य क्या है?',
    'कौन से उत्पाद जल्द एक्सपायर होंगे?',
    'इस महीने कितनी बिक्री हुई?',
  ],
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const SmartShopAssistant: React.FC<SmartShopAssistantProps> = ({
  variant,
  shopId,
  language,
  shop,
  products,
  sales,
  purchases,
  notifications,
  onNotify,
}) => {
  const t = TRANSLATIONS[language];
  const s = SCANNER_I18N[language];
  const [open, setOpen] = useState(variant === 'page');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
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
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const productsRef = useRef<ShopProductDoc[]>(products);
  productsRef.current = products;

  // Keep welcome message aligned with language when no user turns have occurred
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ ...prev[0], text: TRANSLATIONS[language].assistantWelcome }]
        : prev
    );
  }, [language]);

  // Stop voice recognition cleanly on language change or unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors
        }
        recognitionRef.current = null;
      }
    };
  }, [language]);

  useEffect(() => {
    if (open || variant === 'page') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, variant]);

  useEffect(() => {
    if (!voiceNotice) return;
    const timer = window.setTimeout(() => setVoiceNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [voiceNotice]);

  const toggleVoiceInput = () => {
    setVoiceNotice(null);
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNotice(s.voiceUnsupported);
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = SPEECH_LANG_MAP[language];
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (ev) => {
        let transcript = '';
        for (let i = 0; i < ev.results.length; i += 1) {
          const part = ev.results[i]?.[0]?.transcript;
          if (part) transcript += `${part} `;
        }
        const clean = transcript.trim();
        if (clean) {
          setInput((prev) => (prev.trim() ? `${prev.trim()} ${clean}` : clean));
        }
      };

      recognition.onerror = () => {
        setListening(false);
        recognitionRef.current = null;
        setVoiceNotice(s.voiceError);
      };

      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setVoiceNotice(s.voiceError);
    }
  };

  const shopContext = useMemo(() => {
    const mapSnap = (p: ShopProductDoc) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      barcode: p.barcode,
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

    for (const sale of sales) {
      const dt = sale.createdAt?.toDate?.() ?? now;
      if (dt >= startToday) todaySales += sale.grandTotal;
      if (dt >= startWeek) weekSales += sale.grandTotal;
      if (dt >= startMonth) monthSales += sale.grandTotal;
      totalUnitsSold += sale.itemCount;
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
      products: products.slice(0, 80).map(mapSnap),
      todaySales: Number(todaySales.toFixed(2)),
      weekSales: Number(weekSales.toFixed(2)),
      monthSales: Number(monthSales.toFixed(2)),
      totalSalesCount: sales.length,
      totalUnitsSold,
      totalPurchases,
    };
  }, [shop, products, sales, purchases]);

  const executeAssistantAction = async (
    action: AssistantAction
  ): Promise<{ actionBadge?: string; pendingDelete?: PendingDeleteState; error?: string }> => {
    if (action.type === 'add_product') {
      await createProductRecord(
        shopId,
        {
          sku: `AI-${Date.now().toString().slice(-5)}`,
          name: action.name,
          category: action.category || 'General',
          unit: action.unit || 'pcs',
          barcode: action.barcode || '',
          imageUrl: '',
          purchasePrice: action.purchasePrice,
          sellingPrice: action.sellingPrice,
          gstRate: 0,
          quantity: action.quantity,
          minStockLevel: shop.defaultLowStockThreshold || 5,
          supplierName: '',
          mfgDate: '',
          expiryDate: action.expiryDate || '',
        },
        notifications,
        'initial'
      );
      const badge = s.itemAddedNote(action.name);
      onNotify?.(badge, 'success');
      return { actionBadge: badge };
    }

    if (action.type === 'update_product') {
      const target =
        productsRef.current.find((p) => p.id === action.productId) ||
        productsRef.current.find(
          (p) => p.name.trim().toLowerCase() === action.productName.trim().toLowerCase()
        );
      if (!target) {
        return { error: `Could not find "${action.productName}" in inventory.` };
      }

      const priceChanged =
        (action.sellingPrice !== null && action.sellingPrice !== target.sellingPrice) ||
        (action.purchasePrice !== null && action.purchasePrice !== target.purchasePrice);

      if (priceChanged) {
        const nextQty =
          action.quantity === null
            ? target.quantity
            : action.quantityMode === 'delta'
            ? Math.max(0, target.quantity + action.quantity)
            : Math.max(0, action.quantity);
        await updateProductRecord(
          shopId,
          target,
          {
            sku: target.sku,
            name: target.name,
            category: target.category,
            unit: target.unit,
            barcode: target.barcode,
            imageUrl: target.imageUrl,
            purchasePrice: action.purchasePrice ?? target.purchasePrice,
            sellingPrice: action.sellingPrice ?? target.sellingPrice,
            gstRate: target.gstRate,
            quantity: nextQty,
            minStockLevel: target.minStockLevel,
            supplierName: target.supplierName,
            mfgDate: target.mfgDate || '',
            expiryDate: target.expiryDate,
          },
          notifications
        );
      } else if (action.quantity !== null) {
        await adjustProductStock(
          shopId,
          target,
          action.quantity,
          action.quantityMode,
          'Updated via Smart Shop Assistant',
          notifications
        );
      }

      const badge = s.itemUpdatedNote(target.name);
      onNotify?.(badge, 'success');
      return { actionBadge: badge };
    }

    if (action.type === 'delete_product') {
      const target =
        productsRef.current.find((p) => p.id === action.productId) ||
        productsRef.current.find(
          (p) => p.name.trim().toLowerCase() === action.productName.trim().toLowerCase()
        );
      if (!target) {
        return { error: `Could not find "${action.productName}" in inventory.` };
      }
      return {
        pendingDelete: {
          productId: target.id,
          productName: target.name,
          quantity: target.quantity,
          unit: target.unit,
          status: 'pending',
        },
      };
    }

    return {};
  };

  const handleConfirmDelete = async (msgId: string, pending: PendingDeleteState) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.pendingDelete
          ? { ...m, pendingDelete: { ...m.pendingDelete, status: 'deleting' } }
          : m
      )
    );
    try {
      await deleteProductRecord(shopId, pending.productId, notifications);
      const badge = s.itemDeletedNote(pending.productName);
      onNotify?.(badge, 'success');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.pendingDelete
            ? {
                ...m,
                actionBadge: badge,
                pendingDelete: { ...m.pendingDelete, status: 'deleted' },
              }
            : m
        )
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to delete item.';
      onNotify?.(errMsg, 'error');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.pendingDelete
            ? { ...m, pendingDelete: { ...m.pendingDelete, status: 'pending' } }
            : m
        )
      );
    }
  };

  const handleCancelDelete = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.pendingDelete
          ? { ...m, pendingDelete: { ...m.pendingDelete, status: 'cancelled' } }
          : m
      )
    );
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
    }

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
        action?: AssistantAction | null;
        mode?: 'ai' | 'fallback';
        error?: string;
      };

      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Unable to get a response from Smart Shop Assistant.');
      }

      let actionBadge: string | undefined;
      let pendingDelete: PendingDeleteState | undefined;
      let replyText = data.reply;

      if (data.action) {
        try {
          const outcome = await executeAssistantAction(data.action);
          actionBadge = outcome.actionBadge;
          pendingDelete = outcome.pendingDelete;
          if (outcome.error) {
            replyText = outcome.error;
          }
        } catch (execErr) {
          const msg = execErr instanceof Error ? execErr.message : 'Could not update inventory.';
          onNotify?.(msg, 'error');
          replyText = msg;
        }
      }

      setMode(data.mode ?? 'fallback');
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: replyText,
          mode: data.mode ?? 'fallback',
          actionBadge,
          pendingDelete,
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
    <div className="flex flex-col h-full min-h-0">
      {/* Pinned Header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#111827] truncate">
              {t.assistantName}
            </div>
            <div className="text-[11px] text-[#4B5563] truncate">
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
            className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Quick Suggestions */}
      <div className="px-3 py-2 border-b border-slate-200 bg-[#F4F6F8] flex gap-1.5 overflow-x-auto shrink-0">
        {QUICK_PROMPTS[language].slice(0, variant === 'page' ? 6 : 4).map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(prompt)}
            className="px-2.5 py-1.5 text-xs font-medium text-[#111827] bg-white border border-slate-200 hover:border-[#0F766E] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Scrollable Message List */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3 bg-[#F4F6F8]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[#0F766E] text-white'
                  : m.mode === 'error'
                  ? 'bg-red-50 text-[#991B1B] border border-[#FECACA]'
                  : 'bg-white text-[#111827] border border-[#D1D5DB]'
              }`}
            >
              <div>{m.text}</div>

              {m.actionBadge && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{m.actionBadge}</span>
                </div>
              )}

              {m.pendingDelete && m.pendingDelete.status === 'pending' && (
                <div className="mt-2.5 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] space-y-2.5">
                  <div className="text-xs font-semibold text-[#991B1B] flex items-start gap-2">
                    <Trash2 className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                    <span>
                      {s.deleteConfirmPrompt(m.pendingDelete.productName)} (
                      {m.pendingDelete.quantity} {m.pendingDelete.unit})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleConfirmDelete(m.id, m.pendingDelete!)}
                      className="min-h-[40px] flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {s.confirmDeleteBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancelDelete(m.id)}
                      className="min-h-[40px] flex-1 px-3 py-1.5 text-xs font-semibold text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {s.cancelActionBtn}
                    </button>
                  </div>
                </div>
              )}

              {m.pendingDelete && m.pendingDelete.status === 'deleting' && (
                <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#991B1B] font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.loading}</span>
                </div>
              )}

              {m.pendingDelete && m.pendingDelete.status === 'cancelled' && (
                <div className="mt-2 text-xs text-[#6B7280] font-medium">
                  {s.cancelActionBtn}
                </div>
              )}

              <div
                className={`mt-1 text-[10px] ${
                  m.role === 'user' ? 'text-teal-100' : 'text-[#6B7280]'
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
            <div className="px-3.5 py-2.5 rounded-xl bg-white border border-[#D1D5DB] text-xs text-[#4B5563] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>{t.loading}</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Inline listening / voice notice bar */}
      {(listening || voiceNotice) && (
        <div className="shrink-0 px-3 py-1.5 border-t border-slate-200 bg-white flex items-center gap-2 text-xs">
          {listening ? (
            <>
              <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse shrink-0" />
              <span className="font-medium text-[#111827]">{s.voiceListening}</span>
            </>
          ) : (
            <span className="font-medium text-[#B45309]">{voiceNotice}</span>
          )}
        </div>
      )}

      {/* Pinned Bottom Input Bar with Voice Mic */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="shrink-0 p-3 border-t border-[#D1D5DB] bg-white flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          disabled={sending}
          aria-label={listening ? s.voiceStop : s.voiceStart}
          title={listening ? s.voiceStop : s.voiceStart}
          className={`w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border cursor-pointer shrink-0 transition-colors disabled:opacity-50 ${
            listening
              ? 'bg-[#DC2626] text-white border-[#DC2626]'
              : 'bg-white text-[#0F766E] border-[#0F766E] hover:bg-[#F0FDFA]'
          }`}
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.assistantPlaceholder}
          disabled={sending}
          className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-sm sm:text-base bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F766E]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{t.send}</span>
        </button>
      </form>
    </div>
  );

  if (variant === 'page') {
    return (
      <div className="space-y-4">
        <div className="border-b border-[#D1D5DB] pb-3">
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            {t.assistantName}
          </h1>
          <p className="text-xs text-[#4B5563] mt-1">{t.assistantSub}</p>
        </div>
        <div className="h-[calc(100dvh-11rem)] sm:h-[calc(100dvh-13rem)] min-h-[420px] flex flex-col rounded-xl border border-[#D1D5DB] overflow-hidden bg-white">
          {chatBody}
        </div>
      </div>
    );
  }

  // Floating widget on every page
  return (
    <div className="fixed bottom-4 right-4 z-40 print:hidden">
      {open ? (
        <div className="w-[calc(100vw-2rem)] sm:w-96 h-[500px] max-h-[75dvh] flex flex-col rounded-2xl border border-[#D1D5DB] shadow-2xl overflow-hidden bg-white">
          {chatBody}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-sm font-semibold shadow-lg cursor-pointer transition-transform hover:scale-[1.02]"
          aria-label={t.assistantName}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.assistantName}</span>
        </button>
      )}
    </div>
  );
};

