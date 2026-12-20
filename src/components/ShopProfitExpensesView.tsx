import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Plus,
  Save,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { formatINR } from '../data/initialData';
import { addExtraExpense, deleteExtraExpense, saveMonthlyExpense } from '../lib/shopService';
import {
  AppLanguage,
  ExtraExpenseDoc,
  MonthlyExpenseDoc,
  PurchaseDoc,
  SaleDoc,
} from '../types/shop';

interface ShopProfitExpensesViewProps {
  shopId: string;
  language: AppLanguage;
  sales: SaleDoc[];
  purchases: PurchaseDoc[];
  monthlyExpenses: MonthlyExpenseDoc[];
  extraExpenses: ExtraExpenseDoc[];
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function getMonthFromTimestamp(ts?: { toDate?: () => Date }): string {
  const dt = ts?.toDate?.();
  if (!dt) return getCurrentMonthKey();
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export const ShopProfitExpensesView: React.FC<ShopProfitExpensesViewProps> = ({
  shopId,
  language,
  sales,
  purchases,
  monthlyExpenses,
  extraExpenses,
  onNotify,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);

  // Saved fixed expense form state
  const [rent, setRent] = useState('0');
  const [electricity, setElectricity] = useState('0');
  const [staffSalary, setStaffSalary] = useState('0');
  const [transport, setTransport] = useState('0');
  const [savingFixed, setSavingFixed] = useState(false);

  // Custom extra expense form
  const [extraLabel, setExtraLabel] = useState('');
  const [extraAmount, setExtraAmount] = useState('');
  const [addingExtra, setAddingExtra] = useState(false);

  // Quick What-If Calculator (never saved)
  const [whatIfSales, setWhatIfSales] = useState('');
  const [whatIfPurchases, setWhatIfPurchases] = useState('');
  const [whatIfExpenses, setWhatIfExpenses] = useState('');

  const heading =
    language === 'te'
      ? 'లాభం & ఖర్చుల లెక్క (Profit & Expenses)'
      : language === 'hi'
      ? 'लाभ, हानि और खर्च (Profit & Expenses)'
      : 'Profit, Loss & Expenses';

  const subheading =
    language === 'te'
      ? 'నెలవారీ అద్దె, కరెంట్, జీతం, ఇతర ఖర్చులు నమోదు చేసి నిజమైన లాభం/నష్టం చూడండి.'
      : language === 'hi'
      ? 'किराया, बिजली, वेतन और अन्य खर्च दर्ज करें और महीने का असली लाभ या हानि जानें।'
      : 'Save monthly shop expenses to calculate your real net profit or loss from sales and purchases.';

  // Hydrate form whenever month or Firestore monthlyExpenses changes
  const savedMonthDoc = useMemo(
    () => monthlyExpenses.find((m) => m.month === selectedMonth) ?? null,
    [monthlyExpenses, selectedMonth]
  );

  useEffect(() => {
    setRent(String(savedMonthDoc?.rent ?? 0));
    setElectricity(String(savedMonthDoc?.electricity ?? 0));
    setStaffSalary(String(savedMonthDoc?.staffSalary ?? 0));
    setTransport(String(savedMonthDoc?.transport ?? 0));
  }, [savedMonthDoc, selectedMonth]);

  const monthExtras = useMemo(
    () => extraExpenses.filter((e) => e.month === selectedMonth),
    [extraExpenses, selectedMonth]
  );

  const financials = useMemo(() => {
    const monthlySales = sales
      .filter((s) => getMonthFromTimestamp(s.createdAt) === selectedMonth)
      .reduce((sum, s) => sum + s.grandTotal, 0);

    const monthlyPurchases = purchases
      .filter((p) => getMonthFromTimestamp(p.createdAt) === selectedMonth)
      .reduce((sum, p) => sum + p.totalCost, 0);

    const fixedTotal =
      (Number(savedMonthDoc?.rent) || 0) +
      (Number(savedMonthDoc?.electricity) || 0) +
      (Number(savedMonthDoc?.staffSalary) || 0) +
      (Number(savedMonthDoc?.transport) || 0);

    const extraTotal = monthExtras.reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = Number((fixedTotal + extraTotal).toFixed(2));
    const totalInvestment = Number((monthlyPurchases + totalExpenses).toFixed(2));
    const netProfit = Number((monthlySales - monthlyPurchases - totalExpenses).toFixed(2));

    return {
      monthlySales: Number(monthlySales.toFixed(2)),
      monthlyPurchases: Number(monthlyPurchases.toFixed(2)),
      totalExpenses,
      totalInvestment,
      netProfit,
      fixedTotal,
      extraTotal,
    };
  }, [sales, purchases, savedMonthDoc, monthExtras, selectedMonth]);

  const handleSaveFixed = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFixed(true);
    try {
      await saveMonthlyExpense(shopId, selectedMonth, {
        rent: Math.max(0, Number(rent) || 0),
        electricity: Math.max(0, Number(electricity) || 0),
        staffSalary: Math.max(0, Number(staffSalary) || 0),
        transport: Math.max(0, Number(transport) || 0),
      });
      onNotify(`Saved expenses for ${formatMonthLabel(selectedMonth)}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save expenses.', 'error');
    } finally {
      setSavingFixed(false);
    }
  };

  const handleAddExtra = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(extraAmount);
    if (!extraLabel.trim() || Number.isNaN(amt) || amt <= 0) {
      onNotify('Enter an expense name and positive amount.', 'info');
      return;
    }
    setAddingExtra(true);
    try {
      await addExtraExpense(shopId, selectedMonth, extraLabel.trim(), amt);
      setExtraLabel('');
      setExtraAmount('');
      onNotify('Expense added.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to add expense.', 'error');
    } finally {
      setAddingExtra(false);
    }
  };

  const handleDeleteExtra = async (id: string) => {
    try {
      await deleteExtraExpense(shopId, id);
      onNotify('Expense removed.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete expense.', 'error');
    }
  };

  const whatIfResult = useMemo(() => {
    const s = Number(whatIfSales) || 0;
    const p = Number(whatIfPurchases) || 0;
    const x = Number(whatIfExpenses) || 0;
    return Number((s - p - x).toFixed(2));
  }, [whatIfSales, whatIfPurchases, whatIfExpenses]);

  const isProfit = financials.netProfit >= 0;

  return (
    <div className="space-y-6 pb-6">
      {/* Header + Month Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#D1D5DB] pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{heading}</h1>
          <p className="text-sm text-[#4B5563] mt-1">{subheading}</p>
        </div>

        <div className="inline-flex items-center gap-1 bg-white border border-[#D1D5DB] rounded-lg p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
            className="p-2 rounded-md hover:bg-[#F4F6F8] cursor-pointer text-[#111827]"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-bold text-[#111827] min-w-[140px] text-center whitespace-nowrap">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
            className="p-2 rounded-md hover:bg-[#F4F6F8] cursor-pointer text-[#111827]"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Big P&L Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ds-fade-up ds-delay-1 bg-white border border-[#D1D5DB] rounded-lg p-5">
          <div className="text-sm font-medium text-[#4B5563]">Total Investment</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#111827]">
            {formatINR(financials.totalInvestment)}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] font-mono">
            Purchases {formatINR(financials.monthlyPurchases)} + Exp
          </div>
        </div>

        <div className="ds-fade-up ds-delay-2 bg-white border border-[#D1D5DB] rounded-lg p-5">
          <div className="text-sm font-medium text-[#4B5563]">Monthly Sales Revenue</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F766E]">
            {formatINR(financials.monthlySales)}
          </div>
          <div className="mt-1 text-xs text-[#6B7280]">Pulled from recorded sales</div>
        </div>

        <div className="ds-fade-up ds-delay-3 bg-white border border-[#D1D5DB] rounded-lg p-5">
          <div className="text-sm font-medium text-[#4B5563]">Total Monthly Expenses</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#111827]">
            {formatINR(financials.totalExpenses)}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] font-mono">
            Fixed {formatINR(financials.fixedTotal)} + Other {formatINR(financials.extraTotal)}
          </div>
        </div>

        <div
          className={`ds-fade-up ds-delay-4 bg-white border-2 rounded-lg p-5 ${
            isProfit ? 'border-[#15803D]' : 'border-[#DC2626]'
          }`}
        >
          <div className="flex items-center justify-between text-sm font-semibold text-[#374151]">
            <span>{isProfit ? 'Net Profit' : 'Net Loss'}</span>
            {isProfit ? (
              <TrendingUp className="w-5 h-5 text-[#15803D]" />
            ) : (
              <TrendingDown className="w-5 h-5 text-[#DC2626]" />
            )}
          </div>
          <div
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              isProfit ? 'text-[#15803D]' : 'text-[#DC2626]'
            }`}
          >
            {isProfit ? '' : '− '}
            {formatINR(Math.abs(financials.netProfit))}
          </div>
          <div className="mt-1 text-xs text-[#6B7280]">Sales − Purchases − Expenses</div>
        </div>
      </div>

      {/* Fixed Expenses Form + Other Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveFixed}
          className="bg-white border border-[#D1D5DB] rounded-lg p-5 space-y-4"
        >
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold text-[#111827]">
              Fixed Monthly Expenses ({formatMonthLabel(selectedMonth)})
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Saved securely to your shop account.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1">
                Shop Rent (₹)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={rent}
                onChange={(e) => setRent(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1">
                Electricity / Current Bill (₹)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={electricity}
                onChange={(e) => setElectricity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1">
                Staff Salary (₹, optional)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={staffSalary}
                onChange={(e) => setStaffSalary(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1">
                Transport / Delivery (₹, optional)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={transport}
                onChange={(e) => setTransport(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingFixed}
            className="ds-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingFixed ? 'Saving...' : 'Save Monthly Expenses'}
          </button>
        </form>

        {/* Other Custom Expenses */}
        <section className="bg-white border border-[#D1D5DB] rounded-lg p-5 space-y-4">
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold text-[#111827]">Other Expenses</h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Add custom bills like tea, packaging, repairs, or Wi-Fi.
            </p>
          </div>

          <form onSubmit={handleAddExtra} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              placeholder="Expense name (e.g. Packaging)"
              value={extraLabel}
              onChange={(e) => setExtraLabel(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
            <input
              type="number"
              min="1"
              step="0.01"
              placeholder="₹ Amount"
              value={extraAmount}
              onChange={(e) => setExtraAmount(e.target.value)}
              className="w-full sm:w-32 px-3.5 py-2.5 text-sm font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
            <button
              type="submit"
              disabled={addingExtra}
              className="ds-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>

          {monthExtras.length === 0 ? (
            <p className="text-sm text-[#6B7280] py-6 text-center">
              No other expenses added for {formatMonthLabel(selectedMonth)}.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB] max-h-60 overflow-y-auto">
              {monthExtras.map((exp) => (
                <div
                  key={exp.id}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <span className="font-medium text-[#111827] truncate">{exp.label}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono font-bold text-[#111827] tabular-nums">
                      {formatINR(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteExtra(exp.id)}
                      className="p-1 text-[#6B7280] hover:text-[#DC2626] cursor-pointer"
                      aria-label={`Delete ${exp.label}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Quick What-If Profit Calculator */}
      <section className="bg-white border border-[#D1D5DB] rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
          <Calculator className="w-5 h-5 text-[#0F766E]" />
          <div>
            <h2 className="text-base font-bold text-[#111827]">Quick What-If Profit Calculator</h2>
            <p className="text-xs text-[#6B7280]">
              Try sample numbers anytime—this does not change your saved shop data.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-[#374151] mb-1">
              Sample Sales (₹)
            </label>
            <input
              type="number"
              min={0}
              placeholder="e.g. 150000"
              value={whatIfSales}
              onChange={(e) => setWhatIfSales(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#374151] mb-1">
              Sample Stock Cost (₹)
            </label>
            <input
              type="number"
              min={0}
              placeholder="e.g. 100000"
              value={whatIfPurchases}
              onChange={(e) => setWhatIfPurchases(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#374151] mb-1">
              Sample Expenses (₹)
            </label>
            <input
              type="number"
              min={0}
              placeholder="e.g. 18000"
              value={whatIfExpenses}
              onChange={(e) => setWhatIfExpenses(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base font-mono bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <div className="p-3 rounded-lg bg-[#F4F6F8] border border-[#D1D5DB]">
            <div className="text-xs font-medium text-[#4B5563]">
              Estimated {whatIfResult >= 0 ? 'Profit' : 'Loss'}
            </div>
            <div
              className={`text-xl font-bold font-mono tabular-nums ${
                whatIfResult >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
              }`}
            >
              {whatIfResult >= 0 ? '' : '− '}
              {formatINR(Math.abs(whatIfResult))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
