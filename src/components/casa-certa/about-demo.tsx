import { InfoIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const FACTS = [
  {
    title: "De onde vêm os dados",
    text: "São quatro contas e cinco transações fictícias, no padrão da Plaid Sandbox. É uma pequena amostra, não a base completa da Plaid. A documentação da Pluggy foi usada como fonte de estudo.",
  },
  {
    title: "Integração bancária: não ativa",
    text: "Nenhum banco, API financeira ou MCP está conectado a este aplicativo. Uma integração real precisaria de um servidor próprio.",
  },
  {
    title: "Só consulta",
    text: "A Cris não paga, não transfere e não contrata crédito. Os valores ficam em dólar, sem conversão.",
  },
  {
    title: "Suas mensagens",
    text: "Um serviço de inteligência artificial lê as mensagens para responder, e o histórico fica guardado só neste navegador. Não escreva senhas nem dados bancários reais.",
  },
];

export function AboutDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="-my-1 shrink-0 text-accent-foreground">
          <InfoIcon />
          Sobre
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-[calc(100%-2rem)] overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-2xl">Sobre esta demonstração</DialogTitle>
          <DialogDescription>
            Um projeto educacional sobre IA, MCP e APIs financeiras. Dados de 25/09/2026.
          </DialogDescription>
        </DialogHeader>
        <dl className="space-y-4">
          {FACTS.map((fact) => (
            <div key={fact.title}>
              <dt className="font-semibold">{fact.title}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{fact.text}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
