"use client";
import { useRef, useState } from "react";
import { Camera, ImagePlus, ImageOff, Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CATEGORIES } from "@/lib/categories";
import type { Product } from "@/lib/types";

interface Props {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function ProductForm({ product, onClose, onSaved }: Props) {
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [stock, setStock] = useState(product ? String(product.stock) : "");
  const [category, setCategory] = useState(product?.category ?? CATEGORIES[1]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(product?.image_url ?? null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const priceNum = parseFloat(price);
    const stockNum = parseInt(stock || "0", 10);
    if (!name.trim()) return setErr("Name is required.");
    if (isNaN(priceNum) || priceNum < 0) return setErr("Enter a valid price.");
    if (isNaN(stockNum) || stockNum < 0) return setErr("Enter a valid stock quantity.");

    setBusy(true);
    let image_url = product?.image_url ?? null;
    if (file) {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from("product-images").upload(path, file, {
        contentType: file.type || "image/jpeg",
        upsert: false,
      });
      if (up.error) {
        setBusy(false);
        return setErr("Photo upload failed: " + up.error.message);
      }
      image_url = supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
    }

    const row = { name: name.trim(), description: description.trim(), price: priceNum, stock: stockNum, category, image_url };
    const res = product
      ? await supabase.from("products").update(row).eq("id", product.id)
      : await supabase.from("products").insert(row);
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    onSaved();
  };

  const input = "h-12 w-full rounded-xl border-2 border-slate-200 px-3 outline-none focus:border-ink";

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center">
      <form onSubmit={submit} className="max-h-[95vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{product ? "Edit product" : "Add product"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Close">
            <X />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Preview" className="h-full w-full object-cover" />
            ) : (
              <ImageOff className="text-slate-300" />
            )}
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <button type="button" onClick={() => camRef.current?.click()} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-sun font-bold">
              <Camera size={18} /> Take photo
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 font-bold">
              <ImagePlus size={18} /> Choose file
            </button>
          </div>
          <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>

        <label className="block text-sm font-bold">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} className={input} placeholder="e.g. Lucky Me Pancit Canton" />
        </label>
        <label className="block text-sm font-bold">
          Description (size, flavor, tingi)
          <input value={description} onChange={(e) => setDescription(e.target.value)} className={input} placeholder="e.g. Chilimansi 60g" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold">
            Price (₱)
            <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} className={input} />
          </label>
          <label className="block text-sm font-bold">
            Stock
            <input inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/[^0-9]/g, ""))} className={input} />
          </label>
        </div>
        <label className="block text-sm font-bold">
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>

        {err && <p className="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{err}</p>}

        <button disabled={busy} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-lg font-extrabold text-white disabled:opacity-60">
          {busy && <Loader2 className="animate-spin" />} Save product
        </button>
      </form>
    </div>
  );
}
