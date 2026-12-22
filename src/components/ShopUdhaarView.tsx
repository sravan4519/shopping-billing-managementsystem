import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Camera, Check, CheckCircle2, Copy, Download, Loader2, MessageCircle, Phone, Plus, Trash2, Wallet, X } from 'lucide-react';
import { formatINR } from '../data/initialData';
import { COMMERCE_I18N } from '../i18n/commerceTranslations';
import { exportUdhaarCsvFile } from '../lib/commerceUtils';
import { compressCustomerAvatar, compressPhotoForFaceCheck, sanitizeImageUrl } from '../lib/imageUtils';
import { addUdhaarEntry, deleteUdhaarEntry, markUdhaarPaid } from '../lib/shopService';
import { AppLanguage, UdhaarDoc } from '../types/shop';
import { ConfirmDialog } from './ConfirmDialog';

function normalizeIndianPhone(raw: string): { display: string; tel: string; wa: string } | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;

  if (digits.length === 10 && !hasPlus) {
    return { display: trimmed, tel: `+91${digits}`, wa: `91${digits}` };
  }
  if (digits.length === 11 && digits.startsWith('0') && !hasPlus) {
    const mobile = digits.slice(1);
    return { display: trimmed, tel: `+91${mobile}`, wa: `91${mobile}` };
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return { display: trimmed, tel: `+${digits}`, wa: digits };
  }
  if (hasPlus) {
    return { display: trimmed, tel: `+${digits}`, wa: digits };
  }
  return { display: trimmed, tel: digits, wa: digits };
}

function buildWhatsAppReminder(params: {
  customerName: string;
  amount: number;
  shopName?: string;
  language: AppLanguage;
}): string {
  const amountText = formatINR(params.amount);
  const shop = params.shopName?.trim() || 'DukanSmart';
  if (params.language === 'te') {
    return `నమస్కారం ${params.customerName} గారు, ${shop} వద్ద మీ బాకీ (ఉధార్) మొత్తం ${amountText} పెండింగ్‌లో ఉంది. వీలున్నప్పుడు చెల్లించమని వినయంగా కోరుతున్నాము. ధన్యవాదాలు!`;
  }
  if (params.language === 'hi') {
    return `नमस्ते ${params.customerName} जी, ${shop} पर आपका बकाया (उधार) राशि ${amountText} लंबित है। कृपया सुविधा अनुसार भुगतान करने की कृपा करें। धन्यवाद!`;
  }
  return `Namaste ${params.customerName}, this is a polite reminder from ${shop} that your pending Udhaar balance is ${amountText}. Kindly settle it at your convenience. Thank you!`;
}

function getInitials(name: string): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return '?';
  return cleaned.charAt(0).toUpperCase();
}

const CustomerAvatar: React.FC<{
  name: string;
  src?: string;
  sizeClass?: string;
  textClass?: string;
}> = ({ name, src, sizeClass = 'w-11 h-11', textClass = 'text-base' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeSrc = sanitizeImageUrl(src);

  React.useEffect(() => {
    setImgFailed(false);
  }, [safeSrc]);

  if (safeSrc && !imgFailed) {
    return (
      <img
        src={safeSrc}
        alt={name || 'Customer'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-[#D1D5DB] bg-[#F4F6F8] shrink-0`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] font-bold ${textClass} flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
};

interface ShopUdhaarViewProps {
  shopId: string;
  shopName?: string;
  language: AppLanguage;
  entries: UdhaarDoc[];
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const ShopUdhaarView: React.FC<ShopUdhaarViewProps> = ({
  shopId,
  shopName,
  language,
  entries,
  onNotify,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoVerified, setPhotoVerified] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'paid' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UdhaarDoc | null>(null);

  const handleCopyPhone = async (entryId: string, rawPhone: string) => {
    const norm = normalizeIndianPhone(rawPhone);
    const text = norm?.tel || rawPhone.replace(/[\s\-()]/g, '').trim();
    if (!text) return;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedId(entryId);
      onNotify('Copied!', 'success');
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === entryId ? null : curr));
      }, 1800);
    } else {
      onNotify('Could not copy number.', 'error');
    }
  };

  const photoLabels =
    language === 'te'
      ? {
          addPhoto: 'ఫోటో జోడించు',
          changePhoto: 'ఫోటో మార్చు',
          removePhoto: 'తీసివేయి',
          optional: 'కస్టమర్ ఫోటో (మనిషి ఫోటో మాత్రమే, ఐచ్ఛికం)',
          processing: 'మనిషి ఫోటోనా అని తనిఖీ చేస్తోంది...',
          verified: 'మనిషి ఫోటో నిర్ధారించబడింది',
          notHuman: 'దయచేసి స్పష్టమైన మనిషి ఫోటోను మాత్రమే అప్‌లోడ్ చేయండి (వస్తువులు, జంతువులు లేదా కార్టూన్లు అనుమతించబడవు).',
          verifyFailed: 'ఫోటోను తనిఖీ చేయలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.',
        }
      : language === 'hi'
      ? {
          addPhoto: 'फोटो जोड़ें',
          changePhoto: 'फोटो बदलें',
          removePhoto: 'हटाएं',
          optional: 'ग्राहक फोटो (केवल व्यक्ति की फोटो, वैकल्पिक)',
          processing: 'व्यक्ति की फोटो जाँची जा रही है...',
          verified: 'व्यक्ति की फोटो सत्यापित',
          notHuman: 'कृपया केवल किसी असली व्यक्ति की साफ़ फोटो अपलोड करें (सामान, जानवर या कार्टून स्वीकार नहीं हैं)।',
          verifyFailed: 'फोटो सत्यापित नहीं हो सकी। कृपया फिर से प्रयास करें।',
        }
      : {
          addPhoto: 'Add Photo',
          changePhoto: 'Change Photo',
          removePhoto: 'Remove',
          optional: 'Customer Photo (real human only, optional)',
          processing: 'Checking if human...',
          verified: 'Human photo verified',
          notHuman: 'Please upload a clear photo of a real person (products, objects, animals, or cartoons are not allowed).',
          verifyFailed: 'Could not verify photo right now. Please try again.',
        };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingPhoto(true);
    setPhotoError('');
    try {
      const checkPayload = await compressPhotoForFaceCheck(file);
      const res = await fetch('/api/udhaar/verify-human', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: checkPayload.base64Data,
          mimeType: checkPayload.mimeType,
          language,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        isHuman?: boolean;
        faceCount?: number;
        reason?: string;
        error?: string;
      };

      if (!res.ok) {
        const errMsg = data.error || photoLabels.verifyFailed;
        setPhotoError(errMsg);
        onNotify(errMsg, 'error');
        return;
      }

      if (!data.isHuman || (data.faceCount ?? 0) < 1) {
        const rejectMsg = data.reason
          ? `${data.reason} ${photoLabels.notHuman}`
          : photoLabels.notHuman;
        setPhotoError(rejectMsg);
        onNotify(rejectMsg, 'error');
        return;
      }

      const compressed = await compressCustomerAvatar(file);
      setPhotoUrl(compressed);
      setPhotoVerified(true);
      setPhotoError('');
      onNotify(photoLabels.verified, 'success');
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : photoLabels.verifyFailed;
      setPhotoError(errMsg);
      onNotify(errMsg, 'error');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const heading =
    language === 'te'
      ? 'కస్టమర్ అప్పు (ఉధార్) పుస్తకం'
      : language === 'hi'
      ? 'ग्राहक उधार खाता (Udhaar)'
      : 'Customer Credit (Udhaar)';

  const subheading =
    language === 'te'
      ? 'ఎవరి దగ్గర ఎంత రావాలో నమోదు చేయండి మరియు చెల్లించిన వెంటనే "Paid" గుర్తించండి.'
      : language === 'hi'
      ? 'किस ग्राहक से कितना लेना है लिखें और पैसे मिलने पर "Paid" करें।'
      : 'Record customer credit balances, phone numbers, and mark them paid when settled.';

  const stats = useMemo(() => {
    let pendingAmount = 0;
    let pendingCount = 0;
    let paidAmount = 0;
    let paidCount = 0;
    for (const e of entries) {
      if (e.status === 'pending') {
        pendingAmount += e.amount;
        pendingCount += 1;
      } else {
        paidAmount += e.amount;
        paidCount += 1;
      }
    }
    return { pendingAmount, pendingCount, paidAmount, paidCount };
  }, [entries]);

  const filtered = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((e) => e.status === filter);
  }, [entries, filter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!customerName.trim() || Number.isNaN(amt) || amt <= 0) {
      onNotify('Enter customer name and a valid amount.', 'info');
      return;
    }
    setSaving(true);
    try {
      await addUdhaarEntry(shopId, {
        customerName: customerName.trim(),
        phone: phone.trim(),
        amount: amt,
        note: note.trim(),
        ...(photoUrl ? { photoUrl } : {}),
      });
      setCustomerName('');
      setPhone('');
      setAmount('');
      setNote('');
      setPhotoUrl('');
      setPhotoVerified(false);
      setPhotoError('');
      onNotify('Udhaar entry saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save entry.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (entryId: string) => {
    setBusyId(entryId);
    try {
      await markUdhaarPaid(shopId, entryId);
      onNotify('Marked as paid.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update entry.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUdhaarEntry(shopId, deleteTarget.id);
      onNotify('Entry deleted.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete entry.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const c = COMMERCE_I18N[language];

  const handleExportUdhaarCsv = () => {
    const ok = exportUdhaarCsvFile(entries, language);
    if (ok) {
      onNotify(c.exportSuccessUdhaar, 'success');
    } else {
      onNotify(c.exportEmptyUdhaar, 'info');
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-[#D1D5DB] pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{heading}</h1>
          <p className="text-sm text-[#4B5563] mt-1">{subheading}</p>
        </div>
        <button
          type="button"
          onClick={handleExportUdhaarCsv}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111827] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#0F766E]" />
          <span>{c.exportUdhaarCsv}</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="ds-fade-up ds-delay-1 bg-white border border-[#DC2626] rounded-lg p-5">
          <div className="flex items-center justify-between text-sm font-semibold text-[#DC2626]">
            <span>Total To Collect (Pending)</span>
            <Wallet className="w-5 h-5" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#DC2626]">
            {formatINR(stats.pendingAmount)}
          </div>
          <div className="mt-1 text-xs text-[#6B7280]">{stats.pendingCount} pending customers</div>
        </div>

        <div className="ds-fade-up ds-delay-2 bg-white border border-[#D1D5DB] rounded-lg p-5">
          <div className="flex items-center justify-between text-sm font-semibold text-[#15803D]">
            <span>Total Collected (Paid)</span>
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#15803D]">
            {formatINR(stats.paidAmount)}
          </div>
          <div className="mt-1 text-xs text-[#6B7280]">{stats.paidCount} settled entries</div>
        </div>
      </div>

      {/* Add Udhaar Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-[#D1D5DB] rounded-lg p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-[#111827]">Add Customer Credit</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Customer name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="px-3.5 py-2.5 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
          />
          <input
            type="tel"
            placeholder="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="px-3.5 py-2.5 text-sm font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
          />
          <input
            type="number"
            required
            min="1"
            step="0.01"
            placeholder="₹ Amount owed"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="px-3.5 py-2.5 text-sm font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
          />
          <input
            type="text"
            placeholder="Note (e.g. Monthly groceries)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="px-3.5 py-2.5 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
          />
        </div>
        {/* Optional Customer Photo row with circular preview & human verification */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative shrink-0">
              <CustomerAvatar
                name={customerName}
                src={photoUrl}
                sizeClass="w-12 h-12"
                textClass="text-lg"
              />
              {photoUrl && photoVerified && (
                <span
                  title={photoLabels.verified}
                  className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#15803D] text-white border border-white flex items-center justify-center"
                >
                  <Check className="w-2.5 h-2.5" />
                </span>
              )}
              {photoUrl && (
                <button
                  type="button"
                  aria-label={photoLabels.removePhoto}
                  onClick={() => {
                    setPhotoUrl('');
                    setPhotoVerified(false);
                    setPhotoError('');
                  }}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white border border-[#D1D5DB] text-[#4B5563] hover:text-[#DC2626] hover:border-[#DC2626] flex items-center justify-center shadow-xs cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={(e) => void handlePhotoChange(e)}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <button
                type="button"
                disabled={processingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {processingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                <span>
                  {processingPhoto
                    ? photoLabels.processing
                    : photoUrl
                    ? photoLabels.changePhoto
                    : photoLabels.addPhoto}
                </span>
              </button>
              <span className="text-xs text-[#6B7280]">
                {photoUrl && photoVerified ? (
                  <span className="text-[#15803D] font-medium">{photoLabels.verified}</span>
                ) : (
                  photoLabels.optional
                )}
              </span>
            </div>
          </div>
          {photoError && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3 py-2 text-xs font-medium text-[#DC2626] bg-red-50 border border-[#FCA5A5] rounded-lg"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{photoError}</span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || processingPhoto}
          className="ds-btn inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer disabled:opacity-60"
        >
          <Plus className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Udhaar Entry'}
        </button>
      </form>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'pending', label: `Pending (${stats.pendingCount})` },
            { id: 'paid', label: `Paid (${stats.paidCount})` },
            { id: 'all', label: `All (${entries.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 text-sm font-semibold rounded-lg border cursor-pointer ${
              filter === tab.id
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#111827] border-[#D1D5DB] hover:bg-[#F4F6F8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Ledger List */}
      <section className="bg-white border border-[#D1D5DB] rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B7280]">
            No customer credit records in this view.
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {filtered.map((entry) => {
              const isPaid = entry.status === 'paid';
              return (
                <div
                  key={entry.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-[#F9FAFB]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CustomerAvatar
                      name={entry.customerName}
                      src={entry.photoUrl}
                      sizeClass="w-11 h-11"
                      textClass="text-base"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="text-base font-bold text-[#111827] truncate">
                        {entry.customerName}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#4B5563]">
                        {(() => {
                          const norm = normalizeIndianPhone(entry.phone);
                          if (!norm) return null;
                          const isCopied = copiedId === entry.id;
                          const callLabel =
                            language === 'te' ? 'కాల్' : language === 'hi' ? 'कॉल' : 'Call';
                          const waLabel =
                            language === 'te' ? 'రిమైండర్' : language === 'hi' ? 'रिमाइंडर' : 'WhatsApp';
                          const waText = buildWhatsAppReminder({
                            customerName: entry.customerName,
                            amount: entry.amount,
                            shopName,
                            language,
                          });
                          return (
                            <span className="inline-flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-[#374151]">{norm.display}</span>
                              <a
                                href={`tel:${norm.tel}`}
                                target="_top"
                                rel="noreferrer"
                                aria-label={`Call ${entry.customerName}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-md transition-colors whitespace-nowrap"
                              >
                                <Phone className="w-3.5 h-3.5 shrink-0" />
                                <span>{callLabel}</span>
                              </a>
                              {!isPaid && (
                                <a
                                  href={`https://wa.me/${norm.wa}?text=${encodeURIComponent(waText)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Send WhatsApp reminder to ${entry.customerName}`}
                                  title="Send WhatsApp payment reminder"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#86EFAC] rounded-md transition-colors whitespace-nowrap"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{waLabel}</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleCopyPhone(entry.id, entry.phone)}
                                aria-label={`Copy phone number for ${entry.customerName}`}
                                title="Copy number"
                                className={`inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors cursor-pointer ${
                                  isCopied
                                    ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                                    : 'bg-white border-[#D1D5DB] text-[#4B5563] hover:text-[#111827] hover:bg-[#F4F6F8]'
                                }`}
                              >
                                {isCopied ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </span>
                          );
                        })()}
                        {entry.note && <span>{entry.note}</span>}
                        {isPaid && entry.paidDate && (
                          <span className="text-[#15803D] font-medium">
                            Paid on {entry.paidDate}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div
                      className={`text-xl font-bold font-mono tabular-nums ${
                        isPaid ? 'text-[#15803D]' : 'text-[#DC2626]'
                      }`}
                    >
                      {formatINR(entry.amount)}
                    </div>

                    {!isPaid && (
                      <button
                        type="button"
                        disabled={busyId === entry.id}
                        onClick={() => handleMarkPaid(entry.id)}
                        className="ds-btn inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Mark Paid
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(entry)}
                      className="p-2 text-[#6B7280] hover:text-[#DC2626] rounded-lg cursor-pointer"
                      aria-label={`Delete ${entry.customerName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Entry"
        body={`Are you sure you want to delete ${deleteTarget?.customerName ?? ''}'s credit record?`}
        confirmLabel="Yes, Delete"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
