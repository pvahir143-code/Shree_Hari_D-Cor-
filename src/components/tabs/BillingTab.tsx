import { useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import type {
  FormulaSettings,
  MeasurementItem,
  Party,
  PartyFinancialSummary,
  PaymentMode,
  PaymentRecord,
} from '../../types/erp';
import { computePartySummary, formatINR } from '../../utils/calculations';

interface BillingTabProps {
  party: Party;
  allParties: Party[];
  allMeasurements: MeasurementItem[];
  allPayments: PaymentRecord[];
  partyPayments: PaymentRecord[];
  summary: PartyFinancialSummary;
  formulas: FormulaSettings;
  onAddPayment: (record: PaymentRecord) => void;
  onDeletePayment: (id: string) => void;
  onSelectParty: (id: string) => void;
  onPrintInvoice: () => void;
}

const MODES: PaymentMode[] = ['UPI', 'Cash', 'Bank Transfer', 'Cheque'];

export function BillingTab({
  party,
  allParties,
  allMeasurements,
  allPayments,
  partyPayments,
  summary,
  formulas,
  onAddPayment,
  onDeletePayment,
  onSelectParty,
  onPrintInvoice,
}: BillingTabProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState<string>('');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    onAddPayment({
      id: `pay-${Date.now()}`,
      partyId: party.id,
      date,
      amount: Math.round(numeric),
      mode,
      reference: reference.trim(),
      note: note.trim() || 'Payment received',
    });
    setAmount('');
    setReference('');
    setNote('');
  };

  const progressPct =
    summary.netPayable > 0
      ? Math.min(100, Math.round((summary.totalPaid / summary.netPayable) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {/* Active Party Payment Ledger */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 mb-4 border-b border-[#dfe6ec]">
          <div>
            <h2 className="text-base font-bold text-[#093d50]">
              Billing & Payment Ledger (બિલિંગ અને ચુકવણી ખાતું)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Party: <strong className="text-slate-700">{party.name}</strong> · Quote / Invoice{' '}
              <span className="font-mono">{party.quoteNo}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onPrintInvoice}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print A4 Proforma / Payment Receipt
          </button>
        </div>

        {/* Clean 3-column financial summary strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-[#dfe6ec]">
            <span className="text-xs text-slate-500 block">Net Billable Amount</span>
            <strong className="text-lg font-mono tabular-nums text-[#093d50]">
              {formatINR(summary.netPayable)}
            </strong>
          </div>
          <div className="p-3.5 rounded-xl bg-[#dcfce7]/45 border border-[#bbf7d0]">
            <span className="text-xs text-[#15803d] block">Total Received ({progressPct}%)</span>
            <strong className="text-lg font-mono tabular-nums text-[#15803d]">
              {formatINR(summary.totalPaid)}
            </strong>
          </div>
          <div className="p-3.5 rounded-xl bg-[#fbf6ea] border border-[#e5cf9b]">
            <span className="text-xs text-[#9c7420] block">Balance Receivable</span>
            <strong className="text-lg font-mono tabular-nums text-[#9c7420]">
              {formatINR(summary.balanceDue)}
            </strong>
          </div>
        </div>

        {/* Record New Payment Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-slate-50/80 border border-[#dfe6ec] rounded-xl space-y-3 mb-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-bold text-[#093d50]">Record Payment Receipt</h3>
            {summary.balanceDue > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAmount(String(Math.round(summary.netPayable * 0.5)))}
                  className="text-xs font-semibold text-[#0c536d] hover:underline cursor-pointer"
                >
                  Fill 50% ({formatINR(Math.round(summary.netPayable * 0.5))})
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => setAmount(String(summary.balanceDue))}
                  className="text-xs font-semibold text-[#9c7420] hover:underline cursor-pointer"
                >
                  Fill Full Balance ({formatINR(summary.balanceDue)})
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Amount (₹) *</label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="25000"
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as PaymentMode)}
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">UTR / Ref No.</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="UPI / Chq No."
                className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Remark</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Advance / Final"
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Payment Entry
          </button>
        </form>

        {/* Payment History Table */}
        {partyPayments.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            No payments logged for {party.name} yet.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs border-b border-[#dfe6ec]">
                  <th className="py-2 px-3 font-bold">Date</th>
                  <th className="py-2 px-3 font-bold">Mode & Reference</th>
                  <th className="py-2 px-3 font-bold">Note</th>
                  <th className="py-2 px-3 font-bold text-right">Received</th>
                  <th className="py-2 px-3 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6ec]">
                {partyPayments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {pay.date}
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      <span className="font-semibold text-[#093d50]">{pay.mode}</span>
                      {pay.reference && (
                        <span className="text-slate-500 font-mono"> · {pay.reference}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{pay.note}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-[#15803d] tabular-nums whitespace-nowrap">
                      {formatINR(pay.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeletePayment(pay.id)}
                        title="Delete payment entry"
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All-Showroom Receivables Summary */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="pb-3 mb-3 border-b border-[#dfe6ec]">
          <h3 className="text-sm font-bold text-[#093d50]">
            Showroom Receivables Register (All Parties)
          </h3>
          <p className="text-xs text-slate-500">
            Click any party to open their ledger and quotation.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs border-b border-[#dfe6ec]">
                <th className="py-2 px-3 font-bold">Party</th>
                <th className="py-2 px-3 font-bold">Stage</th>
                <th className="py-2 px-3 font-bold text-right">Net Estimate</th>
                <th className="py-2 px-3 font-bold text-right">Received</th>
                <th className="py-2 px-3 font-bold text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe6ec]">
              {allParties.map((p) => {
                const pSum = computePartySummary(
                  p,
                  allMeasurements.filter((m) => m.partyId === p.id),
                  allPayments.filter((pay) => pay.partyId === p.id),
                  formulas
                );
                const isSelected = p.id === party.id;
                return (
                  <tr
                    key={p.id}
                    onClick={() => onSelectParty(p.id)}
                    className={`cursor-pointer ${
                      isSelected ? 'bg-[#fbf6ea]/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[#093d50]">{p.name}</div>
                      <div className="text-xs text-slate-500 font-mono">{p.quoteNo}</div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{p.stage}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                      {formatINR(pSum.netPayable)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-[#15803d] tabular-nums">
                      {formatINR(pSum.totalPaid)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs font-bold text-[#9c7420] tabular-nums">
                      {formatINR(pSum.balanceDue)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
