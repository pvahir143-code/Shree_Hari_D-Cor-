import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  IndianRupee,
  Package,
  Printer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  CatalogItem,
  ExpenseRecord,
  Party,
  PaymentMode,
  PaymentRecord,
  PurchaseInvoice,
  SaleInvoice,
  Supplier,
  SupplierPaymentRecord,
} from '../../types/erp';
import { CATEGORY_META, formatINR } from '../../utils/calculations';
import {
  exportExpensesCsv,
  exportPurchasesCsv,
  exportSalesCsv,
  exportStockCsv,
  getCustomerReceivable,
  getInvoiceStatus,
  getPurchaseInvoicePaid,
  getSaleInvoicePaid,
  getSupplierPayable,
  triggerFileDownload,
} from '../../utils/accounting';

interface ReportsViewProps {
  parties: Party[];
  suppliers: Supplier[];
  catalog: CatalogItem[];
  saleInvoices: SaleInvoice[];
  purchaseInvoices: PurchaseInvoice[];
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  supplierPayments: SupplierPaymentRecord[];
  onPrintSaleInvoice: (inv: SaleInvoice) => void;
  onJumpToItems: () => void;
  onJumpToPaymentIn: () => void;
  onJumpToPaymentOut: () => void;
}

type ReportTab = 'pnl' | 'registers' | 'parties' | 'stock';

const MODES: PaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Cheque'];

export function ReportsView({
  parties,
  suppliers,
  catalog,
  saleInvoices,
  purchaseInvoices,
  expenses,
  payments,
  supplierPayments,
  onPrintSaleInvoice,
  onJumpToItems,
  onJumpToPaymentIn,
  onJumpToPaymentOut,
}: ReportsViewProps) {
  const [tab, setTab] = useState<ReportTab>('pnl');

  const metrics = useMemo(() => {
    const totalSales = saleInvoices.reduce((s, i) => s + i.netTotal, 0);
    const salesTax = saleInvoices.reduce((s, i) => s + i.taxAmount, 0);
    const totalPurchases = purchaseInvoices.reduce((s, b) => s + b.netTotal, 0);
    const purchaseTax = purchaseInvoices.reduce((s, b) => s + b.taxAmount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);

    const grossProfit = totalSales - totalPurchases;
    const netProfit = grossProfit - totalExpenses;

    const totalCashIn = payments.reduce((s, p) => s + p.amount, 0);
    const totalCashOut =
      supplierPayments.reduce((s, p) => s + p.amount, 0) + totalExpenses;
    const netCashflow = totalCashIn - totalCashOut;

    const customerStatements = parties.map((p) => ({
      party: p,
      ...getCustomerReceivable(p.id, saleInvoices, payments),
    }));
    const supplierStatements = suppliers.map((s) => ({
      supplier: s,
      ...getSupplierPayable(s, purchaseInvoices, supplierPayments),
    }));

    const totalReceivable = customerStatements.reduce((s, c) => s + c.balance, 0);
    const totalPayable = supplierStatements.reduce((s, c) => s + c.balance, 0);

    const cashByMode = MODES.map((m) => {
      const inflow = payments.filter((p) => p.mode === m).reduce((s, p) => s + p.amount, 0);
      const outflow =
        supplierPayments.filter((p) => p.mode === m).reduce((s, p) => s + p.amount, 0) +
        expenses.filter((e) => e.mode === m).reduce((s, e) => s + e.amount, 0);
      return { mode: m, inflow, outflow, net: inflow - outflow };
    });

    const totalStockCostValue = catalog.reduce(
      (s, c) => s + Math.round(c.stockQty * c.purchaseRate),
      0
    );
    const totalStockRetailValue = catalog.reduce(
      (s, c) => s + Math.round(c.stockQty * c.rate),
      0
    );
    const lowStockItems = catalog.filter((c) => c.stockQty <= c.minStockAlert);

    return {
      totalSales,
      salesTax,
      totalPurchases,
      purchaseTax,
      totalExpenses,
      grossProfit,
      netProfit,
      totalCashIn,
      totalCashOut,
      netCashflow,
      customerStatements,
      supplierStatements,
      totalReceivable,
      totalPayable,
      cashByMode,
      totalStockCostValue,
      totalStockRetailValue,
      lowStockItems,
    };
  }, [parties, suppliers, catalog, saleInvoices, purchaseInvoices, expenses, payments, supplierPayments]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      {/* Header & Sub-Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#093d50]">
            Business Reports & Financial Summary (હિસાબ અને રિપોર્ટ્સ)
          </h2>
          <p className="text-xs text-slate-500">
            Real-time Profit & Loss, Sales/Purchase registers, Party statements & Stock valuation
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#dfe6ec] rounded-xl overflow-x-auto">
          {(
            [
              { id: 'pnl', label: 'Profit & Loss' },
              { id: 'registers', label: 'Sales & Purchases' },
              { id: 'parties', label: 'Party Statements' },
              { id: 'stock', label: `Stock (${catalog.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-[#093d50] text-[#f4d384]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top 4 Executive Financial KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Total Sales</span>
          <strong className="block text-lg font-mono font-extrabold text-[#093d50] tabular-nums mt-0.5">
            {formatINR(metrics.totalSales)}
          </strong>
          <span className="text-[11px] text-slate-500 font-mono">
            GST Output: {formatINR(metrics.salesTax)}
          </span>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Purchases + Expenses</span>
          <strong className="block text-lg font-mono font-extrabold text-amber-800 tabular-nums mt-0.5">
            {formatINR(metrics.totalPurchases + metrics.totalExpenses)}
          </strong>
          <span className="text-[11px] text-slate-500 font-mono">
            Pur {formatINR(metrics.totalPurchases)} · Exp {formatINR(metrics.totalExpenses)}
          </span>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Estimated Net Profit</span>
          <strong
            className={`flex items-center gap-1 text-lg font-mono font-extrabold tabular-nums mt-0.5 ${
              metrics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {metrics.netProfit >= 0 ? (
              <TrendingUp className="w-4 h-4 shrink-0" />
            ) : (
              <TrendingDown className="w-4 h-4 shrink-0" />
            )}
            {formatINR(metrics.netProfit)}
          </strong>
          <span className="text-[11px] text-slate-500 font-mono">
            Gross: {formatINR(metrics.grossProfit)}
          </span>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Receivable / Payable</span>
          <strong className="block text-sm font-mono font-extrabold text-emerald-700 tabular-nums mt-0.5">
            In: {formatINR(metrics.totalReceivable)}
          </strong>
          <strong className="block text-sm font-mono font-extrabold text-rose-700 tabular-nums">
            Out: {formatINR(metrics.totalPayable)}
          </strong>
        </div>
      </div>

      {/* TAB 1: PROFIT & LOSS + CASHFLOW */}
      {tab === 'pnl' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#093d50] pb-2.5 border-b border-[#dfe6ec]">
              Profit & Loss Statement (P&L)
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Sale Invoices (Revenue)</span>
                <strong className="font-mono text-[#093d50] tabular-nums">
                  {formatINR(metrics.totalSales)}
                </strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Less: Supplier Purchases</span>
                <span className="font-mono text-rose-700 tabular-nums">
                  -{formatINR(metrics.totalPurchases)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-y border-[#dfe6ec] font-bold">
                <span className="text-[#093d50]">Gross Trading Margin</span>
                <span className="font-mono text-[#093d50] tabular-nums">
                  {formatINR(metrics.grossProfit)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Less: Operating Expenses</span>
                <span className="font-mono text-rose-700 tabular-nums">
                  -{formatINR(metrics.totalExpenses)}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-t-2 border-[#0c536d] text-base font-extrabold">
                <span className="text-[#093d50]">Net Profit / (Loss)</span>
                <span
                  className={`font-mono tabular-nums ${
                    metrics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatINR(metrics.netProfit)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex justify-between">
                <span>Net GST Liability (Output − Input)</span>
                <strong className="font-mono text-slate-700 tabular-nums">
                  {formatINR(metrics.salesTax - metrics.purchaseTax)}
                </strong>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#093d50] pb-2.5 border-b border-[#dfe6ec]">
              Cashflow Summary by Payment Mode
            </h3>
            <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-[#dfe6ec]">
                    <th className="py-2 px-3 font-bold">Mode</th>
                    <th className="py-2 px-3 font-bold text-right">Cash In</th>
                    <th className="py-2 px-3 font-bold text-right">Cash Out</th>
                    <th className="py-2 px-3 font-bold text-right">Net Flow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe6ec] font-mono tabular-nums">
                  {metrics.cashByMode.map((row) => (
                    <tr key={row.mode}>
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-800">
                        {row.mode}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-700">
                        +{formatINR(row.inflow)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-rose-700">
                        -{formatINR(row.outflow)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#093d50]">
                        {formatINR(row.net)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-extrabold">
                    <td className="py-2.5 px-3 font-sans text-[#093d50]">Total</td>
                    <td className="py-2.5 px-3 text-right text-emerald-700">
                      +{formatINR(metrics.totalCashIn)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-700">
                      -{formatINR(metrics.totalCashOut)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#093d50]">
                      {formatINR(metrics.netCashflow)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    exportSalesCsv(saleInvoices, payments),
                    `sales-report-${today}.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] hover:bg-[#d5eaf2] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Sales CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    exportPurchasesCsv(purchaseInvoices, supplierPayments),
                    `purchases-report-${today}.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] hover:bg-[#d5eaf2] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Purchases CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    exportExpensesCsv(expenses),
                    `expenses-report-${today}.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] hover:bg-[#d5eaf2] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Expenses CSV
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: SALES & PURCHASES REGISTER */}
      {tab === 'registers' && (
        <div className="space-y-4">
          <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-[#093d50]">
                Sales Register ({saleInvoices.length} Invoices)
              </h3>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    exportSalesCsv(saleInvoices, payments),
                    `sales-register-${today}.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
            </div>
            <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-[#dfe6ec]">
                    <th className="py-2 px-3 font-bold">Invoice No</th>
                    <th className="py-2 px-3 font-bold">Date</th>
                    <th className="py-2 px-3 font-bold">Customer</th>
                    <th className="py-2 px-3 font-bold text-right">Net Total</th>
                    <th className="py-2 px-3 font-bold text-right">Paid</th>
                    <th className="py-2 px-3 font-bold text-right">Status</th>
                    <th className="py-2 px-3 font-bold text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe6ec]">
                  {saleInvoices.map((inv) => {
                    const paid = getSaleInvoicePaid(inv.id, payments);
                    const status = getInvoiceStatus(inv.netTotal, paid, inv.dueDate);
                    return (
                      <tr key={inv.id}>
                        <td className="py-2 px-3 font-mono font-bold text-[#0c536d]">
                          {inv.invoiceNo}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-600">{inv.date}</td>
                        <td className="py-2 px-3 font-semibold text-slate-800">{inv.partyName}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold tabular-nums">
                          {formatINR(inv.netTotal)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-emerald-700 tabular-nums">
                          {formatINR(paid)}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold">{status}</td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => onPrintSaleInvoice(inv)}
                            className="p-1 text-[#0c536d] hover:bg-[#e8f3f7] rounded cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-[#093d50]">
                Purchase Register ({purchaseInvoices.length} Bills)
              </h3>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    exportPurchasesCsv(purchaseInvoices, supplierPayments),
                    `purchases-register-${today}.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
            </div>
            <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-[#dfe6ec]">
                    <th className="py-2 px-3 font-bold">Bill No</th>
                    <th className="py-2 px-3 font-bold">Date</th>
                    <th className="py-2 px-3 font-bold">Supplier</th>
                    <th className="py-2 px-3 font-bold text-right">Net Total</th>
                    <th className="py-2 px-3 font-bold text-right">Paid</th>
                    <th className="py-2 px-3 font-bold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe6ec]">
                  {purchaseInvoices.map((bill) => {
                    const paid = getPurchaseInvoicePaid(bill.id, supplierPayments);
                    const status = getInvoiceStatus(bill.netTotal, paid, bill.dueDate);
                    return (
                      <tr key={bill.id}>
                        <td className="py-2 px-3 font-mono font-bold text-[#0c536d]">
                          {bill.billNo}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-600">{bill.date}</td>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {bill.supplierName}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold tabular-nums">
                          {formatINR(bill.netTotal)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-emerald-700 tabular-nums">
                          {formatINR(paid)}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold">{status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: PARTY STATEMENTS */}
      {tab === 'parties' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#093d50]">
                Customer Receivable Ledger
              </h3>
              <button
                type="button"
                onClick={onJumpToPaymentIn}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg cursor-pointer"
              >
                <IndianRupee className="w-3 h-3" />
                Payment In
              </button>
            </div>
            <div className="divide-y divide-[#dfe6ec] border border-[#dfe6ec] rounded-lg">
              {metrics.customerStatements.map((row) => (
                <div key={row.party.id} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#16232e] truncate">
                      {row.party.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      Billed {formatINR(row.totalBilled)} · Recd {formatINR(row.totalReceived)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[10px] text-slate-500">Receivable</span>
                    <strong
                      className={`font-mono text-sm font-extrabold tabular-nums ${
                        row.balance > 0 ? 'text-[#9c7420]' : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(row.balance)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#093d50]">Supplier Payable Ledger</h3>
              <button
                type="button"
                onClick={onJumpToPaymentOut}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer"
              >
                <IndianRupee className="w-3 h-3" />
                Payment Out
              </button>
            </div>
            <div className="divide-y divide-[#dfe6ec] border border-[#dfe6ec] rounded-lg">
              {metrics.supplierStatements.map((row) => (
                <div key={row.supplier.id} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#16232e] truncate">
                      {row.supplier.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      Bills+Op {formatINR(row.totalPurchased)} · Paid {formatINR(row.totalPaid)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[10px] text-slate-500">Payable</span>
                    <strong
                      className={`font-mono text-sm font-extrabold tabular-nums ${
                        row.balance > 0 ? 'text-amber-800' : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(row.balance)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: STOCK SUMMARY */}
      {tab === 'stock' && (
        <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="px-3 py-2 rounded-lg bg-slate-50 border border-[#dfe6ec]">
                <span className="block text-[10px] font-semibold text-slate-500">
                  Stock Valuation (Cost)
                </span>
                <strong className="font-mono text-sm font-extrabold text-[#093d50]">
                  {formatINR(metrics.totalStockCostValue)}
                </strong>
              </div>
              <div className="px-3 py-2 rounded-lg bg-[#fbf6ea] border border-[#e5cf9b]">
                <span className="block text-[10px] font-semibold text-[#9c7420]">
                  Stock Valuation (Selling)
                </span>
                <strong className="font-mono text-sm font-extrabold text-[#9c7420]">
                  {formatINR(metrics.totalStockRetailValue)}
                </strong>
              </div>
              <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
                <span className="block text-[10px] font-semibold text-amber-800">
                  Low Stock SKUs
                </span>
                <strong className="font-mono text-sm font-extrabold text-amber-900">
                  {metrics.lowStockItems.length}
                </strong>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onJumpToItems}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#0c536d] rounded-lg cursor-pointer"
              >
                <Package className="w-3.5 h-3.5" />
                Manage Inventory
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    exportStockCsv(catalog),
                    `stock-summary-${today}.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Stock CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-[#dfe6ec]">
                  <th className="py-2 px-3 font-bold">SKU</th>
                  <th className="py-2 px-3 font-bold">Item & Category</th>
                  <th className="py-2 px-3 font-bold text-right">Stock Qty</th>
                  <th className="py-2 px-3 font-bold text-right">Purchase Rate</th>
                  <th className="py-2 px-3 font-bold text-right">Selling Rate</th>
                  <th className="py-2 px-3 font-bold text-right">Cost Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6ec]">
                {catalog.map((item) => {
                  const isLow = item.stockQty <= item.minStockAlert;
                  return (
                    <tr key={item.id} className={isLow ? 'bg-amber-50/40' : ''}>
                      <td className="py-2 px-3 font-mono font-bold text-[#0c536d]">{item.code}</td>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-[#16232e] flex items-center gap-1.5">
                          <span>{item.name}</span>
                          {isLow && (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {CATEGORY_META[item.category].shortLabel} · Min Alert: {item.minStockAlert}{' '}
                          {item.unit}
                        </div>
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          item.stockQty <= 0
                            ? 'text-rose-700'
                            : isLow
                              ? 'text-amber-800'
                              : 'text-emerald-700'
                        }`}
                      >
                        {item.stockQty} {item.unit}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                        {formatINR(item.purchaseRate)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#093d50]">
                        {formatINR(item.rate)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[#093d50]">
                        {formatINR(Math.round(item.stockQty * item.purchaseRate))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
