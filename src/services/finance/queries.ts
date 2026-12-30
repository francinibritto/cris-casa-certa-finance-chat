import { NOT_INFORMED } from "./format";
import type {
  AccountsResult,
  AccountView,
  BalancesResult,
  CategoriesResult,
  CategoryTotal,
  FinanceProvider,
  Period,
  PlaidAccount,
  PlaidTransaction,
  SummaryResult,
  TransactionsResult,
  TransactionView,
} from "./types";

const TYPE_LABELS: Record<PlaidAccount["subtype"], string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  "credit card": "Cartão",
  "business credit card": "Cartão empresarial",
};

const CATEGORY_LABELS: Record<string, string> = {
  TRANSPORTATION: "Transporte",
  OTHER: "Outros",
  LOAN_PAYMENTS: "Pagamento de dívida",
  FOOD_AND_DRINK: "Alimentação",
  GENERAL_MERCHANDISE: "Mercadorias em geral",
  TRANSFER_IN: "Transferência recebida",
  TRANSFER_OUT: "Transferência enviada",
};

export const CATEGORY_NAMES = Object.values(CATEGORY_LABELS);

/** Pagar dívida ou mover dinheiro entre contas não é consumo. */
const NOT_CONSUMPTION = new Set(["LOAN_PAYMENTS", "TRANSFER_IN", "TRANSFER_OUT"]);

export interface TransactionFilter {
  start?: string | null;
  end?: string | null;
  accounts?: string[] | null;
}

/** Soma em centavos, para não acumular erro de ponto flutuante. */
function sum(values: number[]): number {
  return values.reduce((total, value) => total + Math.round(value * 100), 0) / 100;
}

function sumKnown(values: (number | null)[]): number | null {
  const known = values.filter((value) => value !== null);
  return known.length > 0 ? sum(known) : null;
}

function categoryOf(item: PlaidTransaction): string {
  const primary = item.personal_finance_category?.primary;
  return primary ? (CATEGORY_LABELS[primary] ?? primary) : NOT_INFORMED;
}

function isConsumption(item: PlaidTransaction): boolean {
  const primary = item.personal_finance_category?.primary ?? "";
  return item.amount > 0 && !NOT_CONSUMPTION.has(primary);
}

function toAccountView(account: PlaidAccount): AccountView {
  return {
    id: account.account_id,
    name: account.name,
    typeLabel: TYPE_LABELS[account.subtype],
    group: account.type === "credit" ? "credit" : "cash",
    currency: account.balances.iso_currency_code,
    current: account.balances.current,
    available: account.balances.available,
  };
}

function totalsByCategory(items: PlaidTransaction[]): CategoryTotal[] {
  const groups = new Map<string, number[]>();
  for (const item of items) {
    const category = categoryOf(item);
    groups.set(category, [...(groups.get(category) ?? []), Math.abs(item.amount)]);
  }
  return [...groups]
    .map(([category, values]) => ({ category, total: sum(values), count: values.length }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category, "pt-BR"));
}

async function selectAccounts(provider: FinanceProvider, names?: string[] | null) {
  const accounts = await provider.getAccounts();
  return names?.length ? accounts.filter((account) => names.includes(account.name)) : accounts;
}

async function selectTransactions(provider: FinanceProvider, filter: TransactionFilter) {
  const period: Period = {
    start: filter.start ?? provider.coverage.start,
    end: filter.end ?? provider.coverage.end,
  };
  // Um único limite fora da amostra não pode inverter o período.
  if (!filter.start && period.start > period.end) period.start = period.end;
  if (!filter.end && period.end < period.start) period.end = period.start;
  if (period.start > period.end) {
    throw new RangeError("A data inicial é posterior à data final.");
  }
  const accounts = await selectAccounts(provider, filter.accounts);
  const names = new Map(accounts.map((account) => [account.account_id, account.name]));
  const items = (await provider.getTransactions(period))
    .filter((item) => names.has(item.account_id))
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    items,
    names,
    meta: {
      period,
      coverage: provider.coverage,
      accountFilter: filter.accounts?.length ? filter.accounts : null,
      analyzed: items.length,
    },
  };
}

export async function listAccounts(provider: FinanceProvider): Promise<AccountsResult> {
  return {
    kind: "accounts",
    referenceDate: provider.referenceDate,
    accounts: (await provider.getAccounts()).map(toAccountView),
  };
}

export async function getBalances(
  provider: FinanceProvider,
  accounts?: string[] | null,
): Promise<BalancesResult> {
  const views = (await selectAccounts(provider, accounts)).map(toAccountView);
  const cash = views.filter((account) => account.group === "cash");
  const credit = views.filter((account) => account.group === "credit");
  return {
    kind: "balances",
    referenceDate: provider.referenceDate,
    accounts: views,
    cashAvailable: sumKnown(cash.map((account) => account.available)),
    cashCurrent: sumKnown(cash.map((account) => account.current)),
    debt: sumKnown(credit.map((account) => account.current)),
    creditLimitAvailable: sumKnown(credit.map((account) => account.available)),
    creditAccounts: credit.length,
    creditAccountsWithLimit: credit.filter((account) => account.available !== null).length,
  };
}

export async function listTransactions(
  provider: FinanceProvider,
  filter: TransactionFilter & { category?: string | null; limit?: number | null } = {},
): Promise<TransactionsResult> {
  const { items, names, meta } = await selectTransactions(provider, filter);
  const matches = filter.category
    ? items.filter((item) => categoryOf(item) === filter.category)
    : items;
  const rows = matches.slice(0, filter.limit ?? undefined).map((item): TransactionView => ({
    id: item.transaction_id,
    date: item.date,
    description: item.name,
    account: names.get(item.account_id) ?? NOT_INFORMED,
    category: categoryOf(item),
    value: Math.abs(item.amount),
    direction: item.amount < 0 ? "in" : "out",
    pending: item.pending,
  }));
  return { kind: "transactions", ...meta, rows, categoryFilter: filter.category ?? null };
}

export async function getSpendingByCategory(
  provider: FinanceProvider,
  filter: TransactionFilter = {},
): Promise<CategoriesResult> {
  const { items, meta } = await selectTransactions(provider, filter);
  const consumption = items.filter(isConsumption);
  const consumptionTotal = sum(consumption.map((item) => item.amount));
  return {
    kind: "categories",
    ...meta,
    consumptionTotal,
    consumptionCount: consumption.length,
    categories: totalsByCategory(consumption).map((entry) => ({
      ...entry,
      share: entry.total / consumptionTotal,
    })),
    notConsumption: totalsByCategory(
      items.filter((item) => item.amount > 0 && !isConsumption(item)),
    ),
  };
}

export async function getSummary(
  provider: FinanceProvider,
  filter: TransactionFilter = {},
): Promise<SummaryResult> {
  const { items, names, meta } = await selectTransactions(provider, filter);
  const out = items.filter((item) => item.amount > 0);
  const inflow = items.filter((item) => item.amount < 0);
  const consumption = items.filter(isConsumption);
  const byAccount = [...names]
    .map(([id, account]) => {
      const own = items.filter((item) => item.account_id === id);
      return {
        account,
        outflow: sum(own.filter((item) => item.amount > 0).map((item) => item.amount)),
        inflow: sum(own.filter((item) => item.amount < 0).map((item) => -item.amount)),
        count: own.length,
      };
    })
    .filter((entry) => entry.count > 0);
  return {
    kind: "summary",
    ...meta,
    outflow: sum(out.map((item) => item.amount)),
    outflowCount: out.length,
    inflow: sum(inflow.map((item) => -item.amount)),
    inflowCount: inflow.length,
    consumptionTotal: sum(consumption.map((item) => item.amount)),
    consumptionCount: consumption.length,
    notConsumption: totalsByCategory(out.filter((item) => !isConsumption(item))),
    byAccount,
  };
}
