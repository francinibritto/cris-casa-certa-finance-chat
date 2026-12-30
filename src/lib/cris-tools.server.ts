import { z } from "zod";

import { formatDate, formatPercent, formatPeriod, formatUSD } from "@/services/finance/format";
import {
  CATEGORY_NAMES,
  getBalances,
  getSpendingByCategory,
  getSummary,
  listAccounts,
  listTransactions,
} from "@/services/finance/queries";
import type { CategoryTotal, FinanceProvider, FinanceResult } from "@/services/finance/types";
import type { ToolName } from "./cris";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullish();
const accountNames = z.array(z.string()).nullish();
const periodInput = z.object({ data_inicio: isoDate, data_fim: isoDate, contas: accountNames });
const balancesInput = z.object({ contas: accountNames });
const transactionsInput = periodInput.extend({
  categoria: z.string().nullish(),
  limite: z.number().int().min(1).max(100).nullish(),
});

const toFilter = (input: z.infer<typeof periodInput>) => ({
  start: input.data_inicio ?? null,
  end: input.data_fim ?? null,
  accounts: input.contas ?? null,
});

/** Somente leitura: não existe ferramenta de pagamento, transferência ou crédito. */
export async function runTool(
  provider: FinanceProvider,
  name: ToolName,
  input: unknown,
): Promise<FinanceResult> {
  switch (name) {
    case "listar_contas":
      return listAccounts(provider);
    case "consultar_saldos":
      return getBalances(provider, balancesInput.parse(input).contas);
    case "listar_transacoes": {
      const parsed = transactionsInput.parse(input);
      return listTransactions(provider, {
        ...toFilter(parsed),
        category: parsed.categoria ?? null,
        limit: parsed.limite ?? null,
      });
    }
    case "gastos_por_categoria":
      return getSpendingByCategory(provider, toFilter(periodInput.parse(input)));
    case "resumir_movimentacoes":
      return getSummary(provider, toFilter(periodInput.parse(input)));
  }
}

export async function toolDefinitions(provider: FinanceProvider) {
  const names = (await provider.getAccounts()).map((account) => account.name);
  const contas = {
    type: ["array", "null"],
    items: { type: "string", enum: names },
    description: "Contas a consultar. null para todas.",
  };
  const period = {
    data_inicio: {
      type: ["string", "null"],
      description: "Data inicial AAAA-MM-DD. null para o início da amostra.",
    },
    data_fim: {
      type: ["string", "null"],
      description: "Data final AAAA-MM-DD. null para o fim da amostra.",
    },
    contas,
  };
  const tool = (name: ToolName, description: string, properties: Record<string, unknown>) => ({
    type: "function" as const,
    name,
    description,
    strict: true,
    parameters: {
      type: "object",
      properties,
      required: Object.keys(properties),
      additionalProperties: false,
    },
  });
  return [
    tool("listar_contas", "Lista as contas do cliente, com tipo e moeda, sem saldos.", {}),
    tool(
      "consultar_saldos",
      "Mostra saldo atual e disponível por conta e separa dinheiro disponível, dívidas e limites.",
      { contas },
    ),
    tool(
      "listar_transacoes",
      "Lista transações, da mais recente para a mais antiga, por período, conta ou categoria.",
      {
        ...period,
        categoria: { type: ["string", "null"], enum: [...CATEGORY_NAMES, null] },
        limite: {
          type: ["integer", "null"],
          description: "Máximo de transações. Use 5 para as últimas transações. null para todas.",
        },
      },
    ),
    tool("gastos_por_categoria", "Soma o consumo por categoria, sem pagamentos de dívida.", period),
    tool(
      "resumir_movimentacoes",
      "Totais de saídas, entradas, consumo e pagamentos de dívida no período.",
      period,
    ),
  ];
}

const categoryLines = (items: CategoryTotal[]) =>
  items.map((item) => ({
    categoria: item.category,
    total: formatUSD(item.total),
    registros: item.count,
  }));

/** Texto que o modelo lê: valores já calculados e formatados, para ele não fazer contas. */
export function describeResult(result: FinanceResult): string {
  if (result.kind === "accounts" || result.kind === "balances") {
    const contas = result.accounts.map((account) => ({
      conta: account.name,
      tipo: account.typeLabel,
      moeda: account.currency ?? "Não informado",
      ...(result.kind === "balances" &&
        (account.group === "credit"
          ? {
              divida: formatUSD(account.current),
              limite_disponivel: formatUSD(account.available),
            }
          : {
              saldo_atual: formatUSD(account.current),
              saldo_disponivel: formatUSD(account.available),
            })),
    }));
    return JSON.stringify({
      data_de_referencia: formatDate(result.referenceDate),
      contas_analisadas: contas.length,
      contas,
      ...(result.kind === "balances" && {
        dinheiro_disponivel_em_contas: formatUSD(result.cashAvailable),
        saldo_atual_em_contas: formatUSD(result.cashCurrent),
        divida_total_em_cartoes: formatUSD(result.debt),
        limite_disponivel_informado: formatUSD(result.creditLimitAvailable),
        cartoes_com_limite_informado: `${result.creditAccountsWithLimit} de ${result.creditAccounts}`,
      }),
    });
  }
  const base = {
    periodo: formatPeriod(result.period),
    periodo_coberto_pela_amostra: formatPeriod(result.coverage),
    contas: result.accountFilter ?? "todas",
    registros_analisados: result.analyzed,
  };
  if (result.kind === "transactions") {
    return JSON.stringify({
      ...base,
      registros_mostrados: result.rows.length,
      transacoes: result.rows.map((row) => ({
        data: formatDate(row.date),
        descricao: row.description,
        conta: row.account,
        categoria: row.category,
        valor: formatUSD(row.value),
        sentido: row.direction === "out" ? "saída" : "entrada",
      })),
    });
  }
  const consumption = {
    consumo_total: formatUSD(result.consumptionTotal),
    registros_de_consumo: result.consumptionCount,
    fora_do_consumo: categoryLines(result.notConsumption),
  };
  if (result.kind === "categories") {
    return JSON.stringify({
      ...base,
      ...consumption,
      categorias: result.categories.map((item) => ({
        categoria: item.category,
        total: formatUSD(item.total),
        parte_do_consumo: formatPercent(item.share),
        registros: item.count,
      })),
    });
  }
  return JSON.stringify({
    ...base,
    saidas: formatUSD(result.outflow),
    registros_de_saida: result.outflowCount,
    entradas: formatUSD(result.inflow),
    registros_de_entrada: result.inflowCount,
    ...consumption,
    por_conta: result.byAccount.map((item) => ({
      conta: item.account,
      saidas: formatUSD(item.outflow),
      entradas: formatUSD(item.inflow),
      registros: item.count,
    })),
  });
}
