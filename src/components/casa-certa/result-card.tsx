import { CreditCardIcon, LandmarkIcon, PiggyBankIcon, SearchXIcon } from "lucide-react";
import type { ReactNode } from "react";

import {
  formatDate,
  formatPercent,
  formatPeriod,
  formatUSD,
  NOT_INFORMED,
  plural,
} from "@/services/finance/format";
import type {
  AccountsResult,
  AccountView,
  BalancesResult,
  CategoriesResult,
  CategoryTotal,
  FinanceResult,
  SummaryResult,
  TransactionsResult,
} from "@/services/finance/types";

export function ResultCard({ result }: { result: FinanceResult }) {
  switch (result.kind) {
    case "accounts":
      return <AccountsCard result={result} />;
    case "balances":
      return <BalancesCard result={result} />;
    case "transactions":
      return <TransactionsCard result={result} />;
    case "categories":
      return <CategoriesCard result={result} />;
    case "summary":
      return <SummaryCard result={result} />;
  }
}

function Card({
  title,
  footer,
  children,
}: {
  title: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="w-full overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <h3 className="px-4 pt-4 font-display text-lg font-semibold sm:px-5">{title}</h3>
      <div className="px-4 pt-2 pb-4 sm:px-5">{children}</div>
      <p className="border-t bg-muted px-4 py-2.5 text-xs leading-relaxed text-muted-foreground sm:px-5">
        {footer}
      </p>
    </section>
  );
}

function Amount({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`whitespace-nowrap tabular-nums ${className}`}>{children}</span>;
}

function AccountIcon({ account }: { account: AccountView }) {
  const Icon =
    account.group === "credit"
      ? CreditCardIcon
      : account.typeLabel === "Poupança"
        ? PiggyBankIcon
        : LandmarkIcon;
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}

function AccountsCard({ result }: { result: AccountsResult }) {
  return (
    <Card
      title="Suas contas"
      footer={`${plural(result.accounts.length, "conta analisada", "contas analisadas")} · Referência: ${formatDate(result.referenceDate)}`}
    >
      {result.accounts.length === 0 ? (
        <Empty>Nenhuma conta nesta amostra.</Empty>
      ) : (
        <ul className="divide-y">
          {result.accounts.map((account) => (
            <li key={account.id} className="flex items-center gap-3 py-3">
              <AccountIcon account={account} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{account.name}</p>
                <p className="text-sm text-muted-foreground">{account.typeLabel}</p>
              </div>
              <span className="text-sm text-muted-foreground">
                {account.currency === "USD" ? "Dólar (USD)" : (account.currency ?? NOT_INFORMED)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function BalancesCard({ result }: { result: BalancesResult }) {
  const cash = result.accounts.filter((account) => account.group === "cash");
  const credit = result.accounts.filter((account) => account.group === "credit");
  return (
    <Card
      title="Seus saldos"
      footer={`${plural(result.accounts.length, "conta analisada", "contas analisadas")} · Referência: ${formatDate(result.referenceDate)}`}
    >
      {result.accounts.length === 0 && <Empty>Nenhuma conta encontrada.</Empty>}
      {cash.length > 0 && (
        <BalanceGroup
          title="Dinheiro disponível"
          total={formatUSD(result.cashAvailable)}
          accounts={cash}
          labels={["Saldo atual", "Disponível"]}
        />
      )}
      {credit.length > 0 && (
        <BalanceGroup
          title="Dívida nos cartões"
          total={formatUSD(result.debt)}
          accounts={credit}
          labels={["Dívida atual", "Limite disponível"]}
          debt
        />
      )}
      {credit.length > 0 && (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Limite de cartão é crédito, não é dinheiro seu.{" "}
          {result.creditAccountsWithLimit < result.creditAccounts &&
            `Limite informado em ${result.creditAccountsWithLimit} de ${plural(result.creditAccounts, "cartão", "cartões")}.`}
        </p>
      )}
    </Card>
  );
}

function BalanceGroup({
  title,
  total,
  accounts,
  labels,
  debt = false,
}: {
  title: string;
  total: string;
  accounts: AccountView[];
  labels: [string, string];
  debt?: boolean;
}) {
  return (
    <div className="mt-3 first:mt-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-foreground/10 pb-2">
        <h4 className="font-semibold">{title}</h4>
        <Amount
          className={`font-display text-2xl font-semibold ${debt ? "text-debt" : "text-primary"}`}
        >
          {total}
        </Amount>
      </div>
      <ul className="divide-y">
        {accounts.map((account) => (
          <li
            key={account.id}
            className="grid gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem] sm:items-center"
          >
            <div>
              <p className="font-medium">{account.name}</p>
              <p className="text-sm text-muted-foreground">{account.typeLabel}</p>
            </div>
            <Figure label={labels[0]} value={account.current} />
            <Figure label={labels[1]} value={account.available} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex items-baseline justify-between gap-3 sm:block sm:text-right">
      <p className="text-sm text-muted-foreground sm:text-xs">{label}</p>
      <Amount className={value === null ? "text-sm text-muted-foreground" : "font-medium"}>
        {formatUSD(value)}
      </Amount>
    </div>
  );
}

type PeriodCardResult = TransactionsResult | CategoriesResult | SummaryResult;

function periodFooter(result: PeriodCardResult): string {
  return [
    `Período: ${formatPeriod(result.period)}`,
    plural(result.analyzed, "registro analisado", "registros analisados"),
    result.accountFilter ? result.accountFilter.join(", ") : "Todas as contas",
  ].join(" · ");
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-4 text-sm leading-relaxed text-muted-foreground">
      <SearchXIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

function EmptyPeriod({ result }: { result: PeriodCardResult }) {
  return (
    <Empty>
      Nenhuma transação encontrada com esses filtros. Esta amostra só cobre{" "}
      {formatPeriod(result.coverage)}.
    </Empty>
  );
}

function TransactionsCard({ result }: { result: TransactionsResult }) {
  return (
    <Card
      title={result.categoryFilter ? `Transações: ${result.categoryFilter}` : "Transações"}
      footer={`${periodFooter(result)} · ${plural(result.rows.length, "mostrado", "mostrados")}`}
    >
      {result.rows.length === 0 ? (
        <EmptyPeriod result={result} />
      ) : (
        <ul className="divide-y">
          {result.rows.map((row) => (
            <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-3">
              <p className="font-medium break-words">{row.description}</p>
              <Amount
                className={`text-right font-semibold ${row.direction === "in" ? "text-primary" : ""}`}
              >
                {formatUSD(row.value)}
              </Amount>
              <p className="text-sm text-muted-foreground">
                {formatDate(row.date)} · {row.account}
                <span className="block">{row.category}</span>
              </p>
              <p className="text-right text-sm text-muted-foreground">
                {row.direction === "in" ? "Entrada" : "Saída"}
                <span className="block">{row.pending ? "Pendente" : "Confirmada"}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function NotConsumption({ items }: { items: CategoryTotal[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-4 rounded-xl bg-muted px-4 py-3">
      <h4 className="text-sm font-semibold">Fora do consumo</h4>
      <ul className="mt-1 text-sm">
        {items.map((item) => (
          <li key={item.category} className="flex flex-wrap justify-between gap-x-4">
            <span className="text-muted-foreground">
              {item.category} ({plural(item.count, "registro", "registros")})
            </span>
            <Amount className="font-medium">{formatUSD(item.total)}</Amount>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoriesCard({ result }: { result: CategoriesResult }) {
  return (
    <Card title="Gastos por categoria" footer={periodFooter(result)}>
      {result.analyzed === 0 ? (
        <EmptyPeriod result={result} />
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="text-sm text-muted-foreground">
              Consumo em {plural(result.consumptionCount, "registro", "registros")}
            </p>
            <Amount className="font-display text-2xl font-semibold text-primary">
              {formatUSD(result.consumptionTotal)}
            </Amount>
          </div>
          <ul className="mt-4 space-y-4">
            {result.categories.map((item) => (
              <li key={item.category}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="font-medium">{item.category}</span>
                  <Amount>
                    <span className="font-medium">{formatUSD(item.total)}</span>
                    <span className="ml-2 inline-block w-12 text-right text-sm text-muted-foreground">
                      {formatPercent(item.share)}
                    </span>
                  </Amount>
                </div>
                <div
                  className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted"
                  aria-hidden="true"
                >
                  <div
                    className="h-full min-w-1 rounded-full bg-chart-1"
                    style={{ width: `${item.share * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <NotConsumption items={result.notConsumption} />
        </>
      )}
    </Card>
  );
}

function SummaryCard({ result }: { result: SummaryResult }) {
  return (
    <Card title="Resumo das movimentações" footer={periodFooter(result)}>
      {result.analyzed === 0 ? (
        <EmptyPeriod result={result} />
      ) : (
        <>
          <dl className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Total label="Saídas" value={result.outflow} count={result.outflowCount} />
            <Total label="Entradas" value={result.inflow} count={result.inflowCount} />
            <Total
              label="Consumo"
              value={result.consumptionTotal}
              count={result.consumptionCount}
            />
          </dl>
          <NotConsumption items={result.notConsumption} />
          <h4 className="mt-5 text-sm font-semibold">Saídas por conta</h4>
          <ul className="mt-1 divide-y text-sm">
            {result.byAccount.map((item) => (
              <li key={item.account} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span>
                  {item.account}{" "}
                  <span className="text-muted-foreground">
                    ({plural(item.count, "registro", "registros")})
                  </span>
                </span>
                <Amount className="font-medium">{formatUSD(item.outflow)}</Amount>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function Total({ label, value, count }: { label: string; value: number; count: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5 sm:block sm:px-4 sm:py-1 sm:first:pl-0 sm:last:pr-0">
      <dt className="text-sm text-muted-foreground">
        {label}
        <span className="ml-1 sm:hidden">({plural(count, "registro", "registros")})</span>
      </dt>
      <dd>
        <Amount className="font-display text-xl font-semibold">{formatUSD(value)}</Amount>
        <span className="hidden text-xs text-muted-foreground sm:block">
          {plural(count, "registro", "registros")}
        </span>
      </dd>
    </div>
  );
}
