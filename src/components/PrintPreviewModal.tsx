import { useMemo } from 'react';
import { Copy, Download, Printer, X } from 'lucide-react';
import type {
  FormulaSettings,
  MeasurementItem,
  Party,
  PartyFinancialSummary,
  PaymentRecord,
  PrintDocumentType,
  ShowroomProfile,
} from '../types/erp';
import {
  CATEGORY_META,
  buildStandalonePrintHtml,
  computeMeasurement,
  formatINR,
  getEffectiveQuoteTerms,
} from '../utils/calculations';
import { DefaultShowroomLogo } from './CategoryIcons';

interface PrintPreviewModalProps {
  open: boolean;
  docType: PrintDocumentType;
  onChangeDocType: (type: PrintDocumentType) => void;
  onClose: () => void;
  onCopyWhatsApp: () => void;
  onToast: (msg: string) => void;
  party: Party | undefined;
  measurements: MeasurementItem[];
  payments: PaymentRecord[];
  summary: PartyFinancialSummary;
  formulas: FormulaSettings;
  profile: ShowroomProfile;
}

export function PrintPreviewModal({
  open,
  docType,
  onChangeDocType,
  onClose,
  onCopyWhatsApp,
  onToast,
  party,
  measurements,
  payments,
  summary,
  formulas,
  profile,
}: PrintPreviewModalProps) {
  const standaloneHtml = useMemo(() => {
    if (!open || !party) return '';
    return buildStandalonePrintHtml(
      docType,
      party,
      measurements,
      payments,
      summary,
      formulas,
      profile
    );
  }, [open, docType, party, measurements, payments, summary, formulas, profile]);

  if (!open || !party) return null;

  const isKarigar = docType === 'karigar';
  const includedMeasurements = measurements.filter((m) => m.includedInQuote !== false);
  const includedCustom = (party.customQuoteItems ?? []).filter(
    (ci) => ci.includedInQuote !== false
  );
  const effectiveTerms = getEffectiveQuoteTerms(party, profile);

  const docHeading =
    docType === 'quotation'
      ? 'ESTIMATE / QUOTATION'
      : docType === 'invoice'
        ? 'PROFORMA INVOICE & RECEIPT'
        : 'KARIGAR CUTTING & FITTING SLIP';

  // Use a clean hidden iframe with standalone A4 HTML so printing works reliably without app chrome
  const handleSmartPrint = () => {
    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentWindow?.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(standaloneHtml);
        frameDoc.close();
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            window.print();
          }
          setTimeout(() => {
            if (iframe.parentNode) document.body.removeChild(iframe);
          }, 1500);
        }, 200);
        return;
      }
      if (iframe.parentNode) document.body.removeChild(iframe);
      window.print();
    } catch {
      try {
        window.print();
      } catch {
        onToast('Use "Download A4 File (PDF/Print)" to open and print in your browser');
      }
    }
  };

  const handleDownloadPrintableHtml = () => {
    const blob = new Blob([standaloneHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = party.quoteNo.replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `${safeName}-${docType}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('Downloaded printable A4 file — open it in your browser to Print / Save PDF');
  };

  return (
    <div
      className="no-print fixed inset-0 z-60 bg-[#093d50]/65 flex flex-col items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#f3f5f7] rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfe6ec]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="bg-white px-4 sm:px-5 py-3 border-b border-[#dfe6ec] flex items-center justify-between flex-wrap gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'quotation', label: 'Quotation' },
                { id: 'invoice', label: 'Invoice & Receipt' },
                { id: 'karigar', label: 'Karigar Slip' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeDocType(opt.id)}
                className={`px-3 py-1 text-xs font-bold rounded-md cursor-pointer whitespace-nowrap ${
                  docType === opt.id
                    ? 'bg-white text-[#093d50] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleSmartPrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Now
            </button>

            <button
              type="button"
              onClick={handleDownloadPrintableHtml}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#1a1405] bg-gradient-to-br from-[#e2bc67] to-[#be9230] border border-[#c69c3e] hover:brightness-105 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download A4 File (PDF/Print)
            </button>

            <button
              type="button"
              onClick={onCopyWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              WhatsApp Text
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Helpful Tip for Sandboxed Previews */}
        <div className="bg-[#e8f3f7] px-5 py-1.5 text-[11px] text-[#093d50] border-b border-[#cde3ec] shrink-0">
          Tip: Click <strong>Print Now</strong> to print directly. If your preview window restricts browser print dialogs, click <strong>Download A4 File (PDF/Print)</strong> and open the downloaded file to print or Save as PDF.
        </div>

        {/* Scrollable A4 Paper Sheet Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="bg-white border border-slate-300 rounded-lg shadow-sm max-w-[780px] mx-auto p-6 sm:p-8 text-xs text-[#16232e] leading-relaxed">
            {/* Official A4 Letterhead */}
            <div className="flex items-start justify-between gap-4 pb-3.5 mb-4 border-b-[3px] border-[#c69c3e]">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 shrink-0 rounded-full overflow-hidden border-2 border-[#c69c3e] flex items-center justify-center">
                  {profile.logoDataUrl ? (
                    <img
                      src={profile.logoDataUrl}
                      alt={profile.englishName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <DefaultShowroomLogo className="w-full h-full" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#0c536d] leading-tight">
                    {profile.englishName} ({profile.brandName})
                  </h2>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-[#c69c3e] uppercase">
                    {profile.tagline}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">{profile.address}</p>
                  <p className="text-[11px] text-slate-600">
                    Phone: {profile.phone} {profile.gstin ? `· GSTIN: ${profile.gstin}` : ''}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm font-extrabold text-[#093d50]">{docHeading}</div>
                <p className="font-mono text-[11px] text-slate-700 mt-0.5">Ref: {party.quoteNo}</p>
                <p className="text-[11px] text-slate-600">Date: {party.quoteDate}</p>
                {isKarigar && party.deliveryDate && (
                  <p className="text-[11px] font-bold text-[#093d50]">
                    Delivery: {party.deliveryDate}
                  </p>
                )}
              </div>
            </div>

            {/* Customer & Site Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 p-3 border border-slate-300 rounded-lg bg-slate-50/70">
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">Party / Client</div>
                <div className="text-sm font-bold text-[#093d50]">{party.name}</div>
                <div className="text-[11px] text-slate-700">{party.address || party.city}</div>
                {party.mobile && <div className="text-[11px] font-mono">Mob: {party.mobile}</div>}
              </div>
              <div className="sm:text-right">
                <div className="text-[10px] font-bold text-slate-500 uppercase">
                  {isKarigar ? 'Workshop Assignment' : 'Project Reference'}
                </div>
                {isKarigar ? (
                  <>
                    <div className="text-sm font-bold text-[#093d50]">
                      {party.assignedKarigar || 'Showroom Workshop'}
                    </div>
                    <div className="text-[11px] text-slate-700">Stage: {party.orderStage}</div>
                  </>
                ) : (
                  <>
                    <div className="text-[11px] text-slate-700">
                      Architect: {party.architectName || 'Direct'}
                    </div>
                    {party.gstin && (
                      <div className="text-[11px] font-mono">GSTIN: {party.gstin}</div>
                    )}
                    <div className="text-[11px] text-slate-600">
                      Valid for {party.validityDays} days
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Itemized Table */}
            <div className="overflow-x-auto mb-4">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-[#e8f3f7] text-[#093d50]">
                    <th className="border border-slate-300 py-1.5 px-2 text-left w-7">#</th>
                    <th className="border border-slate-300 py-1.5 px-2 text-left">Room & Position</th>
                    <th className="border border-slate-300 py-1.5 px-2 text-left">Item & Specification</th>
                    <th className="border border-slate-300 py-1.5 px-2 text-right">Size</th>
                    <th className="border border-slate-300 py-1.5 px-2 text-right">Qty / Calc</th>
                    {!isKarigar ? (
                      <th className="border border-slate-300 py-1.5 px-2 text-right">Amount (₹)</th>
                    ) : (
                      <th className="border border-slate-300 py-1.5 px-2 text-left">
                        Stitch / Fit Notes
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {includedMeasurements.map((m, i) => {
                    const calc = computeMeasurement(m, formulas);
                    return (
                      <tr key={m.id}>
                        <td className="border border-slate-300 py-1.5 px-2 font-mono">{i + 1}</td>
                        <td className="border border-slate-300 py-1.5 px-2">
                          <div className="font-bold text-[#093d50]">{m.room}</div>
                          <div className="text-slate-600">{m.label}</div>
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2">
                          <div className="font-semibold">
                            {m.itemCode ? `[${m.itemCode}] ` : ''}
                            {m.itemName}
                          </div>
                          <div className="text-[10px] text-slate-600">
                            {CATEGORY_META[m.category].label}
                            {m.category === 'curtains' && m.includeLining ? ' · With Lining' : ''}
                            {m.category === 'curtains' && m.includeTrack ? ' · With Track' : ''}
                            {calc.fittingCost > 0
                              ? ` · Fitting (${calc.fittingWindows} win: ${formatINR(calc.fittingCost)})`
                              : ''}
                          </div>
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          {m.width}×{m.height} {m.unit}
                          {m.qty > 1 ? ` (×${m.qty})` : ''}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          {calc.primaryQtyLabel}
                        </td>
                        {!isKarigar ? (
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                            {formatINR(calc.lineTotal)}
                          </td>
                        ) : (
                          <td className="border border-slate-300 py-1.5 px-2 text-[10px]">
                            {m.category === 'curtains'
                              ? `${m.curtainStyle.toUpperCase()} · ${m.includeTrack ? `Track ${calc.trackFt} ft` : 'No Track'}`
                              : ''}
                            {m.notes ? ` ${m.notes}` : ''}
                          </td>
                        )}
                      </tr>
                    );
                  })}

                  {includedCustom.map((ci, idx) => {
                    const total = Math.round((Number(ci.qty) || 0) * (Number(ci.rate) || 0));
                    return (
                      <tr key={ci.id}>
                        <td className="border border-slate-300 py-1.5 px-2 font-mono">
                          {includedMeasurements.length + idx + 1}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2">
                          <div className="font-bold text-[#093d50]">{ci.room || 'General'}</div>
                          <div className="text-slate-600">Additional Item</div>
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2">
                          <div className="font-semibold">{ci.title}</div>
                          {ci.details && (
                            <div className="text-[10px] text-slate-600">{ci.details}</div>
                          )}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono">
                          —
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          {ci.qty} {ci.unit}
                        </td>
                        {!isKarigar ? (
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                            {formatINR(total)}
                          </td>
                        ) : (
                          <td className="border border-slate-300 py-1.5 px-2 text-[10px]">
                            {ci.details || '—'}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer Totals & Terms */}
            {!isKarigar && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-7 space-y-2.5">
                  {docType === 'invoice' && payments.length > 0 && (
                    <div className="p-2.5 border border-slate-300 rounded-lg">
                      <div className="font-bold text-[#093d50] mb-1">Payment Receipts Recorded</div>
                      {payments.map((p) => (
                        <div
                          key={p.id}
                          className="flex justify-between text-[10px] py-0.5 border-b border-slate-200 last:border-0"
                        >
                          <span>
                            {p.date} · {p.mode} {p.reference ? `(${p.reference})` : ''} — {p.note}
                          </span>
                          <span className="font-mono font-bold">{formatINR(p.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-2.5 border border-slate-300 rounded-lg">
                    <div className="font-bold text-[#093d50] mb-1">Bank & Payment Details</div>
                    <p className="text-[10px] text-slate-700">{profile.bankDetails}</p>
                    {profile.upiId && (
                      <p className="text-[10px] font-mono text-slate-700">UPI: {profile.upiId}</p>
                    )}
                  </div>

                  {effectiveTerms.length > 0 && (
                    <div className="p-2.5 border border-slate-300 rounded-lg">
                      <div className="font-bold text-[#093d50] mb-1">Terms & Conditions</div>
                      <div className="text-[10px] text-slate-600 space-y-0.5">
                        {effectiveTerms.map((t, idx) => (
                          <div key={idx}>
                            {idx + 1}. {t}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-5">
                  <div className="border border-slate-300 rounded-lg p-3 space-y-1.5">
                    <div className="flex justify-between">
                      <span>Material Subtotal</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(summary.materialSubtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Stitching / Track / Work</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(summary.laborSubtotal)}
                      </span>
                    </div>
                    {summary.fittingSubtotal > 0 && (
                      <div className="flex justify-between">
                        <span>Window Fitting ({summary.totalFittingWindows} win)</span>
                        <span className="font-mono tabular-nums">
                          {formatINR(summary.fittingSubtotal)}
                        </span>
                      </div>
                    )}
                    {summary.customItemsSubtotal > 0 && (
                      <div className="flex justify-between">
                        <span>Additional Items ({summary.customItemCount})</span>
                        <span className="font-mono tabular-nums">
                          {formatINR(summary.customItemsSubtotal)}
                        </span>
                      </div>
                    )}
                    {summary.miscCharges > 0 && (
                      <div className="flex justify-between">
                        <span>Transport / Misc</span>
                        <span className="font-mono tabular-nums">
                          {formatINR(summary.miscCharges)}
                        </span>
                      </div>
                    )}
                    {summary.discountAmount > 0 && (
                      <div className="flex justify-between text-red-700">
                        <span>Discount ({party.discountPct}%)</span>
                        <span className="font-mono tabular-nums">
                          -{formatINR(summary.discountAmount)}
                        </span>
                      </div>
                    )}
                    {summary.gstAmount > 0 && (
                      <div className="flex justify-between">
                        <span>GST ({party.gstPct}%)</span>
                        <span className="font-mono tabular-nums">
                          {formatINR(summary.gstAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 mt-1 border-t-2 border-[#0c536d] text-sm font-extrabold text-[#093d50]">
                      <span>NET PAYABLE</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(summary.netPayable)}
                      </span>
                    </div>
                    {summary.totalPaid > 0 && (
                      <>
                        <div className="flex justify-between text-[#15803d] pt-1">
                          <span>Advance Received</span>
                          <span className="font-mono font-bold tabular-nums">
                            {formatINR(summary.totalPaid)}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-[#9c7420]">
                          <span>Balance Due</span>
                          <span className="font-mono tabular-nums">
                            {formatINR(summary.balanceDue)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-8 pt-2 border-t border-slate-400 text-right">
                    <div className="font-bold text-[#093d50]">For {profile.englishName}</div>
                    <div className="text-[10px] text-slate-500 mt-5">Authorized Signatory</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
