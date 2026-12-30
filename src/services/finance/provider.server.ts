import { demoProvider } from "./demo-provider";
import type { FinanceProvider } from "./types";

/**
 * Único ponto de troca da fonte de dados.
 *
 * Etapa 2: criar `plaid-provider.server.ts` com a mesma interface, consultando
 * POST /accounts/get e POST /transactions/get em https://sandbox.plaid.com, com
 * PLAID_CLIENT_ID, PLAID_SECRET e PLAID_ACCESS_TOKEN lidos só no servidor.
 */
export function getFinanceProvider(): FinanceProvider {
  return demoProvider;
}
