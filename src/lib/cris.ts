import type { UIMessage } from "ai";

import type { FinanceResult } from "@/services/finance/types";

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_MESSAGES = 200;

export const SUGGESTIONS = [
  "Mostrar minhas contas",
  "Consultar meus saldos",
  "Ver minhas últimas transações",
  "Quanto gastei por categoria?",
  "Resumir minhas movimentações",
] as const;

export const GREETING =
  "Olá! Sou a Cris. O que você quer entender sobre suas finanças antes de escolher seu novo lar?";

export const TOOL_TITLES = {
  listar_contas: "Consulta de contas",
  consultar_saldos: "Consulta de saldos",
  listar_transacoes: "Consulta de transações",
  gastos_por_categoria: "Consulta de gastos",
  resumir_movimentacoes: "Consulta de movimentações",
} as const;

export type ToolName = keyof typeof TOOL_TITLES;

export function isToolName(name: string): name is ToolName {
  return Object.hasOwn(TOOL_TITLES, name);
}

type CrisTools = Record<ToolName, { input: Record<string, unknown>; output: FinanceResult }>;

/** `semIA` marca a resposta montada por regras fixas, com a IA fora do ar. */
type CrisData = { semIA: { ativo: true } };

export type CrisMessage = UIMessage<never, CrisData, CrisTools>;

/** O que o navegador envia: texto e parâmetros das consultas, nunca os resultados. */
export type HistoryPart =
  | { type: "text"; text: string }
  | { type: "tool"; id: string; name: string; input: Record<string, unknown> };

export interface HistoryMessage {
  role: "user" | "assistant";
  parts: HistoryPart[];
}

/** O servidor envia só o código; o texto mostrado ao cliente fica aqui. */
export const ERROR_MESSAGES = {
  limite: "Muita gente está falando com a Cris agora. Espere alguns segundos e tente de novo.",
  creditos: "A Cris está fora do ar porque o uso de IA desta demonstração chegou ao limite.",
  longa: "Esta conversa ficou longa demais. Comece uma nova conversa para continuar.",
  recusada: "A Cris não conseguiu responder a essa pergunta. Tente perguntar de outra forma.",
  indisponivel: "A Cris não conseguiu responder agora. Sua mensagem foi mantida; tente de novo.",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export function errorMessage(error: Error): string {
  const code = error.message.trim();
  return Object.hasOwn(ERROR_MESSAGES, code)
    ? ERROR_MESSAGES[code as ErrorCode]
    : ERROR_MESSAGES.indisponivel;
}
