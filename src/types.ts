export const SERVICE_CATEGORIES = [
  'Aadhaar Services',
  'PAN Card Services',
  'MP Online Services',
  'Government Forms',
  'Scholarship Forms',
  'Ration Card Services',
  'Samagra ID Services',
  'Ayushman Card',
  'Income / Caste / Domicile Certificate',
  'Banking / AEPS Services',
  'Money Transfer',
  'Recharge & Bill Payment',
  'Printing & Photocopy',
  'Other Services',
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const EXPENSE_CATEGORIES = [
  'Electricity Bill',
  'Internet Bill',
  'Paper & Supplies',
  'Toner & Ink',
  'Shop Rent',
  'Equipment Maintenance',
  'Staff Salary',
  'Transport & Misc',
  'Other Expense',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const INCOME_CATEGORIES = [
  'Commission & Incentive',
  'Photocopy & Laminating Cash',
  'Typing & Design Work',
  'Form Guidance Fee',
  'Stationery Sale',
  'Other Income',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

export type PaymentMode = 'Cash' | 'UPI' | 'Bank';
export type PaymentStatus = 'Paid' | 'Pending';
export type LedgerEntryType = 'income' | 'expense';

export type NavSection =
  | 'dashboard'
  | 'transactions'
  | 'customers'
  | 'services'
  | 'ledger'
  | 'settings';

export interface Customer {
  id: string; // e.g. CUS-0001
  name: string;
  mobile: string;
  address: string;
  aadhaarMasked?: string; // e.g. XXXX-XXXX-4821 (never stores plaintext 12 digits)
  aadhaarHash?: string; // SHA-256 fingerprint for duplicate checking
  createdAt: string; // ISO string
  notes?: string;
}

export interface ServiceItem {
  id: string; // e.g. SRV-001
  name: string;
  category: ServiceCategory;
  govtFee: number;
  customerCharge: number;
  description?: string;
  active: boolean;
}

export interface Transaction {
  id: string; // Auto-generated e.g. TXN-20261224-0001
  dateTime: string; // ISO string
  customerId?: string;
  customerName: string;
  customerMobile?: string;
  serviceId?: string;
  serviceName: string;
  serviceCategory?: ServiceCategory;
  govtFee: number;
  customerCharge: number;
  totalAmount: number;
  paymentMode: PaymentMode;
  paymentStatus: PaymentStatus;
  operatorName: string;
  notes?: string;
}

export interface LedgerEntry {
  id: string; // e.g. INC-0001 or EXP-0001
  type: LedgerEntryType;
  date: string; // YYYY-MM-DD
  category: string;
  title: string;
  amount: number;
  paymentMode: PaymentMode;
  notes?: string;
  createdAt: string;
}

export interface BusinessSettings {
  businessName: string;
  location: string;
  contact: string;
  website: string;
  operators: string[];
  receiptFooter: string;
}

export interface CscDatabase {
  version: number;
  settings: BusinessSettings;
  customers: Customer[];
  services: ServiceItem[];
  transactions: Transaction[];
  ledgerEntries: LedgerEntry[];
}
