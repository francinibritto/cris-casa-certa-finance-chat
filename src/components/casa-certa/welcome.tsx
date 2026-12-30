import {
  ArrowRightIcon,
  ChartBarIcon,
  ListIcon,
  type LucideIcon,
  ScaleIcon,
  WalletCardsIcon,
  WalletIcon,
} from "lucide-react";

import { GREETING, SUGGESTIONS } from "@/lib/cris";
import { Monogram } from "./monogram";

const ICONS: Record<(typeof SUGGESTIONS)[number], LucideIcon> = {
  "Mostrar minhas contas": WalletCardsIcon,
  "Consultar meus saldos": WalletIcon,
  "Ver minhas últimas transações": ListIcon,
  "Quanto gastei por categoria?": ChartBarIcon,
  "Resumir minhas movimentações": ScaleIcon,
};

export function Welcome({
  onSend,
  disabled,
}: {
  onSend: (text: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto my-auto w-full max-w-3xl px-4 py-8">
        <Monogram className="size-14" />
        <h1 className="mt-6 max-w-[30ch] font-display text-[1.75rem] leading-tight font-semibold text-balance text-primary sm:text-4xl">
          {GREETING}
        </h1>
        <ul className="mt-8 divide-y overflow-hidden rounded-2xl border bg-card">
          {SUGGESTIONS.map((item) => {
            const Icon = ICONS[item];
            return (
              <li key={item}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSend(item)}
                  className="group flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left font-medium outline-hidden transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="flex-1">{item}</span>
                  <ArrowRightIcon
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
