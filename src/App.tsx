import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Building2, IndianRupee, Ruler } from 'lucide-react';
import type {
  ActiveModule,
  CatalogItem,
  ERPState,
  ExpenseRecord,
  FormulaSettings,
  InvoiceLineItem,
  MainNavTab,
  MeasurementItem,
  Party,
  PaymentMode,
  PaymentRecord,
  PrintDocumentType,
  PurchaseInvoice,
  SaleInvoice,
  ShowroomProfile,
  Supplier,
  SupplierPaymentRecord,
  WorkflowTab,
} from './types/erp';
import { createSeedState } from './data/seedData';
import {
  buildWhatsAppSummary,
  computeMeasurement,
  computePartySummary,
  formatINR,
  round2,
} from './utils/calculations';
import {
  computeInvoiceTotals,
  getSaleInvoicePaid,
  nextSaleInvoiceNumber,
} from './utils/accounting';
import { TopHeader } from './components/TopHeader';
import { BottomNav } from './components/BottomNav';
import { WorkflowTabs } from './components/WorkflowTabs';
import { EstimateSidebar } from './components/EstimateSidebar';
import { PartyTab } from './components/tabs/PartyTab';
import { MeasurementTab } from './components/tabs/MeasurementTab';
import { CatalogTab } from './components/tabs/CatalogTab';
import { QuotationTab } from './components/tabs/QuotationTab';
import { OrdersTab } from './components/tabs/OrdersTab';
import { BillingTab } from './components/tabs/BillingTab';
import { SettingsModal } from './components/SettingsModal';
import { PrintDocument } from './components/PrintDocument';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { WhatsAppModal } from './components/WhatsAppModal';
import { ActionsHub } from './components/accounting/ActionsHub';
import { SaleInvoicesView } from './components/accounting/SaleInvoicesView';
import { SaleInvoicePrintModal } from './components/accounting/SaleInvoicePrintModal';
import { PurchaseInvoicesView } from './components/accounting/PurchaseInvoicesView';
import { ExpensesView } from './components/accounting/ExpensesView';
import { SuppliersView } from './components/accounting/SuppliersView';
import { PaymentsCashflowView } from './components/accounting/PaymentsCashflowView';
import { ReportsView } from './components/accounting/ReportsView';
import { ActivityFeedView } from './components/accounting/ActivityFeedView';
import { MoreSettingsView } from './components/accounting/MoreSettingsView';

const STORAGE_KEY = 'shree_hari_dcor_erp_v1';

function migrateState(parsed: Partial<ERPState>): ERPState {
  const seed = createSeedState();
  if (!Array.isArray(parsed.parties) || parsed.parties.length === 0) {
    return seed;
  }

  const formulas: FormulaSettings = { ...seed.formulas, ...(parsed.formulas ?? {}) };
  const profile: ShowroomProfile = { ...seed.profile, ...(parsed.profile ?? {}) };
  const defaultTermsList = profile.terms
    .split('\n')
    .map((line) => line.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);

  const parties: Party[] = parsed.parties.map((p) => ({
    ...p,
    extraFittingWindows: typeof p.extraFittingWindows === 'number' ? p.extraFittingWindows : 0,
    extraFittingRate:
      typeof p.extraFittingRate === 'number'
        ? p.extraFittingRate
        : formulas.defaultCurtainFittingPerWindow,
    customQuoteItems: Array.isArray(p.customQuoteItems) ? p.customQuoteItems : [],
    quoteNotes: Array.isArray(p.quoteNotes) ? p.quoteNotes : defaultTermsList,
  }));

  const measurements: MeasurementItem[] = Array.isArray(parsed.measurements)
    ? parsed.measurements.map((m) => ({
        ...m,
        includeFitting: typeof m.includeFitting === 'boolean' ? m.includeFitting : false,
        fittingWindows:
          typeof m.fittingWindows === 'number' ? m.fittingWindows : Math.max(1, m.qty || 1),
        fittingRate:
          typeof m.fittingRate === 'number'
            ? m.fittingRate
            : formulas.defaultCurtainFittingPerWindow,
        includedInQuote: typeof m.includedInQuote === 'boolean' ? m.includedInQuote : true,
      }))
    : seed.measurements;

  const catalog: CatalogItem[] = Array.isArray(parsed.catalog)
    ? parsed.catalog.map((c) => {
        const stockQty = typeof c.stockQty === 'number' ? c.stockQty : c.inStock ? 25 : 0;
        return {
          ...c,
          purchaseRate:
            typeof c.purchaseRate === 'number' ? c.purchaseRate : Math.round((c.rate || 0) * 0.65),
          taxPct: typeof c.taxPct === 'number' ? c.taxPct : 5,
          stockQty,
          minStockAlert: typeof c.minStockAlert === 'number' ? c.minStockAlert : 10,
          inStock: stockQty > 0,
        };
      })
    : seed.catalog;

  return {
    parties,
    activePartyId:
      parsed.activePartyId && parties.some((p) => p.id === parsed.activePartyId)
        ? parsed.activePartyId
        : parties[0].id,
    suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : seed.suppliers,
    catalog,
    measurements,
    payments: Array.isArray(parsed.payments) ? parsed.payments : seed.payments,
    supplierPayments: Array.isArray(parsed.supplierPayments)
      ? parsed.supplierPayments
      : seed.supplierPayments,
    saleInvoices: Array.isArray(parsed.saleInvoices) ? parsed.saleInvoices : seed.saleInvoices,
    purchaseInvoices: Array.isArray(parsed.purchaseInvoices)
      ? parsed.purchaseInvoices
      : seed.purchaseInvoices,
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : seed.expenses,
    formulas,
    profile,
  };
}

function loadInitialState(): ERPState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<ERPState>;
    return migrateState(parsed);
  } catch {
    return createSeedState();
  }
}

function applyStockDelta(
  catalog: CatalogItem[],
  items: InvoiceLineItem[],
  multiplier: 1 | -1
): CatalogItem[] {
  const deltaById = new Map<string, number>();
  for (const line of items) {
    if (line.catalogItemId && line.qty > 0) {
      deltaById.set(
        line.catalogItemId,
        (deltaById.get(line.catalogItemId) ?? 0) + multiplier * line.qty
      );
    }
  }
  if (deltaById.size === 0) return catalog;
  return catalog.map((c) => {
    const delta = deltaById.get(c.id);
    if (!delta) return c;
    const nextQty = Math.max(0, round2((c.stockQty || 0) + delta));
    return { ...c, stockQty: nextQty, inStock: nextQty > 0 };
  });
}

async function copyTextReliably(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [state, setState] = useState<ERPState>(loadInitialState);
  const [mainTab, setMainTab] = useState<MainNavTab>('actions');
  const [activeModule, setActiveModule] = useState<ActiveModule>('hub');
  const [createTrigger, setCreateTrigger] = useState(false);
  const [moreSection, setMoreSection] = useState<'profile' | 'formulas' | 'backup'>('profile');

  // Showroom Studio 6-step workflow tab
  const [activeTab, setActiveTab] = useState<WorkflowTab>('quotation');
  const [preselectedCatalogItem, setPreselectedCatalogItem] = useState<CatalogItem | null>(null);

  // Payment pre-linking from Sale Invoice or Purchase Bill
  const [preselectedSaleInvoiceId, setPreselectedSaleInvoiceId] = useState<string | null>(null);
  const [preselectedPurchaseBillId, setPreselectedPurchaseBillId] = useState<string | null>(null);

  // Modals & Previews
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<'formulas' | 'profile'>('formulas');
  const [printDocType, setPrintDocType] = useState<PrintDocumentType>('quotation');
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [previewSaleInvoice, setPreviewSaleInvoice] = useState<SaleInvoice | null>(null);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const activeParty = useMemo(
    () => state.parties.find((p) => p.id === state.activePartyId) ?? state.parties[0],
    [state.parties, state.activePartyId]
  );

  const partyMeasurements = useMemo(
    () => state.measurements.filter((m) => m.partyId === activeParty?.id),
    [state.measurements, activeParty?.id]
  );

  const partyPayments = useMemo(
    () => state.payments.filter((p) => p.partyId === activeParty?.id),
    [state.payments, activeParty?.id]
  );

  const summary = useMemo(
    () => computePartySummary(activeParty, partyMeasurements, partyPayments, state.formulas),
    [activeParty, partyMeasurements, partyPayments, state.formulas]
  );

  const lowStockCount = useMemo(
    () => state.catalog.filter((c) => c.stockQty <= c.minStockAlert).length,
    [state.catalog]
  );

  const whatsAppText = useMemo(() => {
    if (!activeParty) return '';
    return buildWhatsAppSummary(
      activeParty,
      partyMeasurements,
      summary,
      state.formulas,
      state.profile
    );
  }, [activeParty, partyMeasurements, summary, state.formulas, state.profile]);

  // Unified Navigation Helper
  const handleOpenModule = (
    module: ActiveModule,
    options?: { createNew?: boolean; showroomTab?: WorkflowTab }
  ) => {
    if (module === 'backup') {
      setMoreSection('backup');
      setMainTab('more');
      return;
    }
    setMainTab('actions');
    setActiveModule(module);
    if (options?.showroomTab) {
      setActiveTab(options.showroomTab);
    }
    setCreateTrigger(Boolean(options?.createNew));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBottomTabChange = (tab: MainNavTab) => {
    setMainTab(tab);
    if (tab === 'actions') {
      setActiveModule('hub');
      setCreateTrigger(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Party Handlers
  const handleSelectParty = (partyId: string) => {
    setState((prev) => ({ ...prev, activePartyId: partyId }));
  };

  const handleSaveParty = (party: Party, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      activePartyId: party.id,
      parties: isNew
        ? [party, ...prev.parties]
        : prev.parties.map((p) => (p.id === party.id ? party : p)),
    }));
    showToast(isNew ? `Added customer: ${party.name}` : `Updated customer: ${party.name}`);
  };

  const handleDeleteParty = (id: string) => {
    setState((prev) => {
      if (prev.parties.length <= 1) return prev;
      const remaining = prev.parties.filter((p) => p.id !== id);
      return {
        ...prev,
        parties: remaining,
        activePartyId: prev.activePartyId === id ? remaining[0].id : prev.activePartyId,
        measurements: prev.measurements.filter((m) => m.partyId !== id),
        payments: prev.payments.filter((p) => p.partyId !== id),
      };
    });
    showToast('Customer removed from directory');
  };

  const handleUpdateActivePartyField = <K extends keyof Party>(field: K, value: Party[K]) => {
    if (!activeParty) return;
    setState((prev) => ({
      ...prev,
      parties: prev.parties.map((p) => (p.id === activeParty.id ? { ...p, [field]: value } : p)),
    }));
  };

  // Measurement Handlers
  const handleSaveMeasurement = (item: MeasurementItem, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      measurements: isNew
        ? [...prev.measurements, item]
        : prev.measurements.map((m) => (m.id === item.id ? item : m)),
    }));
    showToast(isNew ? `Added ${item.room} — ${item.label}` : `Updated ${item.label}`);
  };

  const handleUpdateMeasurementInline = (item: MeasurementItem) => {
    setState((prev) => ({
      ...prev,
      measurements: prev.measurements.map((m) => (m.id === item.id ? item : m)),
    }));
  };

  const handleDeleteMeasurement = (id: string) => {
    setState((prev) => ({
      ...prev,
      measurements: prev.measurements.filter((m) => m.id !== id),
    }));
    showToast('Item removed from quotation & measurements');
  };

  const handleDuplicateMeasurement = (item: MeasurementItem) => {
    const copy: MeasurementItem = {
      ...item,
      id: `meas-${Date.now()}`,
      label: `${item.label} (Copy)`,
    };
    setState((prev) => ({ ...prev, measurements: [...prev.measurements, copy] }));
    showToast(`Duplicated "${item.label}"`);
  };

  // Catalog / Items Handlers
  const handleSaveCatalogItem = (item: CatalogItem, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      catalog: isNew
        ? [item, ...prev.catalog]
        : prev.catalog.map((c) => (c.id === item.id ? item : c)),
    }));
    showToast(isNew ? `Added ${item.code} to inventory` : `Updated ${item.code}`);
  };

  const handleDeleteCatalogItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      catalog: prev.catalog.filter((c) => c.id !== id),
    }));
    showToast('Item deleted from inventory');
  };

  const handleUseInMeasurement = (item: CatalogItem) => {
    setPreselectedCatalogItem(item);
    setMainTab('actions');
    setActiveModule('showroom');
    setActiveTab('measurement');
    showToast(`Selected ${item.code} for site measurement`);
  };

  // Sale Invoice Handlers (with automatic Stock Deduction)
  const handleSaveSaleInvoice = (
    invoice: SaleInvoice,
    isNew: boolean,
    initialPayment?: { amount: number; mode: PaymentMode; reference: string }
  ) => {
    setState((prev) => {
      let nextCatalog = prev.catalog;
      if (isNew) {
        nextCatalog = applyStockDelta(nextCatalog, invoice.items, -1);
      } else {
        const existing = prev.saleInvoices.find((s) => s.id === invoice.id);
        if (existing) {
          nextCatalog = applyStockDelta(nextCatalog, existing.items, 1);
        }
        nextCatalog = applyStockDelta(nextCatalog, invoice.items, -1);
      }

      const nextPayments =
        isNew && initialPayment && initialPayment.amount > 0
          ? [
              {
                id: `pay-${Date.now()}`,
                partyId: invoice.partyId,
                saleInvoiceId: invoice.id,
                date: invoice.date,
                amount: initialPayment.amount,
                mode: initialPayment.mode,
                reference: initialPayment.reference,
                note: `Received on invoice ${invoice.invoiceNo}`,
              },
              ...prev.payments,
            ]
          : prev.payments;

      return {
        ...prev,
        catalog: nextCatalog,
        payments: nextPayments,
        saleInvoices: isNew
          ? [invoice, ...prev.saleInvoices]
          : prev.saleInvoices.map((s) => (s.id === invoice.id ? invoice : s)),
      };
    });
    showToast(
      isNew
        ? `Sale Invoice ${invoice.invoiceNo} created & stock updated`
        : `Updated Sale Invoice ${invoice.invoiceNo}`
    );
  };

  const handleDeleteSaleInvoice = (id: string) => {
    setState((prev) => {
      const target = prev.saleInvoices.find((s) => s.id === id);
      const nextCatalog = target ? applyStockDelta(prev.catalog, target.items, 1) : prev.catalog;
      return {
        ...prev,
        catalog: nextCatalog,
        saleInvoices: prev.saleInvoices.filter((s) => s.id !== id),
      };
    });
    showToast('Sale invoice deleted & stock restored');
  };

  // 1-Click Convert Estimate / Order to Sale Invoice
  const handleConvertQuoteToSaleInvoice = () => {
    if (!activeParty) return;
    const includedMeas = partyMeasurements.filter((m) => m.includedInQuote !== false);
    const includedCustom = (activeParty.customQuoteItems ?? []).filter(
      (c) => c.includedInQuote !== false
    );

    if (includedMeas.length === 0 && includedCustom.length === 0) {
      showToast('Add or include at least one quotation item before converting to invoice');
      return;
    }

    const lineItems: InvoiceLineItem[] = [];

    for (const m of includedMeas) {
      const calc = computeMeasurement(m, state.formulas);
      const qty = Math.max(0.01, calc.primaryQtyValue || 1);
      const nonFittingTotal = Math.max(0, calc.lineTotal - calc.fittingCost);
      const effectiveRate = round2(nonFittingTotal / qty);
      lineItems.push({
        id: `sli-m-${m.id}`,
        catalogItemId: m.catalogItemId || undefined,
        code: m.itemCode || undefined,
        name: `${m.room} — ${m.label}: ${m.itemName}`,
        description: `${m.width}×${m.height} ${m.unit}${m.qty > 1 ? ` (×${m.qty})` : ''} · ${calc.primaryQtyLabel}`,
        qty,
        unit: calc.primaryUnit,
        rate: effectiveRate,
        taxPct: activeParty.gstPct,
      });
    }

    for (const ci of includedCustom) {
      lineItems.push({
        id: `sli-c-${ci.id}`,
        name: `${ci.room} — ${ci.title}`,
        description: ci.details || undefined,
        qty: ci.qty,
        unit: ci.unit,
        rate: ci.rate,
        taxPct: activeParty.gstPct,
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const dueDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const invoiceNo = nextSaleInvoiceNumber(state.profile.invoicePrefix, state.saleInvoices);
    const totals = computeInvoiceTotals(
      lineItems,
      activeParty.discountPct,
      activeParty.miscCharges,
      summary.fittingSubtotal
    );

    const newInvoice: SaleInvoice = {
      id: `sinv-${Date.now()}`,
      invoiceNo,
      date: today,
      dueDate,
      partyId: activeParty.id,
      partyName: activeParty.name,
      sourceQuoteNo: activeParty.quoteNo,
      items: lineItems,
      discountPct: activeParty.discountPct,
      transportCharges: activeParty.miscCharges,
      fittingCharges: summary.fittingSubtotal,
      notes: `Converted from Quotation ${activeParty.quoteNo}`,
      ...totals,
    };

    handleSaveSaleInvoice(newInvoice, true);
    setMainTab('actions');
    setActiveModule('sale-invoices');
    setPreviewSaleInvoice(newInvoice);
    showToast(`Converted ${activeParty.quoteNo} into Sale Invoice ${invoiceNo}`);
  };

  // Purchase Invoice Handlers (with automatic Stock Addition)
  const handleSavePurchaseInvoice = (
    bill: PurchaseInvoice,
    isNew: boolean,
    initialPayment?: { amount: number; mode: PaymentMode; reference: string }
  ) => {
    setState((prev) => {
      let nextCatalog = prev.catalog;
      if (isNew) {
        nextCatalog = applyStockDelta(nextCatalog, bill.items, 1);
      } else {
        const existing = prev.purchaseInvoices.find((b) => b.id === bill.id);
        if (existing) {
          nextCatalog = applyStockDelta(nextCatalog, existing.items, -1);
        }
        nextCatalog = applyStockDelta(nextCatalog, bill.items, 1);
      }

      const nextSupplierPayments =
        isNew && initialPayment && initialPayment.amount > 0
          ? [
              {
                id: `spay-${Date.now()}`,
                supplierId: bill.supplierId,
                purchaseInvoiceId: bill.id,
                date: bill.date,
                amount: initialPayment.amount,
                mode: initialPayment.mode,
                reference: initialPayment.reference,
                note: `Paid on bill ${bill.billNo}`,
              },
              ...prev.supplierPayments,
            ]
          : prev.supplierPayments;

      return {
        ...prev,
        catalog: nextCatalog,
        supplierPayments: nextSupplierPayments,
        purchaseInvoices: isNew
          ? [bill, ...prev.purchaseInvoices]
          : prev.purchaseInvoices.map((b) => (b.id === bill.id ? bill : b)),
      };
    });
    showToast(
      isNew
        ? `Saved Purchase Bill ${bill.billNo} & increased stock`
        : `Updated Purchase Bill ${bill.billNo}`
    );
  };

  const handleDeletePurchaseInvoice = (id: string) => {
    setState((prev) => {
      const target = prev.purchaseInvoices.find((b) => b.id === id);
      const nextCatalog = target ? applyStockDelta(prev.catalog, target.items, -1) : prev.catalog;
      return {
        ...prev,
        catalog: nextCatalog,
        purchaseInvoices: prev.purchaseInvoices.filter((b) => b.id !== id),
      };
    });
    showToast('Purchase bill deleted & stock adjusted');
  };

  // Supplier Handlers
  const handleSaveSupplier = (supplier: Supplier, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      suppliers: isNew
        ? [supplier, ...prev.suppliers]
        : prev.suppliers.map((s) => (s.id === supplier.id ? supplier : s)),
    }));
    showToast(isNew ? `Added supplier: ${supplier.name}` : `Updated supplier: ${supplier.name}`);
  };

  const handleDeleteSupplier = (id: string) => {
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.filter((s) => s.id !== id),
    }));
    showToast('Supplier removed');
  };

  // Expense Handlers
  const handleAddExpense = (expense: ExpenseRecord) => {
    setState((prev) => ({ ...prev, expenses: [expense, ...prev.expenses] }));
    showToast(`Logged expense: ${formatINR(expense.amount)} (${expense.category})`);
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    showToast('Expense entry deleted');
  };

  // Payment In / Out Handlers
  const handleAddPayment = (record: PaymentRecord) => {
    setState((prev) => ({ ...prev, payments: [record, ...prev.payments] }));
    showToast(`Recorded Payment In: ${formatINR(record.amount)} via ${record.mode}`);
  };

  const handleDeletePayment = (id: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
    }));
    showToast('Payment receipt removed');
  };

  const handleAddSupplierPayment = (record: SupplierPaymentRecord) => {
    setState((prev) => ({
      ...prev,
      supplierPayments: [record, ...prev.supplierPayments],
    }));
    showToast(`Recorded Payment Out: ${formatINR(record.amount)} via ${record.mode}`);
  };

  const handleDeleteSupplierPayment = (id: string) => {
    setState((prev) => ({
      ...prev,
      supplierPayments: prev.supplierPayments.filter((p) => p.id !== id),
    }));
    showToast('Supplier payment removed');
  };

  // Print Preview & WhatsApp Handlers
  const openPrintPreview = (type: PrintDocumentType) => {
    setPrintDocType(type);
    setPrintPreviewOpen(true);
  };

  const handleCopyWhatsApp = async (overrideText?: string): Promise<boolean> => {
    if (!activeParty) return false;
    const textToCopy = overrideText ?? whatsAppText;
    const copied = await copyTextReliably(textToCopy);
    if (copied) {
      showToast('WhatsApp quotation copied to clipboard');
      return true;
    }
    setWhatsAppModalOpen(true);
    showToast('Opened WhatsApp text editor so you can copy manually');
    return false;
  };

  const handleConfirmOrder = () => {
    if (!activeParty) return;
    setState((prev) => ({
      ...prev,
      parties: prev.parties.map((p) =>
        p.id === activeParty.id
          ? {
              ...p,
              stage: 'Order Confirmed',
              orderStage:
                p.orderStage === 'Pending Confirmation' ? 'Material Ordered' : p.orderStage,
            }
          : p
      ),
    }));
    setActiveTab('orders');
    showToast(`Order confirmed for ${activeParty.name}`);
  };

  // Profile, Logo & Backup Handlers
  const handleUploadLogo = (dataUrl: string) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, logoDataUrl: dataUrl },
    }));
    showToast('Showroom logo updated (applied to header & A4 print)');
  };

  const handleUpdateFormulas = (next: FormulaSettings) => {
    setState((prev) => ({ ...prev, formulas: next }));
  };

  const handleUpdateProfile = (next: ShowroomProfile) => {
    setState((prev) => ({ ...prev, profile: next }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shree-hari-dcor-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Full ERP JSON backup downloaded');
  };

  const handleImportJson = (raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<ERPState>;
      if (!Array.isArray(parsed.parties) || parsed.parties.length === 0) {
        showToast('Invalid backup file: no customer/party records found');
        return;
      }
      setState(migrateState(parsed));
      showToast('Backup restored successfully across all modules');
    } catch {
      showToast('Could not read backup JSON file');
    }
  };

  const handleResetDemoData = () => {
    setState(createSeedState());
    showToast('Demo showroom & accounting data restored');
  };

  const isShowroomStudioActive = mainTab === 'actions' && activeModule === 'showroom';

  return (
    <div className="min-h-screen flex flex-col">
      {/* A4 Print-Only Official Document */}
      <PrintDocument
        docType={printDocType}
        party={activeParty}
        measurements={partyMeasurements}
        payments={partyPayments}
        summary={summary}
        formulas={state.formulas}
        profile={state.profile}
      />

      {/* Sticky Brand Header */}
      <TopHeader
        profile={state.profile}
        parties={state.parties}
        activePartyId={activeParty?.id ?? ''}
        catalog={state.catalog}
        onSelectParty={handleSelectParty}
        onSelectCatalogJump={handleUseInMeasurement}
        onUploadLogo={handleUploadLogo}
        onOpenSettings={(sec) => {
          setSettingsSection(sec);
          setSettingsOpen(true);
        }}
        onSwitchTab={(tab) => {
          setMainTab('actions');
          setActiveModule('showroom');
          setActiveTab(tab);
        }}
      />

      {/* Show 6-Step Showroom Studio Workflow Bar when inside Showroom Estimator Studio */}
      {isShowroomStudioActive && (
        <>
          <div className="no-print bg-[#e8f3f7] border-b border-[#b6d8e4]">
            <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-2 flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveModule('hub')}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#093d50] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Actions Hub
              </button>
              <span className="text-xs font-semibold text-[#0c536d]">
                Showroom Estimator & Measurement Studio · Active Site:{' '}
                <strong className="text-[#093d50]">{activeParty?.name}</strong>
              </span>
            </div>
          </div>

          <WorkflowTabs
            activeTab={activeTab}
            onSwitchTab={setActiveTab}
            counts={{
              parties: state.parties.length,
              measurements: partyMeasurements.length,
              catalog: state.catalog.length,
              payments: partyPayments.length,
            }}
          />
        </>
      )}

      {/* MAIN CONTENT SHELL */}
      {isShowroomStudioActive ? (
        <main className="no-print max-w-[1380px] w-full mx-auto px-4 lg:px-6 py-4 pb-24 grid grid-cols-1 lg:grid-cols-[1fr_312px] gap-5 items-start">
          <div className="min-w-0 space-y-4">
            {/* Top 3 KPI Status Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative overflow-hidden bg-white border border-[#dfe6ec] rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#fbf6ea] border border-[#e5cf9b] text-[#9c7420] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Active Party · {activeParty?.stage}
                  </span>
                  <strong className="block text-sm font-bold text-[#16232e] truncate">
                    {activeParty?.name}
                  </strong>
                </div>
                <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#c69c3e] to-[#0c536d]" />
              </div>

              <div className="relative overflow-hidden bg-white border border-[#dfe6ec] rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#e8f3f7] border border-[#b6d8e4] text-[#0c536d] flex items-center justify-center shrink-0">
                  <Ruler className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Active Quote · {summary.roomCount} Rooms
                  </span>
                  <strong className="block text-sm font-mono font-bold text-[#16232e] tabular-nums truncate">
                    {summary.includedItemCount + summary.customItemCount} items ·{' '}
                    {summary.totalFabricMeters}m / {summary.totalSqFt} ft²
                  </strong>
                </div>
                <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#c69c3e] to-[#0c536d]" />
              </div>

              <div className="relative overflow-hidden bg-white border border-[#dfe6ec] rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#dcfce7] border border-[#bbf7d0] text-[#15803d] flex items-center justify-center shrink-0">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Estimate Net · Paid {formatINR(summary.totalPaid)}
                  </span>
                  <strong className="block text-sm font-mono font-bold text-[#093d50] tabular-nums truncate">
                    {formatINR(summary.netPayable)}{' '}
                    <span className="text-xs font-semibold text-[#9c7420]">
                      (Due {formatINR(summary.balanceDue)})
                    </span>
                  </strong>
                </div>
                <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#c69c3e] to-[#0c536d]" />
              </div>
            </div>

            {activeTab === 'party' && (
              <PartyTab
                parties={state.parties}
                activeParty={activeParty}
                saleInvoices={state.saleInvoices}
                payments={state.payments}
                onSelectParty={handleSelectParty}
                onSaveParty={handleSaveParty}
                onDeleteParty={handleDeleteParty}
                onProceedToMeasurements={() => setActiveTab('measurement')}
              />
            )}

            {activeTab === 'measurement' && activeParty && (
              <MeasurementTab
                party={activeParty}
                measurements={partyMeasurements}
                catalog={state.catalog}
                formulas={state.formulas}
                preselectedCatalogItem={preselectedCatalogItem}
                onClearPreselectedCatalog={() => setPreselectedCatalogItem(null)}
                onSaveMeasurement={handleSaveMeasurement}
                onDeleteMeasurement={handleDeleteMeasurement}
                onDuplicateMeasurement={handleDuplicateMeasurement}
                onProceedToQuotation={() => setActiveTab('quotation')}
              />
            )}

            {activeTab === 'catalog' && (
              <CatalogTab
                catalog={state.catalog}
                onSaveItem={handleSaveCatalogItem}
                onDeleteItem={handleDeleteCatalogItem}
                onUseInMeasurement={handleUseInMeasurement}
              />
            )}

            {activeTab === 'quotation' && activeParty && (
              <QuotationTab
                party={activeParty}
                measurements={partyMeasurements}
                summary={summary}
                formulas={state.formulas}
                profile={state.profile}
                onUpdatePartyField={handleUpdateActivePartyField}
                onUpdateMeasurement={handleUpdateMeasurementInline}
                onDeleteMeasurement={handleDeleteMeasurement}
                onPrintQuotation={() => openPrintPreview('quotation')}
                onCopyWhatsApp={() => {
                  void handleCopyWhatsApp();
                }}
                onOpenWhatsAppModal={() => setWhatsAppModalOpen(true)}
                onConfirmOrder={handleConfirmOrder}
                onConvertToSaleInvoice={handleConvertQuoteToSaleInvoice}
                onGoToMeasurements={() => setActiveTab('measurement')}
              />
            )}

            {activeTab === 'orders' && activeParty && (
              <OrdersTab
                party={activeParty}
                measurements={partyMeasurements}
                formulas={state.formulas}
                onUpdatePartyField={handleUpdateActivePartyField}
                onPrintKarigarSlip={() => openPrintPreview('karigar')}
                onConvertToSaleInvoice={handleConvertQuoteToSaleInvoice}
              />
            )}

            {activeTab === 'billing' && activeParty && (
              <BillingTab
                party={activeParty}
                allParties={state.parties}
                allMeasurements={state.measurements}
                allPayments={state.payments}
                partyPayments={partyPayments}
                summary={summary}
                formulas={state.formulas}
                onAddPayment={handleAddPayment}
                onDeletePayment={handleDeletePayment}
                onSelectParty={handleSelectParty}
                onPrintInvoice={() => openPrintPreview('invoice')}
              />
            )}
          </div>

          <EstimateSidebar
            party={activeParty}
            summary={summary}
            onUpdatePartyField={handleUpdateActivePartyField}
            onPrintQuotation={() => openPrintPreview('quotation')}
            onCopyWhatsApp={() => {
              void handleCopyWhatsApp();
            }}
            onOpenBilling={() => setActiveTab('billing')}
            onExportBackup={handleExportJson}
          />
        </main>
      ) : (
        <main className="no-print max-w-[1380px] w-full mx-auto px-4 lg:px-6 py-4 pb-24">
          {/* BOTTOM TAB 1: REPORTS */}
          {mainTab === 'reports' && (
            <ReportsView
              parties={state.parties}
              suppliers={state.suppliers}
              catalog={state.catalog}
              saleInvoices={state.saleInvoices}
              purchaseInvoices={state.purchaseInvoices}
              expenses={state.expenses}
              payments={state.payments}
              supplierPayments={state.supplierPayments}
              onPrintSaleInvoice={(inv) => setPreviewSaleInvoice(inv)}
              onJumpToItems={() => handleOpenModule('items')}
              onJumpToPaymentIn={() => handleOpenModule('payment-in')}
              onJumpToPaymentOut={() => handleOpenModule('payment-out')}
            />
          )}

          {/* BOTTOM TAB 2: ACTIVITY LEDGER */}
          {mainTab === 'activity' && (
            <ActivityFeedView
              parties={state.parties}
              suppliers={state.suppliers}
              measurements={state.measurements}
              formulas={state.formulas}
              saleInvoices={state.saleInvoices}
              purchaseInvoices={state.purchaseInvoices}
              expenses={state.expenses}
              payments={state.payments}
              supplierPayments={state.supplierPayments}
              onPrintSaleInvoice={(inv) => setPreviewSaleInvoice(inv)}
              onJumpToModule={handleOpenModule}
              onSelectPartyAndOpenQuote={(pid) => {
                handleSelectParty(pid);
                handleOpenModule('showroom', { showroomTab: 'quotation' });
              }}
            />
          )}

          {/* BOTTOM TAB 3: ACTIONS HUB & SUB-MODULES */}
          {mainTab === 'actions' && activeModule === 'hub' && (
            <ActionsHub
              parties={state.parties}
              activeParty={activeParty}
              suppliers={state.suppliers}
              catalog={state.catalog}
              saleInvoices={state.saleInvoices}
              purchaseInvoices={state.purchaseInvoices}
              expenses={state.expenses}
              payments={state.payments}
              supplierPayments={state.supplierPayments}
              onOpenModule={handleOpenModule}
              onGoToReports={() => setMainTab('reports')}
            />
          )}

          {mainTab === 'actions' && activeModule === 'sale-invoices' && (
            <SaleInvoicesView
              saleInvoices={state.saleInvoices}
              parties={state.parties}
              catalog={state.catalog}
              payments={state.payments}
              profile={state.profile}
              initialCreateMode={createTrigger}
              onConsumeCreateMode={() => setCreateTrigger(false)}
              onSaveInvoice={handleSaveSaleInvoice}
              onDeleteInvoice={handleDeleteSaleInvoice}
              onPrintInvoice={(inv) => setPreviewSaleInvoice(inv)}
              onRecordPaymentForInvoice={(inv) => {
                setPreselectedSaleInvoiceId(inv.id);
                setActiveModule('payment-in');
              }}
              onBackToHub={() => setActiveModule('hub')}
            />
          )}

          {mainTab === 'actions' && activeModule === 'purchase-invoices' && (
            <PurchaseInvoicesView
              purchaseInvoices={state.purchaseInvoices}
              suppliers={state.suppliers}
              catalog={state.catalog}
              supplierPayments={state.supplierPayments}
              initialCreateMode={createTrigger}
              onConsumeCreateMode={() => setCreateTrigger(false)}
              onSavePurchase={handleSavePurchaseInvoice}
              onDeletePurchase={handleDeletePurchaseInvoice}
              onPaySupplierForBill={(bill) => {
                setPreselectedPurchaseBillId(bill.id);
                setActiveModule('payment-out');
              }}
              onBackToHub={() => setActiveModule('hub')}
            />
          )}

          {mainTab === 'actions' && activeModule === 'expenses' && (
            <ExpensesView
              expenses={state.expenses}
              initialCreateMode={createTrigger}
              onConsumeCreateMode={() => setCreateTrigger(false)}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onBackToHub={() => setActiveModule('hub')}
            />
          )}

          {mainTab === 'actions' && activeModule === 'customers' && (
            <PartyTab
              parties={state.parties}
              activeParty={activeParty}
              saleInvoices={state.saleInvoices}
              payments={state.payments}
              initialCreateMode={createTrigger}
              onConsumeCreateMode={() => setCreateTrigger(false)}
              onBackToHub={() => setActiveModule('hub')}
              onSelectParty={handleSelectParty}
              onSaveParty={handleSaveParty}
              onDeleteParty={handleDeleteParty}
              onProceedToMeasurements={() =>
                handleOpenModule('showroom', { showroomTab: 'measurement' })
              }
            />
          )}

          {mainTab === 'actions' && activeModule === 'suppliers' && (
            <SuppliersView
              suppliers={state.suppliers}
              purchaseInvoices={state.purchaseInvoices}
              supplierPayments={state.supplierPayments}
              initialCreateMode={createTrigger}
              onConsumeCreateMode={() => setCreateTrigger(false)}
              onSaveSupplier={handleSaveSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onCreatePurchaseForSupplier={() =>
                handleOpenModule('purchase-invoices', { createNew: true })
              }
              onPaySupplier={() => handleOpenModule('payment-out')}
              onBackToHub={() => setActiveModule('hub')}
            />
          )}

          {mainTab === 'actions' && activeModule === 'items' && (
            <CatalogTab
              catalog={state.catalog}
              initialCreateMode={createTrigger}
              onConsumeCreateMode={() => setCreateTrigger(false)}
              onBackToHub={() => setActiveModule('hub')}
              onSaveItem={handleSaveCatalogItem}
              onDeleteItem={handleDeleteCatalogItem}
              onUseInMeasurement={handleUseInMeasurement}
            />
          )}

          {mainTab === 'actions' &&
            (activeModule === 'payment-in' || activeModule === 'payment-out') && (
              <PaymentsCashflowView
                direction={activeModule === 'payment-in' ? 'in' : 'out'}
                parties={state.parties}
                suppliers={state.suppliers}
                saleInvoices={state.saleInvoices}
                purchaseInvoices={state.purchaseInvoices}
                payments={state.payments}
                supplierPayments={state.supplierPayments}
                preselectedSaleInvoiceId={preselectedSaleInvoiceId}
                preselectedPurchaseBillId={preselectedPurchaseBillId}
                onClearPreselected={() => {
                  setPreselectedSaleInvoiceId(null);
                  setPreselectedPurchaseBillId(null);
                }}
                onAddPaymentIn={handleAddPayment}
                onDeletePaymentIn={handleDeletePayment}
                onAddPaymentOut={handleAddSupplierPayment}
                onDeletePaymentOut={handleDeleteSupplierPayment}
                onSwitchDirection={(dir) =>
                  setActiveModule(dir === 'in' ? 'payment-in' : 'payment-out')
                }
                onBackToHub={() => setActiveModule('hub')}
              />
            )}

          {/* BOTTOM TAB 4: MORE (SETTINGS, GST, FORMULAS & BACKUP) */}
          {mainTab === 'more' && (
            <MoreSettingsView
              profile={state.profile}
              formulas={state.formulas}
              saleInvoices={state.saleInvoices}
              purchaseInvoices={state.purchaseInvoices}
              expenses={state.expenses}
              catalog={state.catalog}
              payments={state.payments}
              supplierPayments={state.supplierPayments}
              initialSection={moreSection}
              onUpdateProfile={handleUpdateProfile}
              onUpdateFormulas={handleUpdateFormulas}
              onUploadLogo={handleUploadLogo}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onResetDemoData={handleResetDemoData}
              onToast={showToast}
            />
          )}
        </main>
      )}

      {/* Fixed 4-Tab Bottom Navigation Bar */}
      <BottomNav
        activeTab={mainTab}
        onChangeTab={handleBottomTabChange}
        lowStockCount={lowStockCount}
      />

      {/* Interactive A4 Print Preview & Download Modal (Showroom Quote / Estimate / Karigar) */}
      <PrintPreviewModal
        open={printPreviewOpen}
        docType={printDocType}
        onChangeDocType={setPrintDocType}
        onClose={() => setPrintPreviewOpen(false)}
        onCopyWhatsApp={() => {
          void handleCopyWhatsApp();
        }}
        onToast={showToast}
        party={activeParty}
        measurements={partyMeasurements}
        payments={partyPayments}
        summary={summary}
        formulas={state.formulas}
        profile={state.profile}
      />

      {/* Interactive A4 Tax / Sale Invoice Print & Download Modal */}
      <SaleInvoicePrintModal
        invoice={previewSaleInvoice}
        party={state.parties.find((p) => p.id === previewSaleInvoice?.partyId)}
        paidAmount={
          previewSaleInvoice ? getSaleInvoicePaid(previewSaleInvoice.id, state.payments) : 0
        }
        profile={state.profile}
        onClose={() => setPreviewSaleInvoice(null)}
        onToast={showToast}
      />

      {/* Editable WhatsApp Summary Modal */}
      <WhatsAppModal
        open={whatsAppModalOpen}
        initialText={whatsAppText}
        onClose={() => setWhatsAppModalOpen(false)}
        onCopyText={handleCopyWhatsApp}
      />

      {/* Quick Settings, Formulas & Backup Modal (accessible from TopHeader anywhere) */}
      <SettingsModal
        open={settingsOpen}
        initialSection={settingsSection}
        formulas={state.formulas}
        profile={state.profile}
        onClose={() => setSettingsOpen(false)}
        onUpdateFormulas={handleUpdateFormulas}
        onUpdateProfile={handleUpdateProfile}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetDemoData={handleResetDemoData}
      />

      {/* Toast Notification (positioned cleanly above BottomNav) */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-20 right-4 z-70 bg-[#093d50] text-white border border-[#c69c3e] px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg max-w-[90vw]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
