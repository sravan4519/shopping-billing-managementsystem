import React, { useMemo, useState } from 'react';
import { CheckCircle2, Phone, Plus, Trash2, Wallet } from 'lucide-react';
import { formatINR } from '../data/initialData';
import { addUdhaarEntry, deleteUdhaarEntry, markUdhaarPaid } from '../lib/shopService';
import { AppLanguage, UdhaarDoc } from '../types/shop';
import { ConfirmDialog } from './ConfirmDialog';

interface ShopUdhaarViewProps {
  shopId: string;
  language: AppLanguage;
  entries: UdhaarDoc[];
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const ShopUdhaarView: React.FC<ShopUdhaarViewProps> = ({
  shopId,
  language,
  entries,
  onNotify,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'paid' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UdhaarDoc | null>(null);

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
      });
      setCustomerName('');
      setPhone('');
      setAmount('');
      setNote('');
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

  return (
    <div className="space-y-6 pb-6">
      <div className="border-b border-[#D1D5DB] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{heading}</h1>
        <p className="text-sm text-[#4B5563] mt-1">{subheading}</p>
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
        <button
          type="submit"
          disabled={saving}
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
                  <div className="min-w-0 space-y-1">
                    <div className="text-base font-bold text-[#111827] truncate">
                      {entry.customerName}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#4B5563]">
                      {entry.phone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3.5 h-3.5" />
                          {entry.phone}
                        </span>
                      )}
                      {entry.note && <span>{entry.note}</span>}
                      {isPaid && entry.paidDate && (
                        <span className="text-[#15803D] font-medium">
                          Paid on {entry.paidDate}
                        </span>
                      )}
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
