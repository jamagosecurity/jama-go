/** One step in a contract's life. */
export type ContractChangeAction = 'Created' | 'Updated';

/** One approved quotation in the contract register. */
export interface ContractListItem {
  boqId: string;
  boqNumber: string;
  revisionNumber: number;
  projectName: string;
  clientName: string | null;
  siteLocation: string | null;
  approvedAt: string;
  grandTotal: number;
  /** Whether the contract has been made ("done"). */
  isCreated: boolean;
  createdAt: string | null;
  /** Null for a contract saved before tracking began. */
  createdByName: string | null;
  updatedAt: string | null;
  updatedByName: string | null;
  changeCount: number;
}

export interface ContractRegister {
  items: ContractListItem[];
  /** Whether this account may create and edit contracts — everyone else only reads. */
  canManage: boolean;
}

export interface ContractChange {
  action: ContractChangeAction;
  byName: string;
  at: string;
}

export interface ContractDetail {
  contract: ContractListItem;
  /** Newest first. */
  history: ContractChange[];
  canManage: boolean;
}
