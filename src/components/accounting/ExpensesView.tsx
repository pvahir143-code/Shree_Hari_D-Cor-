import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Download, Plus, Search, Trash2, X } from 'lucide-react';
import type { ExpenseCategory, ExpenseRecord, PaymentMode } from '../../types/erp';
import { formatINR } from '../../utils/calculations';
import { exportExpensesCsv, triggerFileDownload } from '../../utils/accounting';

interface ExpensesViewProps {
  expenses: ExpenseRecord[];
  initialCreateMode?: boolean;
  onConsumeCreateMode?: () => void;
  onAddExpense: (expense: ExpenseRecord) => void;
  onDeleteExpense: (id: string) => void;
  onBackToHub: () => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Transport & Courier',
  'Tailor & Karigar Labor',
  'Fitting & Installation',
  'Shop Rent & Utilities',
  'Staff Salary',
  'Samples & Catalogs',
  'Packaging & Misc',
];

const PAYMENT_MODES: PaymentMode[] = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];

export function ExpensesView({
  expenses,
  initialCreateMode = false,
  onConsumeCreateMode,
  onAddExpense,
  onDeleteExpense,
  onBackToHub,
}: ExpensesViewProps) {
  const [showForm, setShowForm] = useState(initialCreateMode);
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'All'>('All');
  const [search, setSearch] = useState('');

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<ExpenseCategory>('Transport & Courier');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [vendor, setVendor] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (initialCreateMode) {
      setShowForm(true);
      onConsumeCreateMode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateMode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.round(Number(amount) || 0);
    if (!title.trim() || val <= 0) return;

    onAddExpense({
      id: `exp-${Date.now()}`,
      date,
      category,
      title: title.trim(),
      amount: val,
      mode,
      vendor: vendor.trim() || 'Direct',
      reference: reference.trim(),
      note: note.trim(),
    });

    setTitle('');
    setAmount('');
    setVendor('');
    setReference('');
    setNote('');
    setShowForm(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.vendor.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.note.toLowerCase().includes(q)
      );
    });
  }, [expenses, categoryFilter, search]);

  const summary = useMemo(() => {
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const cash = expenses.filter((e) => e.mode === 'Cash').reduce((s, e) => s + e.amount, 0);
    const digital = total - cash;
    const byCategory = EXPENSE_CATEGORIES.map((cat) => ({
      category: cat,
      total: expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
    }))
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);
    return { total, cash, digital, byCategory };
  }, [expenses]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToHub}
            className="p-2 rounded-lg bg-white border border-[#dfe6ec] text-[#093d50] hover:bg-slate-50 cursor-pointer"
            aria-label="Back to Actions"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#093d50]">
              Expense Tracker (દૈનિક ખર્ચ નોંધ)
            </h2>
            <p className="text-xs text-slate-500">
              Track transport, Karigar stitching labor, fitting, utilities & showroom overhead
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(
                exportExpensesCsv(expenses),
                `expenses-${new Date().toISOString().slice(0, 10)}.csv`,
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0c536d] bg-white border border-[#b6d8e4] hover:bg-[#e8f3f7] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Total Expenses</span>
          <strong className="block text-lg font-mono font-extrabold text-rose-700 tabular-nums mt-0.5">
            {formatINR(summary.total)}
          </strong>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Paid via Cash</span>
          <strong className="block text-lg font-mono font-extrabold text-[#093d50] tabular-nums mt-0.5">
            {formatINR(summary.cash)}
          </strong>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Paid via UPI / Bank</span>
          <strong className="block text-lg font-mono font-extrabold text-[#0c536d] tabular-nums mt-0.5">
            {formatINR(summary.digital)}
          </strong>
        </div>
      </div>

      {/* Add Expense Form */}
      {showForm && (
        <section className="bg-white border border-[#c69c3e] rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#dfe6ec]">
            <h3 className="text-sm font-extrabold text-[#093d50]">Log Business Expense</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Expense Description *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Surat parcel transport / Tailor stitching advance"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="1500"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Mode
                </label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as PaymentMode)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Paid To / Vendor
                </label>
                <input
                  type="text"
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="Karigar / Transporter / Utility"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ref / Bill No.
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="UPI / Receipt no."
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save Expense
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Category Breakdown + Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-start">
        <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | 'All')}
              className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Categories ({expenses.length})</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search expense or vendor..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No expenses found for this filter.
            </div>
          ) : (
            <div className="divide-y divide-[#dfe6ec] border border-[#dfe6ec] rounded-lg">
              {filtered.map((exp) => (
                <div
                  key={exp.id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#16232e] truncate">{exp.title}</div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{exp.date}</span> · {exp.category} · {exp.vendor}{' '}
                      · <span className="font-semibold text-[#0c536d]">{exp.mode}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <strong className="font-mono text-sm font-extrabold text-rose-700 tabular-nums">
                      -{formatINR(exp.amount)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      title="Delete expense"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Breakdown by Category */}
        <aside className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-extrabold text-[#093d50] uppercase tracking-wider pb-2 border-b border-[#dfe6ec]">
            Spend by Category
          </h3>
          {summary.byCategory.length === 0 ? (
            <p className="text-xs text-slate-500">No expenses logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.byCategory.map((item) => {
                const pct = summary.total > 0 ? Math.round((item.total / summary.total) * 100) : 0;
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 truncate pr-2">
                        {item.category}
                      </span>
                      <span className="font-mono font-bold text-[#093d50] tabular-nums shrink-0">
                        {formatINR(item.total)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#0c536d] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
