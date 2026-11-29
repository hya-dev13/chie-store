"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store, Boxes, Receipt } from "lucide-react";
import { isConfigured } from "@/lib/supabase";

const links = [
  { href: "/", label: "Sell", icon: Store },
  { href: "/inventory", label: "Products", icon: Boxes },
  { href: "/history", label: "Sales", icon: Receipt },
];

export default function Nav() {
  const path = usePathname();
  return (
    <>
      <header className="sticky top-0 z-50 flex h-14 items-center justify-between bg-ink px-4 text-white">
        <span className="text-lg font-extrabold tracking-tight">
          Tindahan <span className="text-sun">POS</span>
        </span>
        <nav className="flex gap-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = path === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold ${
                  active ? "bg-sun text-ink" : "text-white/80 hover:bg-white/10"
                }`}
              >
                <Icon size={18} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
      </header>
      {!isConfigured && (
        <div className="bg-red-600 px-4 py-2 text-center text-sm font-semibold text-white">
          Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart.
        </div>
      )}
    </>
  );
}
