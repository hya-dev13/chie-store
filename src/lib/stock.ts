import type { Product } from "./types";

export const EXPIRY_WARN_DAYS = 14;
export type ExpiryState = "expired" | "soon" | "ok" | "none";

export function daysUntil(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / 86400000);
}

export function expiryState(p: Pick<Product, "expiry_date">): ExpiryState {
  if (!p.expiry_date) return "none";
  const d = daysUntil(p.expiry_date);
  return d < 0 ? "expired" : d <= EXPIRY_WARN_DAYS ? "soon" : "ok";
}

export function expiryLabel(date: string): string {
  const d = daysUntil(date);
  if (d < 0) return `Expired ${-d}d ago`;
  if (d === 0) return "Expires today";
  return `Expires in ${d}d`;
}

export const isOut = (p: Product) => p.stock <= 0;
export const isLow = (p: Product) => p.stock > 0 && p.stock <= p.low_stock_threshold;

export function summarize(products: Product[]) {
  return {
    out: products.filter(isOut).length,
    low: products.filter(isLow).length,
    soon: products.filter((p) => expiryState(p) === "soon").length,
    expired: products.filter((p) => expiryState(p) === "expired").length,
  };
}
