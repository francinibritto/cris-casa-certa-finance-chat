import type { Period } from "./types";

export const NOT_INFORMED = "Não informado";

const decimal = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Valores ficam em dólar, sem conversão: "US$ 110,00". */
export function formatUSD(value: number | null): string {
  return value === null ? NOT_INFORMED : `US$ ${decimal.format(value)}`;
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

export function formatPeriod({ start, end }: Period): string {
  return start === end ? formatDate(start) : `${formatDate(start)} a ${formatDate(end)}`;
}

export function formatPercent(share: number): string {
  return `${(share * 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
