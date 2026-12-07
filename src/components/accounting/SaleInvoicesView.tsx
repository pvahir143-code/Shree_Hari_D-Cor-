import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  IndianRupee,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CatalogItem,
  InvoiceLineItem,
  InvoiceStatus,
  Party,
  PaymentMode,
  PaymentRecord,
  SaleInvoice,
  ShowroomProfile,
} from '../../types/erp';
import { formatINR } from '../../utils/calculations';
import {
  computeInvoiceTotals,
  exportSalesCsv,
  getInvoiceStatus,
  getSaleInvoicePaid,
  nextSaleInvoiceNumber,
  triggerFileDownload,
} from '../../utils/accounting';

interface SaleInvoicesViewProps {
  saleInvoices: SaleInvoice[];
  parties: Party[];
  catalog: CatalogItem[];
  payments: PaymentRecord[];
  profile: ShowroomProfile;
  initialCreateMode?: boolean;
  onConsumeCreateMode?: () => void;
  onSaveInvoice: (
    invoice: SaleInvoice,
    isNew: boolean,
    initialPayment?: { amount: number; mode: PaymentMode; reference: string }
  ) => void;
  onDeleteInvoice: (id: string) => void;
  onPrintInvoice: (invoice: SaleInvoice) => void;
  onRecordPaymentForInvoice: (invoice: SaleInvoice) => void;
  onBackToHub: () => void;
}

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Cheque'];

function statusBadgeClass(status: InvoiceStatus): string {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Partial':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Overdue':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-300';
  }
}

function createBlankLine(defaultGst: number): InvoiceLineItem {
  return {
    id: `sli-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    name: '',
    description: '',
    qty: 1,
    unit: 'Meter',
    rate: 0,
    taxPct: defaultGst,
  };
}

export function SaleInvoicesView({
  saleInvoices,
  parties,
  catalog,
  payments,
  profile,
  initialCreateMode = false,
  onConsumeCreateMode,
  onSaveInvoice,
  onDeleteInvoice,
  onPrintInvoice,
  onRecordPaymentForInvoice,
  onBackToHub,
}: SaleInvoicesViewProps) {
  const [showForm, setShowForm] = useState(initialCreateMode);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'All'>('All');

  const today = new Date().toISOString().slice(0, 10);
  const defaultDue = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [invoiceNo, setInvoiceNo] = useState(() =>
    nextSaleInvoiceNumber(profile.invoicePrefix, saleInvoices)
  );
  const [date, setDate] = useState(today);
  const [dueDate, setDueDate] = useState(defaultDue);
  const [partyId, setPartyId] = useState(parties[0]?.id ?? '');
  const [sourceQuoteNo, setSourceQuoteNo] = useState('');
  const [items, setItems] = useState<InvoiceLineItem[]>([createBlankLine(profile.defaultGstPct)]);
  const [discountPct, setDiscountPct] = useState(0);
  const [fittingCharges, setFittingCharges] = useState(0);
  const [transportCharges, setTransportCharges] = useState(0);
  const [notes, setNotes] = useState('');
  const [receivedNow, setReceivedNow] = useState(0);
  const [receivedMode, setReceivedMode] = useState<PaymentMode>('UPI');
  const [receivedRef, setReceivedRef] = useState('');

  const resetFormForCreate = () => {
    setEditingId(null);
    setInvoiceNo(nextSaleInvoiceNumber(profile.invoicePrefix, saleInvoices));
    setDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
    setPartyId(parties[0]?.id ?? '');
    setSourceQuoteNo('');
    setItems([createBlankLine(profile.defaultGstPct)]);
    setDiscountPct(0);
    setFittingCharges(0);
    setTransportCharges(0);
    setNotes('');
    setReceivedNow(0);
    setReceivedMode('UPI');
    setReceivedRef('');
    setShowForm(true);
  };

  useEffect(() => {
    if (initialCreateMode) {
      resetFormForCreate();
      onConsumeCreateMode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateMode]);

  const startEdit = (inv: SaleInvoice) => {
    setEditingId(inv.id);
    setInvoiceNo(inv.invoiceNo);
    setDate(inv.date);
    setDueDate(inv.dueDate);
    setPartyId(inv.partyId);
    setSourceQuoteNo(inv.sourceQuoteNo ?? '');
    setItems(inv.items.map((i) => ({ ...i })));
    setDiscountPct(inv.discountPct);
    setFittingCharges(inv.fittingCharges);
    setTransportCharges(inv.transportCharges);
    setNotes(inv.notes);
    setReceivedNow(0);
    setShowForm(true);
  };

  const liveTotals = useMemo(
    () => computeInvoiceTotals(items, discountPct, transportCharges, fittingCharges),
    [items, discountPct, transportCharges, fittingCharges]
  );

  const updateLine = (idx: number, patch: Partial<InvoiceLineItem>) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleSelectCatalogForLine = (idx: number, catalogId: string) => {
    const found = catalog.find((c) => c.id === catalogId);
    if (!found) {
      updateLine(idx, { catalogItemId: undefined, code: undefined });
      return;
    }
    updateLine(idx, {
      catalogItemId: found.id,
      code: found.code,
      name: found.name,
      unit: found.unit,
      rate: found.rate,
      taxPct: found.taxPct,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedItems = items.filter((i) => i.name.trim() && i.qty > 0);
    if (cleanedItems.length === 0) return;

    const selectedParty = parties.find((p) => p.id === partyId);
    const totals = computeInvoiceTotals(
      cleanedItems,
      discountPct,
      transportCharges,
      fittingCharges
    );

    const payload: SaleInvoice = {
      id: editingId ?? `sinv-${Date.now()}`,
      invoiceNo: invoiceNo.trim() || nextSaleInvoiceNumber(profile.invoicePrefix, saleInvoices),
      date,
      dueDate,
      partyId: selectedParty?.id ?? partyId,
      partyName: selectedParty?.name ?? 'Walk-in Customer',
      sourceQuoteNo: sourceQuoteNo.trim() || undefined,
      items: cleanedItems,
      discountPct,
      transportCharges: Math.max(0, Math.round(transportCharges)),
      fittingCharges: Math.max(0, Math.round(fittingCharges)),
      notes: notes.trim(),
      ...totals,
    };

    onSaveInvoice(
      payload,
      editingId === null,
      editingId === null && receivedNow > 0
        ? { amount: receivedNow, mode: receivedMode, reference: receivedRef.trim() }
        : undefined
    );
    setShowForm(false);
    setEditingId(null);
  };

  const enrichedInvoices = useMemo(() => {
    return saleInvoices.map((inv) => {
      const paid = getSaleInvoicePaid(inv.id, payments);
      const balance = Math.max(0, inv.netTotal - paid);
      const status = getInvoiceStatus(inv.netTotal, paid, inv.dueDate);
      return { inv, paid, balance, status };
    });
  }, [saleInvoices, payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedInvoices.filter(({ inv, status }) => {
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.partyName.toLowerCase().includes(q) ||
        (inv.sourceQuoteNo ?? '').toLowerCase().includes(q)
      );
    });
  }, [enrichedInvoices, search, statusFilter]);

  const kpis = useMemo(() => {
    const totalSales = enrichedInvoices.reduce((s, r) => s + r.inv.netTotal, 0);
    const totalPaid = enrichedInvoices.reduce((s, r) => s + r.paid, 0);
    const totalDue = enrichedInvoices.reduce((s, r) => s + r.balance, 0);
    const unpaidCount = enrichedInvoices.filter((r) => r.status !== 'Paid').length;
    return { totalSales, totalPaid, totalDue, unpaidCount };
  }, [enrichedInvoices]);

  return (
    <div className="space-y-4">
      {/* Module Header */}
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
              Sale Invoices (વેચાણ બિલ)
            </h2>
            <p className="text-xs text-slate-500">
              Itemized GST invoices, auto-stock deduction, payment status & printable A4 PDFs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(
                exportSalesCsv(saleInvoices, payments),
                `sales-register-${new Date().toISOString().slice(0, 10)}.csv`,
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
            onClick={resetFormForCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Sale Invoice
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Total Billed Sales</span>
          <strong className="block text-lg font-mono font-extrabold text-[#093d50] tabular-nums mt-0.5">
            {formatINR(kpis.totalSales)}
          </strong>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Amount Received</span>
          <strong className="block text-lg font-mono font-extrabold text-emerald-700 tabular-nums mt-0.5">
            {formatINR(kpis.totalPaid)}
          </strong>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Receivable Balance</span>
          <strong className="block text-lg font-mono font-extrabold text-[#9c7420] tabular-nums mt-0.5">
            {formatINR(kpis.totalDue)}
          </strong>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Open Invoices</span>
          <strong className="block text-lg font-mono font-extrabold text-[#16232e] tabular-nums mt-0.5">
            {kpis.unpaidCount} / {saleInvoices.length}
          </strong>
        </div>
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <section className="bg-white border border-[#c69c3e] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#dfe6ec]">
            <h3 className="text-sm font-extrabold text-[#093d50]">
              {editingId ? `Edit Sale Invoice (${invoiceNo})` : 'Create New Sale Invoice'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer *</label>
                <select
                  required
                  value={partyId}
                  onChange={(e) => setPartyId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Invoice No *</label>
                <input
                  type="text"
                  required
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* Itemized Line Items */}
            <div className="border border-[#dfe6ec] rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-[#dfe6ec] flex items-center justify-between">
                <span className="text-xs font-bold text-[#093d50]">
                  Invoice Line Items ({items.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => [...prev, createBlankLine(profile.defaultGstPct)])
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0c536d] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Line Item
                </button>
              </div>

              <div className="divide-y divide-[#dfe6ec]">
                {items.map((line, idx) => {
                  const lineTotal = Math.round((Number(line.qty) || 0) * (Number(line.rate) || 0));
                  return (
                    <div key={line.id} className="p-3 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Pick from Stock Catalog
                          </label>
                          <select
                            value={line.catalogItemId ?? ''}
                            onChange={(e) => handleSelectCatalogForLine(idx, e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="">-- Custom / Manual Item --</option>
                            {catalog.map((c) => (
                              <option key={c.id} value={c.id}>
                                [{c.code}] {c.name} (Stock: {c.stockQty} {c.unit})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Item Title *
                          </label>
                          <input
                            type="text"
                            required
                            value={line.name}
                            onChange={(e) => updateLine(idx, { name: e.target.value })}
                            placeholder="Fabric, Blinds, Stitching, Track..."
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Description / Room Note
                          </label>
                          <input
                            type="text"
                            value={line.description ?? ''}
                            onChange={(e) => updateLine(idx, { description: e.target.value })}
                            placeholder="Optional size or room details"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Qty *
                          </label>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            required
                            value={line.qty}
                            onChange={(e) =>
                              updateLine(idx, { qty: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Unit
                          </label>
                          <input
                            type="text"
                            value={line.unit}
                            onChange={(e) => updateLine(idx, { unit: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Rate (₹) *
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={line.rate}
                            onChange={(e) =>
                              updateLine(idx, { rate: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            GST %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="28"
                            step="0.5"
                            value={line.taxPct}
                            onChange={(e) =>
                              updateLine(idx, { taxPct: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="sm:col-span-2 text-right pb-1">
                          <span className="block text-[10px] text-slate-500">Line Base</span>
                          <strong className="font-mono text-xs font-bold text-[#093d50] tabular-nums">
                            {formatINR(lineTotal)}
                          </strong>
                        </div>
                        <div className="sm:col-span-1 text-right">
                          {items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                              title="Remove line"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Adjustments & Optional Payment Received */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={discountPct}
                      onChange={(e) => setDiscountPct(Math.max(0, Number(e.target.value)))}
                      className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Fitting (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={fittingCharges}
                      onChange={(e) => setFittingCharges(Math.max(0, Number(e.target.value)))}
                      className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Transport (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={transportCharges}
                      onChange={(e) => setTransportCharges(Math.max(0, Number(e.target.value)))}
                      className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Invoice Remarks / Delivery Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Fitting schedule, courier details, or reference quote..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                {editingId === null && (
                  <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 space-y-2">
                    <span className="block text-xs font-bold text-emerald-900">
                      Payment Received Now (Optional)
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        min="0"
                        value={receivedNow || ''}
                        onChange={(e) => setReceivedNow(Math.max(0, Number(e.target.value)))}
                        placeholder="Amount ₹"
                        className="px-2.5 py-1.5 text-xs font-mono bg-white border border-emerald-300 rounded-lg"
                      />
                      <select
                        value={receivedMode}
                        onChange={(e) => setReceivedMode(e.target.value as PaymentMode)}
                        className="px-2 py-1.5 text-xs bg-white border border-emerald-300 rounded-lg"
                      >
                        {PAYMENT_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={receivedRef}
                        onChange={(e) => setReceivedRef(e.target.value)}
                        placeholder="UTR / Ref"
                        className="px-2.5 py-1.5 text-xs font-mono bg-white border border-emerald-300 rounded-lg"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Live Totals Summary */}
              <div className="bg-slate-50 border border-[#dfe6ec] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatINR(liveTotals.subtotal)}
                  </span>
                </div>
                {liveTotals.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-700">
                    <span>Discount ({discountPct}%)</span>
                    <span className="font-mono tabular-nums">
                      -{formatINR(liveTotals.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">GST / Tax</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatINR(liveTotals.taxAmount)}
                  </span>
                </div>
                {fittingCharges > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Window Fitting Charges</span>
                    <span className="font-mono tabular-nums">{formatINR(fittingCharges)}</span>
                  </div>
                )}
                {transportCharges > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Transport / Courier</span>
                    <span className="font-mono tabular-nums">{formatINR(transportCharges)}</span>
                  </div>
                )}
                <div className="pt-2.5 border-t border-slate-300 flex justify-between items-baseline">
                  <span className="font-extrabold text-[#093d50]">NET INVOICE TOTAL</span>
                  <strong className="text-xl font-mono font-extrabold text-[#093d50] tabular-nums">
                    {formatINR(liveTotals.netTotal)}
                  </strong>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingId(null);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {editingId ? 'Update Sale Invoice' : 'Save Sale Invoice'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Search & Status Filter */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3.5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['All', 'Paid', 'Partial', 'Unpaid', 'Overdue'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-[#093d50] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice no, customer..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No sale invoices match this filter. Click &quot;New Sale Invoice&quot; to create one.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map(({ inv, paid, balance, status }) => (
              <div
                key={inv.id}
                className="border border-[#dfe6ec] rounded-xl p-3.5 hover:bg-slate-50/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-extrabold text-[#0c536d]">
                      {inv.invoiceNo}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded border ${statusBadgeClass(status)}`}
                    >
                      {status}
                    </span>
                    {inv.sourceQuoteNo && (
                      <span className="text-[11px] font-mono text-slate-500">
                        from {inv.sourceQuoteNo}
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-[#16232e] text-sm truncate">{inv.partyName}</div>
                  <div className="text-xs text-slate-500 font-mono">
                    Date: {inv.date} · Due: {inv.dueDate || 'On receipt'} · {inv.items.length} item(s)
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 flex-wrap">
                  <div className="text-left sm:text-right">
                    <div className="font-mono text-base font-extrabold text-[#093d50] tabular-nums">
                      {formatINR(inv.netTotal)}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500">
                      Paid {formatINR(paid)} ·{' '}
                      <span className={balance > 0 ? 'text-[#9c7420] font-bold' : 'text-emerald-700'}>
                        Due {formatINR(balance)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {balance > 0 && (
                      <button
                        type="button"
                        onClick={() => onRecordPaymentForInvoice(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        Receive
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onPrintInvoice(inv)}
                      title="Print / Download A4 PDF"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] hover:bg-[#d5eaf2] rounded-lg cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(inv)}
                      title="Edit invoice"
                      className="p-1.5 text-slate-600 hover:bg-slate-200/70 rounded-lg cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteInvoice(inv.id)}
                      title="Delete invoice"
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
