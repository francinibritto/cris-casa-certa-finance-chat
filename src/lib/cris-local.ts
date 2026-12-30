import { formatDate, formatPeriod, formatUSD, plural } from "@/services/finance/format";
import { CATEGORY_NAMES } from "@/services/finance/queries";
import type { FinanceResult } from "@/services/finance/types";
import type { ToolName } from "./cris";

/** Respostas por regras fixas, usadas quando a IA está fora do ar. Os números são os mesmos. */
export type LocalPlan =
  | { type: "query"; tool: ToolName; input: Record<string, unknown>; rent: boolean }
  | { type: "text"; text: string };

const MONTHS = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const HELP =
  "Posso mostrar suas contas, seus saldos, as últimas transações, os gastos por categoria ou um resumo das movimentações.";

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const iso = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

function findPeriod(text: string, today: string) {
  const year = Number(today.slice(0, 4));
  const dates = [...text.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/g)]
    .map((match) => iso(Number(match[3] ?? year), Number(match[2]), Number(match[1])))
    .sort();
  const first = dates[0];
  if (first) return { data_inicio: first, data_fim: dates.at(-1) ?? first };
  if (/\bhoje\b/.test(text)) return { data_inicio: today, data_fim: today };
  if (/\bontem\b/.test(text)) {
    const [y, m, d] = today.split("-").map(Number);
    const yesterday = iso(y ?? year, m ?? 1, (d ?? 1) - 1);
    return { data_inicio: yesterday, data_fim: yesterday };
  }
  const month = MONTHS.findIndex((name) => new RegExp(`\\b${name}\\b`).test(text)) + 1;
  if (month > 0) {
    const named = Number(/\b(20\d{2})\b/.exec(text)?.[1] ?? year);
    return { data_inicio: iso(named, month, 1), data_fim: iso(named, month + 1, 0) };
  }
  return { data_inicio: null, data_fim: null };
}

function findAccounts(text: string): string[] | null {
  const names: string[] = [];
  if (/\bcorrente\b|\bchecking\b/.test(text)) names.push("Plaid Checking");
  if (/\bpoupanca\b|\bsaving/.test(text)) names.push("Plaid Saving");
  if (/\bempresarial\b|\bbusiness\b/.test(text)) names.push("Plaid Business Credit Card");
  else if (/\bcartoes\b/.test(text)) names.push("Plaid Credit Card", "Plaid Business Credit Card");
  else if (/\bcartao\b|\bcredit card\b/.test(text)) names.push("Plaid Credit Card");
  return names.length > 0 ? names : null;
}

export function planLocalAnswer(question: string, today: string): LocalPlan {
  const text = normalize(question);
  if (
    /\b(transfir\w*|transferir|pague|pagar|pix|emprestimo|contratar|contrate|investir)\b/.test(text)
  ) {
    return {
      type: "text",
      text: `Aqui eu só consulto dados: não faço pagamentos, transferências nem contratação de crédito. ${HELP}`,
    };
  }
  const contas = findAccounts(text);
  const period = findPeriod(text, today);
  const filter = { ...period, contas };
  const query = (tool: ToolName, input: Record<string, unknown>, rent = false): LocalPlan => ({
    type: "query",
    tool,
    input,
    rent,
  });

  if (/\b(aluguel|alugar|orcamento|cabe|caberia)\b/.test(text)) {
    return query("consultar_saldos", { contas: null }, true);
  }
  const categoria = CATEGORY_NAMES.find((name) => text.includes(normalize(name)));
  if (categoria) return query("listar_transacoes", { ...filter, categoria, limite: null });
  if (/categoria|\bgast/.test(text)) return query("gastos_por_categoria", filter);
  if (/\bresum|\bmoviment/.test(text)) return query("resumir_movimentacoes", filter);
  if (/\btransac|\bextrato|\bcompr|\blancamento/.test(text)) {
    const latest = /\bultim|\brecent/.test(text);
    return query("listar_transacoes", { ...filter, categoria: null, limite: latest ? 5 : null });
  }
  if (/\bsaldo|\bdinheiro|\bdisponive|\bdivida|\blimite|\bdevo\b/.test(text)) {
    return query("consultar_saldos", { contas });
  }
  if (/\bcontas?\b/.test(text)) return query("listar_contas", {});
  if (contas || period.data_inicio) {
    return query("listar_transacoes", { ...filter, categoria: null, limite: null });
  }
  return {
    type: "text",
    text: `Não encontrei dados para responder a essa pergunta. Esta demonstração só tem quatro contas e cinco transações fictícias. ${HELP}`,
  };
}

export function describeLocally(result: FinanceResult, rent: boolean): string {
  if (result.kind === "accounts") {
    return `Encontrei ${plural(result.accounts.length, "conta", "contas")} nesta demonstração, todas em dólar.`;
  }
  if (result.kind === "balances") {
    const parts = [`Em ${formatDate(result.referenceDate)}:`];
    if (result.accounts.some((account) => account.group === "cash")) {
      parts.push(`você tinha ${formatUSD(result.cashAvailable)} disponíveis em contas.`);
    }
    if (result.creditAccounts > 0) {
      parts.push(`A dívida em cartões era de ${formatUSD(result.debt)}.`);
    }
    if (rent) {
      parts.push(
        "Não consigo dizer se um aluguel cabe no orçamento, porque esta amostra não tem sua renda nem suas despesas fixas.",
      );
    }
    return parts.join(" ");
  }
  if (result.analyzed === 0) {
    return `Não há transações para esse pedido. A amostra só cobre ${formatPeriod(result.coverage)}, então não dá para concluir nada sobre outros períodos.`;
  }
  const preposition = result.period.start === result.period.end ? "Em" : "De";
  const scope = `${preposition} ${formatPeriod(result.period)}, com ${plural(result.analyzed, "registro analisado", "registros analisados")}`;
  if (result.kind === "transactions") {
    return result.rows.length === 0
      ? `${scope}, nenhuma transação corresponde a esse pedido.`
      : `${scope}, encontrei ${plural(result.rows.length, "transação", "transações")}, da mais recente para a mais antiga.`;
  }
  const excluded =
    result.notConsumption.length > 0
      ? " Pagamentos de dívida e transferências ficam à parte, porque não são consumo."
      : "";
  if (result.kind === "categories") {
    return `${scope}, seu consumo somou ${formatUSD(result.consumptionTotal)}.${excluded}`;
  }
  return `${scope}, saíram ${formatUSD(result.outflow)} e entraram ${formatUSD(result.inflow)}. Desse total, ${formatUSD(result.consumptionTotal)} foram consumo.${excluded}`;
}
