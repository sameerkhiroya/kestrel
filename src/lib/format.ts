const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});
const gbpPrecise = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export function money(value: number): string {
  return gbp.format(value);
}

export function moneyPrecise(value: number): string {
  return gbpPrecise.format(value);
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
