import { AlertTriangle, CalendarClock } from "lucide-react";
import type { Product } from "@/lib/types";
import { expiryLabel, expiryState, isLow } from "@/lib/stock";

export default function StockBadges({ product: p }: { product: Product }) {
  const ex = expiryState(p);
  const low = isLow(p);
  if (!low && ex !== "expired" && ex !== "soon") return null;
  return (
    <div className="mb-1 flex flex-wrap gap-1">
      {low && (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
          <AlertTriangle size={12} /> Low stock
        </span>
      )}
      {(ex === "expired" || ex === "soon") && p.expiry_date && (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
            ex === "expired" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-800"
          }`}
        >
          <CalendarClock size={12} /> {expiryLabel(p.expiry_date)}
        </span>
      )}
    </div>
  );
}
