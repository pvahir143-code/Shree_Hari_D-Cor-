import type {
  CatalogItem,
  ExpenseRecord,
  InvoiceLineItem,
  InvoiceStatus,
  Party,
  PaymentRecord,
  PurchaseInvoice,
  SaleInvoice,
  ShowroomProfile,
  Supplier,
  SupplierPaymentRecord,
} from '../types/erp';
import { formatINR, round2 } from './calculations';

export function computeInvoiceTotals(
  items: InvoiceLineItem[],
  discountPct = 0,
  transportCharges = 0,
  fittingCharges = 0
) {
  let subtotal = 0;
  let taxAmount = 0;
  const safeDisc = Math.min(100, Math.max(0, Number(discountPct) || 0));

  for (const line of items) {
    const lineBase = (Number(line.qty) || 0) * (Number(line.rate) || 0);
    subtotal += lineBase;
    const discountedBase = lineBase * (1 - safeDisc / 100);
    taxAmount += (discountedBase * Math.max(0, Number(line.taxPct) || 0)) / 100;
  }

  subtotal = Math.round(subtotal);
  const discountAmount = Math.round((subtotal * safeDisc) / 100);
  taxAmount = Math.round(taxAmount);
  const safeTransport = Math.max(0, Math.round(Number(transportCharges) || 0));
  const safeFitting = Math.max(0, Math.round(Number(fittingCharges) || 0));
  const netTotal = Math.max(
    0,
    subtotal - discountAmount + taxAmount + safeTransport + safeFitting
  );

  return { subtotal, discountAmount, taxAmount, netTotal };
}

export function getSaleInvoicePaid(
  invoiceId: string,
  payments: PaymentRecord[]
): number {
  return payments
    .filter((p) => p.saleInvoiceId === invoiceId)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
}

export function getPurchaseInvoicePaid(
  billId: string,
  supplierPayments: SupplierPaymentRecord[]
): number {
  return supplierPayments
    .filter((p) => p.purchaseInvoiceId === billId)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
}

export function getInvoiceStatus(
  netTotal: number,
  paidAmount: number,
  dueDate: string
): InvoiceStatus {
  const balance = Math.max(0, Math.round(netTotal - paidAmount));
  if (netTotal > 0 && balance <= 0) return 'Paid';
  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = Boolean(dueDate && dueDate < today && balance > 0);
  if (paidAmount > 0 && balance > 0) return isOverdue ? 'Overdue' : 'Partial';
  return isOverdue ? 'Overdue' : 'Unpaid';
}

export function getCustomerReceivable(
  partyId: string,
  saleInvoices: SaleInvoice[],
  payments: PaymentRecord[]
): { totalBilled: number; totalReceived: number; balance: number } {
  const totalBilled = saleInvoices
    .filter((inv) => inv.partyId === partyId)
    .reduce((sum, inv) => sum + inv.netTotal, 0);
  const totalReceived = payments
    .filter((p) => p.partyId === partyId)
    .reduce((sum, p) => sum + p.amount, 0);
  return {
    totalBilled,
    totalReceived,
    balance: Math.max(0, totalBilled - totalReceived),
  };
}

export function getSupplierPayable(
  supplier: Supplier,
  purchaseInvoices: PurchaseInvoice[],
  supplierPayments: SupplierPaymentRecord[]
): { totalPurchased: number; totalPaid: number; balance: number } {
  const totalPurchased =
    (Number(supplier.openingBalance) || 0) +
    purchaseInvoices
      .filter((bill) => bill.supplierId === supplier.id)
      .reduce((sum, bill) => sum + bill.netTotal, 0);
  const totalPaid = supplierPayments
    .filter((p) => p.supplierId === supplier.id)
    .reduce((sum, p) => sum + p.amount, 0);
  return {
    totalPurchased,
    totalPaid,
    balance: Math.max(0, totalPurchased - totalPaid),
  };
}

export function nextSaleInvoiceNumber(
  prefix: string,
  existing: SaleInvoice[]
): string {
  const cleanPrefix = (prefix || 'SHD-INV').trim();
  const nextNum = existing.length + 1;
  return `${cleanPrefix}-${String(nextNum).padStart(3, '0')}`;
}

function escHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildSaleInvoicePrintHtml(
  invoice: SaleInvoice,
  party: Party | undefined,
  paidAmount: number,
  profile: ShowroomProfile
): string {
  const balance = Math.max(0, invoice.netTotal - paidAmount);
  const status = getInvoiceStatus(invoice.netTotal, paidAmount, invoice.dueDate);

  const logoHtml = profile.logoDataUrl
    ? `<img src="${profile.logoDataUrl}" alt="${escHtml(profile.englishName)}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid #c69c3e;" />`
    : `<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#093d50,#136886);border:2px solid #c69c3e;display:flex;align-items:center;justify-content:center;color:#f8e3ae;font-weight:800;font-size:18px;">SH</div>`;

  const rowsHtml = invoice.items
    .map((item, idx) => {
      const lineTotal = Math.round(item.qty * item.rate);
      return `<tr>
        <td style="text-align:center;font-family:monospace;">${idx + 1}</td>
        <td><strong>${item.code ? `[${escHtml(item.code)}] ` : ''}${escHtml(item.name)}</strong>${
          item.description ? `<div class="sub">${escHtml(item.description)}</div>` : ''
        }</td>
        <td style="text-align:right;font-family:monospace;">${round2(item.qty)} ${escHtml(item.unit)}</td>
        <td style="text-align:right;font-family:monospace;">${formatINR(item.rate)}</td>
        <td style="text-align:right;font-family:monospace;">${item.taxPct}%</td>
        <td style="text-align:right;font-family:monospace;font-weight:700;">${formatINR(lineTotal)}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Tax Invoice ${escHtml(invoice.invoiceNo)} - ${escHtml(invoice.partyName)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Segoe UI", system-ui, sans-serif; color: #16232e; background: #f1f5f9; padding: 20px; }
    .toolbar { max-width: 820px; margin: 0 auto 12px; display: flex; justify-content: flex-end; }
    .toolbar button { background: #0c536d; color: #fff; border: none; padding: 9px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .page { max-width: 820px; margin: 0 auto; background: #fff; padding: 28px 32px; border-radius: 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #c69c3e; padding-bottom: 14px; margin-bottom: 16px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand h1 { color: #0c536d; font-size: 20px; font-weight: 800; }
    .tagline { color: #c69c3e; font-size: 10px; font-weight: 700; letter-spacing: 2px; }
    .meta { font-size: 11px; color: #475569; margin-top: 2px; }
    .party-box { display: flex; justify-content: space-between; padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; margin-bottom: 16px; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 11.5px; }
    th { background: #e8f3f7; color: #093d50; padding: 7px 8px; border: 1px solid #cbd5e1; text-align: left; }
    td { padding: 7px 8px; border: 1px solid #cbd5e1; vertical-align: top; }
    .sub { font-size: 10px; color: #475569; margin-top: 2px; }
    .footer-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 16px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; font-size: 11px; }
    .row { display: flex; justify-content: space-between; padding: 3px 0; }
    .net { display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 2px solid #0c536d; font-size: 14px; font-weight: 800; color: #093d50; }
    @media print { body { background: #fff; padding: 0; } .toolbar { display: none; } .page { box-shadow: none; padding: 0; max-width: 100%; } }
  </style>
</head>
<body>
  <div class="toolbar"><button onclick="window.print()">Print / Save PDF</button></div>
  <div class="page">
    <div class="header">
      <div class="brand">
        ${logoHtml}
        <div>
          <h1>${escHtml(profile.englishName)} (${escHtml(profile.brandName)})</h1>
          <div class="tagline">${escHtml(profile.tagline)}</div>
          <div class="meta">${escHtml(profile.address)}</div>
          <div class="meta">Mob: ${escHtml(profile.phone)}${profile.gstin ? ` · GSTIN: ${escHtml(profile.gstin)}` : ''}</div>
        </div>
      </div>
      <div style="text-align:right;">
        <h2 style="color:#093d50;font-size:15px;">TAX / SALE INVOICE</h2>
        <div class="meta" style="font-family:monospace;font-weight:700;">${escHtml(invoice.invoiceNo)}</div>
        <div class="meta">Date: ${escHtml(invoice.date)} · Due: ${escHtml(invoice.dueDate || 'On Receipt')}</div>
        <div class="meta" style="font-weight:700;color:${status === 'Paid' ? '#15803d' : '#b45309'};">Status: ${status}</div>
      </div>
    </div>

    <div class="party-box">
      <div>
        <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Bill To</div>
        <strong style="font-size:13px;color:#093d50;">${escHtml(invoice.partyName)}</strong>
        <div>${escHtml(party?.address || party?.city || '')}</div>
        ${party?.mobile ? `<div style="font-family:monospace;">Mob: ${escHtml(party.mobile)}</div>` : ''}
        ${party?.gstin ? `<div style="font-family:monospace;">GSTIN: ${escHtml(party.gstin)}</div>` : ''}
      </div>
      <div style="text-align:right;">
        ${invoice.sourceQuoteNo ? `<div class="meta">Ref Quote: <strong>${escHtml(invoice.sourceQuoteNo)}</strong></div>` : ''}
        ${invoice.notes ? `<div class="meta" style="max-width:240px;">${escHtml(invoice.notes)}</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:32px;text-align:center;">#</th>
          <th>Item / Description</th>
          <th style="text-align:right;">Qty</th>
          <th style="text-align:right;">Rate</th>
          <th style="text-align:right;">GST</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="footer-grid">
      <div>
        <div class="box">
          <div style="font-weight:700;color:#093d50;margin-bottom:4px;">Bank & UPI Payment Details</div>
          <div>${escHtml(profile.bankDetails)}</div>
          ${profile.upiId ? `<div style="font-family:monospace;margin-top:3px;">UPI: ${escHtml(profile.upiId)}</div>` : ''}
        </div>
        <div class="box">
          <div style="font-weight:700;color:#093d50;margin-bottom:4px;">Terms</div>
          <pre style="white-space:pre-wrap;font-family:inherit;font-size:10px;color:#475569;">${escHtml(profile.terms)}</pre>
        </div>
      </div>
      <div>
        <div class="box">
          <div class="row"><span>Subtotal</span><span style="font-family:monospace;">${formatINR(invoice.subtotal)}</span></div>
          ${invoice.discountAmount > 0 ? `<div class="row" style="color:#b91c1c;"><span>Discount (${invoice.discountPct}%)</span><span style="font-family:monospace;">-${formatINR(invoice.discountAmount)}</span></div>` : ''}
          ${invoice.taxAmount > 0 ? `<div class="row"><span>GST / Tax</span><span style="font-family:monospace;">${formatINR(invoice.taxAmount)}</span></div>` : ''}
          ${invoice.fittingCharges > 0 ? `<div class="row"><span>Window Fitting</span><span style="font-family:monospace;">${formatINR(invoice.fittingCharges)}</span></div>` : ''}
          ${invoice.transportCharges > 0 ? `<div class="row"><span>Transport / Courier</span><span style="font-family:monospace;">${formatINR(invoice.transportCharges)}</span></div>` : ''}
          <div class="net"><span>INVOICE TOTAL</span><span style="font-family:monospace;">${formatINR(invoice.netTotal)}</span></div>
          <div class="row" style="color:#15803d;margin-top:6px;"><span>Paid Received</span><strong style="font-family:monospace;">${formatINR(paidAmount)}</strong></div>
          <div class="row" style="color:#9c7420;font-weight:700;"><span>Balance Due</span><strong style="font-family:monospace;">${formatINR(balance)}</strong></div>
        </div>
        <div style="margin-top:34px;padding-top:8px;border-top:1px solid #94a3b8;text-align:right;font-size:11px;">
          <strong style="color:#093d50;">For ${escHtml(profile.englishName)}</strong>
          <div style="margin-top:26px;font-size:10px;color:#64748b;">Authorized Signatory</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(v: unknown): string {
  const s = String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportSalesCsv(
  invoices: SaleInvoice[],
  payments: PaymentRecord[]
): string {
  const headers = [
    'Invoice No',
    'Date',
    'Due Date',
    'Customer',
    'Subtotal',
    'Discount',
    'GST',
    'Fitting',
    'Transport',
    'Net Total',
    'Paid',
    'Balance',
    'Status',
  ];
  const rows = invoices.map((inv) => {
    const paid = getSaleInvoicePaid(inv.id, payments);
    const bal = Math.max(0, inv.netTotal - paid);
    const status = getInvoiceStatus(inv.netTotal, paid, inv.dueDate);
    return [
      inv.invoiceNo,
      inv.date,
      inv.dueDate,
      inv.partyName,
      inv.subtotal,
      inv.discountAmount,
      inv.taxAmount,
      inv.fittingCharges,
      inv.transportCharges,
      inv.netTotal,
      paid,
      bal,
      status,
    ]
      .map(csvCell)
      .join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function exportPurchasesCsv(
  bills: PurchaseInvoice[],
  supplierPayments: SupplierPaymentRecord[]
): string {
  const headers = [
    'Bill No',
    'Date',
    'Due Date',
    'Supplier',
    'Subtotal',
    'GST',
    'Transport',
    'Net Total',
    'Paid',
    'Balance',
    'Status',
  ];
  const rows = bills.map((b) => {
    const paid = getPurchaseInvoicePaid(b.id, supplierPayments);
    const bal = Math.max(0, b.netTotal - paid);
    const status = getInvoiceStatus(b.netTotal, paid, b.dueDate);
    return [
      b.billNo,
      b.date,
      b.dueDate,
      b.supplierName,
      b.subtotal,
      b.taxAmount,
      b.transportCharges,
      b.netTotal,
      paid,
      bal,
      status,
    ]
      .map(csvCell)
      .join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function exportExpensesCsv(expenses: ExpenseRecord[]): string {
  const headers = ['Date', 'Category', 'Title', 'Vendor', 'Mode', 'Reference', 'Amount', 'Note'];
  const rows = expenses.map((e) =>
    [e.date, e.category, e.title, e.vendor, e.mode, e.reference, e.amount, e.note]
      .map(csvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function exportStockCsv(catalog: CatalogItem[]): string {
  const headers = [
    'SKU Code',
    'Item Name',
    'Brand',
    'Category',
    'Unit',
    'Stock Qty',
    'Min Alert',
    'Purchase Price',
    'Selling Price',
    'GST %',
    'Stock Value (Cost)',
  ];
  const rows = catalog.map((c) =>
    [
      c.code,
      c.name,
      c.brand,
      c.category,
      c.unit,
      c.stockQty,
      c.minStockAlert,
      c.purchaseRate,
      c.rate,
      c.taxPct,
      Math.round(c.stockQty * c.purchaseRate),
    ]
      .map(csvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
