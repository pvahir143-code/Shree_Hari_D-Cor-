export type DecorCategory =
  | 'curtains'
  | 'blinds'
  | 'sofa'
  | 'wallpaper'
  | 'flooring'
  | 'mattress';

export type WorkflowTab =
  | 'party'
  | 'measurement'
  | 'catalog'
  | 'quotation'
  | 'orders'
  | 'billing';

export type MainNavTab = 'reports' | 'activity' | 'actions' | 'more';

export type ActionsSubTab = 'favourites' | 'masters' | 'transactions';

export type ActiveModule =
  | 'hub'
  | 'showroom'
  | 'sale-invoices'
  | 'purchase-invoices'
  | 'expenses'
  | 'customers'
  | 'suppliers'
  | 'items'
  | 'payment-in'
  | 'payment-out'
  | 'backup';

export type DimensionUnit = 'in' | 'ft' | 'cm';

export type CurtainStyle = 'pleat' | 'eyelet' | 'ripple';

export type ProjectStage =
  | 'Inquiry'
  | 'Measurement Done'
  | 'Quotation Sent'
  | 'Order Confirmed'
  | 'Completed';

export type OrderStage =
  | 'Pending Confirmation'
  | 'Material Ordered'
  | 'Tailoring / Workshop'
  | 'Ready for Fitting'
  | 'Installed & Delivered';

export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

export type InvoiceStatus = 'Paid' | 'Partial' | 'Unpaid' | 'Overdue';

export type ExpenseCategory =
  | 'Transport & Courier'
  | 'Tailor & Karigar Labor'
  | 'Fitting & Installation'
  | 'Shop Rent & Utilities'
  | 'Staff Salary'
  | 'Samples & Catalogs'
  | 'Packaging & Misc';

export type PrintDocumentType = 'quotation' | 'invoice' | 'karigar';

export interface CustomQuoteItem {
  id: string;
  room: string;
  title: string;
  details: string;
  qty: number;
  unit: string;
  rate: number;
  includedInQuote: boolean;
}

export interface Party {
  id: string;
  code: string;
  name: string;
  mobile: string;
  city: string;
  address: string;
  architectName: string;
  gstin: string;
  stage: ProjectStage;
  categories: DecorCategory[];
  notes: string;
  createdAt: string;
  // Quotation & Billing adjustments specific to this party
  quoteNo: string;
  quoteDate: string;
  validityDays: number;
  extraFittingWindows: number;
  extraFittingRate: number;
  miscCharges: number;
  discountPct: number;
  gstPct: number;
  customQuoteItems: CustomQuoteItem[];
  quoteNotes: string[];
  // Order & Karigar tracking
  orderStage: OrderStage;
  deliveryDate: string;
  assignedKarigar: string;
  siteReady: boolean;
  hardwareOrdered: boolean;
  fabricReceived: boolean;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  mobile: string;
  city: string;
  address: string;
  gstin: string;
  category: string;
  openingBalance: number;
  notes: string;
  createdAt: string;
}

export interface CatalogItem {
  id: string;
  code: string;
  name: string;
  brand: string;
  category: DecorCategory;
  unit: 'Meter' | 'Sq.Ft' | 'Roll' | 'Running Ft' | 'Piece';
  fabricWidthIn: number; // Relevant for curtains & sofa fabrics
  rate: number; // Selling price in INR
  purchaseRate: number; // Purchase cost price in INR
  taxPct: number; // Default GST %
  stockQty: number; // Live inventory quantity
  minStockAlert: number; // Low stock warning threshold
  laborRate: number; // Stitching per panel / Fitting per roll or sq.ft / Making per ft
  inStock: boolean;
  notes: string;
}

export interface MeasurementItem {
  id: string;
  partyId: string;
  room: string;
  label: string; // e.g., Main Window W1, Feature Wall
  category: DecorCategory;
  catalogItemId: string;
  itemCode: string;
  itemName: string;
  unit: DimensionUnit;
  width: number;
  height: number;
  qty: number;
  // Curtain-specific options
  curtainStyle: CurtainStyle;
  fabricWidthIn: number;
  includeLining: boolean;
  liningRate: number;
  includeTrack: boolean;
  trackRate: number;
  // Separate Window Fitting Charge option
  includeFitting: boolean;
  fittingWindows: number;
  fittingRate: number;
  // Toggle inclusion in Quotation without deleting site measurement
  includedInQuote: boolean;
  // Rates (copied from catalog, editable per line)
  materialRate: number;
  laborRate: number;
  notes: string;
}

export interface InvoiceLineItem {
  id: string;
  catalogItemId?: string;
  code?: string;
  name: string;
  description?: string;
  qty: number;
  unit: string;
  rate: number;
  taxPct: number;
}

export interface SaleInvoice {
  id: string;
  invoiceNo: string;
  date: string;
  dueDate: string;
  partyId: string;
  partyName: string;
  sourceQuoteNo?: string;
  items: InvoiceLineItem[];
  discountPct: number;
  transportCharges: number;
  fittingCharges: number;
  notes: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  netTotal: number;
}

export interface PurchaseInvoice {
  id: string;
  billNo: string;
  date: string;
  dueDate: string;
  supplierId: string;
  supplierName: string;
  items: InvoiceLineItem[];
  transportCharges: number;
  notes: string;
  subtotal: number;
  taxAmount: number;
  netTotal: number;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  mode: PaymentMode;
  vendor: string;
  reference: string;
  note: string;
}

export interface PaymentRecord {
  id: string;
  partyId: string;
  saleInvoiceId?: string;
  date: string;
  amount: number;
  mode: PaymentMode;
  reference: string;
  note: string;
}

export interface SupplierPaymentRecord {
  id: string;
  supplierId: string;
  purchaseInvoiceId?: string;
  date: string;
  amount: number;
  mode: PaymentMode;
  reference: string;
  note: string;
}

export interface FormulaSettings {
  curtainGatherPleat: number;
  curtainGatherEyelet: number;
  curtainGatherRipple: number;
  defaultFabricWidthIn: number;
  curtainHemAllowanceIn: number;
  defaultStitchingPerPanel: number;
  defaultTrackRatePerFt: number;
  defaultLiningRatePerMtr: number;
  defaultCurtainFittingPerWindow: number;
  blindsMinSqFt: number;
  wallpaperSqFtPerRoll: number;
  wallpaperWastagePct: number;
  wallpaperInstallPerRoll: number;
  flooringWastagePct: number;
  sofaMetersPerFt: number;
}

export interface ShowroomProfile {
  brandName: string;
  englishName: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  gstin: string;
  upiId: string;
  bankDetails: string;
  terms: string;
  invoicePrefix: string;
  defaultGstPct: number;
  logoDataUrl: string | null;
}

export interface ERPState {
  parties: Party[];
  activePartyId: string;
  suppliers: Supplier[];
  catalog: CatalogItem[];
  measurements: MeasurementItem[];
  payments: PaymentRecord[];
  supplierPayments: SupplierPaymentRecord[];
  saleInvoices: SaleInvoice[];
  purchaseInvoices: PurchaseInvoice[];
  expenses: ExpenseRecord[];
  formulas: FormulaSettings;
  profile: ShowroomProfile;
}

export interface ComputedMeasurement {
  widthIn: number;
  heightIn: number;
  widthFt: number;
  heightFt: number;
  areaSqFt: number;
  // Category outputs
  panels: number;
  fabricMeters: number;
  trackFt: number;
  chargeableSqFt: number;
  rolls: number;
  runningFt: number;
  primaryQtyLabel: string;
  primaryQtyValue: number;
  primaryUnit: string;
  materialCost: number;
  liningCost: number;
  trackCost: number;
  laborCost: number;
  fittingWindows: number;
  fittingCost: number;
  lineTotal: number;
  formulaTrace: string;
}

export interface PartyFinancialSummary {
  itemCount: number;
  includedItemCount: number;
  customItemCount: number;
  roomCount: number;
  totalFabricMeters: number;
  totalSqFt: number;
  totalRolls: number;
  totalPanels: number;
  totalFittingWindows: number;
  itemFittingSubtotal: number;
  extraFittingTotal: number;
  fittingSubtotal: number;
  customItemsSubtotal: number;
  materialSubtotal: number;
  laborSubtotal: number;
  grossSubtotal: number;
  miscCharges: number;
  discountAmount: number;
  taxableAmount: number;
  gstAmount: number;
  netPayable: number;
  totalPaid: number;
  balanceDue: number;
}
