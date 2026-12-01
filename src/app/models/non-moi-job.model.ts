/** A Non-MOI job admin issued to one technician. Mirrors NonMoiJobDto. */
export interface NonMoiJob {
  id: string;
  jobNumber: string;
  customerName: string;
  customerNumber: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  descriptionEn: string;
  descriptionAr: string | null;
  assignedToId: string;
  assignedToName: string;
  createdAt: string;
  updatedAt: string | null;
  status: NonMoiJobStatus;
  completedAt: string | null;
  workTotal: number;
  completionNotes: string | null;
  lines: NonMoiJobLine[];
  customerEmail: string | null;
  /** Who issued the job: only this person (and administrators) can close the deal. */
  assignedById: string;
  assignedByName: string;
  discount: number;
  /** What the client pays: the total less the discount. */
  amountPayable: number;
  closedAt: string | null;
  closedByName: string | null;
  emailSentAt: string | null;
  /** When the technician should visit the customer (UTC). */
  scheduledAt: string | null;
  whatsAppSentAt: string | null;
  /** Which version of the bill the client is looking at; 1 until a change request leads to a new one. */
  billRevision: number;
  /** The client's latest answer on the current revision. */
  clientDecision: 'Approved' | 'Rejected' | 'Commented' | null;
  clientMessage: string | null;
  clientResponderName: string | null;
  clientRespondedAt: string | null;
  events: NonMoiJobEvent[];
  /** Money received so far (cash + online). */
  amountPaid: number;
  payments: NonMoiJobPayment[];
  /** MOI jobs: files the admin attached for the technician (drawings, BOQs, storage calculations…). */
  documents?: JobDocument[];
}

/** One payment received for a job. Cash: who collected it. Online: a bank transfer with its receipt. */
export interface NonMoiJobPayment {
  id: string;
  method: 'Cash' | 'Online';
  amount: number;
  /** The day the money came in, yyyy-MM-dd (Doha). */
  receivedOn: string;
  collectedByName: string | null;
  note: string | null;
  hasReceipt: boolean;
  receiptFileName: string | null;
  recordedByName: string;
  recordedAt: string;
}

export interface AddNonMoiJobPayment {
  method: 'Cash' | 'Online';
  amount: number;
  receivedOn: string;
  collectedById: string | null;
  note: string | null;
  receipt: File | null;
}

export interface CollectionRow {
  paymentId: string; jobId: string; jobNumber: string; customerName: string; method: 'Cash' | 'Online'; amount: number;
  receivedOn: string; collectedByName: string | null; technicianName: string; note: string | null; hasReceipt: boolean;
  recordedByName: string; recordedAt: string;
}

export interface Collections { from: string; to: string; cash: number; online: number; total: number; rows: CollectionRow[]; }

/**
 * Where a job is. Assigned: with the technician. Completed: he has finished, waiting for the issuer to send the bill.
 * Sent: the bill is with the client. ChangesRequested: the client rejected or commented — back to the issuer.
 * Closed: the client approved, so the deal is final.
 */
export type NonMoiJobStatus = 'Assigned' | 'Completed' | 'Sent' | 'ChangesRequested' | 'Closed';

/** One step in the bill's history. */
export interface NonMoiJobEvent {
  action: 'Sent' | 'Approved' | 'Rejected' | 'Commented';
  actorName: string;
  note: string | null;
  revision: number;
  amountPayable: number;
  at: string;
}

/** One issue the technician fixed, priced from the Non-MOI price list at completion. */
export interface NonMoiJobLine {
  category: string;
  issueType: string;
  quantity: number;
  unitFee: number;
  lineTotal: number;
}

/** What the technician sends to finish a job — no prices; the server looks them up. */
export interface CompleteNonMoiJob {
  lines: { category: string; issueType: string; quantity: number }[];
  notes: string | null;
}

/** A technician a job can be issued to. */
export interface JobTechnician {
  adminUserId: string;
  fullName: string;
}

/** What admin sends to issue or edit a job. */
export interface SaveNonMoiJob {
  customerName: string;
  customerNumber: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  descriptionEn: string;
  descriptionAr: string | null;
  assignedToId: string;
  customerEmail: string | null;
  /** The visit, in Doha time with its offset, e.g. 2026-11-20T10:00:00+03:00. */
  scheduledAt: string;
}

/** What the person closing the deal sends: a discount, and how the client gets the bill. */
export interface CloseNonMoiJob {
  discount: number;
  email: string | null;
  sendEmail: boolean;
  sendWhatsApp: boolean;
  mailboxKey: string | null;
}

/** How a bill can be sent from this server: which mailboxes, and whether WhatsApp is set up at all. */
export interface BillSendOptions {
  mailboxes: BillMailbox[];
  whatsAppAvailable: boolean;
}

/** A company mailbox a bill can be sent from. Never carries a password. */
export interface BillMailbox {
  key: string;
  address: string;
}

/** What the client's own page shows (reached from the link in their email or WhatsApp message). */
export interface PublicJobBill {
  jobNumber: string;
  customerName: string;
  location: string;
  revision: number;
  status: NonMoiJobStatus;
  lines: { issue: string; category: string; quantity: number; unitFee: number; lineTotal: number }[];
  total: number;
  discount: number;
  amountPayable: number;
  paymentAccountName: string;
  paymentCrNumber: string;
  paymentIban: string;
  canRespond: boolean;
  decision: 'Approved' | 'Rejected' | 'Commented' | null;
  decisionMessage: string | null;
  decidedAt: string | null;
  customerNumber: string;
  completedAt: string | null;
  /** When this revision was sent: the invoice date. */
  issuedAt: string | null;
}

export type ClientDecisionKind = 'approve' | 'reject' | 'comment';

/** A file attached to a MOI job for the technician. Stored compressed on the server, downloaded as the original. */
export interface JobDocument {
  id: string;
  kind: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedByName: string;
  uploadedAt: string;
}
