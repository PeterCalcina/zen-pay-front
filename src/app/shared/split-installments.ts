export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function parseAmount(value: string): number {
  return Number(String(value).replace(',', '.'));
}

export function splitInstallments(total: number, count: number): number[] {
  const n = Math.max(1, Math.floor(count));
  const cents = Math.round(roundMoney(total) * 100);
  const base = Math.floor(cents / n);
  const amounts = Array.from({ length: n }, () => base);
  amounts[n - 1] = cents - base * (n - 1);
  return amounts.map((value) => value / 100);
}
