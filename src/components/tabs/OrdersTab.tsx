import { useMemo } from 'react';
import { Check, Printer, Receipt, Scissors } from 'lucide-react';
import type { FormulaSettings, MeasurementItem, OrderStage, Party } from '../../types/erp';
import { CATEGORY_META, computeMeasurement, round2 } from '../../utils/calculations';

interface OrdersTabProps {
  party: Party;
  measurements: MeasurementItem[];
  formulas: FormulaSettings;
  onUpdatePartyField: <K extends keyof Party>(field: K, value: Party[K]) => void;
  onPrintKarigarSlip: () => void;
  onConvertToSaleInvoice?: () => void;
}

const ORDER_STAGES: OrderStage[] = [
  'Pending Confirmation',
  'Material Ordered',
  'Tailoring / Workshop',
  'Ready for Fitting',
  'Installed & Delivered',
];

export function OrdersTab({
  party,
  measurements,
  formulas,
  onUpdatePartyField,
  onPrintKarigarSlip,
  onConvertToSaleInvoice,
}: OrdersTabProps) {
  const activeMeasurements = useMemo(
    () => measurements.filter((m) => m.includedInQuote !== false),
    [measurements]
  );

  // Aggregate material procurement totals by Item Code + Name
  const materialRollup = useMemo(() => {
    const map = new Map<
      string,
      {
        code: string;
        name: string;
        category: string;
        totalMeters: number;
        totalPanels: number;
        totalTrackFt: number;
        totalSqFt: number;
        totalRolls: number;
        liningMeters: number;
      }
    >();

    for (const m of activeMeasurements) {
      const calc = computeMeasurement(m, formulas);
      const key = `${m.itemCode || m.itemName}__${m.category}`;
      const existing = map.get(key) ?? {
        code: m.itemCode || 'CUSTOM',
        name: m.itemName,
        category: CATEGORY_META[m.category].shortLabel,
        totalMeters: 0,
        totalPanels: 0,
        totalTrackFt: 0,
        totalSqFt: 0,
        totalRolls: 0,
        liningMeters: 0,
      };
      existing.totalMeters = round2(existing.totalMeters + calc.fabricMeters);
      existing.totalPanels += calc.panels;
      existing.totalTrackFt = round2(existing.totalTrackFt + (m.includeTrack ? calc.trackFt : 0));
      existing.totalSqFt = round2(existing.totalSqFt + calc.chargeableSqFt);
      existing.totalRolls += calc.rolls;
      if (m.category === 'curtains' && m.includeLining) {
        existing.liningMeters = round2(existing.liningMeters + calc.fabricMeters);
      }
      map.set(key, existing);
    }

    return Array.from(map.values());
  }, [activeMeasurements, formulas]);

  return (
    <div className="space-y-4">
      {/* Order Pipeline & Workshop Assignment */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 mb-4 border-b border-[#dfe6ec]">
          <div>
            <h2 className="text-base font-bold text-[#093d50]">
              Order Status & Karigar Job Card (ઓર્ડર અને કારીગર જોબ કાર્ડ)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track tailoring, hardware procurement, and site fitting without exposing pricing to workshop staff.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {onConvertToSaleInvoice && (
              <button
                type="button"
                onClick={onConvertToSaleInvoice}
                disabled={activeMeasurements.length === 0 && (party.customQuoteItems?.length ?? 0) === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#093d50] bg-gradient-to-br from-[#e2bc67] to-[#c69c3e] hover:brightness-105 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Receipt className="w-3.5 h-3.5" />
                Convert to Sale Invoice
              </button>
            )}
            <button
              type="button"
              onClick={onPrintKarigarSlip}
              disabled={activeMeasurements.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Karigar Sheet
            </button>
          </div>
        </div>

        {/* Stage Selector */}
        <div className="mb-4">
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Work Order Progress Stage
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {ORDER_STAGES.map((stage, idx) => {
              const active = party.orderStage === stage;
              const currentIdx = ORDER_STAGES.indexOf(party.orderStage);
              const passed = idx < currentIdx;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => onUpdatePartyField('orderStage', stage)}
                  className={`px-3 py-2 rounded-lg border text-xs font-bold text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#c69c3e] bg-[#fbf6ea] text-[#093d50]'
                      : passed
                        ? 'border-[#bbf7d0] bg-[#dcfce7]/50 text-[#15803d]'
                        : 'border-[#dfe6ec] bg-slate-50 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] opacity-70">0{idx + 1}</span>
                    {passed && <Check className="w-3.5 h-3.5 text-[#15803d]" />}
                  </div>
                  <div className="mt-1 leading-snug">{stage}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tailor / Delivery / Site Readiness */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Assigned Tailor / Fitter (કારીગર)
            </label>
            <input
              type="text"
              value={party.assignedKarigar}
              onChange={(e) => onUpdatePartyField('assignedKarigar', e.target.value)}
              placeholder="e.g. Rameshbhai Tailor / Kishore Fitter"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Target Delivery / Fitting Date
            </label>
            <input
              type="date"
              value={party.deliveryDate}
              onChange={(e) => onUpdatePartyField('deliveryDate', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-col justify-center gap-1.5 pt-2 sm:pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={party.fabricReceived}
                onChange={(e) => onUpdatePartyField('fabricReceived', e.target.checked)}
                className="w-4 h-4 accent-[#0c536d]"
              />
              <span>Fabric / Rolls Received from Supplier</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={party.hardwareOrdered}
                onChange={(e) => onUpdatePartyField('hardwareOrdered', e.target.checked)}
                className="w-4 h-4 accent-[#0c536d]"
              />
              <span>Tracks / Rods / Channels Ready</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={party.siteReady}
                onChange={(e) => onUpdatePartyField('siteReady', e.target.checked)}
                className="w-4 h-4 accent-[#0c536d]"
              />
              <span>Site Painting & Cleaning Complete</span>
            </label>
          </div>
        </div>
      </section>

      {/* Supplier Purchase & Material Roll-up */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="pb-3 mb-3 border-b border-[#dfe6ec]">
          <h3 className="text-sm font-bold text-[#093d50]">
            Material Procurement Summary (Supplier Order Totals)
          </h3>
          <p className="text-xs text-slate-500">
            Combined quantities across all rooms so you can place one consolidated supplier PO.
          </p>
        </div>

        {materialRollup.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            No items measured yet for {party.name}.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs border-b border-[#dfe6ec]">
                  <th className="py-2 px-3 font-bold">Code</th>
                  <th className="py-2 px-3 font-bold">Material / Product</th>
                  <th className="py-2 px-3 font-bold text-right">Order Quantity</th>
                  <th className="py-2 px-3 font-bold text-right">Lining / Hardware</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6ec]">
                {materialRollup.map((row) => (
                  <tr key={`${row.code}-${row.name}`}>
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#0c536d]">
                      {row.code}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">{row.name}</div>
                      <div className="text-xs text-slate-500">{row.category}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs font-bold text-[#093d50] tabular-nums whitespace-nowrap">
                      {row.totalMeters > 0 && `${row.totalMeters} mtr`}
                      {row.totalPanels > 0 && ` (${row.totalPanels} panels)`}
                      {row.totalRolls > 0 && `${row.totalRolls} rolls`}
                      {row.totalSqFt > 0 && row.totalRolls === 0 && `${row.totalSqFt} sq.ft`}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {[
                        row.liningMeters > 0 ? `Lining: ${row.liningMeters} mtr` : '',
                        row.totalTrackFt > 0 ? `Track: ${row.totalTrackFt} rft` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Price-Free Tailor / Karigar Cutting Slip */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center gap-2 pb-3 mb-3 border-b border-[#dfe6ec]">
          <Scissors className="w-4 h-4 text-[#0c536d]" />
          <h3 className="text-sm font-bold text-[#093d50]">
            Karigar Cutting & Fitting Instructions (Price-Free Workshop View)
          </h3>
        </div>

        {activeMeasurements.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            Add or include room measurements in the quotation to generate cutting instructions.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs border-b border-[#dfe6ec]">
                  <th className="py-2 px-3 font-bold">Room & Position</th>
                  <th className="py-2 px-3 font-bold">Fabric / Product Code</th>
                  <th className="py-2 px-3 font-bold text-right">Finished Size</th>
                  <th className="py-2 px-3 font-bold text-right">Cut / Panels / Qty</th>
                  <th className="py-2 px-3 font-bold">Workshop Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6ec]">
                {activeMeasurements.map((m) => {
                  const calc = computeMeasurement(m, formulas);
                  return (
                    <tr key={m.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#093d50]">{m.room}</div>
                        <div className="text-xs text-slate-500">{m.label}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-xs font-bold text-[#0c536d]">
                          {m.itemCode || 'CUSTOM'}
                        </div>
                        <div className="text-xs text-slate-600">{m.itemName}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {m.width} × {m.height} {m.unit}
                        {m.qty > 1 ? ` × ${m.qty}` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {calc.primaryQtyLabel}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600">
                        {m.category === 'curtains'
                          ? `${m.curtainStyle.toUpperCase()} · ${m.includeLining ? 'With Blackout Lining' : 'No Lining'} · ${m.includeTrack ? `Track ${calc.trackFt} ft` : 'No Track'}`
                          : CATEGORY_META[m.category].label}
                        {m.notes ? ` — ${m.notes}` : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
