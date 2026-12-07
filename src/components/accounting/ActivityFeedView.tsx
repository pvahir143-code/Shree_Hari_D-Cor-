import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  FileSpreadsheet,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import type {
  ActiveModule,
  ExpenseRecord,
  FormulaSettings,
  MeasurementItem,
  Party,
  PaymentRecord,
  PurchaseInvoice,
  SaleInvoice,
  Supplier,
  SupplierPaymentRecord,
  WorkflowTab,
} from '../../types/erp';
import { computePartySummary, formatINR } from '../../utils/calculations';
import {
  getInvoiceStatus,
  getPurchaseInvoicePaid,
  getSaleInvoicePaid,
} from '../../utils/accounting';

interface ActivityFeedViewProps {
  parties: Party[];
  suppliers: Supplier[];
  measurements: MeasurementItem[];
  formulas: FormulaSettings;
  saleInvoices: SaleInvoice[];
  purchaseInvoices: PurchaseInvoice[];
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  supplierPayments: SupplierPaymentRecord[];
  onPrintSaleInvoice: (inv: SaleInvoice) => void;
  onJumpToModule: (module: ActiveModule, options?: { showroomTab?: WorkflowTab }) => void;
  onSelectPartyAndOpenQuote: (partyId: string) => void;
}

type FeedType = 'all' | 'sale' | 'purchase' | 'payment-in' | 'payment-out' | 'expense' | 'quote';

interface FeedItem {
  id: string;
  date: string;
  type: Exclude<FeedType, 'all'>;
  title: string;
  subtitle: string;
  amount: number;
  amountSign: '+' | '-' | 'neutral';
  badge?: string;
  onAction?: () => void;
  actionLabel?: string;
}

export function ActivityFeedView({
  parties,
  suppliers,
  measurements,
  formulas,
  saleInvoices,
  purchaseInvoices,
  expenses,
  payments,
  supplierPayments,
  onPrintSaleInvoice,
  onJumpToModule,
  onSelectPartyAndOpenQuote,
}: ActivityFeedViewProps) {
  const [filterType, setFilterType] = useState<FeedType>('all');
  const [search, setSearch] = useState('');

  const feed = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];

    for (const inv of saleInvoices) {
      const paid = getSaleInvoicePaid(inv.id, payments);
      const status = getInvoiceStatus(inv.netTotal, paid, inv.dueDate);
      items.push({
        id: `feed-sale-${inv.id}`,
        date: inv.date,
        type: 'sale',
        title: `Sale Invoice · ${inv.invoiceNo}`,
        subtitle: `${inv.partyName} · ${inv.items.length} item(s)`,
        amount: inv.netTotal,
        amountSign: '+',
        badge: status,
        onAction: () => onPrintSaleInvoice(inv),
        actionLabel: 'PDF',
      });
    }

    for (const bill of purchaseInvoices) {
      const paid = getPurchaseInvoicePaid(bill.id, supplierPayments);
      const status = getInvoiceStatus(bill.netTotal, paid, bill.dueDate);
      items.push({
        id: `feed-pur-${bill.id}`,
        date: bill.date,
        type: 'purchase',
        title: `Purchase Bill · ${bill.billNo}`,
        subtitle: `${bill.supplierName} · ${bill.items.length} item(s)`,
        amount: bill.netTotal,
        amountSign: '-',
        badge: status,
        onAction: () => onJumpToModule('purchase-invoices'),
        actionLabel: 'View',
      });
    }

    for (const p of payments) {
      const party = parties.find((pt) => pt.id === p.partyId);
      const inv = saleInvoices.find((i) => i.id === p.saleInvoiceId);
      items.push({
        id: `feed-pin-${p.id}`,
        date: p.date,
        type: 'payment-in',
        title: `Payment In · ${party?.name ?? 'Customer'}`,
        subtitle: `${p.mode}${inv ? ` · ${inv.invoiceNo}` : ''}${p.reference ? ` · ${p.reference}` : ''}`,
        amount: p.amount,
        amountSign: '+',
        badge: p.mode,
        onAction: () => onJumpToModule('payment-in'),
        actionLabel: 'Ledger',
      });
    }

    for (const sp of supplierPayments) {
      const sup = suppliers.find((s) => s.id === sp.supplierId);
      const bill = purchaseInvoices.find((b) => b.id === sp.purchaseInvoiceId);
      items.push({
        id: `feed-pout-${sp.id}`,
        date: sp.date,
        type: 'payment-out',
        title: `Payment Out · ${sup?.name ?? 'Supplier'}`,
        subtitle: `${sp.mode}${bill ? ` · ${bill.billNo}` : ''}${sp.reference ? ` · ${sp.reference}` : ''}`,
        amount: sp.amount,
        amountSign: '-',
        badge: sp.mode,
        onAction: () => onJumpToModule('payment-out'),
        actionLabel: 'Ledger',
      });
    }

    for (const exp of expenses) {
      items.push({
        id: `feed-exp-${exp.id}`,
        date: exp.date,
        type: 'expense',
        title: `Expense · ${exp.title}`,
        subtitle: `${exp.category} · ${exp.vendor} · ${exp.mode}`,
        amount: exp.amount,
        amountSign: '-',
        badge: exp.mode,
        onAction: () => onJumpToModule('expenses'),
        actionLabel: 'View',
      });
    }

    for (const party of parties) {
      const partyMeas = measurements.filter((m) => m.partyId === party.id);
      const partyPays = payments.filter((p) => p.partyId === party.id);
      const sum = computePartySummary(party, partyMeas, partyPays, formulas);
      items.push({
        id: `feed-quote-${party.id}`,
        date: party.quoteDate || party.createdAt,
        type: 'quote',
        title: `Estimate / Quote · ${party.quoteNo}`,
        subtitle: `${party.name} · ${party.stage} · ${sum.roomCount} room(s)`,
        amount: sum.netPayable,
        amountSign: 'neutral',
        badge: party.stage,
        onAction: () => onSelectPartyAndOpenQuote(party.id),
        actionLabel: 'Open Quote',
      });
    }

    return items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [
    parties,
    suppliers,
    measurements,
    formulas,
    saleInvoices,
    purchaseInvoices,
    expenses,
    payments,
    supplierPayments,
    onPrintSaleInvoice,
    onJumpToModule,
    onSelectPartyAndOpenQuote,
  ]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feed.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.date.includes(q)
      );
    });
  }, [feed, filterType, search]);

  const iconForType = (type: FeedItem['type']) => {
    switch (type) {
      case 'sale':
        return { Icon: Receipt, cls: 'bg-[#e8f3f7] text-[#0c536d]' };
      case 'purchase':
        return { Icon: ShoppingBag, cls: 'bg-indigo-50 text-indigo-700' };
      case 'payment-in':
        return { Icon: ArrowDownLeft, cls: 'bg-emerald-50 text-emerald-700' };
      case 'payment-out':
        return { Icon: ArrowUpRight, cls: 'bg-amber-50 text-amber-800' };
      case 'expense':
        return { Icon: Wallet, cls: 'bg-rose-50 text-rose-700' };
      case 'quote':
        return { Icon: FileSpreadsheet, cls: 'bg-[#fbf6ea] text-[#9c7420]' };
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#093d50]">
            Activity Ledger & Recent Transactions (તાજેતરના વ્યવહારો)
          </h2>
          <p className="text-xs text-slate-500">
            Unified chronological feed of all invoices, quotations, payments, purchases & expenses
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search party, invoice, date..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: `All (${feed.length})` },
            { id: 'sale', label: 'Sale Invoices' },
            { id: 'payment-in', label: 'Payment In' },
            { id: 'purchase', label: 'Purchases' },
            { id: 'payment-out', label: 'Payment Out' },
            { id: 'expense', label: 'Expenses' },
            { id: 'quote', label: 'Estimates / Quotes' },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterType(f.id)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border whitespace-nowrap cursor-pointer ${
              filterType === f.id
                ? 'bg-[#093d50] text-[#f4d384] border-[#093d50]'
                : 'bg-white text-slate-600 border-[#dfe6ec] hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Chronological Ledger */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No transactions match your search.
          </div>
        ) : (
          <div className="divide-y divide-[#dfe6ec]">
            {filtered.map((item) => {
              const { Icon, cls } = iconForType(item.type);
              return (
                <div
                  key={item.id}
                  className="px-4 py-3.5 hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cls}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#16232e] truncate">
                          {item.title}
                        </span>
                        {item.badge && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        <span className="font-mono">{item.date}</span> · {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <strong
                        className={`block font-mono text-sm font-extrabold tabular-nums ${
                          item.amountSign === '+'
                            ? 'text-emerald-700'
                            : item.amountSign === '-'
                              ? 'text-rose-700'
                              : 'text-[#093d50]'
                        }`}
                      >
                        {item.amountSign === '+' ? '+' : item.amountSign === '-' ? '-' : ''}
                        {formatINR(item.amount)}
                      </strong>
                    </div>
                    {item.onAction && (
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] hover:bg-[#d5eaf2] rounded-lg cursor-pointer"
                      >
                        {item.actionLabel === 'PDF' && <Printer className="w-3 h-3" />}
                        {item.actionLabel}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
