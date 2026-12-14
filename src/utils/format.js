export const pln = (value) =>
  new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency: "PLN",
    maximumFractionDigits: 2,
  }).format(value);

export const fmt = (value) =>
  new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 }).format(value);

export const cryptoAmount = (value) =>
  new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 8 }).format(value);
