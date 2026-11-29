"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fmtDate, peso } from "@/lib/format";
import type { Transaction } from "@/lib/types";

const LABEL = { cash: "Cash", gcash: "GCash", utang: "Utang" } as const;

export default function HistoryPage() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("transactions")
      .select("*, transaction_items(*)")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) setError(error.message);
    else {
      setTxs((data ?? []) as Transaction[]);
      setError("");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const today = txs.filter((t) => new Date(t.created_at) >= start);
    return {
      sales: today.reduce((s, t) => s + Number(t.total), 0),
      count: today.length,
      utang: txs.filter((t) => t.payment_method === "utang" && !t.is_paid).reduce((s, t) => s + Number(t.total), 0),
    };
  }, [txs]);

  const markPaid = async (t: Transaction) => {
    const { error } = await supabase
      .from("transactions")
      .update({ is_paid: true, paid_at: new Date().toISOString() })
      .eq("id", t.id);
    if (error) setError(error.message);
    else load();
  };

  const cards = [
    { label: "Today's sales", value: peso(stats.sales), tone: "bg-ink text-white" },
    { label: "Transactions today", value: String(stats.count), tone: "bg-white" },
    { label: "Total utang (unpaid)", value: peso(stats.utang), tone: "bg-sun" },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-2xl p-4 shadow-sm ${c.tone}`}>
            <p className="text-sm font-semibold opacity-80">{c.label}</p>
            <p className="text-3xl font-extrabold">{c.value}</p>
          </div>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-100 p-3 font-semibold text-red-800">{error}</p>}
      {loading && <p className="py-10 text-center text-slate-500">Loading...</p>}
      {!loading && txs.length === 0 && <p className="py-10 text-center text-slate-500">No sales yet.</p>}

      <div className="space-y-2">
        {txs.map((t) => {
          const open = openId === t.id;
          const unpaid = t.payment_method === "utang" && !t.is_paid;
          return (
            <div key={t.id} className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <button onClick={() => setOpenId(open ? null : t.id)} className="flex w-full items-center gap-3 p-4 text-left">
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-extrabold">{peso(t.total)}</p>
                  <p className="truncate text-sm text-slate-500">
                    {fmtDate(t.created_at)} · {LABEL[t.payment_method]}
                    {t.customer_name ? ` · ${t.customer_name}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${unpaid ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"}`}>
                  {unpaid ? "Unpaid" : "Paid"}
                </span>
                {open ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>

              {open && (
                <div className="space-y-3 border-t border-slate-100 p-4">
                  <ul className="space-y-1">
                    {t.transaction_items.map((i) => (
                      <li key={i.id} className="flex justify-between text-sm">
                        <span>
                          {i.quantity} x {i.product_name} <span className="text-slate-500">@ {peso(i.unit_price)}</span>
                        </span>
                        <b>{peso(i.quantity * i.unit_price)}</b>
                      </li>
                    ))}
                  </ul>
                  <div className="space-y-1 rounded-xl bg-paper p-3 text-sm">
                    <p className="flex justify-between"><span>Payment</span><b>{LABEL[t.payment_method]}</b></p>
                    {t.payment_method === "cash" && (
                      <>
                        <p className="flex justify-between"><span>Cash tendered</span><b>{peso(t.cash_tendered)}</b></p>
                        <p className="flex justify-between"><span>Sukli</span><b>{peso(t.change_amount)}</b></p>
                      </>
                    )}
                    {t.paid_at && t.payment_method === "utang" && (
                      <p className="flex justify-between"><span>Paid on</span><b>{fmtDate(t.paid_at)}</b></p>
                    )}
                  </div>
                  {unpaid && (
                    <button onClick={() => markPaid(t)} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 font-extrabold text-white">
                      <CheckCircle2 size={20} /> Mark as paid
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
