"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ImageOff, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { peso } from "@/lib/format";
import type { Product } from "@/lib/types";
import ProductForm from "@/components/ProductForm";

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);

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

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? Past sales keep their records.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) setError(error.message);
    else load();
  };

  const s = q.trim().toLowerCase();
  const list = products.filter((p) => !s || p.name.toLowerCase().includes(s) || p.category.toLowerCase().includes(s));

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products"
            className="h-12 w-full rounded-xl border-2 border-slate-200 bg-white pl-10 pr-3 outline-none focus:border-ink"
          />
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="flex h-12 items-center gap-2 rounded-xl bg-sun px-4 font-extrabold"
        >
          <Plus size={20} /> Add
        </button>
      </div>

      {error && <p className="rounded-xl bg-red-100 p-3 font-semibold text-red-800">{error}</p>}
      {loading && <p className="py-10 text-center text-slate-500">Loading...</p>}
      {!loading && list.length === 0 && <p className="py-10 text-center text-slate-500">No products yet. Tap Add to create one.</p>}

      <div className="grid gap-2 md:grid-cols-2">
        {list.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
              ) : (
                <ImageOff className="text-slate-300" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{p.name}</p>
              <p className="truncate text-xs text-slate-500">
                {p.category}
                {p.description ? ` · ${p.description}` : ""}
              </p>
              <p className="text-sm">
                <b>{peso(p.price)}</b> ·{" "}
                <span className={p.stock <= 5 ? "font-bold text-red-600" : "text-slate-600"}>{p.stock} in stock</span>
              </p>
            </div>
            <button
              onClick={() => {
                setEditing(p);
                setShowForm(true);
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100"
              aria-label="Edit"
            >
              <Pencil size={18} />
            </button>
            <button onClick={() => remove(p)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600" aria-label="Delete">
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>

      {showForm && (
        <ProductForm
          product={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            load();
          }}
        />
      )}
    </div>
  );
}
