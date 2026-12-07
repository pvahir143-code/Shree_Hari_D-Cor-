import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  Package,
  Plus,
  Receipt,
  Ruler,
  ShoppingBag,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  ActionsSubTab,
  ActiveModule,
  CatalogItem,
  ExpenseRecord,
  Party,
  PaymentRecord,
  PurchaseInvoice,
  SaleInvoice,
  Supplier,
  SupplierPaymentRecord,
  WorkflowTab,
} from '../../types/erp';
import { formatINR } from '../../utils/calculations';
import { getCustomerReceivable, getSupplierPayable } from '../../utils/accounting';

interface ActionsHubProps {
  parties: Party[];
  activeParty: Party | undefined;
  suppliers: Supplier[];
  catalog: CatalogItem[];
  saleInvoices: SaleInvoice[];
  purchaseInvoices: PurchaseInvoice[];
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  supplierPayments: SupplierPaymentRecord[];
  onOpenModule: (module: ActiveModule, options?: { createNew?: boolean; showroomTab?: WorkflowTab }) => void;
  onGoToReports: () => void;
}

interface QuickActionRow {
  id: string;
  label: string;
  subtitle: string;
  icon: typeof Receipt;
  accentBg: string;
  accentText: string;
  count?: number | string;
  onRowClick: () => void;
  onPlusClick: () => void;
  tabs: ActionsSubTab[];
}

export function ActionsHub({
  parties,
  activeParty,
  suppliers,
  catalog,
  saleInvoices,
  purchaseInvoices,
  expenses,
  payments,
  supplierPayments,
  onOpenModule,
  onGoToReports,
}: ActionsHubProps) {
  const [subTab, setSubTab] = useState<ActionsSubTab>('favourites');

  const financialPulse = useMemo(() => {
    const totalSales = saleInvoices.reduce((s, inv) => s + inv.netTotal, 0);
    const totalReceivable = parties.reduce(
      (s, p) => s + getCustomerReceivable(p.id, saleInvoices, payments).balance,
      0
    );
    const totalPayable = suppliers.reduce(
      (s, sup) => s + getSupplierPayable(sup, purchaseInvoices, supplierPayments).balance,
      0
    );
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const lowStockItems = catalog.filter((c) => c.stockQty <= c.minStockAlert);
    return {
      totalSales,
      totalReceivable,
      totalPayable,
      totalExpenses,
      lowStockCount: lowStockItems.length,
    };
  }, [parties, suppliers, catalog, saleInvoices, purchaseInvoices, expenses, payments, supplierPayments]);

  const rows: QuickActionRow[] = [
    {
      id: 'sale-invoice',
      label: 'Sale Invoice',
      subtitle: 'Itemized GST billing, fitting & transport charges',
      icon: Receipt,
      accentBg: 'bg-[#e8f3f7]',
      accentText: 'text-[#0c536d]',
      count: saleInvoices.length,
      onRowClick: () => onOpenModule('sale-invoices'),
      onPlusClick: () => onOpenModule('sale-invoices', { createNew: true }),
      tabs: ['favourites', 'transactions'],
    },
    {
      id: 'order',
      label: 'Order',
      subtitle: 'Showroom orders, Karigar job cards & material procurement',
      icon: ClipboardCheck,
      accentBg: 'bg-emerald-50',
      accentText: 'text-emerald-700',
      count: parties.filter((p) => p.stage === 'Order Confirmed').length,
      onRowClick: () => onOpenModule('showroom', { showroomTab: 'orders' }),
      onPlusClick: () => onOpenModule('showroom', { showroomTab: 'orders' }),
      tabs: ['favourites', 'transactions'],
    },
    {
      id: 'estimate-quotation',
      label: 'Estimate / Quotation',
      subtitle: 'Room measurements, fitting charges & 1-click convert to invoice',
      icon: FileSpreadsheet,
      accentBg: 'bg-[#fbf6ea]',
      accentText: 'text-[#9c7420]',
      count: parties.length,
      onRowClick: () => onOpenModule('showroom', { showroomTab: 'quotation' }),
      onPlusClick: () => onOpenModule('showroom', { showroomTab: 'measurement' }),
      tabs: ['favourites', 'transactions'],
    },
    {
      id: 'purchase-invoice',
      label: 'Purchase Invoice',
      subtitle: 'Record supplier bills & auto-increase inventory stock',
      icon: ShoppingBag,
      accentBg: 'bg-indigo-50',
      accentText: 'text-indigo-700',
      count: purchaseInvoices.length,
      onRowClick: () => onOpenModule('purchase-invoices'),
      onPlusClick: () => onOpenModule('purchase-invoices', { createNew: true }),
      tabs: ['favourites', 'transactions'],
    },
    {
      id: 'expense',
      label: 'Expense',
      subtitle: 'Log transport, tailor labor, fitting, rent & daily shop expenses',
      icon: Wallet,
      accentBg: 'bg-rose-50',
      accentText: 'text-rose-700',
      count: expenses.length,
      onRowClick: () => onOpenModule('expenses'),
      onPlusClick: () => onOpenModule('expenses', { createNew: true }),
      tabs: ['favourites', 'transactions'],
    },
    {
      id: 'customer',
      label: 'Customer',
      subtitle: 'Clients, site addresses, GSTIN & receivable ledger',
      icon: Users,
      accentBg: 'bg-sky-50',
      accentText: 'text-sky-700',
      count: parties.length,
      onRowClick: () => onOpenModule('customers'),
      onPlusClick: () => onOpenModule('customers', { createNew: true }),
      tabs: ['favourites', 'masters'],
    },
    {
      id: 'supplier',
      label: 'Supplier',
      subtitle: 'Fabric & hardware vendors with payable balances',
      icon: Truck,
      accentBg: 'bg-amber-50',
      accentText: 'text-amber-700',
      count: suppliers.length,
      onRowClick: () => onOpenModule('suppliers'),
      onPlusClick: () => onOpenModule('suppliers', { createNew: true }),
      tabs: ['favourites', 'masters'],
    },
    {
      id: 'items',
      label: 'Items',
      subtitle: 'SKU catalog, selling/purchase rates, GST & live stock qty',
      icon: Package,
      accentBg: 'bg-teal-50',
      accentText: 'text-teal-700',
      count: catalog.length,
      onRowClick: () => onOpenModule('items'),
      onPlusClick: () => onOpenModule('items', { createNew: true }),
      tabs: ['favourites', 'masters'],
    },
    {
      id: 'payment-in',
      label: 'Payment In',
      subtitle: 'Record customer receipts linked to Sale Invoices',
      icon: ArrowDownLeft,
      accentBg: 'bg-emerald-50',
      accentText: 'text-emerald-700',
      count: payments.length,
      onRowClick: () => onOpenModule('payment-in'),
      onPlusClick: () => onOpenModule('payment-in', { createNew: true }),
      tabs: ['favourites', 'transactions'],
    },
    {
      id: 'payment-out',
      label: 'Payment Out',
      subtitle: 'Record supplier payouts against Purchase Bills',
      icon: ArrowUpRight,
      accentBg: 'bg-orange-50',
      accentText: 'text-orange-700',
      count: supplierPayments.length,
      onRowClick: () => onOpenModule('payment-out'),
      onPlusClick: () => onOpenModule('payment-out', { createNew: true }),
      tabs: ['favourites', 'transactions'],
    },
    {
      id: 'data-backup',
      label: 'Data Backup',
      subtitle: 'One-click JSON backup/restore & CSV financial exports',
      icon: Database,
      accentBg: 'bg-slate-100',
      accentText: 'text-slate-700',
      onRowClick: () => onOpenModule('backup'),
      onPlusClick: () => onOpenModule('backup'),
      tabs: ['favourites', 'masters'],
    },
  ];

  const visibleRows = rows.filter((r) => r.tabs.includes(subTab));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 items-start">
      {/* Main Actions Hub Card */}
      <div className="space-y-4 min-w-0">
        {/* Sub-Tabs Bar: FAVOURITES | MASTERS | TRANSACTIONS */}
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-1.5 grid grid-cols-3 gap-1">
          {(
            [
              { id: 'favourites', label: 'FAVOURITES' },
              { id: 'masters', label: 'MASTERS' },
              { id: 'transactions', label: 'TRANSACTIONS' },
            ] as const
          ).map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`py-2.5 px-2 text-xs font-extrabold tracking-wider rounded-lg transition-colors cursor-pointer min-h-[42px] ${
                  active
                    ? 'bg-[#093d50] text-[#f4d384]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#093d50]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Prominent Primary CTA: + Add New Sale */}
        <button
          type="button"
          onClick={() => onOpenModule('sale-invoices', { createNew: true })}
          className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#093d50] via-[#0c536d] to-[#136886] text-white border border-[#c69c3e] shadow-sm hover:brightness-105 active:scale-[0.995] transition-all flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#c69c3e] text-[#093d50] flex items-center justify-center shrink-0">
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </span>
            <span className="text-left">
              <span className="block text-base font-extrabold tracking-tight text-white">
                + Add New Sale
              </span>
              <span className="block text-xs text-slate-200">
                Create itemized GST Sale Invoice with instant PDF & payment tracking
              </span>
            </span>
          </span>
          <ArrowRight className="w-5 h-5 text-[#f4d384] shrink-0" />
        </button>

        {/* Quick-Create Action List */}
        <section className="bg-white border border-[#dfe6ec] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#dfe6ec] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#093d50]">
                {subTab === 'favourites'
                  ? 'Quick Actions & Billing Shortcuts'
                  : subTab === 'masters'
                    ? 'Business Masters & Catalogs'
                    : 'Sales, Purchases & Cashflow Transactions'}
              </h2>
              <p className="text-xs text-slate-500">
                Tap a row to manage records or tap <strong className="text-[#0c536d]">+</strong> to create directly.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-500">
              {visibleRows.length} items
            </span>
          </div>

          <div className="divide-y divide-[#dfe6ec]">
            {visibleRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/90 transition-colors"
                >
                  <button
                    type="button"
                    onClick={row.onRowClick}
                    className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl ${row.accentBg} ${row.accentText} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#16232e] truncate">
                          {row.label}
                        </span>
                        {row.count !== undefined && (
                          <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {row.count}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{row.subtitle}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={row.onPlusClick}
                    aria-label={`Create ${row.label}`}
                    title={`Create new ${row.label}`}
                    className="w-10 h-10 rounded-lg border border-[#b6d8e4] bg-[#e8f3f7]/70 text-[#0c536d] hover:bg-[#0c536d] hover:text-white hover:border-[#0c536d] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Right Column: Showroom Measurement Studio Launcher + Live Business Pulse */}
      <aside className="space-y-4">
        {/* Existing Showroom Measurement & Estimator Studio Card */}
        <section className="bg-white border border-[#e5cf9b] rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#fbf6ea] border border-[#e5cf9b] text-[#9c7420] flex items-center justify-center shrink-0">
              <Ruler className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#093d50]">
                Showroom Estimator Studio
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Curtains · Blinds · Sofa · Wallpaper · Flooring
              </p>
            </div>
          </div>

          {activeParty && (
            <div className="bg-slate-50 border border-[#dfe6ec] rounded-lg px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-500">
                <Building2 className="w-3.5 h-3.5 text-[#0c536d]" />
                <span>Active Site:</span>
              </div>
              <div className="font-bold text-[#093d50] mt-0.5 truncate">{activeParty.name}</div>
              <div className="text-[11px] text-slate-500 font-mono">
                {activeParty.quoteNo} · {activeParty.stage}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenModule('showroom', { showroomTab: 'measurement' })}
              className="py-2.5 px-3 rounded-lg bg-[#0c536d] hover:bg-[#093d50] text-white text-xs font-bold cursor-pointer text-center"
            >
              Measure Site
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('showroom', { showroomTab: 'quotation' })}
              className="py-2.5 px-3 rounded-lg bg-[#fbf6ea] border border-[#e5cf9b] hover:bg-[#f4e7c6] text-[#9c7420] text-xs font-bold cursor-pointer text-center"
            >
              Open Quotation
            </button>
          </div>
        </section>

        {/* Live Business Pulse KPIs */}
        <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#dfe6ec]">
            <h3 className="text-xs font-extrabold text-[#093d50] uppercase tracking-wider">
              Live Financial Pulse
            </h3>
            <button
              type="button"
              onClick={onGoToReports}
              className="text-xs font-bold text-[#0c536d] hover:underline cursor-pointer"
            >
              Full Reports →
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-[#dfe6ec]">
              <span className="block text-[11px] text-slate-500 font-semibold">Total Sales</span>
              <strong className="block text-sm font-mono font-extrabold text-[#093d50] tabular-nums mt-0.5">
                {formatINR(financialPulse.totalSales)}
              </strong>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
              <span className="block text-[11px] text-emerald-800 font-semibold">To Receive</span>
              <strong className="block text-sm font-mono font-extrabold text-emerald-700 tabular-nums mt-0.5">
                {formatINR(financialPulse.totalReceivable)}
              </strong>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200">
              <span className="block text-[11px] text-amber-800 font-semibold">To Pay</span>
              <strong className="block text-sm font-mono font-extrabold text-amber-800 tabular-nums mt-0.5">
                {formatINR(financialPulse.totalPayable)}
              </strong>
            </div>
            <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200">
              <span className="block text-[11px] text-rose-800 font-semibold">Expenses</span>
              <strong className="block text-sm font-mono font-extrabold text-rose-700 tabular-nums mt-0.5">
                {formatINR(financialPulse.totalExpenses)}
              </strong>
            </div>
          </div>

          {financialPulse.lowStockCount > 0 && (
            <button
              type="button"
              onClick={() => onOpenModule('items')}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{financialPulse.lowStockCount} item(s) low on stock</span>
              </span>
              <span className="font-bold underline">View</span>
            </button>
          )}
        </section>
      </aside>
    </div>
  );
}
