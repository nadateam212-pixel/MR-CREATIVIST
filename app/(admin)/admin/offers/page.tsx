"use client";
import { useEffect, useState } from "react";
import { offerDestinations, type HomeOffer } from "@/lib/home-offers";

export default function OffersPage() {
  const [items, setItems] = useState<HomeOffer[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { fetch("/api/home-offers?manage=1", { cache: "no-store" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw Error(data.error); setItems(data.items); }).catch((error) => setMessage(error.message)); }, []);
  function update(id: string, patch: Partial<HomeOffer>) { setItems((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item)); }
  async function save(item: HomeOffer) {
    setBusy(item.id); setMessage("");
    try { const response = await fetch("/api/home-offers", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(item) }); const data = await response.json(); if (!response.ok) throw Error(data.error); setMessage("Offer saved."); } catch (error) { setMessage(error instanceof Error ? error.message : "Save failed."); } finally { setBusy(null); }
  }
  return <div className="space-y-5 p-4"><h1 className="text-2xl font-black">Home offers</h1>{message && <p role="status">{message}</p>}<div className="grid gap-4 md:grid-cols-2">{items.map((item) => <div key={item.id} className="space-y-3 rounded-2xl border bg-[hsl(var(--card))] p-4">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={item.image} alt={item.title} className="aspect-video w-full rounded-xl object-cover" />
    <label className="block">Title<input className="w-full rounded-lg border bg-transparent p-2" value={item.title} onChange={(e) => update(item.id, { title: e.target.value })}/></label>
    <label className="block">Button<input className="w-full rounded-lg border bg-transparent p-2" value={item.action} onChange={(e) => update(item.id, { action: e.target.value })}/></label>
    <label className="block">Destination<select className="w-full rounded-lg border bg-[hsl(var(--card))] p-2" value={item.href} onChange={(e) => update(item.id, { href: e.target.value })}>{Array.from(new Set(offerDestinations.map((offer) => offer.href))).map((href) => <option key={href}>{href}</option>)}</select></label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={item.published} onChange={(e) => update(item.id, { published: e.target.checked })}/> Published</label><button disabled={busy !== null} onClick={() => void save(item)} className="w-full rounded-xl bg-blue-600 p-3 font-bold text-white">{busy === item.id ? "Saving?" : "Save offer"}</button>
  </div>)}</div></div>;
}
