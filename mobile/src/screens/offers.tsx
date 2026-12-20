import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { apiFetch, API_URL } from "../api/client";
import { AppHeader, Button, Card, Field, RemoteImage, Screen, StateView } from "../components/ui";
import { useAuthStore } from "../auth/store";
import { offerDestinations, type HomeOffer } from "../../../lib/home-offers";

export function AdminOffersScreen() {
  const nav = useNavigation();
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["manage-offers"], queryFn: () => apiFetch<{ items: HomeOffer[] }>("/api/home-offers?manage=1", {}, true), enabled: user?.role === "admin" });
  const [items, setItems] = useState<HomeOffer[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => { if (query.data) setItems(query.data.items); }, [query.data]);
  const update = (id: string, patch: Partial<HomeOffer>) => setItems((all) => all.map((item) => item.id === id ? { ...item, ...patch } : item));
  async function save(item: HomeOffer) {
    setBusy(item.id); setMessage("");
    try {
      await apiFetch("/api/home-offers", { method: "PUT", body: JSON.stringify(item) }, true);
      await client.invalidateQueries({ queryKey: ["home-offers"] });
      setMessage("Offer saved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save offer."); }
    finally { setBusy(null); }
  }
  return <Screen><AppHeader title="Manage offers" onBack={nav.goBack}/>
    {user?.role !== "admin" ? <StateView error="Admin access required."/> : query.isLoading || query.error ? <StateView loading={query.isLoading} error={query.error?.message} onRetry={() => void query.refetch()}/> : <>
      {message ? <Text accessibilityRole="alert" className="rounded-xl bg-mr-surfaceSoft p-3 text-mr-ink">{message}</Text> : null}
      {items.map((item) => <Card key={item.id}>
        <RemoteImage uri={API_URL + item.image} accessibilityLabel={item.title} style={{ width: "100%", aspectRatio: 1.8, borderRadius: 14 }}/>
        <Field label="Offer title" value={item.title} onChangeText={(title) => update(item.id, { title })}/>
        <Field label="Button label" value={item.action} onChangeText={(action) => update(item.id, { action })}/>
        <Text className="font-bold text-mr-ink">Destination</Text>
        <View className="flex-row flex-wrap gap-2">{offerDestinations.map((destination) => <Pressable key={destination.href} onPress={() => update(item.id, { href: destination.href })} className={item.href === destination.href ? "rounded-full bg-mr-primary px-3 py-2" : "rounded-full bg-mr-surfaceSoft px-3 py-2"}><Text className={item.href === destination.href ? "text-xs font-bold text-white" : "text-xs text-mr-ink"}>{destination.action}</Text></Pressable>)}</View>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: item.published }} onPress={() => update(item.id, { published: !item.published })} className="flex-row items-center justify-between rounded-xl bg-mr-surfaceSoft p-3"><Text className="font-bold text-mr-ink">Published</Text><View className={item.published ? "h-6 w-11 rounded-full bg-mr-primary p-1 items-end" : "h-6 w-11 rounded-full bg-mr-border p-1"}><View className="h-4 w-4 rounded-full bg-white"/></View></Pressable>
        <Button title="Save offer" loading={busy === item.id} disabled={busy !== null} onPress={() => void save(item)}/>
      </Card>)}
    </>}
  </Screen>;
}
