import type { FinanceProvider, PlaidAccount, PlaidTransaction } from "./types";

/** Amostra fictícia, no padrão da Plaid Sandbox. Não é a base completa da Plaid. */
const ACCOUNTS: PlaidAccount[] = [
  {
    account_id: "demo-checking",
    name: "Plaid Checking",
    type: "depository",
    subtype: "checking",
    balances: { current: 110, available: 100, iso_currency_code: "USD" },
  },
  {
    account_id: "demo-saving",
    name: "Plaid Saving",
    type: "depository",
    subtype: "savings",
    balances: { current: 210, available: 200, iso_currency_code: "USD" },
  },
  {
    account_id: "demo-credit-card",
    name: "Plaid Credit Card",
    type: "credit",
    subtype: "credit card",
    balances: { current: 410, available: null, iso_currency_code: "USD" },
  },
  {
    account_id: "demo-business-credit-card",
    name: "Plaid Business Credit Card",
    type: "credit",
    subtype: "business credit card",
    balances: { current: 5020, available: 4980, iso_currency_code: "USD" },
  },
];

const transaction = (
  id: string,
  date: string,
  name: string,
  account_id: string,
  amount: number,
  primary: string,
): PlaidTransaction => ({
  transaction_id: id,
  account_id,
  date,
  name,
  amount,
  iso_currency_code: "USD",
  pending: false,
  personal_finance_category: { primary },
});

const TRANSACTIONS: PlaidTransaction[] = [
  transaction(
    "demo-1",
    "2026-09-24",
    "Uber 072515 SF**POOL**",
    "demo-checking",
    6.33,
    "TRANSPORTATION",
  ),
  transaction("demo-2", "2026-09-21", "Tectra Inc", "demo-credit-card", 500, "OTHER"),
  transaction(
    "demo-3",
    "2026-09-20",
    "AUTOMATIC PAYMENT - THANK",
    "demo-credit-card",
    2078.5,
    "LOAN_PAYMENTS",
  ),
  transaction("demo-4", "2026-09-20", "KFC", "demo-credit-card", 500, "FOOD_AND_DRINK"),
  transaction(
    "demo-5",
    "2026-09-20",
    "Madison Bicycle Shop",
    "demo-credit-card",
    500,
    "GENERAL_MERCHANDISE",
  ),
];

export const demoProvider: FinanceProvider = {
  referenceDate: "2026-09-25",
  coverage: { start: "2026-09-20", end: "2026-09-24" },
  getAccounts: async () => ACCOUNTS,
  getTransactions: async ({ start, end }) =>
    TRANSACTIONS.filter((item) => item.date >= start && item.date <= end),
};
