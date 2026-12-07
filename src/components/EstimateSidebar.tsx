import { Copy, Download, Printer, ReceiptIndianRupee } from 'lucide-react';
import type { Party, PartyFinancialSummary } from '../types/erp';
import { formatINR } from '../utils/calculations';

interface EstimateSidebarProps {
  party: Party | undefined;
  summary: PartyFinancialSummary;
  onUpdatePartyField: <K extends keyof Party>(field: K, value: Party[K]) => void;
  onPrintQuotation: () => void;
  onCopyWhatsApp: () => void;
  onOpenBilling: () => void;
  onExportBackup: () => void;
}

export function EstimateSidebar({
  party,
  summary,
  onUpdatePartyField,
  onPrintQuotation,
  onCopyWhatsApp,
  onOpenBilling,
  onExportBackup,
}: EstimateSidebarProps) {
  if (!party) return null;

  return (
    <aside className="no-print lg:sticky lg:top-[126px] space-y-3.5">
      <div className="bg-white border border-[#dfe6ec] border-t-4 border-t-[#0c536d] rounded-xl p-4 shadow-xs">
        <div className="pb-2.5 mb-3 border-b border-[#dfe6ec]">
          <h3 className="text-sm font-extrabold text-[#093d50]">Live Estimate Summary</h3>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {party.name} · {summary.roomCount} {summary.roomCount === 1 ? 'room' : 'rooms'} ·{' '}
            {summary.itemCount} {summary.itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between text-slate-700">
            <span>Material Subtotal</span>
            <span className="font-mono font-semibold tabular-nums">
              {formatINR(summary.materialSubtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-700">
            <span>Stitching / Track</span>
            <span className="font-mono font-semibold tabular-nums">
              {formatINR(summary.laborSubtotal)}
            </span>
          </div>

          {summary.customItemsSubtotal > 0 && (
            <div className="flex items-center justify-between text-slate-700">
              <span>Custom Points ({summary.customItemCount})</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatINR(summary.customItemsSubtotal)}
              </span>
            </div>
          )}

          {/* Dedicated Window / Curtain Fitting Charges Row + Inline Quick Editor */}
          <div className="p-2.5 rounded-lg bg-[#fbf6ea]/80 border border-[#e5cf9b] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#093d50]">
              <span>
                Window Fitting{' '}
                {summary.totalFittingWindows > 0 ? `(${summary.totalFittingWindows} win)` : ''}
              </span>
              <span className="font-mono text-[#9c7420] tabular-nums">
                {formatINR(summary.fittingSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-600">
              <span>Extra Win:</span>
              <div className="flex items-center gap-1">
                <input
                  aria-label="Extra fitting windows count"
                  type="number"
                  min="0"
                  step="1"
                  value={party.extraFittingWindows}
                  onChange={(e) =>
                    onUpdatePartyField(
                      'extraFittingWindows',
                      Math.max(0, Math.round(Number(e.target.value)))
                    )
                  }
                  className="w-12 px-1.5 py-0.5 text-right text-xs font-mono font-bold tabular-nums bg-white border border-slate-300 rounded"
                />
                <span>× ₹</span>
                <input
                  aria-label="Extra fitting rate per window"
                  type="number"
                  min="0"
                  step="50"
                  value={party.extraFittingRate}
                  onChange={(e) =>
                    onUpdatePartyField('extraFittingRate', Math.max(0, Number(e.target.value)))
                  }
                  className="w-16 px-1.5 py-0.5 text-right text-xs font-mono font-bold tabular-nums bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-slate-700">
            <label htmlFor="sidebar-misc" className="text-xs font-medium text-slate-600">
              Transport / Misc (₹)
            </label>
            <input
              id="sidebar-misc"
              type="number"
              min="0"
              step="100"
              value={party.miscCharges}
              onChange={(e) =>
                onUpdatePartyField('miscCharges', Math.max(0, Number(e.target.value)))
              }
              className="w-24 px-2 py-1 text-right text-xs font-mono font-bold tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-[#c69c3e]"
            />
          </div>

          <div className="flex items-center justify-between text-slate-700">
            <label htmlFor="sidebar-disc" className="text-xs font-medium text-slate-600">
              Discount (%)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="sidebar-disc"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={party.discountPct}
                onChange={(e) =>
                  onUpdatePartyField(
                    'discountPct',
                    Math.min(100, Math.max(0, Number(e.target.value)))
                  )
                }
                className="w-16 px-2 py-1 text-right text-xs font-mono font-bold tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-[#c69c3e]"
              />
              {summary.discountAmount > 0 && (
                <span className="text-xs font-mono text-red-600 tabular-nums">
                  -{formatINR(summary.discountAmount)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-slate-700">
            <label htmlFor="sidebar-gst" className="text-xs font-medium text-slate-600">
              GST (%)
            </label>
            <div className="flex items-center gap-1.5">
              <select
                id="sidebar-gst"
                value={party.gstPct}
                onChange={(e) => onUpdatePartyField('gstPct', Number(e.target.value))}
                className="px-2 py-1 text-xs font-mono font-bold bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#c69c3e]"
              >
                <option value={0}>0%</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
              </select>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                {formatINR(summary.gstAmount)}
              </span>
            </div>
          </div>

          {/* Net Payable */}
          <div className="pt-2.5 mt-2 border-t-2 border-[#dfe6ec] flex items-center justify-between">
            <span className="font-extrabold text-[#093d50]">Net Payable</span>
            <span className="text-lg font-mono font-extrabold text-[#9c7420] tabular-nums">
              {formatINR(summary.netPayable)}
            </span>
          </div>

          {/* Paid / Balance */}
          <div className="pt-2 border-t border-dashed border-[#dfe6ec] space-y-1 text-xs">
            <div className="flex items-center justify-between text-[#15803d]">
              <span>Received Advance</span>
              <span className="font-mono font-bold tabular-nums">
                {formatINR(summary.totalPaid)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-700 font-semibold">
              <span>Balance Due</span>
              <span className="font-mono font-bold text-[#093d50] tabular-nums">
                {formatINR(summary.balanceDue)}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onPrintQuotation}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print / Preview A4 Quote
          </button>

          <button
            type="button"
            onClick={onCopyWhatsApp}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] hover:bg-[#f4e7c6] rounded-lg transition-colors cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Copy WhatsApp Quote
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenBilling}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <ReceiptIndianRupee className="w-3.5 h-3.5 text-[#15803d]" />
              Add Payment
            </button>
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#0c536d]" />
              Save Backup
            </button>
          </div>
        </div>
      </div>

      {/* Quick Material Volume Snapshot */}
      <div className="bg-white border border-[#dfe6ec] rounded-xl p-4">
        <h4 className="text-xs font-bold text-[#093d50] mb-2.5">Material Volume Snapshot</h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 rounded-lg bg-slate-50 border border-[#dfe6ec]">
            <span className="text-slate-500 block">Fabric Meters</span>
            <strong className="font-mono text-sm text-[#093d50] tabular-nums">
              {summary.totalFabricMeters} m
            </strong>
          </div>
          <div className="p-2 rounded-lg bg-slate-50 border border-[#dfe6ec]">
            <span className="text-slate-500 block">Curtain Panels</span>
            <strong className="font-mono text-sm text-[#093d50] tabular-nums">
              {summary.totalPanels}
            </strong>
          </div>
          <div className="p-2 rounded-lg bg-slate-50 border border-[#dfe6ec]">
            <span className="text-slate-500 block">Fitted Windows</span>
            <strong className="font-mono text-sm text-[#9c7420] tabular-nums">
              {summary.totalFittingWindows} win
            </strong>
          </div>
          <div className="p-2 rounded-lg bg-slate-50 border border-[#dfe6ec]">
            <span className="text-slate-500 block">Area / Rolls</span>
            <strong className="font-mono text-sm text-[#093d50] tabular-nums">
              {summary.totalSqFt} ft² / {summary.totalRolls}r
            </strong>
          </div>
        </div>
      </div>
    </aside>
  );
}
