import { describe, expect, it } from "vitest";

import { SUGGESTIONS } from "@/lib/cris";
import { planLocalAnswer } from "@/lib/cris-local";

const plan = (question: string) => planLocalAnswer(question, "2026-09-25");

describe("respostas sem IA", () => {
  it("atende as cinco sugestões da tela inicial", () => {
    const tools = SUGGESTIONS.map((item) => {
      const result = plan(item);
      return result.type === "query" ? result.tool : null;
    });
    expect(tools).toEqual([
      "listar_contas",
      "consultar_saldos",
      "listar_transacoes",
      "gastos_por_categoria",
      "resumir_movimentacoes",
    ]);
  });

  it("pede as cinco transações mais recentes", () => {
    expect(plan("Ver minhas últimas transações")).toMatchObject({ input: { limite: 5 } });
  });

  it("recusa operações bancárias de escrita", () => {
    expect(plan("Transfira US$ 50 para a poupança").type).toBe("text");
    expect(plan("Quero pagar a fatura do cartão").type).toBe("text");
  });

  it("não consulta nada quando a pergunta está fora dos dados", () => {
    expect(plan("Qual é meu salário?").type).toBe("text");
  });

  it("entende período e conta", () => {
    expect(plan("Transações do cartão em agosto")).toMatchObject({
      tool: "listar_transacoes",
      input: {
        data_inicio: "2026-08-01",
        data_fim: "2026-08-31",
        contas: ["Plaid Credit Card"],
      },
    });
    expect(plan("Quanto gastei em 20/09?")).toMatchObject({
      input: { data_inicio: "2026-09-20", data_fim: "2026-09-20" },
    });
  });
});
