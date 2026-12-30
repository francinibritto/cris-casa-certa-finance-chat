import { describe, expect, it } from "vitest";

import { demoProvider } from "@/services/finance/demo-provider";
import { formatUSD } from "@/services/finance/format";
import {
  getBalances,
  getSpendingByCategory,
  getSummary,
  listTransactions,
} from "@/services/finance/queries";
import type { FinanceProvider } from "@/services/finance/types";

describe("regras dos dados financeiros", () => {
  it("mostra dólar no formato brasileiro e campo ausente como Não informado", () => {
    expect(formatUSD(110)).toBe("US$ 110,00");
    expect(formatUSD(5020)).toBe("US$ 5.020,00");
    expect(formatUSD(null)).toBe("Não informado");
  });

  it("não soma dívida nem limite ao dinheiro disponível", async () => {
    const balances = await getBalances(demoProvider);
    expect(balances.cashAvailable).toBe(300);
    expect(balances.debt).toBe(5430);
    expect(balances.creditLimitAvailable).toBe(4980);
    expect(balances.creditAccountsWithLimit).toBe(1);
  });

  it("não trata pagamento de dívida como consumo", async () => {
    const result = await getSpendingByCategory(demoProvider);
    expect(result.consumptionTotal).toBe(1506.33);
    expect(result.categories.map((entry) => entry.category)).not.toContain("Pagamento de dívida");
    expect(result.notConsumption).toEqual([
      { category: "Pagamento de dívida", total: 2078.5, count: 1 },
    ]);
    expect(result.analyzed).toBe(5);
  });

  it("trata valor positivo como saída e negativo como entrada", async () => {
    const withIncome: FinanceProvider = {
      ...demoProvider,
      getTransactions: async (period) => {
        const items = await demoProvider.getTransactions(period);
        return items.map((item) =>
          item.transaction_id === "demo-2" ? { ...item, amount: -500 } : item,
        );
      },
    };
    const summary = await getSummary(withIncome);
    expect(summary.inflow).toBe(500);
    expect(summary.outflow).toBe(3084.83);
    expect((await getSummary(demoProvider)).outflow).toBe(3584.83);
  });

  it("filtra por período e conta, da mais recente para a mais antiga", async () => {
    const latest = await listTransactions(demoProvider, { limit: 5 });
    expect(latest.rows.map((row) => row.date)).toEqual([
      "2026-09-24",
      "2026-09-21",
      "2026-09-20",
      "2026-09-20",
      "2026-09-20",
    ]);
    const card = await listTransactions(demoProvider, {
      start: "2026-09-21",
      end: "2026-09-24",
      accounts: ["Plaid Credit Card"],
    });
    expect(card.rows.map((row) => row.description)).toEqual(["Tectra Inc"]);
  });

  it("devolve lista vazia fora da amostra, sem inventar registros", async () => {
    const august = await getSpendingByCategory(demoProvider, {
      start: "2026-08-01",
      end: "2026-08-31",
    });
    expect(august.analyzed).toBe(0);
    expect(august.categories).toEqual([]);
    expect(august.consumptionTotal).toBe(0);
  });
});
