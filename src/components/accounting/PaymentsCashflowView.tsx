import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Check, Trash2 } from 'lucide-react';
import type {
  Party,
  PaymentMode,
  PaymentRecord,
  PurchaseInvoice,
  SaleInvoice,
  Supplier,
  SupplierPaymentRecord,
} from '../../types/erp';
import { formatINR } from '../../utils/calculations';
import { getPurchaseInvoicePaid, getSaleInvoicePaid } from '../../utils/accounting';

interface PaymentsCashflowViewProps {
  direction: 'in' | 'out';
  parties: Party[];
  suppliers: Supplier[];
  saleInvoices: SaleInvoice[];
  purchaseInvoices: PurchaseInvoice[];
  payments: PaymentRecord[];
  supplierPayments: SupplierPaymentRecord[];
  preselectedSaleInvoiceId?: string | null;
  preselectedPurchaseBillId?: string | null;
  onClearPreselected?: () => void;
  onAddPaymentIn: (record: PaymentRecord) => void;
  onDeletePaymentIn: (id: string) => void;
  onAddPaymentOut: (record: SupplierPaymentRecord) => void;
  onDeletePaymentOut: (id: string) => void;
  onSwitchDirection: (dir: 'in' | 'out') => void;
  onBackToHub: () => void;
}

const MODES: PaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Cheque'];

export function PaymentsCashflowView({
  direction,
  parties,
  suppliers,
  saleInvoices,
  purchaseInvoices,
  payments,
  supplierPayments,
  preselectedSaleInvoiceId,
  preselectedPurchaseBillId,
  onClearPreselected,
  onAddPaymentIn,
  onDeletePaymentIn,
  onAddPaymentOut,
  onDeletePaymentOut,
  onSwitchDirection,
  onBackToHub,
}: PaymentsCashflowViewProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [partyId, setPartyId] = useState(parties[0]?.id ?? '');
  const [saleInvoiceId, setSaleInvoiceId] = useState('');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [purchaseInvoiceId, setPurchaseInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (direction === 'in' && preselectedSaleInvoiceId) {
      const inv = saleInvoices.find((i) => i.id === preselectedSaleInvoiceId);
      if (inv) {
        setPartyId(inv.partyId);
        setSaleInvoiceId(inv.id);
        const paid = getSaleInvoicePaid(inv.id, payments);
        const due = Math.max(0, inv.netTotal - paid);
        setAmount(due > 0 ? String(due) : '');
        setNote(`Payment against ${inv.invoiceNo}`);
      }
      onClearPreselected?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedSaleInvoiceId, direction]);

  useEffect(() => {
    if (direction === 'out' && preselectedPurchaseBillId) {
      const bill = purchaseInvoices.find((b) => b.id === preselectedPurchaseBillId);
      if (bill) {
        setSupplierId(bill.supplierId);
        setPurchaseInvoiceId(bill.id);
        const paid = getPurchaseInvoicePaid(bill.id, supplierPayments);
        const due = Math.max(0, bill.netTotal - paid);
        setAmount(due > 0 ? String(due) : '');
        setNote(`Settlement for ${bill.billNo}`);
      }
      onClearPreselected?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedPurchaseBillId, direction]);

  const partyInvoices = useMemo(
    () => saleInvoices.filter((inv) => inv.partyId === partyId),
    [saleInvoices, partyId]
  );

  const supplierBills = useMemo(
    () => purchaseInvoices.filter((b) => b.supplierId === supplierId),
    [purchaseInvoices, supplierId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.round(Number(amount) || 0);
    if (val <= 0) return;

    if (direction === 'in') {
      if (!partyId) return;
      onAddPaymentIn({
        id: `pay-${Date.now()}`,
        partyId,
        saleInvoiceId: saleInvoiceId || undefined,
        date,
        amount: val,
        mode,
        reference: reference.trim(),
        note: note.trim(),
      });
    } else {
      if (!supplierId) return;
      onAddPaymentOut({
        id: `spay-${Date.now()}`,
        supplierId,
        purchaseInvoiceId: purchaseInvoiceId || undefined,
        date,
        amount: val,
        mode,
        reference: reference.trim(),
        note: note.trim(),
      });
    }

    setAmount('');
    setReference('');
    setNote('');
  };

  const totalIn = payments.reduce((s, p) => s + p.amount, 0);
  const totalOut = supplierPayments.reduce((s, p) => s + p.amount, 0);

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
              {direction === 'in'
                ? 'Payment In — Customer Receipts (આવક / જમા)'
                : 'Payment Out — Supplier Payouts (જાવક / ચૂકવણી)'}
            </h2>
            <p className="text-xs text-slate-500">
              Link receipts directly to invoices to auto-update Paid / Partial / Unpaid status
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#dfe6ec] rounded-xl">
          <button
            type="button"
            onClick={() => onSwitchDirection('in')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              direction === 'in'
                ? 'bg-emerald-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            Payment In ({formatINR(totalIn)})
          </button>
          <button
            type="button"
            onClick={() => onSwitchDirection('out')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              direction === 'out'
                ? 'bg-amber-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            Payment Out ({formatINR(totalOut)})
          </button>
        </div>
      </div>

      {/* Record Payment Form */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 sm:p-5">
        <h3 className="text-sm font-extrabold text-[#093d50] pb-3 mb-4 border-b border-[#dfe6ec]">
          {direction === 'in' ? 'Record Customer Payment In' : 'Record Supplier Payment Out'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {direction === 'in' ? (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Customer *
                  </label>
                  <select
                    required
                    value={partyId}
                    onChange={(e) => {
                      setPartyId(e.target.value);
                      setSaleInvoiceId('');
                    }}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Link to Sale Invoice (Optional)
                  </label>
                  <select
                    value={saleInvoiceId}
                    onChange={(e) => {
                      setSaleInvoiceId(e.target.value);
                      const inv = partyInvoices.find((i) => i.id === e.target.value);
                      if (inv) {
                        const due = Math.max(0, inv.netTotal - getSaleInvoicePaid(inv.id, payments));
                        if (due > 0) setAmount(String(due));
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- On Account / Advance --</option>
                    {partyInvoices.map((inv) => {
                      const due = Math.max(0, inv.netTotal - getSaleInvoicePaid(inv.id, payments));
                      return (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoiceNo} (Due {formatINR(due)})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Supplier *
                  </label>
                  <select
                    required
                    value={supplierId}
                    onChange={(e) => {
                      setSupplierId(e.target.value);
                      setPurchaseInvoiceId('');
                    }}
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
                    Link to Purchase Bill (Optional)
                  </label>
                  <select
                    value={purchaseInvoiceId}
                    onChange={(e) => {
                      setPurchaseInvoiceId(e.target.value);
                      const bill = supplierBills.find((b) => b.id === e.target.value);
                      if (bill) {
                        const due = Math.max(
                          0,
                          bill.netTotal - getPurchaseInvoicePaid(bill.id, supplierPayments)
                        );
                        if (due > 0) setAmount(String(due));
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- On Account / Opening Balance --</option>
                    {supplierBills.map((bill) => {
                      const due = Math.max(
                        0,
                        bill.netTotal - getPurchaseInvoicePaid(bill.id, supplierPayments)
                      );
                      return (
                        <option key={bill.id} value={bill.id}>
                          {bill.billNo} (Due {formatINR(due)})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹) *</label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="10000"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </div>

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
              <label className="block text-xs font-bold text-slate-700 mb-1">Payment Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as PaymentMode)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reference / UTR / Cheque No.
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="UPI-8823 / NEFT..."
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Advance / Full settlement / Part payment"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              className={`inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white rounded-lg cursor-pointer ${
                direction === 'in'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              <Check className="w-4 h-4" />
              {direction === 'in' ? 'Save Payment In' : 'Save Payment Out'}
            </button>
          </div>
        </form>
      </section>

      {/* Payment Ledger History */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-[#093d50]">
          {direction === 'in'
            ? `Customer Receipts History (${payments.length})`
            : `Supplier Payouts History (${supplierPayments.length})`}
        </h3>

        {direction === 'in' ? (
          payments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No payments received yet.</p>
          ) : (
            <div className="divide-y divide-[#dfe6ec] border border-[#dfe6ec] rounded-lg">
              {payments.map((p) => {
                const party = parties.find((pt) => pt.id === p.partyId);
                const inv = saleInvoices.find((i) => i.id === p.saleInvoiceId);
                return (
                  <div
                    key={p.id}
                    className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#16232e] truncate">
                        {party?.name ?? 'Customer'}
                        {inv && (
                          <span className="ml-2 font-mono text-xs text-[#0c536d]">
                            · {inv.invoiceNo}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        <span className="font-mono">{p.date}</span> · {p.mode}
                        {p.reference ? ` · Ref: ${p.reference}` : ''}
                        {p.note ? ` · ${p.note}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <strong className="font-mono text-sm font-extrabold text-emerald-700 tabular-nums">
                        +{formatINR(p.amount)}
                      </strong>
                      <button
                        type="button"
                        onClick={() => onDeletePaymentIn(p.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : supplierPayments.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No supplier payouts recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#dfe6ec] border border-[#dfe6ec] rounded-lg">
            {supplierPayments.map((sp) => {
              const sup = suppliers.find((s) => s.id === sp.supplierId);
              const bill = purchaseInvoices.find((b) => b.id === sp.purchaseInvoiceId);
              return (
                <div
                  key={sp.id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#16232e] truncate">
                      {sup?.name ?? 'Supplier'}
                      {bill && (
                        <span className="ml-2 font-mono text-xs text-[#0c536d]">
                          · {bill.billNo}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{sp.date}</span> · {sp.mode}
                      {sp.reference ? ` · Ref: ${sp.reference}` : ''}
                      {sp.note ? ` · ${sp.note}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <strong className="font-mono text-sm font-extrabold text-amber-800 tabular-nums">
                      -{formatINR(sp.amount)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => onDeletePaymentOut(sp.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
