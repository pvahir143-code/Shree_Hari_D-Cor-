import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  IndianRupee,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CatalogItem,
  InvoiceLineItem,
  InvoiceStatus,
  PaymentMode,
  PurchaseInvoice,
  Supplier,
  SupplierPaymentRecord,
} from '../../types/erp';
import { formatINR } from '../../utils/calculations';
import {
  computeInvoiceTotals,
  exportPurchasesCsv,
  getInvoiceStatus,
  getPurchaseInvoicePaid,
  triggerFileDownload,
} from '../../utils/accounting';

interface PurchaseInvoicesViewProps {
  purchaseInvoices: PurchaseInvoice[];
  suppliers: Supplier[];
  catalog: CatalogItem[];
  supplierPayments: SupplierPaymentRecord[];
  initialCreateMode?: boolean;
  onConsumeCreateMode?: () => void;
  onSavePurchase: (
    bill: PurchaseInvoice,
    isNew: boolean,
    initialPayment?: { amount: number; mode: PaymentMode; reference: string }
  ) => void;
  onDeletePurchase: (id: string) => void;
  onPaySupplierForBill: (bill: PurchaseInvoice) => void;
  onBackToHub: () => void;
}

const PAYMENT_MODES: PaymentMode[] = ['Bank Transfer', 'UPI', 'Cash', 'Cheque'];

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

function createBlankPurchaseLine(): InvoiceLineItem {
  return {
    id: `pli-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    name: '',
    qty: 1,
    unit: 'Meter',
    rate: 0,
    taxPct: 5,
  };
}

export function PurchaseInvoicesView({
  purchaseInvoices,
  suppliers,
  catalog,
  supplierPayments,
  initialCreateMode = false,
  onConsumeCreateMode,
  onSavePurchase,
  onDeletePurchase,
  onPaySupplierForBill,
  onBackToHub,
}: PurchaseInvoicesViewProps) {
  const [showForm, setShowForm] = useState(initialCreateMode);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const today = new Date().toISOString().slice(0, 10);
  const defaultDue = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);

  const [billNo, setBillNo] = useState(`PUR-${String(purchaseInvoices.length + 101)}`);
  const [date, setDate] = useState(today);
  const [dueDate, setDueDate] = useState(defaultDue);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [items, setItems] = useState<InvoiceLineItem[]>([createBlankPurchaseLine()]);
  const [transportCharges, setTransportCharges] = useState(0);
  const [notes, setNotes] = useState('');
  const [paidNow, setPaidNow] = useState(0);
  const [paidMode, setPaidMode] = useState<PaymentMode>('Bank Transfer');
  const [paidRef, setPaidRef] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setBillNo(`PUR-${String(purchaseInvoices.length + 101)}`);
    setDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10));
    setSupplierId(suppliers[0]?.id ?? '');
    setItems([createBlankPurchaseLine()]);
    setTransportCharges(0);
    setNotes('');
    setPaidNow(0);
    setPaidMode('Bank Transfer');
    setPaidRef('');
    setShowForm(true);
  };

  useEffect(() => {
    if (initialCreateMode) {
      resetForm();
      onConsumeCreateMode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateMode]);

  const startEdit = (bill: PurchaseInvoice) => {
    setEditingId(bill.id);
    setBillNo(bill.billNo);
    setDate(bill.date);
    setDueDate(bill.dueDate);
    setSupplierId(bill.supplierId);
    setItems(bill.items.map((i) => ({ ...i })));
    setTransportCharges(bill.transportCharges);
    setNotes(bill.notes);
    setPaidNow(0);
    setShowForm(true);
  };

  const liveTotals = useMemo(
    () => computeInvoiceTotals(items, 0, transportCharges, 0),
    [items, transportCharges]
  );

  const updateLine = (idx: number, patch: Partial<InvoiceLineItem>) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleSelectCatalog = (idx: number, catalogId: string) => {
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
      rate: found.purchaseRate || Math.round(found.rate * 0.65),
      taxPct: found.taxPct,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = items.filter((i) => i.name.trim() && i.qty > 0);
    if (cleaned.length === 0) return;

    const sup = suppliers.find((s) => s.id === supplierId);
    const totals = computeInvoiceTotals(cleaned, 0, transportCharges, 0);

    const payload: PurchaseInvoice = {
      id: editingId ?? `pinv-${Date.now()}`,
      billNo: billNo.trim() || `PUR-${Date.now().toString().slice(-4)}`,
      date,
      dueDate,
      supplierId: sup?.id ?? supplierId,
      supplierName: sup?.name ?? 'Direct Supplier',
      items: cleaned,
      transportCharges: Math.max(0, Math.round(transportCharges)),
      notes: notes.trim(),
      subtotal: totals.subtotal,
      taxAmount: totals.taxAmount,
      netTotal: totals.netTotal,
    };

    onSavePurchase(
      payload,
      editingId === null,
      editingId === null && paidNow > 0
        ? { amount: paidNow, mode: paidMode, reference: paidRef.trim() }
        : undefined
    );
    setShowForm(false);
    setEditingId(null);
  };

  const enriched = useMemo(() => {
    return purchaseInvoices.map((bill) => {
      const paid = getPurchaseInvoicePaid(bill.id, supplierPayments);
      const balance = Math.max(0, bill.netTotal - paid);
      const status = getInvoiceStatus(bill.netTotal, paid, bill.dueDate);
      return { bill, paid, balance, status };
    });
  }, [purchaseInvoices, supplierPayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(
      ({ bill }) =>
        bill.billNo.toLowerCase().includes(q) || bill.supplierName.toLowerCase().includes(q)
    );
  }, [enriched, search]);

  const totals = useMemo(() => {
    const totalPurchased = enriched.reduce((s, r) => s + r.bill.netTotal, 0);
    const totalPaid = enriched.reduce((s, r) => s + r.paid, 0);
    const totalPayable = enriched.reduce((s, r) => s + r.balance, 0);
    return { totalPurchased, totalPaid, totalPayable };
  }, [enriched]);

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
              Purchase Invoices (ખરીદી બિલ)
            </h2>
            <p className="text-xs text-slate-500">
              Record supplier bills — linked catalog items automatically add to live stock
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(
                exportPurchasesCsv(purchaseInvoices, supplierPayments),
                `purchases-register-${new Date().toISOString().slice(0, 10)}.csv`,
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
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Purchase Bill
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Total Purchases</span>
          <strong className="block text-lg font-mono font-extrabold text-[#093d50] tabular-nums mt-0.5">
            {formatINR(totals.totalPurchased)}
          </strong>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Paid to Suppliers</span>
          <strong className="block text-lg font-mono font-extrabold text-emerald-700 tabular-nums mt-0.5">
            {formatINR(totals.totalPaid)}
          </strong>
        </div>
        <div className="bg-white border border-[#dfe6ec] rounded-xl p-3.5">
          <span className="text-xs font-semibold text-slate-500">Payable Balance</span>
          <strong className="block text-lg font-mono font-extrabold text-amber-800 tabular-nums mt-0.5">
            {formatINR(totals.totalPayable)}
          </strong>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <section className="bg-white border border-[#c69c3e] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#dfe6ec]">
            <h3 className="text-sm font-extrabold text-[#093d50]">
              {editingId ? `Edit Purchase Bill (${billNo})` : 'Record Supplier Purchase Bill'}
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Supplier *</label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Supplier Bill No *
                </label>
                <input
                  type="text"
                  required
                  value={billNo}
                  onChange={(e) => setBillNo(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Bill Date</label>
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

            <div className="border border-[#dfe6ec] rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-[#dfe6ec] flex items-center justify-between">
                <span className="text-xs font-bold text-[#093d50]">
                  Purchased Items (Auto-updates Inventory Stock)
                </span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => [...prev, createBlankPurchaseLine()])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0c536d] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Row
                </button>
              </div>

              <div className="divide-y divide-[#dfe6ec]">
                {items.map((line, idx) => (
                  <div key={line.id} className="p-3 grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
                    <div className="col-span-2 sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Link to Inventory SKU
                      </label>
                      <select
                        value={line.catalogItemId ?? ''}
                        onChange={(e) => handleSelectCatalog(idx, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">-- Non-stock / Custom Purchase --</option>
                        {catalog.map((c) => (
                          <option key={c.id} value={c.id}>
                            [{c.code}] {c.name} (Cur: {c.stockQty} {c.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Item Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={line.name}
                        onChange={(e) => updateLine(idx, { name: e.target.value })}
                        placeholder="Fabric roll, track bundle..."
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Qty</label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={line.qty}
                        onChange={(e) =>
                          updateLine(idx, { qty: Math.max(0, Number(e.target.value)) })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Purchase Rate (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={line.rate}
                        onChange={(e) =>
                          updateLine(idx, { rate: Math.max(0, Number(e.target.value)) })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        GST%
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="28"
                        value={line.taxPct}
                        onChange={(e) =>
                          updateLine(idx, { taxPct: Math.max(0, Number(e.target.value)) })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-1 text-right">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Transport / Freight (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={transportCharges}
                      onChange={(e) => setTransportCharges(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Bill Notes / LR No.
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Transport LR, bale count..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {editingId === null && (
                  <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 space-y-2">
                    <span className="block text-xs font-bold text-amber-900">
                      Amount Paid Now (Optional)
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        min="0"
                        value={paidNow || ''}
                        onChange={(e) => setPaidNow(Math.max(0, Number(e.target.value)))}
                        placeholder="Paid ₹"
                        className="px-2.5 py-1.5 text-xs font-mono bg-white border border-amber-300 rounded-lg"
                      />
                      <select
                        value={paidMode}
                        onChange={(e) => setPaidMode(e.target.value as PaymentMode)}
                        className="px-2 py-1.5 text-xs bg-white border border-amber-300 rounded-lg"
                      >
                        {PAYMENT_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={paidRef}
                        onChange={(e) => setPaidRef(e.target.value)}
                        placeholder="NEFT / Ref"
                        className="px-2.5 py-1.5 text-xs font-mono bg-white border border-amber-300 rounded-lg"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 border border-[#dfe6ec] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatINR(liveTotals.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Input GST</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatINR(liveTotals.taxAmount)}
                  </span>
                </div>
                {transportCharges > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Transport / Freight</span>
                    <span className="font-mono tabular-nums">{formatINR(transportCharges)}</span>
                  </div>
                )}
                <div className="pt-2.5 border-t border-slate-300 flex justify-between items-baseline">
                  <span className="font-extrabold text-[#093d50]">NET BILL TOTAL</span>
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
                    {editingId ? 'Update Purchase Bill' : 'Save Bill & Update Stock'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* List */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-[#093d50]">
            Supplier Purchase Bills ({filtered.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill no or supplier..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No purchase bills recorded yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map(({ bill, paid, balance, status }) => (
              <div
                key={bill.id}
                className="border border-[#dfe6ec] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-extrabold text-[#0c536d]">
                      {bill.billNo}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded border ${statusBadgeClass(status)}`}
                    >
                      {status}
                    </span>
                  </div>
                  <div className="font-bold text-[#16232e] text-sm truncate">
                    {bill.supplierName}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    Date: {bill.date} · Due: {bill.dueDate || '—'} · {bill.items.length} item(s)
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 flex-wrap">
                  <div className="text-left sm:text-right">
                    <div className="font-mono text-base font-extrabold text-[#093d50] tabular-nums">
                      {formatINR(bill.netTotal)}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500">
                      Paid {formatINR(paid)} ·{' '}
                      <span className={balance > 0 ? 'text-amber-700 font-bold' : 'text-emerald-700'}>
                        Due {formatINR(balance)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {balance > 0 && (
                      <button
                        type="button"
                        onClick={() => onPaySupplierForBill(bill)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        Pay
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(bill)}
                      className="p-1.5 text-slate-600 hover:bg-slate-200/70 rounded-lg cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePurchase(bill.id)}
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
