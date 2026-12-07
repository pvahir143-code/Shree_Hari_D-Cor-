import type {
  ComputedMeasurement,
  DecorCategory,
  DimensionUnit,
  FormulaSettings,
  MeasurementItem,
  Party,
  PartyFinancialSummary,
  PaymentRecord,
  PrintDocumentType,
  ShowroomProfile,
} from '../types/erp';

export const CATEGORY_META: Record<
  DecorCategory,
  {
    label: string;
    gujarati: string;
    shortLabel: string;
    defaultUnit: 'Meter' | 'Sq.Ft' | 'Roll' | 'Running Ft' | 'Piece';
  }
> = {
  curtains: { label: 'Curtains', gujarati: 'પડદા', shortLabel: 'Curtains', defaultUnit: 'Meter' },
  blinds: { label: 'Blinds', gujarati: 'બ્લાઇન્ડ્સ', shortLabel: 'Blinds', defaultUnit: 'Sq.Ft' },
  sofa: { label: 'Sofa & Upholstery', gujarati: 'સોફા', shortLabel: 'Sofa', defaultUnit: 'Meter' },
  wallpaper: { label: 'Wallpaper', gujarati: 'વૉલપેપર', shortLabel: 'Wallpaper', defaultUnit: 'Roll' },
  flooring: { label: 'Flooring', gujarati: 'ફ્લોરિંગ', shortLabel: 'Flooring', defaultUnit: 'Sq.Ft' },
  mattress: { label: 'Mattress', gujarati: 'ગાદલા', shortLabel: 'Mattress', defaultUnit: 'Sq.Ft' },
};

export const ROOM_PRESETS = [
  'Living Room',
  'Master Bedroom',
  'Parents Bedroom',
  'Kids Bedroom',
  'Guest Room',
  'Dining Area',
  'Balcony / Veranda',
  'Puja Room',
  'Home Office',
  'Entrance Foyer',
];

export function toInches(value: number, unit: DimensionUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (unit === 'in') return value;
  if (unit === 'ft') return value * 12;
  return value / 2.54;
}

export function toFeet(value: number, unit: DimensionUnit): number {
  return toInches(value, unit) / 12;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatNumber(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '0';
  return Number(n.toFixed(decimals)).toString();
}

export function computeMeasurement(
  item: Pick<
    MeasurementItem,
    | 'category'
    | 'unit'
    | 'width'
    | 'height'
    | 'qty'
    | 'curtainStyle'
    | 'fabricWidthIn'
    | 'includeLining'
    | 'liningRate'
    | 'includeTrack'
    | 'trackRate'
    | 'includeFitting'
    | 'fittingWindows'
    | 'fittingRate'
    | 'materialRate'
    | 'laborRate'
  >,
  formulas: FormulaSettings
): ComputedMeasurement {
  const qty = Math.max(1, Number(item.qty) || 1);
  const widthIn = round2(toInches(item.width, item.unit));
  const heightIn = round2(toInches(item.height, item.unit));
  const widthFt = round2(widthIn / 12);
  const heightFt = round2(heightIn / 12);
  const areaSqFt = round2(widthFt * heightFt);

  const materialRate = Math.max(0, Number(item.materialRate) || 0);
  const laborRate = Math.max(0, Number(item.laborRate) || 0);

  const fittingWindows = item.includeFitting
    ? Math.max(1, Math.round(Number(item.fittingWindows) || qty))
    : 0;
  const fittingRate = Math.max(
    0,
    Number(item.fittingRate ?? formulas.defaultCurtainFittingPerWindow) || 0
  );
  const fittingCost = item.includeFitting ? Math.round(fittingWindows * fittingRate) : 0;

  if (item.category === 'curtains') {
    const gather =
      item.curtainStyle === 'eyelet'
        ? formulas.curtainGatherEyelet
        : item.curtainStyle === 'ripple'
          ? formulas.curtainGatherRipple
          : formulas.curtainGatherPleat;
    const panna = Math.max(24, Number(item.fabricWidthIn) || formulas.defaultFabricWidthIn);
    const panelsPerSet = widthIn > 0 ? Math.max(1, Math.ceil((widthIn * gather) / panna)) : 0;
    const cutHeightIn = heightIn > 0 ? heightIn + formulas.curtainHemAllowanceIn : 0;
    const fabricMetersPerSet = round2((panelsPerSet * cutHeightIn) / 39.37);
    const totalPanels = panelsPerSet * qty;
    const totalMeters = round2(fabricMetersPerSet * qty);
    const totalTrackFt = round2(widthFt * qty);

    const materialCost = Math.round(totalMeters * materialRate);
    const liningCost = item.includeLining
      ? Math.round(totalMeters * Math.max(0, Number(item.liningRate) || formulas.defaultLiningRatePerMtr))
      : 0;
    const trackCost = item.includeTrack
      ? Math.round(totalTrackFt * Math.max(0, Number(item.trackRate) || formulas.defaultTrackRatePerFt))
      : 0;
    const stitchCost = Math.round(totalPanels * laborRate);
    const lineTotal = materialCost + liningCost + trackCost + stitchCost + fittingCost;

    const formulaTrace = `Panels = ceil((${widthIn}" × ${gather}x) ÷ ${panna}") = ${panelsPerSet}/set × ${qty} = ${totalPanels} panels · Fabric = ${totalPanels} × (${heightIn}" + ${formulas.curtainHemAllowanceIn}" hem) ÷ 39.37 = ${totalMeters} mtr${
      item.includeTrack ? ` · Track = ${totalTrackFt} rft` : ''
    }${item.includeFitting ? ` · Window Fitting = ${fittingWindows} win × ₹${fittingRate} = ${formatINR(fittingCost)}` : ''}`;

    return {
      widthIn,
      heightIn,
      widthFt,
      heightFt,
      areaSqFt,
      panels: totalPanels,
      fabricMeters: totalMeters,
      trackFt: totalTrackFt,
      chargeableSqFt: 0,
      rolls: 0,
      runningFt: totalTrackFt,
      primaryQtyLabel: `${totalMeters} mtr (${totalPanels} panels)`,
      primaryQtyValue: totalMeters,
      primaryUnit: 'Mtr',
      materialCost: materialCost + liningCost,
      liningCost,
      trackCost,
      laborCost: stitchCost + trackCost,
      fittingWindows,
      fittingCost,
      lineTotal,
      formulaTrace,
    };
  }

  if (item.category === 'blinds') {
    const chargeablePerUnit = areaSqFt > 0 ? round2(Math.max(formulas.blindsMinSqFt, areaSqFt)) : 0;
    const totalSqFt = round2(chargeablePerUnit * qty);
    const materialCost = Math.round(totalSqFt * materialRate);
    const laborCost = Math.round(qty * laborRate);
    const lineTotal = materialCost + laborCost + fittingCost;

    const formulaTrace = `Actual Area = ${widthFt} ft × ${heightFt} ft = ${areaSqFt} sq.ft · Min rule (${formulas.blindsMinSqFt} sq.ft) → ${chargeablePerUnit} sq.ft × ${qty} = ${totalSqFt} sq.ft${
      item.includeFitting ? ` · Extra Fitting = ${fittingWindows} win × ₹${fittingRate}` : ''
    }`;

    return {
      widthIn,
      heightIn,
      widthFt,
      heightFt,
      areaSqFt,
      panels: 0,
      fabricMeters: 0,
      trackFt: 0,
      chargeableSqFt: totalSqFt,
      rolls: 0,
      runningFt: 0,
      primaryQtyLabel: `${totalSqFt} sq.ft`,
      primaryQtyValue: totalSqFt,
      primaryUnit: 'Sq.Ft',
      materialCost,
      liningCost: 0,
      trackCost: 0,
      laborCost,
      fittingWindows,
      fittingCost,
      lineTotal,
      formulaTrace,
    };
  }

  if (item.category === 'wallpaper') {
    const withWastage = round2(areaSqFt * (1 + formulas.wallpaperWastagePct / 100));
    const rollsPerUnit =
      areaSqFt > 0 ? Math.max(1, Math.ceil(withWastage / Math.max(10, formulas.wallpaperSqFtPerRoll))) : 0;
    const totalRolls = rollsPerUnit * qty;
    const materialCost = Math.round(totalRolls * materialRate);
    const laborCost = Math.round(totalRolls * laborRate);
    const lineTotal = materialCost + laborCost + fittingCost;

    const formulaTrace = `Wall = ${widthFt} × ${heightFt} = ${areaSqFt} sq.ft (+${formulas.wallpaperWastagePct}% waste = ${withWastage} sq.ft) ÷ ${formulas.wallpaperSqFtPerRoll} sq.ft/roll = ${rollsPerUnit} rolls × ${qty} = ${totalRolls} rolls`;

    return {
      widthIn,
      heightIn,
      widthFt,
      heightFt,
      areaSqFt,
      panels: 0,
      fabricMeters: 0,
      trackFt: 0,
      chargeableSqFt: round2(areaSqFt * qty),
      rolls: totalRolls,
      runningFt: 0,
      primaryQtyLabel: `${totalRolls} rolls (${round2(areaSqFt * qty)} sq.ft)`,
      primaryQtyValue: totalRolls,
      primaryUnit: 'Rolls',
      materialCost,
      liningCost: 0,
      trackCost: 0,
      laborCost,
      fittingWindows,
      fittingCost,
      lineTotal,
      formulaTrace,
    };
  }

  if (item.category === 'sofa') {
    const runningFt = round2(widthFt * qty);
    const fabricMeters = round2(runningFt * formulas.sofaMetersPerFt);
    const materialCost = Math.round(fabricMeters * materialRate);
    const laborCost = Math.round(runningFt * laborRate);
    const lineTotal = materialCost + laborCost + fittingCost;

    const formulaTrace = `Sofa Length = ${widthFt} rft × ${qty} = ${runningFt} rft · Upholstery Fabric = ${runningFt} × ${formulas.sofaMetersPerFt} mtr/rft = ${fabricMeters} mtr`;

    return {
      widthIn,
      heightIn,
      widthFt,
      heightFt,
      areaSqFt,
      panels: 0,
      fabricMeters,
      trackFt: 0,
      chargeableSqFt: 0,
      rolls: 0,
      runningFt,
      primaryQtyLabel: `${fabricMeters} mtr (${runningFt} rft)`,
      primaryQtyValue: fabricMeters,
      primaryUnit: 'Mtr',
      materialCost,
      liningCost: 0,
      trackCost: 0,
      laborCost,
      fittingWindows,
      fittingCost,
      lineTotal,
      formulaTrace,
    };
  }

  if (item.category === 'flooring') {
    const chargeableSqFt = round2(areaSqFt * (1 + formulas.flooringWastagePct / 100) * qty);
    const materialCost = Math.round(chargeableSqFt * materialRate);
    const laborCost = Math.round(chargeableSqFt * laborRate);
    const lineTotal = materialCost + laborCost + fittingCost;

    const formulaTrace = `Floor Area = ${widthFt} × ${heightFt} = ${areaSqFt} sq.ft × ${qty} (+${formulas.flooringWastagePct}% cutting wastage) = ${chargeableSqFt} sq.ft`;

    return {
      widthIn,
      heightIn,
      widthFt,
      heightFt,
      areaSqFt,
      panels: 0,
      fabricMeters: 0,
      trackFt: 0,
      chargeableSqFt,
      rolls: 0,
      runningFt: 0,
      primaryQtyLabel: `${chargeableSqFt} sq.ft`,
      primaryQtyValue: chargeableSqFt,
      primaryUnit: 'Sq.Ft',
      materialCost,
      liningCost: 0,
      trackCost: 0,
      laborCost,
      fittingWindows,
      fittingCost,
      lineTotal,
      formulaTrace,
    };
  }

  // Mattress
  const totalSqFt = round2(areaSqFt * qty);
  const materialCost = Math.round(totalSqFt * materialRate);
  const laborCost = Math.round(qty * laborRate);
  const lineTotal = materialCost + laborCost + fittingCost;
  const formulaTrace = `Mattress Size = ${widthIn}" × ${heightIn}" (${widthFt} × ${heightFt} ft) = ${areaSqFt} sq.ft × ${qty} = ${totalSqFt} sq.ft`;

  return {
    widthIn,
    heightIn,
    widthFt,
    heightFt,
    areaSqFt,
    panels: 0,
    fabricMeters: 0,
    trackFt: 0,
    chargeableSqFt: totalSqFt,
    rolls: 0,
    runningFt: 0,
    primaryQtyLabel: `${totalSqFt} sq.ft (${qty} pc)`,
    primaryQtyValue: totalSqFt,
    primaryUnit: 'Sq.Ft',
    materialCost,
    liningCost: 0,
    trackCost: 0,
    laborCost,
    fittingWindows,
    fittingCost,
    lineTotal,
    formulaTrace,
  };
}

export function computePartySummary(
  party: Party | undefined,
  partyMeasurements: MeasurementItem[],
  partyPayments: PaymentRecord[],
  formulas: FormulaSettings
): PartyFinancialSummary {
  const rooms = new Set<string>();
  let totalFabricMeters = 0;
  let totalSqFt = 0;
  let totalRolls = 0;
  let totalPanels = 0;
  let itemFittingWindows = 0;
  let itemFittingSubtotal = 0;
  let materialSubtotal = 0;
  let laborSubtotal = 0;
  let includedItemCount = 0;

  for (const m of partyMeasurements) {
    if (m.includedInQuote === false) continue;
    includedItemCount += 1;
    rooms.add(m.room);
    const calc = computeMeasurement(m, formulas);
    totalFabricMeters += calc.fabricMeters;
    totalSqFt += calc.chargeableSqFt;
    totalRolls += calc.rolls;
    totalPanels += calc.panels;
    itemFittingWindows += calc.fittingWindows;
    itemFittingSubtotal += calc.fittingCost;
    materialSubtotal += calc.materialCost;
    laborSubtotal += calc.laborCost;
  }

  const includedCustomItems = (party?.customQuoteItems ?? []).filter(
    (ci) => ci.includedInQuote !== false
  );
  let customItemsSubtotal = 0;
  for (const ci of includedCustomItems) {
    if (ci.room) rooms.add(ci.room);
    customItemsSubtotal += Math.round((Number(ci.qty) || 0) * (Number(ci.rate) || 0));
  }

  const extraFittingWindows = Math.max(0, Math.round(Number(party?.extraFittingWindows) || 0));
  const extraFittingRate = Math.max(0, Number(party?.extraFittingRate) || 0);
  const extraFittingTotal = Math.round(extraFittingWindows * extraFittingRate);
  const totalFittingWindows = itemFittingWindows + extraFittingWindows;
  const fittingSubtotal = itemFittingSubtotal + extraFittingTotal;

  const grossSubtotal =
    materialSubtotal + laborSubtotal + fittingSubtotal + customItemsSubtotal;
  const miscCharges = Math.max(0, Number(party?.miscCharges) || 0);
  const discountPct = Math.min(100, Math.max(0, Number(party?.discountPct) || 0));
  const discountAmount = Math.round(((grossSubtotal + miscCharges) * discountPct) / 100);
  const taxableAmount = Math.max(0, grossSubtotal + miscCharges - discountAmount);
  const gstPct = Math.max(0, Number(party?.gstPct) || 0);
  const gstAmount = Math.round((taxableAmount * gstPct) / 100);
  const netPayable = taxableAmount + gstAmount;
  const totalPaid = partyPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const balanceDue = Math.max(0, netPayable - totalPaid);

  return {
    itemCount: partyMeasurements.length,
    includedItemCount,
    customItemCount: includedCustomItems.length,
    roomCount: rooms.size,
    totalFabricMeters: round2(totalFabricMeters),
    totalSqFt: round2(totalSqFt),
    totalRolls,
    totalPanels,
    totalFittingWindows,
    itemFittingSubtotal,
    extraFittingTotal,
    fittingSubtotal,
    customItemsSubtotal,
    materialSubtotal,
    laborSubtotal,
    grossSubtotal,
    miscCharges,
    discountAmount,
    taxableAmount,
    gstAmount,
    netPayable,
    totalPaid,
    balanceDue,
  };
}

export function getEffectiveQuoteTerms(party: Party, profile: ShowroomProfile): string[] {
  if (Array.isArray(party.quoteNotes) && party.quoteNotes.length > 0) {
    return party.quoteNotes.map((t) => t.trim()).filter(Boolean);
  }
  return profile.terms
    .split('\n')
    .map((line) => line.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);
}

export function buildWhatsAppSummary(
  party: Party,
  measurements: MeasurementItem[],
  summary: PartyFinancialSummary,
  formulas: FormulaSettings,
  profile: ShowroomProfile
): string {
  const includedMeasurements = measurements.filter((m) => m.includedInQuote !== false);
  const includedCustom = (party.customQuoteItems ?? []).filter(
    (ci) => ci.includedInQuote !== false
  );

  const lines: string[] = [
    `*${profile.brandName} — ${profile.tagline}*`,
    `${profile.city} | Mob: ${profile.phone}`,
    `────────────────────────`,
    `*ESTIMATE / QUOTATION* (${party.quoteNo})`,
    `Party: *${party.name}* (${party.city})`,
    `Date: ${party.quoteDate}`,
    `────────────────────────`,
  ];

  const byRoom = new Map<string, MeasurementItem[]>();
  for (const m of includedMeasurements) {
    const arr = byRoom.get(m.room) ?? [];
    arr.push(m);
    byRoom.set(m.room, arr);
  }

  byRoom.forEach((items, room) => {
    lines.push(`\n*${room}*`);
    items.forEach((m, idx) => {
      const calc = computeMeasurement(m, formulas);
      const fitNote =
        calc.fittingCost > 0
          ? ` (+ Fitting ${calc.fittingWindows} win: ${formatINR(calc.fittingCost)})`
          : '';
      lines.push(
        `${idx + 1}. ${m.label} — ${m.itemName} (${m.width}×${m.height} ${m.unit}) : ${calc.primaryQtyLabel}${fitNote} → *${formatINR(calc.lineTotal)}*`
      );
    });
  });

  if (includedCustom.length > 0) {
    lines.push(`\n*Additional Items / Accessories*`);
    includedCustom.forEach((ci, idx) => {
      const total = Math.round((Number(ci.qty) || 0) * (Number(ci.rate) || 0));
      lines.push(
        `${idx + 1}. [${ci.room || 'General'}] ${ci.title} (${ci.qty} ${ci.unit} × ${formatINR(ci.rate)}) → *${formatINR(total)}*`
      );
    });
  }

  lines.push(`\n────────────────────────`);
  lines.push(`Material Subtotal: ${formatINR(summary.materialSubtotal)}`);
  lines.push(`Stitching / Track / Work: ${formatINR(summary.laborSubtotal)}`);
  if (summary.fittingSubtotal > 0) {
    lines.push(
      `Curtain / Window Fitting (${summary.totalFittingWindows} win): ${formatINR(summary.fittingSubtotal)}`
    );
  }
  if (summary.customItemsSubtotal > 0) {
    lines.push(`Additional Points / Items: ${formatINR(summary.customItemsSubtotal)}`);
  }
  if (summary.miscCharges > 0) lines.push(`Transport / Misc: ${formatINR(summary.miscCharges)}`);
  if (summary.discountAmount > 0)
    lines.push(`Discount (${party.discountPct}%): -${formatINR(summary.discountAmount)}`);
  if (summary.gstAmount > 0) lines.push(`GST (${party.gstPct}%): ${formatINR(summary.gstAmount)}`);
  lines.push(`*NET ESTIMATE: ${formatINR(summary.netPayable)}*`);
  if (summary.totalPaid > 0) {
    lines.push(`Advance Paid: ${formatINR(summary.totalPaid)}`);
    lines.push(`*Balance Due: ${formatINR(summary.balanceDue)}*`);
  }

  const terms = getEffectiveQuoteTerms(party, profile);
  if (terms.length > 0) {
    lines.push(`\n*Notes & Terms:*`);
    terms.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
  }

  lines.push(`\nThank you for choosing ${profile.englishName}.`);
  return lines.join('\n');
}

function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildStandalonePrintHtml(
  docType: PrintDocumentType,
  party: Party,
  measurements: MeasurementItem[],
  payments: PaymentRecord[],
  summary: PartyFinancialSummary,
  formulas: FormulaSettings,
  profile: ShowroomProfile
): string {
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

  const logoHtml = profile.logoDataUrl
    ? `<img src="${profile.logoDataUrl}" alt="${escapeHtml(profile.englishName)}" style="width:58px;height:58px;border-radius:50%;object-fit:cover;border:2px solid #c69c3e;" />`
    : `<div style="width:58px;height:58px;border-radius:50%;background:linear-gradient(135deg,#093d50,#136886);border:2px solid #c69c3e;display:flex;align-items:center;justify-content:center;color:#f8e3ae;font-weight:800;font-size:18px;letter-spacing:1px;">SH</div>`;

  const measurementRowsHtml = includedMeasurements
    .map((m, i) => {
      const calc = computeMeasurement(m, formulas);
      const specs = [
        CATEGORY_META[m.category].label,
        m.category === 'curtains' && m.includeLining ? 'Blackout Lining' : '',
        m.category === 'curtains' && m.includeTrack ? `Track ${calc.trackFt} ft` : '',
        calc.fittingCost > 0
          ? `Fitting: ${calc.fittingWindows} win (${formatINR(calc.fittingCost)})`
          : '',
      ]
        .filter(Boolean)
        .join(' · ');

      return `<tr>
        <td style="text-align:center;font-family:monospace;">${i + 1}</td>
        <td><strong>${escapeHtml(m.room)}</strong><div class="sub">${escapeHtml(m.label)}</div></td>
        <td><strong>${m.itemCode ? `[${escapeHtml(m.itemCode)}] ` : ''}${escapeHtml(m.itemName)}</strong><div class="sub">${escapeHtml(specs)}</div></td>
        <td style="text-align:right;font-family:monospace;white-space:nowrap;">${m.width}×${m.height} ${m.unit}${m.qty > 1 ? ` (×${m.qty})` : ''}</td>
        <td style="text-align:right;font-family:monospace;white-space:nowrap;">${escapeHtml(calc.primaryQtyLabel)}</td>
        ${
          !isKarigar
            ? `<td style="text-align:right;font-family:monospace;font-weight:700;white-space:nowrap;">${formatINR(calc.lineTotal)}</td>`
            : `<td class="sub">${escapeHtml(
                `${m.category === 'curtains' ? m.curtainStyle.toUpperCase() : ''}${m.notes ? ` ${m.notes}` : ''}`.trim() ||
                  '—'
              )}</td>`
        }
      </tr>`;
    })
    .join('');

  const customRowsHtml = includedCustom
    .map((ci, idx) => {
      const total = Math.round((Number(ci.qty) || 0) * (Number(ci.rate) || 0));
      return `<tr>
        <td style="text-align:center;font-family:monospace;">${includedMeasurements.length + idx + 1}</td>
        <td><strong>${escapeHtml(ci.room || 'General')}</strong><div class="sub">Additional Item</div></td>
        <td><strong>${escapeHtml(ci.title)}</strong>${ci.details ? `<div class="sub">${escapeHtml(ci.details)}</div>` : ''}</td>
        <td style="text-align:right;font-family:monospace;">—</td>
        <td style="text-align:right;font-family:monospace;white-space:nowrap;">${ci.qty} ${escapeHtml(ci.unit)}</td>
        ${
          !isKarigar
            ? `<td style="text-align:right;font-family:monospace;font-weight:700;white-space:nowrap;">${formatINR(total)}</td>`
            : `<td class="sub">${escapeHtml(ci.details || '—')}</td>`
        }
      </tr>`;
    })
    .join('');

  const paymentsHtml =
    docType === 'invoice' && payments.length > 0
      ? `<div class="box">
          <div class="box-title">Payment Receipts Recorded</div>
          ${payments
            .map(
              (p) =>
                `<div class="row-line"><span>${escapeHtml(p.date)} · ${escapeHtml(p.mode)}${
                  p.reference ? ` (${escapeHtml(p.reference)})` : ''
                } — ${escapeHtml(p.note)}</span><strong>${formatINR(p.amount)}</strong></div>`
            )
            .join('')}
        </div>`
      : '';

  const termsHtml = effectiveTerms
    .map((t, i) => `<div style="margin-bottom:2px;">${i + 1}. ${escapeHtml(t)}</div>`)
    .join('');

  const footerGridHtml = !isKarigar
    ? `<div class="footer-grid">
        <div class="left-col">
          ${paymentsHtml}
          <div class="box">
            <div class="box-title">Bank & Payment Details</div>
            <p>${escapeHtml(profile.bankDetails)}</p>
            ${profile.upiId ? `<p style="font-family:monospace;margin-top:3px;">UPI: ${escapeHtml(profile.upiId)}</p>` : ''}
          </div>
          ${
            effectiveTerms.length > 0
              ? `<div class="box"><div class="box-title">Terms & Conditions</div><div style="color:#475569;line-height:1.45;">${termsHtml}</div></div>`
              : ''
          }
        </div>
        <div class="right-col">
          <div class="totals-box">
            <div class="row-line"><span>Material Subtotal</span><span class="num">${formatINR(summary.materialSubtotal)}</span></div>
            <div class="row-line"><span>Stitching / Track / Work</span><span class="num">${formatINR(summary.laborSubtotal)}</span></div>
            ${
              summary.fittingSubtotal > 0
                ? `<div class="row-line"><span>Window Fitting (${summary.totalFittingWindows} win)</span><span class="num">${formatINR(summary.fittingSubtotal)}</span></div>`
                : ''
            }
            ${
              summary.customItemsSubtotal > 0
                ? `<div class="row-line"><span>Additional Items (${summary.customItemCount})</span><span class="num">${formatINR(summary.customItemsSubtotal)}</span></div>`
                : ''
            }
            ${
              summary.miscCharges > 0
                ? `<div class="row-line"><span>Transport / Misc</span><span class="num">${formatINR(summary.miscCharges)}</span></div>`
                : ''
            }
            ${
              summary.discountAmount > 0
                ? `<div class="row-line" style="color:#b91c1c;"><span>Discount (${party.discountPct}%)</span><span class="num">-${formatINR(summary.discountAmount)}</span></div>`
                : ''
            }
            ${
              summary.gstAmount > 0
                ? `<div class="row-line"><span>GST (${party.gstPct}%)</span><span class="num">${formatINR(summary.gstAmount)}</span></div>`
                : ''
            }
            <div class="net-line"><span>NET PAYABLE</span><span class="num">${formatINR(summary.netPayable)}</span></div>
            ${
              summary.totalPaid > 0
                ? `<div class="row-line" style="color:#15803d;margin-top:6px;"><span>Advance Received</span><strong class="num">${formatINR(summary.totalPaid)}</strong></div>
                   <div class="row-line" style="color:#9c7420;font-weight:700;"><span>Balance Due</span><strong class="num">${formatINR(summary.balanceDue)}</strong></div>`
                : ''
            }
          </div>
          <div class="sign-block">
            <div style="font-weight:700;color:#093d50;">For ${escapeHtml(profile.englishName)}</div>
            <div style="margin-top:34px;font-size:10px;color:#64748b;">Authorized Signatory</div>
          </div>
        </div>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="gu">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docHeading)} - ${escapeHtml(party.name)} (${escapeHtml(party.quoteNo)})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Segoe UI", system-ui, -apple-system, sans-serif; color: #16232e; background: #f1f5f9; padding: 20px; }
    .toolbar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 8px; }
    .toolbar button { background: #0c536d; color: #fff; border: none; padding: 9px 16px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .page { max-width: 820px; margin: 0 auto; background: #fff; padding: 28px 32px; border-radius: 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 3px solid #c69c3e; padding-bottom: 14px; margin-bottom: 16px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand h1 { color: #0c536d; font-size: 20px; font-weight: 800; }
    .tagline { color: #c69c3e; font-size: 10px; font-weight: 700; letter-spacing: 2px; margin-top: 2px; }
    .meta-addr { font-size: 11px; color: #475569; margin-top: 3px; }
    .doc-meta { text-align: right; }
    .doc-meta h2 { color: #093d50; font-size: 14px; font-weight: 800; }
    .doc-meta p { font-size: 11px; color: #475569; margin-top: 2px; }
    .party-box { display: flex; justify-content: space-between; gap: 16px; padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; margin-bottom: 16px; font-size: 12px; }
    .party-label { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 11.5px; }
    th { background: #e8f3f7; color: #093d50; font-weight: 700; text-align: left; padding: 7px 8px; border: 1px solid #cbd5e1; }
    td { padding: 7px 8px; border: 1px solid #cbd5e1; vertical-align: top; }
    .sub { font-size: 10px; color: #475569; margin-top: 2px; }
    .footer-grid { display: grid; grid-template-columns: 1.35fr 1fr; gap: 16px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; font-size: 10.5px; }
    .box-title { font-weight: 700; color: #093d50; margin-bottom: 4px; }
    .totals-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; font-size: 12px; }
    .row-line { display: flex; justify-content: space-between; padding: 3px 0; }
    .num { font-family: monospace; font-variant-numeric: tabular-nums; }
    .net-line { display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 2px solid #0c536d; font-size: 14px; font-weight: 800; color: #093d50; }
    .sign-block { margin-top: 38px; padding-top: 8px; border-top: 1px solid #94a3b8; text-align: right; font-size: 12px; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .page { box-shadow: none; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="page">
    <div class="header">
      <div class="brand">
        ${logoHtml}
        <div>
          <h1>${escapeHtml(profile.englishName)} (${escapeHtml(profile.brandName)})</h1>
          <div class="tagline">${escapeHtml(profile.tagline)}</div>
          <div class="meta-addr">${escapeHtml(profile.address)}</div>
          <div class="meta-addr">Phone: ${escapeHtml(profile.phone)}${profile.gstin ? ` · GSTIN: ${escapeHtml(profile.gstin)}` : ''}</div>
        </div>
      </div>
      <div class="doc-meta">
        <h2>${escapeHtml(docHeading)}</h2>
        <p style="font-family:monospace;">Ref: ${escapeHtml(party.quoteNo)}</p>
        <p>Date: ${escapeHtml(party.quoteDate)}</p>
        ${isKarigar && party.deliveryDate ? `<p style="font-weight:700;color:#093d50;">Delivery: ${escapeHtml(party.deliveryDate)}</p>` : ''}
      </div>
    </div>

    <div class="party-box">
      <div>
        <div class="party-label">Party / Client</div>
        <strong style="font-size:13px;color:#093d50;">${escapeHtml(party.name)}</strong>
        <div>${escapeHtml(party.address || party.city)}</div>
        ${party.mobile ? `<div style="font-family:monospace;">Mob: ${escapeHtml(party.mobile)}</div>` : ''}
      </div>
      <div style="text-align:right;">
        <div class="party-label">${isKarigar ? 'Workshop Assignment' : 'Project Reference'}</div>
        ${
          isKarigar
            ? `<strong style="color:#093d50;">${escapeHtml(party.assignedKarigar || 'Showroom Workshop')}</strong><div>Stage: ${escapeHtml(party.orderStage)}</div>`
            : `<div>Architect: ${escapeHtml(party.architectName || 'Direct')}</div>${
                party.gstin ? `<div style="font-family:monospace;">GSTIN: ${escapeHtml(party.gstin)}</div>` : ''
              }<div>Valid for ${party.validityDays} days</div>`
        }
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:32px;text-align:center;">#</th>
          <th>Room & Position</th>
          <th>Item & Specification</th>
          <th style="text-align:right;">Size</th>
          <th style="text-align:right;">Qty / Calc</th>
          ${!isKarigar ? '<th style="text-align:right;">Amount (₹)</th>' : '<th>Stitch / Fit Notes</th>'}
        </tr>
      </thead>
      <tbody>${measurementRowsHtml}${customRowsHtml}</tbody>
    </table>

    ${footerGridHtml}
  </div>
</body>
</html>`;
}
