"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, ShoppingCart, Plus, Minus, Trash2, ImageOff, X, Check, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CATEGORIES } from "@/lib/categories";
import { peso } from "@/lib/format";
import type { PaymentMethod, Product } from "@/lib/types";

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "gcash", label: "GCash" },
  { id: "utang", label: "Utang" },
];

export default function POSPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [tendered, setTendered] = useState("");
  const [customer, setCustomer] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("products").select("*").order("name");
    if (error) setError(error.message);
    else {
      setProducts((data ?? []) as Product[]);
      setError("");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter(
      (p) =>
        (cat === "All" || p.category === cat) &&
        (!s || p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s))
    );
  }, [products, q, cat]);

  const lines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => ({ p: products.find((x) => x.id === id), qty }))
        .filter((l): l is { p: Product; qty: number } => Boolean(l.p)),
    [cart, products]
  );
  const total = lines.reduce((sum, l) => sum + l.p.price * l.qty, 0);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const tend = parseFloat(tendered) || 0;
  const change = tend - total;

  const canPay =
    lines.length > 0 &&
    !busy &&
    (method === "cash" ? tend >= total : method === "utang" ? customer.trim().length > 0 : true);

  const add = (p: Product) => {
    if (p.stock <= (cart[p.id] ?? 0)) return;
    setCart((c) => ({ ...c, [p.id]: (c[p.id] ?? 0) + 1 }));
  };

  const setQty = (p: Product, qty: number) => {
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[p.id];
      else next[p.id] = Math.min(qty, p.stock);
      return next;
    });
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const complete = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("complete_sale", {
      p_items: lines.map((l) => ({ product_id: l.p.id, quantity: l.qty })),
      p_payment: method,
      p_customer: customer,
      p_tendered: method === "cash" ? tend : total,
    });
    setBusy(false);
    if (error) {
      showToast("Sale not saved: " + error.message);
      load();
      return;
    }
    const msg =
      method === "cash" ? `Sale saved. Sukli: ${peso(change)}` : `Sale saved (${method === "gcash" ? "GCash" : "Utang"}).`;
    setCart({});
    setTendered("");
    setCustomer("");
    setMethod("cash");
    setOpen(false);
    showToast(msg);
    load();
  };

  return (
    <div className="lg:flex lg:items-start lg:gap-4">
      <section className="min-w-0 flex-1">
        <div className="sticky top-14 z-30 -mx-3 space-y-2 bg-paper px-3 pb-2 pt-1 sm:-mx-4 sm:px-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search product"
              className="h-12 w-full rounded-xl border-2 border-slate-200 bg-white pl-10 pr-3 outline-none focus:border-ink"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {["All", ...CATEGORIES].map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`h-10 shrink-0 rounded-full border-2 px-4 text-sm font-bold ${
                  cat === c ? "border-ink bg-ink text-white" : "border-slate-200 bg-white text-ink"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="my-3 rounded-xl bg-red-100 p-3 font-semibold text-red-800">{error}</p>}
        {loading && <p className="py-10 text-center text-slate-500">Loading products...</p>}
        {!loading && !error && filtered.length === 0 && (
          <p className="py-10 text-center text-slate-500">
            No products found. Add items in the Products tab.
          </p>
        )}

        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => {
            const inCart = cart[p.id] ?? 0;
            const out = p.stock <= 0;
            return (
              <button
                key={p.id}
                onClick={() => add(p)}
                disabled={out || inCart >= p.stock}
                className="relative overflow-hidden rounded-2xl bg-white text-left shadow-sm ring-2 ring-transparent transition active:scale-[0.97] enabled:hover:ring-sun disabled:opacity-50"
              >
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-slate-100">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <ImageOff className="text-slate-300" size={36} />
                  )}
                </div>
                {inCart > 0 && (
                  <span className="absolute right-2 top-2 flex h-8 min-w-8 items-center justify-center rounded-full bg-sun px-2 text-sm font-extrabold text-ink">
                    {inCart}
                  </span>
                )}
                <div className="p-3">
                  <p className="line-clamp-2 min-h-[2.5rem] font-bold leading-tight">{p.name}</p>
                  {p.description && <p className="line-clamp-1 text-xs text-slate-500">{p.description}</p>}
                  <div className="mt-1 flex items-end justify-between">
                    <span className="text-lg font-extrabold">{peso(p.price)}</span>
                    <span className={`text-xs font-bold ${p.stock <= 5 ? "text-red-600" : "text-slate-500"}`}>
                      {out ? "Out of stock" : `${p.stock} left`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {count > 0 && !open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed inset-x-4 bottom-4 z-40 flex h-14 items-center justify-between rounded-2xl bg-ink px-5 font-bold text-white shadow-xl lg:hidden"
        >
          <span className="flex items-center gap-2">
            <ShoppingCart size={20} /> {count} item{count > 1 ? "s" : ""}
          </span>
          <span className="text-sun">{peso(total)}</span>
        </button>
      )}

      <aside
        className={`${open ? "flex" : "hidden"} fixed inset-0 top-14 z-40 flex-col bg-white lg:sticky lg:top-[4.5rem] lg:z-10 lg:flex lg:h-[calc(100vh-5.5rem)] lg:w-[26rem] lg:shrink-0 lg:rounded-2xl lg:shadow-sm`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <h2 className="text-lg font-extrabold">Current order</h2>
          <button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" aria-label="Close">
            <X />
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {lines.length === 0 && <p className="py-8 text-center text-slate-500">Tap a product to start an order.</p>}
          {lines.map(({ p, qty }) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl bg-paper p-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className="text-sm text-slate-500">
                  {peso(p.price)} x {qty} = <b className="text-ink">{peso(p.price * qty)}</b>
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setQty(p, qty - 1)} className="flex h-10 w-10 items-center justify-center rounded-lg bg-white ring-1 ring-slate-300" aria-label="Less">
                  <Minus size={18} />
                </button>
                <span className="w-7 text-center font-extrabold">{qty}</span>
                <button
                  onClick={() => setQty(p, qty + 1)}
                  disabled={qty >= p.stock}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-white ring-1 ring-slate-300 disabled:opacity-40"
                  aria-label="More"
                >
                  <Plus size={18} />
                </button>
                <button onClick={() => setQty(p, 0)} className="flex h-10 w-10 items-center justify-center rounded-lg text-red-600" aria-label="Remove">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3 border-t border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-600">Total</span>
            <span className="text-3xl font-extrabold">{peso(total)}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMethod(m.id)}
                className={`h-12 rounded-xl border-2 font-bold ${
                  method === m.id ? "border-ink bg-ink text-white" : "border-slate-200 bg-white"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {method === "cash" && (
            <div className="space-y-2">
              <input
                inputMode="decimal"
                value={tendered}
                onChange={(e) => setTendered(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="Cash tendered"
                className="h-12 w-full rounded-xl border-2 border-slate-200 px-3 text-lg font-bold outline-none focus:border-ink"
              />
              <div className="flex gap-2">
                {[20, 50, 100, 500, 1000].map((v) => (
                  <button key={v} onClick={() => setTendered(String(v))} className="h-10 flex-1 rounded-lg bg-slate-100 text-sm font-bold">
                    {v}
                  </button>
                ))}
                <button onClick={() => setTendered(total ? String(total) : "")} className="h-10 flex-1 rounded-lg bg-sun text-sm font-bold">
                  Exact
                </button>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-paper p-3">
                <span className="font-semibold text-slate-600">Sukli</span>
                <span className={`text-2xl font-extrabold ${tend > 0 && change < 0 ? "text-red-600" : "text-emerald-700"}`}>
                  {tend > 0 && change < 0 ? `Kulang ${peso(-change)}` : peso(Math.max(change, 0))}
                </span>
              </div>
            </div>
          )}

          {method === "utang" && (
            <input
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="Customer name (required)"
              className="h-12 w-full rounded-xl border-2 border-slate-200 px-3 font-semibold outline-none focus:border-ink"
            />
          )}

          <button
            onClick={complete}
            disabled={!canPay}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-lg font-extrabold text-white disabled:bg-slate-300"
          >
            {busy ? <Loader2 className="animate-spin" /> : <Check />} Complete sale
          </button>
        </div>
      </aside>

      {toast && (
        <div className="fixed left-1/2 top-16 z-[60] w-[92%] max-w-md -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-center font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
