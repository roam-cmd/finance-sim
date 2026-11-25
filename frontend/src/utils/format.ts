const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(Math.round(amount));
}

export function formatSignedCurrency(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded > 0) return `+${currencyFormatter.format(rounded)}`;
  if (rounded < 0) return `-${currencyFormatter.format(Math.abs(rounded))}`;
  return currencyFormatter.format(0);
}
