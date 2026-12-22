import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, QrCode, Settings } from 'lucide-react';
import { formatINR } from '../data/initialData';
import { COMMERCE_I18N } from '../i18n/commerceTranslations';
import { buildUpiUri, isValidUpiId } from '../lib/commerceUtils';
import { AppLanguage } from '../types/shop';

interface UpiQrCardProps {
  upiId?: string;
  upiPayeeName?: string;
  shopName: string;
  amount: number;
  invoiceNote: string;
  language: AppLanguage;
  onGoToSettings: () => void;
  onCopied: (msg: string) => void;
}

export const UpiQrCard: React.FC<UpiQrCardProps> = ({
  upiId,
  upiPayeeName,
  shopName,
  amount,
  invoiceNote,
  language,
  onGoToSettings,
  onCopied,
}) => {
  const c = COMMERCE_I18N[language];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const cleanUpi = (upiId ?? '').trim();
  const validUpi = Boolean(cleanUpi) && isValidUpiId(cleanUpi);
  const payeeName = (upiPayeeName ?? '').trim() || shopName.trim() || 'Shop';

  const upiUri =
    validUpi && amount > 0
      ? buildUpiUri({ upiId: cleanUpi, payeeName, amount, note: invoiceNote })
      : '';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !upiUri) return;
    let cancelled = false;

    void QRCode.toCanvas(
      canvas,
      upiUri,
      {
        width: 210,
        margin: 4,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      },
      (err) => {
        if (err && !cancelled) {
          console.error('UPI QR render error:', err);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [upiUri]);

  if (!validUpi) {
    return (
      <div className="rounded-xl border border-dashed border-[#99F6E4] bg-[#F0FDFA] p-4 text-center space-y-2.5">
        <div className="w-10 h-10 mx-auto rounded-lg bg-white border border-[#99F6E4] text-[#0F766E] flex items-center justify-center">
          <QrCode className="w-5 h-5" />
        </div>
        <div>
          <div className="text-sm font-bold text-[#111827]">{c.upiNotConfiguredTitle}</div>
          <p className="text-xs text-[#4B5563] mt-0.5">{c.upiNotConfiguredBody}</p>
        </div>
        <button
          type="button"
          onClick={onGoToSettings}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{c.setupUpiBtn}</span>
        </button>
      </div>
    );
  }

  if (amount <= 0) return null;

  const handleCopyUpi = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cleanUpi);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = cleanUpi;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      onCopied(c.copiedToast);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4 space-y-3 text-center">
      <div className="flex items-center justify-between gap-2 text-left">
        <div>
          <div className="text-xs font-bold text-[#0F766E] uppercase tracking-wide">
            {c.upiQrTitle}
          </div>
          <div className="text-xs text-[#374151] font-medium truncate">{payeeName}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[11px] text-[#4B5563]">{c.upiAmountToPay}</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[#111827]">
            {formatINR(amount)}
          </div>
        </div>
      </div>

      {/* Pure white high-contrast QR container with generous quiet zone */}
      <div className="inline-flex items-center justify-center p-2.5 bg-white rounded-xl border border-[#D1D5DB] shadow-xs mx-auto">
        <canvas ref={canvasRef} className="block rounded-md" aria-label="UPI payment QR code" />
      </div>

      <div className="flex items-center justify-center gap-2 flex-wrap">
        <span className="px-2.5 py-1 rounded-md bg-white border border-[#D1D5DB] text-xs font-mono font-semibold text-[#111827]">
          {cleanUpi}
        </span>
        <button
          type="button"
          onClick={() => void handleCopyUpi()}
          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
            copied
              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
              : 'bg-white border-[#D1D5DB] text-[#111827] hover:bg-[#F4F6F8]'
          }`}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? c.copiedToast : c.copyUpiId}</span>
        </button>
      </div>

      <a
        href={upiUri}
        className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0F766E] bg-white hover:bg-[#CCFBF1] border border-[#0F766E] rounded-lg transition-colors"
      >
        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        <span>{c.openUpiApp}</span>
      </a>

      <p className="text-[11px] font-medium text-[#92400E] bg-[#FFFBEB] border border-[#FCD34D] rounded-lg px-2.5 py-1.5">
        {c.upiVerifyHint}
      </p>
    </div>
  );
};
