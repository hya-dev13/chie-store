"use client";
import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fmtDay } from "@/lib/format";
import type { Product } from "@/lib/types";

interface Props {
  product: Product;
  onClose: () => void;
  onSaved: () => void;
}

export default function RestockModal({ product, onClose, onSaved }: Props) {
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [expiry, setExpiry] = useState("");
  const [supplier, setSupplier] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const q = parseInt(qty || "0", 10);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!q || q <= 0) return setErr("Enter how many units arrived.");
    const c = cost ? parseFloat(cost) : null;
    if (c !== null && (isNaN(c) || c < 0)) return setErr("Enter a valid cost.");
    setBusy(true);
    const { error } = await supabase.rpc("restock_product", {
      p_product_id: product.id,
      p_quantity: q,
      p_unit_cost: c,
      p_expiry: expiry || null,
      p_supplier: supplier.trim() || null,
      p_note: note.trim() || null,
    });
    setBusy(false);
    if (error) return setErr(error.message);
    onSaved();
  };

  const input = "h-12 w-full rounded-xl border-2 border-slate-200 px-3 outline-none focus:border-ink";

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center">
      <form onSubmit={submit} className="max-h-[95vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-extrabold">Restock</h2>
            <p className="text-sm text-slate-500">
              {product.name} · {product.stock} in stock
              {product.expiry_date ? ` · expires ${fmtDay(product.expiry_date)}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Close">
            <X />
          </button>
        </div>

        <label className="block text-sm font-bold">
          Units received
          <input inputMode="numeric" autoFocus value={qty} onChange={(e) => setQty(e.target.value.replace(/[^0-9]/g, ""))} className={input} />
        </label>
        {q > 0 && (
          <p className="rounded-xl bg-paper p-3 text-sm font-semibold">
            New stock: {product.stock} + {q} = <b>{product.stock + q}</b>
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold">
            Cost per unit (₱)
            <input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^0-9.]/g, ""))} className={input} placeholder="optional" />
          </label>
          <label className="block text-sm font-bold">
            New batch expiry
            <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className={input} />
          </label>
        </div>
        <label className="block text-sm font-bold">
          Supplier
          <input value={supplier} onChange={(e) => setSupplier(e.target.value)} className={input} placeholder="optional" />
        </label>
        <label className="block text-sm font-bold">
          Note
          <input value={note} onChange={(e) => setNote(e.target.value)} className={input} placeholder="optional" />
        </label>
        <p className="text-xs text-slate-500">
          If older stock is still on the shelf, the product keeps the earlier expiry date so it gets sold first.
        </p>

        {err && <p className="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{err}</p>}
        <button disabled={busy} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-lg font-extrabold text-white disabled:opacity-60">
          {busy && <Loader2 className="animate-spin" />} Save restock
        </button>
      </form>
    </div>
  );
}
