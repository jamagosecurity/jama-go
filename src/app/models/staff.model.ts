export const STAFF_DEPARTMENTS = [
  { value: 'Technician', label: 'Technician' },
  { value: 'MoiDiaUpload', label: 'MOI DIA Upload' },
  { value: 'MoiDiaInspection', label: 'MOI DIA Inspection' },
  { value: 'Panels', label: 'Panels' },
] as const;

export type StaffDepartment = (typeof STAFF_DEPARTMENTS)[number]['value'];

export interface StaffMember {
  id: string;
  fullName: string;
  role: string;
  responsibility: string;
  department: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface AdminStaffMember extends StaffMember {
  /** The login account behind this member; the profile is addressed by it. */
  accountId?: string | null;
  designation?: string | null;
  photoVersion?: number;
  phone?: string | null;
  /** The company mailboxes this person uses. */
  mailboxKeys?: string[] | null;
  email: string | null;
  hasLoginAccount: boolean;
  /** Login account enabled. Separate from isActive, which is public visibility. */
  canSignIn: boolean;
  /** Permission keys granted to this member's login account. */
  permissions: string[];
}

/** One grantable permission, as described by the API catalogue. */
export interface PermissionDefinition {
  key: string;
  name: string;
  description: string;
}

/** Grantable permissions plus what each department starts with. */
export interface PermissionCatalogue {
  permissions: PermissionDefinition[];
  /** Keyed by StaffDepartment, e.g. departmentDefaults['Technician']. */
  departmentDefaults: Record<string, string[]>;
}

export interface CreateStaffRequest {
  fullName: string;
  email: string;
  password: string;
  department: StaffDepartment | null;
  /** Show in the public Our Team section. */
  isActive: boolean;
  /** Allow this account to sign in. Independent of isActive. */
  canSignIn: boolean;
  /** Omit to fall back to the department's default grants. */
  permissions?: string[];
  /** The company mailboxes this person uses; empty for none. */
  mailboxKeys?: string[];
}

export interface UpdateStaffRequest {
  fullName: string;
  email: string;
  password?: string | null;
  department: StaffDepartment | null;
  /** Show in the public Our Team section. */
  isActive: boolean;
  /** Allow this account to sign in. Independent of isActive. */
  canSignIn: boolean;
  /** The company mailboxes this person uses; empty for none. */
  mailboxKeys?: string[];
}

/** Staff editing their own profile — intentionally narrower than UpdateStaffRequest. */
export interface UpdateMyStaffProfileRequest {
  fullName: string;
  responsibility: string;
}
