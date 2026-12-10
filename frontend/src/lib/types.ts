export type AccountType = "cash" | "mobile" | "bank" | "card" | "other";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  provider?: string;
  identifier?: string;
  openingBalance: number;
  currency: string;
  isArchived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AccountView {
  id: string;
  name: string;
  type: AccountType;
  provider?: string;
  identifier?: string;
  isArchived: boolean;
  balance: number;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  provider?: string;
  identifier?: string;
  openingBalance: number;
  sortOrder?: number;
}

export type CategoryKind = "income" | "expense" | "transfer";

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  isSystem: boolean;
  isArchived: boolean;
  sortOrder: number;
}

export type TransactionKind =
  | "income"
  | "expense"
  | "transfer"
  | "adjustment"
  | "loan_out"
  | "loan_in"
  | "loan_repayment_in"
  | "loan_repayment_out";

export interface Transaction {
  id: string;
  kind: TransactionKind;
  direction?: "in" | "out";
  amount: number;
  date: string;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  personId?: string;
  loanId?: string;
  billId?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface TransactionInput {
  kind: TransactionKind;
  direction?: "in" | "out";
  amount: number;
  date: string;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  personId?: string;
  loanId?: string;
  note?: string;
}

export interface TransactionFilter {
  from?: string;
  to?: string;
  accountId?: string;
  categoryId?: string;
  kinds?: TransactionKind[];
  search?: string;
  limit?: number;
  offset?: number;
  trash?: boolean;
}

export interface Summary {
  start: string;
  end: string;
  income: number;
  expense: number;
  savings: number;
  savingsRate: number;
  expenseByCategory: Record<string, number>;
  incomeByCategory: Record<string, number>;
}

export interface Dashboard {
  totalBalance: number;
  monthIncome: number;
  monthExpense: number;
  monthSavings: number;
  prevIncome: number;
  prevExpense: number;
  receivable: number;
  payable: number;
  receivablePeople: number;
  payablePeople: number;
  accounts: AccountView[];
  recent: Transaction[];
  expenseByCategory: Record<string, number>;
}

export type SettingsMap = Record<string, string>;
