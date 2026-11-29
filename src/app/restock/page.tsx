"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fmtDate, fmtDay, peso } from "@/lib/format";
import type { RestockLog } from "@/lib/types";

export default function RestockLogPage() {
  const [logs, setLogs] = useState<RestockLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("restock_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) setError(error.message);
    else {
      setLogs((data ?? []) as RestockLog[]);
      setError("");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const since = Date.now() - 30 * 86400000;
    const recent = logs.filter((l) => new Date(l.created_at).getTime() >= since);
    return {
      count: recent.length,
      units: recent.reduce((s, l) => s + l.quantity_added, 0),
      spent: recent.reduce((s, l) => s + (l.unit_cost ?? 0) * l.quantity_added, 0),
    };
  }, [logs]);

  const s = q.trim().toLowerCase();
  const list = logs.filter(
    (l) => !s || l.product_name.toLowerCase().includes(s) || (l.supplier ?? "").toLowerCase().includes(s)
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Restocks (30 days)", value: String(stats.count), tone: "bg-white" },
          { label: "Units received (30 days)", value: String(stats.units), tone: "bg-white" },
          { label: "Spent where cost was entered", value: peso(stats.spent), tone: "bg-sun" },
        ].map((c) => (
          <div key={c.label} className={`rounded-2xl p-4 shadow-sm ${c.tone}`}>
            <p className="text-sm font-semibold opacity-80">{c.label}</p>
            <p className="text-3xl font-extrabold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search product or supplier"
          className="h-12 w-full rounded-xl border-2 border-slate-200 bg-white pl-10 pr-3 outline-none focus:border-ink"
        />
      </div>

      {error && <p className="rounded-xl bg-red-100 p-3 font-semibold text-red-800">{error}</p>}
      {loading && <p className="py-10 text-center text-slate-500">Loading...</p>}
      {!loading && list.length === 0 && (
        <p className="py-10 text-center text-slate-500">No restocks yet. Use Restock on a product in the Products tab.</p>
      )}

      <div className="space-y-2">
        {list.map((l) => (
          <div key={l.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold">{l.product_name}</p>
                <p className="text-sm text-slate-500">{fmtDate(l.created_at)}</p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-sm font-extrabold text-emerald-800">
                +{l.quantity_added}
              </span>
            </div>
            <p className="mt-1 text-sm">
              Stock {l.stock_before} → <b>{l.stock_after}</b>
              {l.unit_cost !== null && <> · {peso(l.unit_cost)} each</>}
              {l.expiry_date && <> · batch expiry {fmtDay(l.expiry_date)}</>}
            </p>
            {(l.supplier || l.note) && (
              <p className="text-sm text-slate-500">
                {l.supplier}
                {l.supplier && l.note ? " · " : ""}
                {l.note}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
