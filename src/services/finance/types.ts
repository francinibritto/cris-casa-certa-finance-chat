/**
 * Formatos no padrão da Plaid (POST /accounts/get e POST /transactions/get).
 * Só os campos que o app usa. Em `amount`, positivo é saída e negativo é entrada.
 */
export interface PlaidAccount {
  account_id: string;
  name: string;
  type: "depository" | "credit";
  subtype: "checking" | "savings" | "credit card" | "business credit card";
  balances: {
    current: number | null;
    available: number | null;
    iso_currency_code: string | null;
  };
}

export interface PlaidTransaction {
  transaction_id: string;
  account_id: string;
  date: string;
  name: string;
  amount: number;
  iso_currency_code: string | null;
  pending: boolean;
  personal_finance_category: { primary: string } | null;
}

export interface Period {
  start: string;
  end: string;
}

/**
 * Fonte de dados do assistente. A Etapa 2 implementa esta interface em um arquivo
 * `.server.ts` que consulta a Plaid; nada mais no app precisa mudar.
 */
export interface FinanceProvider {
  /** Data a que os saldos se referem (AAAA-MM-DD). */
  referenceDate: string;
  /** Período coberto pelas transações disponíveis. */
  coverage: Period;
  getAccounts(): Promise<PlaidAccount[]>;
  getTransactions(period: Period): Promise<PlaidTransaction[]>;
}

export interface AccountView {
  id: string;
  name: string;
  typeLabel: string;
  group: "cash" | "credit";
  currency: string | null;
  current: number | null;
  available: number | null;
}

export interface TransactionView {
  id: string;
  date: string;
  description: string;
  account: string;
  category: string;
  /** Sempre positivo; o sentido está em `direction`. */
  value: number;
  direction: "out" | "in";
  pending: boolean;
}

export interface CategoryTotal {
  category: string;
  total: number;
  count: number;
}

interface PeriodResult {
  period: Period;
  coverage: Period;
  accountFilter: string[] | null;
  /** Transações encontradas no período e nas contas pedidas. */
  analyzed: number;
}

export interface AccountsResult {
  kind: "accounts";
  referenceDate: string;
  accounts: AccountView[];
}

export interface BalancesResult {
  kind: "balances";
  referenceDate: string;
  accounts: AccountView[];
  /** null quando nenhuma conta desse grupo foi consultada ou informou o valor. */
  cashAvailable: number | null;
  cashCurrent: number | null;
  debt: number | null;
  creditLimitAvailable: number | null;
  creditAccounts: number;
  creditAccountsWithLimit: number;
}

export interface TransactionsResult extends PeriodResult {
  kind: "transactions";
  rows: TransactionView[];
  categoryFilter: string | null;
}

export interface CategoriesResult extends PeriodResult {
  kind: "categories";
  consumptionTotal: number;
  consumptionCount: number;
  categories: (CategoryTotal & { share: number })[];
  notConsumption: CategoryTotal[];
}

export interface SummaryResult extends PeriodResult {
  kind: "summary";
  outflow: number;
  outflowCount: number;
  inflow: number;
  inflowCount: number;
  consumptionTotal: number;
  consumptionCount: number;
  notConsumption: CategoryTotal[];
  byAccount: { account: string; outflow: number; inflow: number; count: number }[];
}

export type FinanceResult =
  AccountsResult | BalancesResult | TransactionsResult | CategoriesResult | SummaryResult;
