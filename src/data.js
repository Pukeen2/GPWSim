export const cryptos = [
  {
    ticker: "BTC",
    name: "Bitcoin",
    category: "Store of value",
    price: 382500,
    change: 2.31,
    volume: "syntetyczny",
    color: "#f7931a",
    seed: 42,
  },
  {
    ticker: "ETH",
    name: "Ethereum",
    category: "Smart contracts",
    price: 14320,
    change: -0.74,
    volume: "syntetyczny",
    color: "#627eea",
    seed: 58,
  },
  {
    ticker: "SOL",
    name: "Solana",
    category: "Layer 1",
    price: 628,
    change: 1.42,
    volume: "syntetyczny",
    color: "#9945ff",
    seed: 34,
  },
  {
    ticker: "XRP",
    name: "XRP",
    category: "Payments",
    price: 8.16,
    change: -1.18,
    volume: "syntetyczny",
    color: "#23292f",
    seed: 62,
  },
  {
    ticker: "BNB",
    name: "BNB",
    category: "Exchange token",
    price: 2360,
    change: 3.64,
    volume: "syntetyczny",
    color: "#f3ba2f",
    seed: 29,
  },
  {
    ticker: "DOGE",
    name: "Dogecoin",
    category: "Meme",
    price: 1.12,
    change: 0.38,
    volume: "syntetyczny",
    color: "#c2a633",
    seed: 74,
  },
  {
    ticker: "ADA",
    name: "Cardano",
    category: "Layer 1",
    price: 1.74,
    change: -0.52,
    volume: "syntetyczny",
    color: "#0033ad",
    seed: 47,
  },
  {
    ticker: "DOT",
    name: "Polkadot",
    category: "Interoperability",
    price: 24.8,
    change: 1.06,
    volume: "syntetyczny",
    color: "#e6007a",
    seed: 51,
  },
];

export const spark = (seed, n = 44) =>
  Array.from({ length: n }, (_, i) => ({
    i,
    v:
      seed +
      Math.sin(i * 0.47 + seed) * seed * 0.012 +
      Math.cos(i * 0.2 + seed) * seed * 0.006 +
      i * seed * 0.00013,
  }));
