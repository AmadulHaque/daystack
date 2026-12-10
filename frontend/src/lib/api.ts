import type {
  Account,
  AccountInput,
  AccountView,
  Category,
  Dashboard,
  SettingsMap,
  Summary,
  Transaction,
  TransactionFilter,
  TransactionInput,
} from "./types";

declare global {
  interface Window {
    go?: {
      main?: {
        App?: Record<string, (...args: unknown[]) => Promise<unknown>>;
      };
    };
  }
}

async function call<T>(method: string, ...args: unknown[]): Promise<T> {
  const app = window.go?.main?.App;
  if (!app || typeof app[method] !== "function") {
    throw new Error("backend_unavailable");
  }
  return (await app[method](...args)) as T;
}

export const api = {
  getVersion: () => call<string>("GetVersion"),
  getAccountViews: (includeArchived = false) =>
    call<AccountView[]>("GetAccountViews", includeArchived),
  getAccounts: (includeArchived = false) =>
    call<Account[]>("GetAccounts", includeArchived),
  createAccount: (input: AccountInput) =>
    call<Account>("CreateAccount", input),
  updateAccount: (id: string, input: AccountInput) =>
    call<Account>("UpdateAccount", id, input),
  setAccountArchived: (id: string, archived: boolean) =>
    call<void>("SetAccountArchived", id, archived),

  getCategories: (kind = "") => call<Category[]>("GetCategories", kind),
  createCategory: (input: Pick<Category, "name" | "kind" | "icon" | "color">) =>
    call<Category>("CreateCategory", input),
  archiveCategory: (id: string) => call<void>("ArchiveCategory", id),

  getTransactions: (filter: TransactionFilter = {}) =>
    call<Transaction[]>("GetTransactions", filter),
  createTransaction: (input: TransactionInput) =>
    call<Transaction>("CreateTransaction", input),
  updateTransaction: (id: string, input: TransactionInput) =>
    call<Transaction>("UpdateTransaction", id, input),
  deleteTransaction: (id: string) => call<void>("DeleteTransaction", id),
  restoreTransaction: (id: string) => call<void>("RestoreTransaction", id),

  getDashboard: () => call<Dashboard>("GetDashboard"),
  getMonthlySummary: (year: number, month: number) =>
    call<Summary>("GetMonthlySummary", year, month),

  getSettings: () => call<SettingsMap>("GetSettings"),
  setSetting: (key: string, value: string) =>
    call<void>("SetSetting", key, value),
};

export function errorMessage(e: unknown): string {
  if (e instanceof Error) {
    if (e.message === "backend_unavailable") return "backend_unavailable";
    return e.message.replace(/^Error:\s*/, "");
  }
  return String(e);
}
