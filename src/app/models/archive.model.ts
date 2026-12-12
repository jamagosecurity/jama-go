import { QuotationStatus } from './quotation.model';

/** The EyeOnTask archive: invoices and quotations from the system Jama Go used before. Read-only. */

export interface ArchiveTotals {
  total: number;
  paid: number;
  balanceDue: number;
}

export interface ArchivePage<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  /** What the whole filtered set adds up to, not just this page. */
  totals: ArchiveTotals;
}

export type ArchivePaymentStatus = 'Paid' | 'Partially paid' | 'Unpaid' | 'No amount';

export interface ArchivedInvoiceListItem {
  id: string;
  sequence: number;
  number: string;
  invoiceDate: string;
  dueDate: string | null;
  clientName: string;
  contactNumber: string | null;
  location: string | null;
  quoteNumber: string | null;
  lineCount: number;
  netTotal: number;
  paid: number;
  balanceDue: number;
  paymentStatus: ArchivePaymentStatus | string;
}

export interface ArchivedInvoiceLine {
  number: number;
  description: string;
  itemName: string | null;
  brand: string | null;
  model: string | null;
  unit: string | null;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  total: number;
  picture: string | null;
}

export interface ArchivedInvoice {
  id: string;
  source: string;
  sourceId: string;
  sequence: number;
  number: string;
  invoiceDate: string;
  dueDate: string | null;
  clientName: string;
  contactPerson: string | null;
  contactNumber: string | null;
  email: string | null;
  location: string | null;
  billTo: string | null;
  quoteNumber: string | null;
  poNumber: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  roundOff: number;
  netTotal: number;
  paid: number;
  balanceDue: number;
  paymentStatus: string;
  notes: string | null;
  contract: string | null;
  issuedByName: string | null;
  updatedByName: string | null;
  sourceCreatedAt: string | null;
  sourceUpdatedAt: string | null;
  mailSentAt: string | null;
  lines: ArchivedInvoiceLine[];
}

export interface ArchivedQuotationListItem {
  id: string;
  sequence: number;
  quoteNumber: string;
  issueDate: string;
  status: QuotationStatus;
  sourceStatus: string | null;
  customerName: string;
  customerPhone: string | null;
  siteLocation: string | null;
  lineCount: number;
  grandTotal: number;
  preparedByName: string | null;
}

export interface ArchivedQuotationLine {
  sortOrder: number;
  itemName: string;
  modelNo: string | null;
  brand: string | null;
  description: string | null;
  quantity: number;
  unit: string | null;
  unitRate: number;
  discountPercent: number;
  lineTotal: number;
  isOptional: boolean;
  picture: string | null;
}

export interface ArchivedQuotationEvent {
  at: string | null;
  status: string | null;
  byName: string | null;
  comment: string | null;
}

export interface ArchivedQuotation {
  id: string;
  source: string;
  sourceId: string;
  sequence: number;
  quoteNumber: string;
  issueDate: string;
  validUntil: string | null;
  status: QuotationStatus;
  sourceStatus: string | null;
  customerName: string;
  contactPerson: string | null;
  siteLocation: string | null;
  customerPhone: string | null;
  customerPhone2: string | null;
  customerEmail: string | null;
  customerAddress: string | null;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  totalBeforeDiscount: number;
  specialDiscount: number;
  grandTotal: number;
  advancePaid: number;
  advancePercent: number;
  poNumber: string | null;
  description: string | null;
  instruction: string | null;
  notes: string | null;
  terms: string | null;
  comments: string | null;
  attachmentCount: number;
  preparedByName: string | null;
  updatedByName: string | null;
  sourceCreatedAt: string | null;
  sourceUpdatedAt: string | null;
  lines: ArchivedQuotationLine[];
  history: ArchivedQuotationEvent[];
  /** Invoices the old system made from this quotation. */
  invoices: ArchivedInvoiceListItem[];
}

export interface ArchiveFilter {
  search: string;
  status: string;
  year: number | null;
  oldest: boolean;
}
